// Moving between displays can change resolution without a CSS resize.
export function observePixelRatio(update, view = window) {
  let ratio = view.devicePixelRatio
  const current = () => view.matchMedia(`(resolution: ${ratio}dppx)`)
  let query = current()
  function check() {
    if (ratio === view.devicePixelRatio) return
    ratio = view.devicePixelRatio
    query.removeEventListener('change', check)
    query = current()
    query.addEventListener('change', check)
    update()
  }
  query.addEventListener('change', check)
  // Some browsers miss the event while the window is inactive.
  view.addEventListener('focus', check)
  view.document.addEventListener('pointerenter', check)
  view.addEventListener('resize', check)
  return () => {
    query.removeEventListener('change', check)
    view.removeEventListener('focus', check)
    view.document.removeEventListener('pointerenter', check)
    view.removeEventListener('resize', check)
  }
}
