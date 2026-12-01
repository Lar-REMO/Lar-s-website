import useViewport from '../lib/useViewport'
import { projectViewportOrigin } from '../lib/viewport'
import { createPortal } from 'react-dom'
import { motion, useReducedMotion } from 'framer-motion'
import './CircularReveal.css'

const REVEAL_DURATION_SECONDS = 0.95
const REVEAL_EASING = [0.22, 1, 0.36, 1]

function CircularReveal({ origin, isRevealing, ready = true, onRevealComplete, children }) {
  const reduced=useReducedMotion()
  const viewport = useViewport()
  const { x: originX, y: originY } = projectViewportOrigin(origin, viewport)
  const coverRadius = Math.max(
    Math.hypot(originX, originY),
    Math.hypot(viewport.width - originX, originY),
    Math.hypot(originX, viewport.height - originY),
    Math.hypot(viewport.width - originX, viewport.height - originY),
  ) + 2
  const closedClip = `circle(0px at ${originX}px ${originY}px)`
  const openClip = `circle(${coverRadius}px at ${originX}px ${originY}px)`

  return createPortal(
    <motion.div
      className="circular-reveal"
      inert={isRevealing || undefined}
      data-reveal-phase={isRevealing ? (ready ? 'revealing' : 'preparing') : 'idle'}
      initial={isRevealing ? { clipPath: closedClip } : false}
      variants={{ closed: { clipPath: closedClip }, open: { clipPath: openClip } }}
      animate={ready ? 'open' : 'closed'}
      transition={{
        duration: isRevealing && !reduced ? REVEAL_DURATION_SECONDS : 0,
        ease: REVEAL_EASING,
      }}
      // Preparing the destination also completes a (closed) animation. Only
      // the shared opening animation may commit the destination screen.
      onAnimationComplete={definition => {
        if (definition === 'open' && isRevealing && ready) onRevealComplete?.()
      }}
    >
      {children}
    </motion.div>,
    document.body,
  )
}

export default CircularReveal
