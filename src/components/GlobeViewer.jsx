import { observePixelRatio } from '../lib/observePixelRatio.js'
import { ownModelResources, prepareModelTextures } from '../lib/modelResources'
import { createResourceGate } from '../lib/asyncReadiness'
import { createHoverPicking } from '../lib/hoverPicking'
import { createVisibleFrameLoop } from '../lib/visibleFrameLoop'
import { readElementFrame } from '../lib/viewport'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createContinentMarkers, modelBounds } from './globeTest/continentMarkers'
import ResourceStatus from '../edition/ResourceStatus'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createCosmosBillboard } from './cosmosBillboard'
import ModelMaterialEditor from '../dev/ModelMaterialEditor'
import { setModelEditorViewport } from '../dev/ModelTransformEditor'
import { attachFinalColorControls } from '../dev/modelMaterialEditorShader'
import { applyModelMaterialPreset, MODEL_MATERIAL_PRESETS } from './modelMaterialPresets'

const GLOBE_MODEL_URL = new URL('../../Mode/optimized/globe.glb', import.meta.url).href
const GLOBE_VIEW_OFFSET_X = 0.24
const SELECTABLE_CELESTIAL_NAMES = new Set([
  'sun', 'earth', 'moon', 'jupiter', 'mars', 'mercury',
  'neptune', 'pluto', 'saturn', 'uranus', 'venus',
])
const CELESTIAL_FOCUS_DURATION = 1000

function disposeObject(root) { ownModelResources(root).dispose() }

