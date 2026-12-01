// All geometry is in CSS layout pixels, never device pixels or the magnified
// visualViewport. A frame's origin must be explicit before mixing coordinates.
export function frameRect({ left = 0, top = 0, width = 0, height = 0 } = {}) {
  width = Math.max(0, width); height = Math.max(0, height)
  return { left, top, width, height, right: left + width, bottom: top + height,
    centerX: left + width / 2, centerY: top + height / 2 }
}

export function readViewport(view = globalThis.window) {
  const root = view?.document?.documentElement
  // clientWidth excludes a classic document scrollbar, just like fixed inset:0.
  // Document/scroll sizes must never be used as viewport dimensions.
  return frameRect({ width: root?.clientWidth || view?.innerWidth || 1,
    height: root?.clientHeight || view?.innerHeight || 1 })
}

export function readElementFrame(element, space = 'local') {
  if (!element) return frameRect()
  if (space === 'viewport') return frameRect(element.getBoundingClientRect())
  // Cameras/canvases use the untransformed container, not its screen-space box.
  return frameRect({ width: element.clientWidth, height: element.clientHeight })
}

// Insets are page policy: no global padding or global composition correction.
export function insetFrame(frame, insets = 0) {
  const p = typeof insets === 'number'
    ? { left: insets, right: insets, top: insets, bottom: insets } : insets
  return frameRect({ left: frame.left + (p.left || 0), top: frame.top + (p.top || 0),
    width: frame.width - (p.left || 0) - (p.right || 0),
    height: frame.height - (p.top || 0) - (p.bottom || 0) })
}

// Optional artboard containment, not a mandatory scale for other page modes.
// Offsets map the content's coordinate origin into the supplied frame.
export function containFrame(frame, content) {
  const scale = content.width > 0 && content.height > 0
    ? Math.min(frame.width / content.width, frame.height / content.height) : 0
  return { scale,
    offsetX: frame.centerX - ((content.x || 0) + content.width / 2) * scale,
    offsetY: frame.centerY - ((content.y || 0) + content.height / 2) * scale }
}

export function viewportOrigin(frame = readViewport()) {
  return { x: frame.centerX, y: frame.centerY, viewportWidth: frame.width, viewportHeight: frame.height }
}

export function projectViewportOrigin(origin, frame) {
  if (!origin) return { x: frame.centerX, y: frame.centerY }
  return { x: frame.left + origin.x / (origin.viewportWidth || frame.width) * frame.width,
    y: frame.top + origin.y / (origin.viewportHeight || frame.height) * frame.height }
}

export function createViewportStore(view = globalThis.window) {
  let snapshot = Object.freeze(readViewport(view)), frame = null, observer
  const listeners = new Set()
  const refresh = (notify = true) => {
    const next = readViewport(view)
    if (next.width === snapshot.width && next.height === snapshot.height) return
    snapshot = Object.freeze(next)
    if (notify) [...listeners].forEach(listener => listener())
  }
  const schedule = () => {
    if (frame !== null) return
    frame = view.requestAnimationFrame(() => { frame = null; refresh() })
  }
  return {
    getSnapshot() {
      if (!listeners.size) refresh(false) // Fresh measurements after an idle/unmounted interval.
      return snapshot
    },
    subscribe(listener) {
      if (!view) return () => {}
      const subscription = () => listener()
      listeners.add(subscription)
      if (listeners.size === 1) {
        view.addEventListener('resize', schedule)
        view.addEventListener('orientationchange', schedule)
        view.addEventListener('pageshow', schedule)
        view.visualViewport?.addEventListener('resize', schedule)
        if (view.ResizeObserver && view.document?.documentElement) {
          observer = new view.ResizeObserver(schedule)
          observer.observe(view.document.documentElement)
        }
      }
      refresh()
      return () => {
        listeners.delete(subscription)
        if (listeners.size) return
        view.removeEventListener('resize', schedule)
        view.removeEventListener('orientationchange', schedule)
        view.removeEventListener('pageshow', schedule)
        view.visualViewport?.removeEventListener('resize', schedule)
        observer?.disconnect(); observer = null
        if (frame !== null) view.cancelAnimationFrame(frame)
        frame = null
      }
    },
  }
}

const viewport = createViewportStore()
export const getViewportSnapshot = () => viewport.getSnapshot()
export const subscribeViewport = listener => viewport.subscribe(listener)
