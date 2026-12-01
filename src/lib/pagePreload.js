// Speculative requests and React.lazy share one in-flight import. A failed
// speculation can retry on the real navigation instead of poisoning its cache.
export function createPageLoader(importPage) {
  let pending
  return () => {
    if (!pending) pending = Promise.resolve().then(importPage).catch(error => { pending = undefined; throw error })
    return pending
  }
}

export function installPageIntentPreload(document, preload) {
  const intent = event => {
    if (event.pointerType === 'touch') return
    const link = event.target?.closest?.('[data-preload-screen], [data-preload-tool]')
    if (!link || link.disabled || link.closest('[inert]')) return
    preload(link.dataset.preloadScreen, link.dataset.preloadTool)
  }
  document.addEventListener('pointerover', intent, { passive: true })
  document.addEventListener('focusin', intent)
  return () => {
    document.removeEventListener('pointerover', intent)
    document.removeEventListener('focusin', intent)
  }
}
