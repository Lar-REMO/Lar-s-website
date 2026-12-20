import { observePixelRatio } from '../../lib/observePixelRatio.js'
import { forwardRef, useEffect, useRef } from 'react'
import { WORLD } from './fallingSand/config.js'
import { createRenderer } from './fallingSand/renderer.js'

const WorldCanvas = forwardRef(function WorldCanvas({ model, renderer, onReady, ...events }, forwardedRef) {
  const canvasRef = useRef(null)
  const readyCallback = useRef(onReady)
  readyCallback.current = onReady
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const render = createRenderer()
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const draw = () => {
      ctx.setTransform(canvas.width / WORLD.width, 0, 0, canvas.height / WORLD.height, 0, 0)
      render(ctx, model.current, reduced.matches)
    }
    let painted = false
    const resize = () => {
      // The entrance rotation inflates the screen-space bounding rectangle.
      const style = getComputedStyle(canvas), dpr = Math.min(2, devicePixelRatio || 1)
      const width = Math.max(1, Math.round(parseFloat(style.width) * dpr)), height = Math.max(1, Math.round(parseFloat(style.height) * dpr))
      if (painted && canvas.width === width && canvas.height === height) return
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
      painted = true
      draw()
    }
    renderer.current = draw
    const stopPixelRatio = observePixelRatio(resize)
    const observer = new ResizeObserver(resize); observer.observe(canvas)
    reduced.addEventListener('change', draw); resize()
    // Hand the existing portal transition a painted canvas, not an empty mount.
    const readyFrame = requestAnimationFrame(() => readyCallback.current?.())
    return () => { cancelAnimationFrame(readyFrame); stopPixelRatio(); observer.disconnect(); reduced.removeEventListener('change', draw); if (renderer.current === draw) renderer.current = null }
  }, [model, renderer])
  return <canvas className="wp-world-canvas" style={{ aspectRatio: WORLD.width / WORLD.height }} ref={element => { canvasRef.current = element; if (typeof forwardedRef === 'function') forwardedRef(element); else if (forwardedRef) forwardedRef.current = element }} tabIndex="0" role="application" aria-label="微型像素世界：按住滑鼠或空白鍵倒入選定藥水，放開立即停止，Escape 取消。" {...events} />
})
export default WorldCanvas
