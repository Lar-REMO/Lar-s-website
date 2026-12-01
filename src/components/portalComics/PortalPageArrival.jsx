import { useEffect, useLayoutEffect } from 'react'
import './PortalPageArrival.css'

// Commit only after the lazy destination resolves. Match Main's existing arrival stage.
export function PortalPageArrival({ children, onReady, onMounted, animate }) {
  useLayoutEffect(() => { onMounted?.() }, [onMounted])
  useEffect(() => {
    if (!animate || !window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const frame = requestAnimationFrame(() => onReady?.())
    return () => cancelAnimationFrame(frame)
  }, [animate, onReady])
  return <div className={animate ? "portal-page-arrival" : undefined} onAnimationEnd={event => {
    if (event.target === event.currentTarget && event.animationName === 'home-page-arrive') onReady()
  }}>{children}</div>
}

// Loading boundary without an extra DOM element around the original entry pages.
export function PageCommit({ children, onMounted }) {
  useLayoutEffect(() => { onMounted?.() }, [onMounted])
  return children
}
