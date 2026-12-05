// Suppress activation rings only on conversation/reading advance surfaces.
// Tab navigation and every unrelated control retain their normal focus styles.
const ADVANCE_TARGETS = [
  '.comic-intro', '.field-comic-page', '.b-comic-page', '.t-comic-page',
  '.rx-conversation-log', '.rx-continue-hint',
  '.ball-character-dialogue', '.tt-dialogue-bubble',
  '.gt-story-dialog footer button',
].join(',')

export function installDialogueAdvanceFocus(view = window) {
  let marked = null
  const clear = () => {
    marked?.removeAttribute('data-dialogue-advance-focus')
    marked = null
  }
  const keydown = event => {
    if (event.key === 'Tab') { clear(); return }
    if ((event.key !== 'Enter' && event.key !== ' ') || event.ctrlKey || event.metaKey || event.altKey) return
    if (!event.target?.matches?.(ADVANCE_TARGETS)) return
    clear()
    marked = event.target
    marked.setAttribute('data-dialogue-advance-focus', '')
  }
  const focusout = event => { if (event.target === marked) clear() }
  view.addEventListener('keydown', keydown, true)
  view.addEventListener('focusout', focusout, true)
  return () => {
    clear()
    view.removeEventListener('keydown', keydown, true)
    view.removeEventListener('focusout', focusout, true)
  }
}