function GlobeViewer({ onSelectionChange, onContinentSelect, onReady, onError, interactionDisabled = false, transparent = false }) {
  const callbacks = useRef({ onSelectionChange, onContinentSelect, onReady, onError })
  callbacks.current = { onSelectionChange, onContinentSelect, onReady, onError }
  const controlsRef = useRef(null)
  const disabledRef = useRef(interactionDisabled)
  disabledRef.current = interactionDisabled
  useEffect(() => { if (controlsRef.current) controlsRef.current.enabled = !interactionDisabled }, [interactionDisabled])
  const [resourceStatus,setResourceStatus]=useState('loading'),[retry,setRetry]=useState(0)
  const hostRef = useRef(null)
  const [editorModel, setEditorModel] = useState(null)

  useEffect(() => {
    setResourceStatus('loading')
    const host = hostRef.current
    const canvas = document.createElement('canvas')
    canvas.style.cssText = 'display:block;width:100%;height:100%'
    host.appendChild(canvas)
    const scene = new THREE.Scene()
    scene.background = transparent ? null : new THREE.Color(0xfdf9ee)
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 1000)
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: transparent })
    } catch (error) {
      canvas.remove()
      setResourceStatus('error')
      console.error('[GlobeViewer] WebGL initialization failed', error)
      callbacks.current.onError?.(error)
      return undefined
    }
    renderer.setClearColor(0xfdf9ee, transparent ? 0 : 1)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    scene.add(new THREE.HemisphereLight(0xffffff, 0xc9d2cc, 2.1))
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.1)
    keyLight.position.set(4, 7, 5)
    scene.add(keyLight)
    const fillLight = new THREE.DirectionalLight(0xffffff, 0.6)
    scene.add(fillLight, fillLight.target)
    const fillRight = new THREE.Vector3()
    const fillUp = new THREE.Vector3()
    const controls = new OrbitControls(camera, canvas)
    controlsRef.current = controls
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.enablePan = false
    controls.minPolarAngle = 0.16
    controls.maxPolarAngle = Math.PI - 0.16
    let root
    let modelResources
    let celestialTargets = []
    const manager = new THREE.LoadingManager()
    const loadController = new AbortController()
    let finalColorAttachments = []
    let markers
    let pointerInside = false
    let updateCosmosBillboard
    let disposed = false
    let failed = false
    let reportedReady = false
    let renderPrepared = false
    let focusAnimation = null
    let transitionHandoff = null
    let focusedCelestial = null
    let initialView = null
    const originalDamping = controls.enableDamping
    const hoverPicking = createHoverPicking()
    let pointerDown = null
    let hoveredCelestial = null
    const reportFailure = error => {
      if (disposed || failed) return
      failed = true
      loadController.abort(); manager.abort()
      controls.enabled = false
      controlsRef.current = null
      callbacks.current.onReady?.(null)
      host.dataset.status = 'error'
      rendering.dispose()
      setResourceStatus('error')
      console.error('[GlobeViewer] Required globe preparation failed', error)
      callbacks.current.onError?.(error)
    }
    const readiness = createResourceGate({
      abort: () => { loadController.abort(); manager.abort() }, onError: reportFailure,
      pauseOnHidden: true,
      onReady: () => {
        setResourceStatus('ready'); host.dataset.status = 'ready'
        callbacks.current.onReady?.({
          select: name => { const object = root.getObjectByName(name); if (object && SELECTABLE_CELESTIAL_NAMES.has(name)) focusObject(object) },
          reset: resetView,
        })
      },
    })
    manager.onError = url => readiness.fail(new Error(`Required globe dependency failed: ${url}`))
    let renderWidth = 0, renderHeight = 0
    const resize = () => {
      const { width, height } = readElementFrame(host)
      if (!width || !height) return
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      if (width === renderWidth && height === renderHeight && ratio === renderer.getPixelRatio()) return
      renderWidth = width
      renderHeight = height
      camera.aspect = width / height
      camera.setViewOffset(width, height, width * GLOBE_VIEW_OFFSET_X, 0, width, height)
      camera.updateProjectionMatrix()
      renderer.setDrawingBufferSize(width, height, ratio)
      rendering.request()
    }
    const render = () => {
      if (disposed || failed || !root || !renderPrepared) return
      let cameraChanged = false
      if (focusAnimation) {
        const elapsed = performance.now() - focusAnimation.startedAt
        const progress = Math.min(elapsed / CELESTIAL_FOCUS_DURATION, 1)
        const eased = 1 - ((1 - progress) ** 3)
        camera.position.lerpVectors(focusAnimation.startPosition, focusAnimation.endPosition, eased)
        controls.target.lerpVectors(focusAnimation.startTarget, focusAnimation.endTarget, eased)
        camera.lookAt(controls.target)
        if (progress >= 1) {
          camera.position.copy(focusAnimation.endPosition)
          controls.target.copy(focusAnimation.endTarget)
          camera.lookAt(controls.target)
          transitionHandoff = { dampingWasEnabled: controls.enableDamping }
          focusAnimation = null
        }
      }
      if (transitionHandoff) {
        controls.enableDamping = false
        cameraChanged = controls.update()
        controls.enableDamping = transitionHandoff.dampingWasEnabled
        controls.enabled = !disabledRef.current
        transitionHandoff = null
      } else if (!focusAnimation) {
        cameraChanged = controls.update()
      }
      camera.updateMatrixWorld()
      fillRight.setFromMatrixColumn(camera.matrixWorld, 0)
      fillUp.setFromMatrixColumn(camera.matrixWorld, 1)
      fillLight.target.position.copy(controls.target)
      const fillDistance = 0.3 * camera.position.distanceTo(controls.target)
      fillLight.position.copy(camera.position).addScaledVector(fillRight, -fillDistance).addScaledVector(fillUp, fillDistance)
      updateCosmosBillboard?.(camera)
      markers?.update(camera)
      const hoverEvent = hoverPicking.take()
      if (!hoverPicking.dragging && !disabledRef.current && pointerInside && (hoverEvent || cameraChanged || focusAnimation)) {
        if (hoverEvent) updatePointer(hoverEvent)
        refreshHover(Boolean(hoverEvent || cameraChanged || focusAnimation))
      }
      try {
        renderer.render(scene, camera)
      } catch (error) {
        reportFailure(error)
        return
      }
      if (root && renderPrepared && !reportedReady) {
        reportedReady = true
        readiness.complete()
      }
      if (focusAnimation || transitionHandoff || markers?.isAnimating()) rendering.request()
    }

    const updatePointer = event => {
      const rect = canvas.getBoundingClientRect()
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
    }
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    const findCelestial = object => {
      let current = object
      while (current) {
        if (SELECTABLE_CELESTIAL_NAMES.has(current.name)) return current
        current = current.parent
      }
      return null
    }
    const rendering = createVisibleFrameLoop(render)
    const invalidate = () => rendering.request()
    controls.addEventListener('change', invalidate)
    const restoreFrame = () => { if (!document.hidden) rendering.request() }
    document.addEventListener('visibilitychange', restoreFrame)
    const contextLost = event => {
      event.preventDefault()
      if (readiness.pending) readiness.fail(new Error('WebGL context lost'))
      else reportFailure(new Error('WebGL context lost'))
    }
    const contextRestored = () => { if (!disposed && failed) setRetry(value => value + 1) }
    canvas.addEventListener('webglcontextlost', contextLost)
    canvas.addEventListener('webglcontextrestored', contextRestored)
    host.dataset.status = 'loading'
    const pickCelestial = event => {
      if (!root) return null
      updatePointer(event)
      raycaster.setFromCamera(pointer, camera)
      const hit = raycaster.intersectObjects(celestialTargets, false).find(intersection => !intersection.object.userData.continentMarker && findCelestial(intersection.object))
      return hit ? findCelestial(hit.object) : null
    }
    const animateCameraTo = (targetPosition, targetControlsTarget, viewSettings) => {
      rendering.request()
      if (transitionHandoff) {
        controls.enableDamping = originalDamping
        controls.enabled = !disabledRef.current
        transitionHandoff = null
      }
      // Replacing the single animation state cancels any transition still in progress.
      focusAnimation = {
        startedAt: performance.now(),
        startPosition: camera.position.clone(),
        endPosition: targetPosition.clone(),
        startTarget: controls.target.clone(),
        endTarget: targetControlsTarget.clone(),
      }
      controls.enabled = false
      controls.minDistance = viewSettings.minDistance
      controls.maxDistance = viewSettings.maxDistance
      camera.near = viewSettings.near
      camera.far = viewSettings.far
      camera.updateProjectionMatrix()
    }
    const focusObject = object => {
      const bounds = modelBounds(object)
      const sphere = bounds.getBoundingSphere(new THREE.Sphere())
      const focusRadius = Math.max(sphere.radius, 0.001)
      const verticalFov = THREE.MathUtils.degToRad(camera.fov)
      const framingAspect = Math.min(camera.aspect, 0.78)
      const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * framingAspect)
      const fitDistance = Math.max(
        focusRadius / Math.tan(verticalFov / 2),
        focusRadius / Math.tan(horizontalFov / 2),
      )
      const distance = fitDistance * 0.72
      const viewDirection = camera.position.clone().sub(controls.target).normalize()
      if (!Number.isFinite(viewDirection.lengthSq()) || viewDirection.lengthSq() === 0) viewDirection.set(1, 0, 0)
      const nextPosition = sphere.center.clone().addScaledVector(viewDirection, distance)
      focusedCelestial = object
      callbacks.current.onSelectionChange?.(object.name)
      animateCameraTo(nextPosition, sphere.center, {
        minDistance: Math.max(focusRadius * 0.55, 0.1),
        maxDistance: Math.max(focusRadius * 5, distance * 3),
        near: Math.max(0.01, focusRadius / 100),
        far: Math.max(1000, distance + focusRadius * 4),
      })
    }
    const resetView = () => {
      if (!initialView) return
      focusedCelestial = null
      callbacks.current.onSelectionChange?.(null)
      animateCameraTo(initialView.cameraPosition, initialView.target, initialView)
    }
    const refreshHover = (checkCelestial = false) => {
      raycaster.setFromCamera(pointer, camera)
      const marker = disabledRef.current ? null : markers?.pick(raycaster)
      markers?.hover(marker)
      if (disabledRef.current || marker) hoveredCelestial = null
      else if (checkCelestial) hoveredCelestial = root ? raycaster.intersectObjects(celestialTargets,false).find(hit => !hit.object.userData.continentMarker && findCelestial(hit.object)) : null
      canvas.style.cursor = marker || hoveredCelestial ? 'pointer' : ''
    }
    const handlePointerMove = event => {
      rendering.request()
      hoverPicking.move(event)
      pointerInside = true
      if (hoverPicking.dragging) {
        if (pointerDown) pointerDown.moved = true
        hoveredCelestial = null
        markers?.hover(null)
        canvas.style.cursor = ''
      }
    }
    const handlePointerLeave = () => {
      rendering.request()
      hoverPicking.clear()
      pointerInside = false
      hoveredCelestial = null
      markers?.hover(null)
      canvas.style.cursor = ''
    }
    const handlePointerCancel = () => { hoverPicking.cancel(); pointerDown = null; handlePointerLeave() }
    const handlePointerDown = event => {
      rendering.request()
      hoverPicking.down(event)
      if (event.pointerType === 'touch' && !event.isPrimary) { pointerDown = null; return }
      if (disabledRef.current) return
      pointerDown = { x: event.clientX, y: event.clientY, time: performance.now() }
    }
    const handlePointerUp = event => {
      rendering.request()
      const dragged = hoverPicking.up(event)
      if (event.pointerType === 'touch') handlePointerLeave()
      if (disabledRef.current || !pointerDown) { pointerDown = null; return }
      const moved = pointerDown.moved || dragged
      const distance = Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y)
      const duration = performance.now() - pointerDown.time
      pointerDown = null
      if (!moved && distance <= 6 && duration <= 500) {
        updatePointer(event)
        raycaster.setFromCamera(pointer, camera)
        const marker = markers?.pick(raycaster)
        if (marker) {
          focusedCelestial = root.getObjectByName('earth')
          callbacks.current.onContinentSelect?.(marker.userData.continentMarker.id)
          return
        }
        const selected = pickCelestial(event)
        if (selected) focusObject(selected)
        else if (focusedCelestial) resetView()
      }
    }
    const stopPixelRatio = observePixelRatio(resize)
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    resize()
    canvas.addEventListener('pointermove', handlePointerMove)
    canvas.addEventListener('pointerdown', handlePointerDown)
    canvas.addEventListener('pointerup', handlePointerUp)
    canvas.addEventListener('pointercancel', handlePointerCancel)
    canvas.addEventListener('pointerleave', handlePointerLeave)
    fetch(GLOBE_MODEL_URL, { signal: loadController.signal })
      .then(response => { if (!response.ok) throw new Error(`globe.glb HTTP ${response.status}`); return response.arrayBuffer() })
      .then(buffer => {
        if (disposed || !readiness.pending) throw new DOMException('Globe preparation cancelled', 'AbortError')
        return new GLTFLoader(manager).parseAsync(buffer, new URL('.', GLOBE_MODEL_URL).href)
      }).then(gltf => {
      if (disposed || !readiness.pending) {
        disposeObject(gltf.scene)
        return
      }
      try {
        root = gltf.scene
        modelResources = ownModelResources(root)
        root.traverse(object => { if (object.isMesh && findCelestial(object)) celestialTargets.push(object) })
        const globePreset = MODEL_MATERIAL_PRESETS['globe.glb']
        applyModelMaterialPreset(root, globePreset)
        const attachedMaterials = new Set()
        root.traverse(object => {
          if (!object.isMesh) return
          for (const material of [].concat(object.material)) {
            if (!material) continue
            if (material.map) {
              if (attachedMaterials.has(material)) continue
              attachedMaterials.add(material)
              const shaderDefaults = globePreset.shaderDefaults[`${object.name} / ${material.name}`]
              const attachment = attachFinalColorControls(material, shaderDefaults, { includeBuiltIn: true })
              if (attachment) finalColorAttachments.push(attachment)
            }
          }
        })
        if (import.meta.env.DEV) { setModelEditorViewport(root, { camera, scene, canvas, orbit: controls, render: () => renderer.render(scene, camera) }); setEditorModel(root) }
        const bounds = new THREE.Box3().setFromObject(root)
        const center = bounds.getCenter(new THREE.Vector3())
        const sphere = bounds.getBoundingSphere(new THREE.Sphere())
        const radius = sphere.radius
        const verticalFov = THREE.MathUtils.degToRad(camera.fov)
        // Preserve the established globe framing after expanding the canvas from
        // the old 48% column to the full page; this does not constrain rendering.
        const framingAspect = Math.min(camera.aspect, 0.78)
        const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * framingAspect)
        const verticalFitDistance = radius / Math.tan(verticalFov / 2)
        const horizontalFitDistance = radius / Math.tan(horizontalFov / 2)
        const fitDistance = Math.max(verticalFitDistance, horizontalFitDistance)
        const framingFactor = 0.60
        const distance = fitDistance * framingFactor
        controls.target.copy(center)
        camera.position.copy(center).add(new THREE.Vector3(1, 0, 0).multiplyScalar(distance))
        camera.lookAt(center)
        camera.near = Math.max(0.1, radius / 100)
        camera.far = Math.max(1000, distance + radius * 4)
        camera.updateProjectionMatrix()
        controls.minDistance = Math.max(radius * 0.55, 0.1)
        controls.maxDistance = radius * 5
        controls.update()
        initialView = {
          cameraPosition: camera.position.clone(),
          target: controls.target.clone(),
          minDistance: controls.minDistance,
          maxDistance: controls.maxDistance,
          near: camera.near,
          far: camera.far,
        }
        scene.add(root)
        // Initial framing is already captured; Marker bounds must never affect it.
        markers = callbacks.current.onContinentSelect ? createContinentMarkers(root) : null
        updateCosmosBillboard = createCosmosBillboard(root)
        renderer.compileAsync(scene, camera).then(async () => {
          if (!disposed && readiness.pending) await prepareModelTextures(renderer, root, loadController.signal)
          if (!disposed && !failed) { renderPrepared = true; rendering.request() }
        }).catch(error => readiness.pending ? readiness.fail(error) : reportFailure(error))
      } catch (error) {
        readiness.fail(error)
      }
    }).catch(error => { if (!disposed) readiness.fail(error) })
    rendering.request()
    return () => {
      disposed = true
      readiness.dispose()
      canvas.removeEventListener('webglcontextlost', contextLost)
      canvas.removeEventListener('webglcontextrestored', contextRestored)
      hoverPicking.cancel()
      controlsRef.current = null
      callbacks.current.onReady?.(null)
      rendering.dispose()
      stopPixelRatio()
      observer.disconnect()
      canvas.removeEventListener('pointermove', handlePointerMove)
      canvas.removeEventListener('pointerdown', handlePointerDown)
      canvas.removeEventListener('pointerup', handlePointerUp)
      canvas.removeEventListener('pointercancel', handlePointerCancel)
      canvas.removeEventListener('pointerleave', handlePointerLeave)
      document.removeEventListener('visibilitychange', restoreFrame)
      controls.removeEventListener('change', invalidate)
      controls.dispose()
      scene.remove(fillLight, fillLight.target)
      markers?.dispose()
      if (root) {
        scene.remove(root)
        finalColorAttachments.forEach(attachment => attachment.release())
        finalColorAttachments = []
        modelResources?.dispose(root)
      }
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    }
  }, [transparent,retry])

  return <>
    <div ref={hostRef} className="globe-viewer" aria-label="Interactive globe model" />
    <ResourceStatus status={resourceStatus} label="天體模型" showLoading={false} onRetry={()=>{ setResourceStatus('loading'); setRetry(v=>v+1) }} />
    {import.meta.env.DEV && editorModel && <ModelMaterialEditor pageId="globe-test" model={editorModel} modelName="globe.glb" batchDefaults={MODEL_MATERIAL_PRESETS['globe.glb'].batch} batchColorMode="finalColor" shaderDefaults={MODEL_MATERIAL_PRESETS['globe.glb'].shaderDefaults} />}
  </>
}

export default GlobeViewer
