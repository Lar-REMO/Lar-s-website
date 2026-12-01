import test from 'node:test'
import assert from 'node:assert/strict'
import { createHoverPicking } from './hoverPicking.js'

const event = (x, pointerType = 'mouse', pointerId = 1) => ({ clientX: x, clientY: 0, pointerType, pointerId })
test('hover samples coalesce to latest coordinates once per frame', () => {
  const h = createHoverPicking()
  for (let x = 0; x < 100; x++) h.move(event(x))
  assert.equal(h.take().clientX, 99)
  assert.equal(h.take(), null)
})
test('six pixel threshold preserves taps; dragging back cannot become a click', () => {
  const h = createHoverPicking()
  h.down(event(0)); h.move(event(6))
  assert.equal(h.dragging, false)
  assert.equal(h.up(event(6)), false)
  h.down(event(0)); h.move(event(7)); h.move(event(0))
  assert.equal(h.dragging, true)
  assert.equal(h.take(), null)
  assert.equal(h.up(event(0)), true)
  assert.equal(h.take().clientX, 0)
})
test('release uses fresh coordinates and touch release never schedules hover', () => {
  const h = createHoverPicking()
  h.down(event(0)); assert.equal(h.up(event(20)), true)
  assert.equal(h.take().clientX, 20)
  h.down(event(0, 'touch')); h.move(event(20, 'touch'))
  assert.equal(h.up(event(20, 'touch')), true)
  assert.equal(h.take(), null)
})
test('multitouch suppresses picking until all pointers release', () => {
  const h = createHoverPicking()
  h.down(event(0, 'touch', 1)); h.down(event(0, 'touch', 2))
  h.move(event(0, 'touch', 1)); assert.equal(h.take(), null)
  assert.equal(h.up(event(0, 'touch', 2)), true)
  assert.equal(h.dragging, true)
  assert.equal(h.up(event(0, 'touch', 1)), true)
  assert.equal(h.dragging, false)
})
test('leave and cancellation discard queued work; next gesture starts clean', () => {
  const h = createHoverPicking()
  h.move(event(1)); h.clear(); assert.equal(h.take(), null)
  h.down(event(0)); h.move(event(20)); h.cancel()
  assert.equal(h.dragging, false); assert.equal(h.take(), null)
  h.down(event(0)); assert.equal(h.up(event(0)), false)
})
