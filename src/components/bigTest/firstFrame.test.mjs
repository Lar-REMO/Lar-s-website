import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { createHoverPicking } from '../../lib/hoverPicking.js'

// Exercise the production render callback without WebGL, including its async
// preparation boundary. Geometry/framing stays in Three.js unchanged.
const source = readFileSync(new URL('../MainScene.jsx', import.meta.url), 'utf8')
const renderSource = source.slice(source.indexOf('    const render = now => {'), source.indexOf('    const rendering = createVisibleFrameLoop'))
function mount(width, height) {
  const events = []
  const context = {
    disposed: false, failed: false, readyToPresent: false,
    host: { clientWidth: width, clientHeight: height },
    resize: () => { context.hostHasSize = Boolean(context.host.clientWidth && context.host.clientHeight); events.push('measure') },
    hostHasSize: false,
    rendering: { request: () => events.push('schedule') },
    TOOL_REACTION: { damping: 1 },
    requestAnimationFrame: () => { events.push('schedule'); return 1 },
    frame: 0, previousTime: 0, elapsed: 0, toolReactions: [],
    miniCosmos: null, focusAnimation: null, transitionHandoff: null,
    controls: { update: () => events.push('controls'), target: { clone: () => 'current target' } },
    camera: { position: { clone: () => 'current camera' } }, scene: {},
    updateCosmosBillboard: () => events.push('billboard'),
    hoverPicking: createHoverPicking(),
    refreshPointerHover: () => events.push('pick'),
    initialView: { near: 1, far: 1000 },
    renderer: { render: () => events.push('draw') },
    readiness: { pending: true, complete() { this.pending = false; events.push('present') }, fail(error) { throw error } },
    reportFailure: error => { throw error },
  }
  vm.createContext(context)
  vm.runInContext(`${renderSource.replaceAll('import.meta.env.DEV', 'false')}\nglobalThis.renderFrame = render`, context)
  return { context, events, frame: (time=100) => context.renderFrame(time) }
}

test('production frame coalesces hover and skips picking throughout a drag', () => {
  const { context, events, frame } = mount(1440, 900)
  context.readyToPresent = true
  const pointer = x => ({ pointerId: 1, pointerType: 'mouse', clientX: x, clientY: 0 })
  context.hoverPicking.move(pointer(1)); context.hoverPicking.move(pointer(2))
  frame()
  assert.equal(events.filter(x => x === 'pick').length, 1)
  context.hoverPicking.down(pointer(2)); context.hoverPicking.move(pointer(20))
  events.length = 0
  frame(); frame()
  assert.ok(!events.includes('pick'))
  context.hoverPicking.up(pointer(20))
  frame()
  assert.equal(events.filter(x => x === 'pick').length, 1)
})

for (const [width, height] of [[1920, 1080], [1440, 900], [2560, 1080], [1024, 768]]) {
  test(`first frame waits for preparation and current viewport: ${width}x${height}`, () => {
    // A fresh mount also represents refresh, page re-entry, and model retry.
    for (let entry = 0; entry < 3; entry++) {
      const { context, events, frame } = mount(width, height)
      frame()
      frame()
      assert.deepEqual(events, ['measure', 'measure'])
      context.readyToPresent = true
      events.length = 0
      frame()
      assert.deepEqual(events, ['measure', 'controls', 'billboard', 'draw', 'present'])
      assert.equal(context.initialView.cameraPosition, 'current camera')
      assert.equal(context.initialView.target, 'current target')
      events.length = 0
      frame()
      assert.ok(!events.includes('present'), 'only the first complete frame releases presentation')
    }
  })
}

test('zero-size host cannot present, and a resize before first draw is measured', () => {
  const { context, events, frame } = mount(0, 0)
  context.readyToPresent = true
  frame()
  assert.deepEqual(events, ['measure'])
  context.host.clientWidth = 1920
  context.host.clientHeight = 1080
  events.length = 0
  frame()
  assert.deepEqual(events, ['measure', 'controls', 'billboard', 'draw', 'present'])
})

test('a failed draw never releases the first-frame gate', () => {
  const { context, events, frame } = mount(1920, 1080)
  context.readyToPresent = true
  context.renderer.render = () => { throw new Error('GPU failure') }
  context.readiness.fail = () => events.push('failure')
  frame()
  assert.ok(events.includes('failure'))
  assert.ok(!events.includes('present'))
})

test('steady-state frames do not read host layout again after first presentation', () => {
  const { context, events, frame } = mount(1440, 900)
  context.readyToPresent = true
  frame()
  for (const key of ['clientWidth','clientHeight']) {
    Object.defineProperty(context.host,key,{get(){ throw new Error('Unexpected steady-state layout read') }})
  }
  events.length = 0
  frame()
  assert.ok(events.includes('draw'))
  assert.ok(!events.includes('measure'))
})


test('idle waits for invalidation; hover reactions keep rendering until fully settled', () => {
  const {context,events,frame}=mount(1440,900)
  context.readyToPresent=true
  context.reducedMotion=false;context.pointerIsDown=false;context.focusedInteractionId=null;context.hoveredInteractionId=null
  context.TOOL_REACTION.tiltRadians=.1
  const root={position:{y:0},rotation:{z:0}}
  const reaction={id:'clock',amount:.5,root,y:2,z:.2,lift:1}
  context.toolReactions=[reaction]
  frame(100)
  assert.ok(events.includes('schedule'),'a moving tool must not freeze')
  for(let i=1;i<750;i++) {events.length=0;frame(100+i*16.67)}
  assert.equal(reaction.amount,0)
  assert.equal(root.position.y,2);assert.equal(root.rotation.z,.2)
  assert.ok(!events.includes('schedule'),'settled tools must not consume idle frames')
  context.hoveredInteractionId='clock';events.length=0;frame(13000);frame(13016)
  assert.ok(events.includes('schedule'),'hover animation resumes from idle')
})
