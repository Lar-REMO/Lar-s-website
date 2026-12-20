import { observePixelRatio } from '../../lib/observePixelRatio.js'
import { createVisibleFrameLoop } from '../../lib/visibleFrameLoop'
import { chooseIdleMotion, chooseDialogueIdle, isDialogueMotion } from './dialogue/motionPolicy'
import { YUTA_ASSETS, YUTA_MOTIONS, resolveYutaMotion } from './yutaAssets'
let corePromise, frameworkInitialized = false
function loadCore() {
  if (!corePromise) corePromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `${import.meta.env.BASE_URL}vendor/live2d/live2dcubismcore.min.js`
    script.onload = () => resolve()
    script.onerror = () => { corePromise = null; script.remove(); reject(new Error('Cubism Core failed to load')) }
    document.head.append(script)
  })
  return corePromise
}
async function bytes(url, signal, priority = 'auto') {
  const response = await fetch(url, { signal, priority })
  if (!response.ok) throw new Error(`Yuta resource ${response.status}: ${url}`)
  return response.arrayBuffer()
}
// Hover warms only the two large binary files. Never create WebGL or run
// Cubism on Home. A real visit consumes the same in-flight requests.
let warmFiles
function modelFiles(signal, priority) {
  return Promise.all([YUTA_ASSETS.moc, YUTA_ASSETS.texture].map(url => bytes(url, signal, priority)))
}
export function preloadYuta() {
  if (warmFiles || !AbortSignal.timeout) return
  const files = modelFiles(AbortSignal.timeout(12000), 'low')
  warmFiles = files
  files.catch(() => { if (warmFiles === files) warmFiles = null })
}
async function takeModelFiles(signal) {
  const files = warmFiles
  warmFiles = null
  if (files) {
    try { return await files } catch { /* A failed speculation may retry. */ }
  }
  return modelFiles(signal, 'high')
}

async function loadFramework() {
  await loadCore()
  // The Framework evaluates Core enums at module scope.
  return Promise.all([
    import('../../vendor/cubism/src/live2dcubismframework'),
    import('../../vendor/cubism/src/model/cubismusermodel'),
    import('../../vendor/cubism/src/motion/cubismmotionqueuemanager'),
    import('../../vendor/cubism/src/rendering/cubismshader_webgl'),
  ])
}

