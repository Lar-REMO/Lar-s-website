import { useEffect, useRef } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import markdown from '../../../content/ball/earth-recommendations-info.md?raw'
import { renderMarkdownBlock } from '../research/ArticleContent'

const [, title = '', body = ''] = markdown.trim().match(/^#\s+([^\n]+)\n?([\s\S]*)$/) || []
const ease = [.22, .75, .25, 1]

export default function EarthRecommendationInfo({ open, onClose }) {
  const dialog = useRef(null)
  const latestOpen = useRef(open)
  latestOpen.current = open
  const reduced = useReducedMotion()
  useEffect(() => {
    if (open && !dialog.current.open) dialog.current.showModal()
  }, [open])
  function finishClose() {
    // A reopened window must not be closed by an older exit completion.
    if (!latestOpen.current) dialog.current?.close()
  }
  return <dialog ref={dialog} className="ball-recommendation-info" aria-labelledby="ball-recommendation-info-title" onCancel={event => { event.preventDefault(); onClose() }}>
    <AnimatePresence onExitComplete={finishClose}>
      {open && <motion.div key="info" className="ball-info-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .3, ease }} onClick={event => { if (event.target === event.currentTarget) onClose() }}>
        <motion.section className="ball-info-panel" initial={reduced ? false : { opacity: 0, y: 12, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: .985 }} transition={{ duration: reduced ? 0 : .3, ease }}>
          <header className="ball-info-heading">
            <h2 id="ball-recommendation-info-title">{title}</h2>
            <button type="button" className="ball-info-close" autoFocus onClick={onClose}>關閉 ×</button>
          </header>
          <div className="ball-info-body" tabIndex={0}>{renderMarkdownBlock(body, 'earth-info')}</div>
        </motion.section>
      </motion.div>}
    </AnimatePresence>
  </dialog>
}
