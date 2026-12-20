import test from 'node:test'
import assert from 'node:assert/strict'
import { observePixelRatio } from './observePixelRatio.js'

test('DPR changes rearm the query, deduplicate fallback events and stop on unmount', () => {
  const queries = []
  const view = Object.assign(new EventTarget(), {
    devicePixelRatio: 1, document: new EventTarget(),
    matchMedia(media) {
      const query = Object.assign(new EventTarget(), { media })
      queries.push(query)
      return query
    },
  })
  const ratios = []
  const stop = observePixelRatio(() => ratios.push(view.devicePixelRatio), view)
  view.devicePixelRatio = 2
  queries[0].dispatchEvent(new Event('change'))
  assert.equal(queries[1].media, '(resolution: 2dppx)')
  view.dispatchEvent(new Event('resize'))
  view.devicePixelRatio = 1.25
  queries[1].dispatchEvent(new Event('change'))
  view.devicePixelRatio = 1
  view.dispatchEvent(new Event('focus'))
  view.devicePixelRatio = 1.5
  view.document.dispatchEvent(new Event('pointerenter'))
  stop()
  view.devicePixelRatio = 2
  queries.at(-1).dispatchEvent(new Event('change'))
  view.dispatchEvent(new Event('focus'))
  view.document.dispatchEvent(new Event('pointerenter'))
  assert.deepEqual(ratios, [2, 1.25, 1, 1.5])
})
