export const REFERENCE = { width:1440, height:900 }
export const COMPACT = '(orientation:landscape) and (max-width:1440px) and (pointer:coarse)'
export function desktopRatio(view = globalThis.window) {
  // Match the existing CSS 100vw UI unit; this is not a placement/center frame.
  return view?.matchMedia?.(COMPACT).matches ? view.innerWidth/REFERENCE.width : 1
}
