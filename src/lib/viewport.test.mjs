import test from 'node:test'
import assert from 'node:assert/strict'
import { containFrame, createViewportStore, frameRect, insetFrame, projectViewportOrigin,
  readElementFrame, readViewport, viewportOrigin } from './viewport.js'

function fakeView() {
  const events = new Map(), visualEvents = new Map(), frames = new Map(), observers = []
  let id = 0
  const target = map => ({
    addEventListener(type, callback) { if (!map.has(type)) map.set(type, new Set()); map.get(type).add(callback) },
    removeEventListener(type, callback) { map.get(type)?.delete(callback) },
    emit(type) { map.get(type)?.forEach(callback => callback()) },
  })
  const view = {
    ...target(events), innerWidth: 1440, innerHeight: 900, devicePixelRatio: 2,
    document: { documentElement: { clientWidth: 1425, clientHeight: 900 }, body: { scrollWidth: 8000, scrollHeight: 16000 } },
    visualViewport: { ...target(visualEvents), width: 600, height: 400, scale: 2, offsetLeft: 300, offsetTop: 180 },
    requestAnimationFrame(callback) { frames.set(++id, callback); return id },
    cancelAnimationFrame(id) { frames.delete(id) },
    ResizeObserver: class {
      constructor(callback) { this.callback = callback; observers.push(this) }
      observe() { this.observing = true }
      disconnect() { this.observing = false }
    },
  }
  return { view, events, visualEvents, frames, observers,
    flush() { const batch = [...frames.values()]; frames.clear(); batch.forEach(callback => callback()) },
    resizeRoot() { observers.filter(o => o.observing).forEach(o => o.callback()) } }
}

test('viewport excludes document scrollbars and long content; input, DPR and visual zoom do not shift its center', () => {
  const { view } = fakeView()
  const frame = readViewport(view)
  assert.deepEqual([frame.width, frame.height, frame.centerX, frame.centerY], [1425, 900, 712.5, 450])
  view.devicePixelRatio = 3
  view.visualViewport.width = 320
  view.visualViewport.offsetLeft = 600
  view.matchMedia = () => ({ matches: true })
  assert.deepEqual(readViewport(view), frame)
  view.document.documentElement.clientWidth = 1440 // Fullscreen removes the document scrollbar.
  assert.equal(readViewport(view).centerX, 720)
  assert.equal(readViewport({ innerWidth: 1280, innerHeight: 720 }).width, 1280)
})

test('local container pixels and viewport-space bounds remain distinct, including transforms and borders', () => {
  const element = { clientWidth: 800, clientHeight: 500,
    getBoundingClientRect: () => ({ left: 120, top: 80, width: 1004, height: 629 }) }
  assert.deepEqual(readElementFrame(element), frameRect({ width: 800, height: 500 }))
  assert.deepEqual(readElementFrame(element, 'viewport'), frameRect({ left: 120, top: 80, width: 1004, height: 629 }))
  assert.deepEqual(readElementFrame(null), frameRect())
})

test('artboards preserve their published containment at desktop landscape ratios without cumulative offsets', () => {
  const content = { width: 1920, height: 1080 }
  for (const [width, height, x, y] of [[1440,900,0,45], [1280,720,0,0], [1920,800,248.8888888889,0], [1024,768,0,96]]) {
    const frame = frameRect({ width, height }), fit = containFrame(frame, content)
    assert.ok(Math.abs(fit.offsetX - x) < 1e-8)
    assert.ok(Math.abs(fit.offsetY - y) < 1e-8)
    assert.equal(fit.scale, Math.min(width / 1920, height / 1080))
    assert.deepEqual(containFrame(frame, content), fit)
  }
})

test('explicit safe margins and signed content origins center inside the selected area, not a global correction', () => {
  const frame = insetFrame(frameRect({ left: 40, top: 70, width: 1200, height: 700 }), 24)
  assert.deepEqual([frame.left, frame.top, frame.width, frame.height], [64,94,1152,652])
  const bounds = { x: -130, y: -50, width: 2050, height: 1150 }
  const fit = containFrame(frame, bounds)
  assert.equal(fit.offsetX + (bounds.x + bounds.width / 2) * fit.scale, frame.centerX)
  assert.equal(fit.offsetY + (bounds.y + bounds.height / 2) * fit.scale, frame.centerY)
  assert.deepEqual(insetFrame(frameRect({ width: 100, height: 80 }), { left: 20, right: 10 }).width, 70)
  assert.equal(insetFrame(frameRect({ width: 20, height: 20 }), 24).width, 0)
  assert.equal(containFrame(frameRect(), bounds).scale, 0)
  assert.equal(containFrame(frame, { width: 0, height: 0 }).scale, 0)
})

test('reveal origins retain viewport proportions after resize and use the shared center by default', () => {
  const frame = frameRect({ width: 1920, height: 800 })
  assert.deepEqual(viewportOrigin(frame), { x: 960, y: 400, viewportWidth: 1920, viewportHeight: 800 })
  assert.deepEqual(projectViewportOrigin(null, frame), { x: 960, y: 400 })
  assert.deepEqual(projectViewportOrigin({ x: 320, y: 180, viewportWidth: 1280, viewportHeight: 720 }, frame), { x: 480, y: 200 })
})

test('one shared observer coalesces resize sources, publishes stable snapshots and notices scrollbar changes', () => {
  const env = fakeView(), store = createViewportStore(env.view)
  let a = 0, b = 0
  const initial = store.getSnapshot()
  const offA = store.subscribe(() => a++), offB = store.subscribe(() => b++)
  assert.equal(env.observers.filter(o => o.observing).length, 1)
  assert.equal(env.events.get('resize').size, 1)
  assert.strictEqual(initial, store.getSnapshot())
  env.view.document.documentElement.clientWidth = 1440
  env.resizeRoot(); env.view.emit('resize'); env.view.visualViewport.emit('resize')
  assert.equal(env.frames.size, 1)
  env.flush()
  assert.deepEqual([a,b], [1,1])
  const next = store.getSnapshot()
  assert.notStrictEqual(next, initial)
  assert.equal(next.centerX, 720)
  assert.equal(Object.isFrozen(next), true)
  env.resizeRoot(); env.flush() // A long Home page reflows without changing viewport size.
  assert.deepEqual([a,b], [1,1])
  offA()
  assert.equal(env.events.get('resize').size, 1)
  offB()
  assert.equal(env.events.get('resize').size, 0)
  assert.equal(env.observers.filter(o => o.observing).length, 0)
})

test('unmount cancels queued work; StrictMode replay and page re-entry measure the current frame', () => {
  const env = fakeView(), store = createViewportStore(env.view)
  let calls = 0
  const off = store.subscribe(() => calls++)
  env.view.emit('resize')
  off()
  assert.equal(env.frames.size, 0)
  env.view.document.documentElement.clientWidth = 1024
  env.view.document.documentElement.clientHeight = 768
  assert.equal(store.getSnapshot().centerX, 512)
  const offAgain = store.subscribe(() => calls++)
  env.view.emit('pageshow'); env.flush()
  assert.equal(calls, 0)
  assert.equal(env.observers.filter(o => o.observing).length, 1)
  offAgain()
})
