import { PORTRAIT_GATE } from './portraitGate'

// Speculation is optional: never compete on a constrained connection or behind
// the rotation prompt. Actual navigation always loads its own prerequisites.
export function scheduleStagePreload(task, delay = 1500) {
  let cancelled = false, idle = 0
  const timer = setTimeout(() => {
    const connection = navigator.connection
    if (cancelled || document.hidden || matchMedia(PORTRAIT_GATE).matches || connection?.saveData || /(^|-)2g$|3g/.test(connection?.effectiveType || '')) return
    const run = deadline => {
      if (cancelled || document.hidden || matchMedia(PORTRAIT_GATE).matches) return
      if (deadline && deadline.timeRemaining() < 8) { idle = requestIdleCallback(run); return }
      Promise.resolve().then(task).catch(error => console.warn('[Stage preload]', error))
    }
    if ('requestIdleCallback' in window) idle = requestIdleCallback(run)
    else run()
  }, delay)
  return () => { cancelled = true; clearTimeout(timer); if (idle) cancelIdleCallback(idle) }
}