const entryMotions = ['待機3', '開場']
const motionBytes = async (name, signal) => [name, await bytes(YUTA_MOTIONS[name], signal)]
export async function createYuta(canvas, signal, onMotion, { autoOpening = true } = {}) {
  const [framework, [moc, textureBytes], motionBuffers, model] = await Promise.all([
    loadFramework(), takeModelFiles(signal),
    Promise.all(entryMotions.map(name => motionBytes(name, signal))),
    bytes(YUTA_ASSETS.model, signal),
  ])
  if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
  const [{ CubismFramework }, { CubismUserModel }, { CubismMotionQueueManager }, { CubismShaderManager_WebGL }] = framework
  if (!frameworkInitialized) { CubismFramework.startUp(); CubismFramework.initialize(); frameworkInitialized = true }
  if (!JSON.parse(new TextDecoder().decode(model)).FileReferences) throw new Error('Invalid Yuta model')
  const image = await createImageBitmap(new Blob([textureBytes], { type: 'image/png' }), { premultiplyAlpha: 'premultiply' })
  if (signal.aborted) { image.close(); throw new DOMException('Aborted', 'AbortError') }
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true })
  if (!gl) { image.close(); throw new Error('WebGL is unavailable') }
  const user = new CubismUserModel()
  const queue = new CubismMotionQueueManager()
  const textures = []
  const motions = new Map()
  let registered = false, playing = false
  let rendering = null, resizeObserver = null, disposed = false, current = '', pending = null, immediate = null, transition = null, time = 0, previous = 0, dialogueActive = false, lastInteraction = performance.now()
  let stopPixelRatio
  function resizeCanvas() {
    const size = Math.round(Math.min(devicePixelRatio || 1, 2) * canvas.clientWidth)
    if (size && canvas.width !== size) {
      canvas.width = canvas.height = size
      rendering?.request()
    }
  }
  function dispose() {
    if (disposed) return
    disposed = true
    rendering?.dispose()
    stopPixelRatio?.()
    resizeObserver?.disconnect()
    window.removeEventListener('resize', resizeCanvas)
    queue.release()
    motions.forEach(motion => motion.release())
    user.release()
    textures.forEach(texture => gl.deleteTexture(texture))
    if (registered) CubismShaderManager_WebGL.getInstance().releaseGlContext(gl)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  try {
    const version = Live2DCubismCore.Version.csmGetMocVersion(moc)
    if (version > Live2DCubismCore.Version.csmGetLatestMocVersion()) throw new Error(`Unsupported moc3 version ${version}`)
    user.loadModel(moc, true)
    if (!user.getModel()) throw new Error('Cubism could not load Yuta moc3')
    user.createRenderer(canvas.width, canvas.height)
    const renderer = user.getRenderer()
    renderer.startUp(gl)
    registered = true
    renderer.loadShaders(`${import.meta.env.BASE_URL}vendor/live2d/Shaders/WebGL/`)
    const texture = gl.createTexture()
    textures.push(texture)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    renderer.bindTexture(0, texture)
    renderer.setIsPremultipliedAlpha(true)
    function registerMotion([name, buffer]) {
      const motion = user.loadMotion(buffer, buffer.byteLength, name)
      if (!motion) throw new Error(`Invalid motion: ${name}`)
      // Playback policy only; the exported JSON and curves remain untouched.
      motion.setLoop(false)
      motion.setEffectIds([], [])
      motions.set(name, motion)
    }
    motionBuffers.forEach(registerMotion)
    function loadRemainingMotions() {
      for (const name of Object.keys(YUTA_MOTIONS)) {
        if (entryMotions.includes(name)) continue
        motionBytes(name, signal).then(pair => {
          if (disposed || signal.aborted) return
          registerMotion(pair)
          canvas.dataset.loadedMotions = JSON.stringify([...motions.keys()])
        }).catch(error => {
          if (disposed || signal.aborted) return
          console.warn('Yuta motion unavailable', name, error)
          unavailable.add(name)
        })
      }
    }
    const unavailable = new Set()
    // Complete asynchronous shader setup before exposing the ready instance.
    const shader = CubismShaderManager_WebGL.getInstance().getShader(gl)
    const deadline = performance.now() + 10000
    while (!shader._isShaderLoaded) {
      if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
      if (performance.now() > deadline) throw new Error('Cubism shaders did not load')
      await new Promise(resolve => setTimeout(resolve, 16))
    }
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
    const matrix = user.getModelMatrix()
    matrix.setHeight(2.08)
    matrix.setPosition(0, 0)
    function start(name, interrupt = false) {
      if (!motions.has(name)) name = normalIdle()
      if (current) {
        const model = user.getModel()
        transition = { at: time, values: Array.from({ length: model.getParameterCount() }, (_, index) => model.getParameterValueByIndex(index)) }
      }
      if (interrupt) queue.stopAllMotions()
      current = name
      queue.startMotion(motions.get(name), false, time)
      canvas.dataset.motion = name
      canvas.dataset.motionSerial = String(Number(canvas.dataset.motionSerial || 0) + 1)
      onMotion?.(name)
    }
    function next() {
      if (pending) { const name = pending; pending = null; return name }
      if (isDialogueMotion(current)) return chooseDialogueIdle()
      return chooseIdleMotion({ current, dialogueActive, idleForMs: performance.now() - lastInteraction })
    }
    const normalIdle = () => '待機3'
    canvas.dataset.loadedMotions = JSON.stringify([...motions.keys()])
    start(normalIdle())
    function activate() {
      if (playing || disposed) return
      playing = true
      previous = 0
      lastInteraction = performance.now()
      rendering.request()
      loadRemainingMotions()
    }
    function draw(now) {
      if (disposed) return
      const dt = previous ? Math.min((now - previous) / 1000, .05) : 0
      previous = now
      if (playing && !document.hidden) time += dt
      // Only the latest segment command is consumed. No finish callback can
      // revive an older motion, and just one SDK motion owns parameters.
      if (immediate && (!immediate.name || motions.has(immediate.name) || unavailable.has(immediate.name))) {
        const command = immediate
        immediate = null
        pending = null
        start(command.name ?? normalIdle(), true)
      } else if (playing && queue.isFinished()) start(next())
      user.getModel().loadParameters()
      queue.doUpdateMotion(user.getModel(), time)
      if (transition) {
        const progress = Math.min(1, (time - transition.at) / .18)
        const weight = progress * progress * (3 - 2 * progress)
        transition.values.forEach((from, index) => {
          const to = user.getModel().getParameterValueByIndex(index)
          user.getModel().setParameterValueByIndex(index, from + (to - from) * weight)
        })
        if (progress === 1) transition = null
      }
      user.getModel().update()
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      renderer.setMvpMatrix(matrix)
      renderer.setRenderState(null, [0, 0, canvas.width, canvas.height])
      renderer.drawModel()
      if (playing) rendering.request()
    }
    rendering = createVisibleFrameLoop(draw, { onResume: () => { previous = 0; resizeCanvas() } })
    resizeObserver = new ResizeObserver(resizeCanvas)
    resizeObserver.observe(canvas)
    stopPixelRatio = observePixelRatio(resizeCanvas)
    window.addEventListener('resize', resizeCanvas)
    resizeCanvas()
    // Submit a real, stationary frame before allowing any curtain to lift.
    draw(performance.now())
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw new Error('Yuta first frame failed')
    if (autoOpening) { immediate = { name: '開場' }; activate() }
    return {
      activate,
      play(name) {
        const resolved = resolveYutaMotion(name)
        if (!resolved) throw new Error('A motion name is required')
        pending = resolved
      },
      // A segment command is one-shot, including plain 對話. Null explicitly
      // cancels the prior dialogue motion and returns to normal idle.
      startDialogue(name) { immediate = { name: resolveYutaMotion(name) } },
      endDialogue() { immediate = { name: null } },
      setActivity({ active, resetIdle = false }) {
        dialogueActive = active
        if (resetIdle) lastInteraction = performance.now()
      },
      dispose,
    }
  } catch (error) { dispose(); throw error }
  finally { image.close() }
}
