// Warm one upcoming cue using the bounded display cache. Never reload the
// mounted pair: a third large body can evict it without affecting its display.
function idle(callback) {
  if (globalThis.requestIdleCallback) {
    const id = requestIdleCallback(callback, { timeout: 500 })
    return () => cancelIdleCallback(id)
  }
  const id = setTimeout(callback, 0)
  return () => clearTimeout(id)
}
export function prefetchPortrait(current, next, load, schedule = idle) {
  let cancelled = false, finish
  const finished = new Promise(resolve => { finish = resolve })
  const retained = new Set([current.bodyUrl, current.faceUrl])
  const cancelSchedule = schedule(() => {
    if (cancelled) return
    Promise.resolve().then(() => Promise.all(
      [next.bodyUrl, next.faceUrl].filter(url => !retained.has(url)).map(load),
    )).catch(() => {}).finally(finish)
  })
  return { finished, cancel() { cancelled = true; cancelSchedule(); finish() } }
}
