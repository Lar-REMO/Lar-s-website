import React, { forwardRef, useLayoutEffect, useImperativeHandle, useRef } from 'react'
import { HISTORY as C } from './config'
import { avoidTitle, squareLayout, squarePose } from './squareLayout'
import { PORTRAIT_GATE } from '../../lib/portraitGate'
import './historySquares.css'

const sources = Object.values(import.meta.glob('../../../Art/IntroScreen/square/*.PNG', { eager: true, query: '?url', import: 'default' }))
const defaultParticles = squareLayout(C.squares, C.width, C.height, sources.length)
export default forwardRef(function HistorySquares({ particles = defaultParticles }, ref) {
  const nodes = useRef([]), engine = useRef(null), lastGeometry = useRef(null)
  useImperativeHandle(ref, () => ({ update: geometry => { lastGeometry.current = geometry; engine.current?.update(geometry) } }), [])
  // Synchronous cleanup prevents a last RAF painting detached image refs.
  useLayoutEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)'), portrait = matchMedia(PORTRAIT_GATE)
    let geometry = lastGeometry.current, frame = 0, previous = 0, elapsed = 0, disposed = false
    const baseline = C.squares.referenceViewportHeight / C.height
    // Reserve the original title area, controls and subtitle; no square over text.
    const exclusion = { x:C.title.x, y:C.title.y, width:C.title.width, height:C.title.fontSize*2.4+C.entryHint.gap+C.entryHint.fontSize }
    function paint() {
      if (!geometry) return
      const g = geometry
      particles.forEach((p, i) => {
        const node = nodes.current[i]
        if (!node) return
        const pose = reduced.matches ? { x:p.x,y:p.y,angle:p.angle,opacity:p.opacity } : squarePose(p,elapsed,baseline)
        const radius = p.size*.72/baseline
        const safe = avoidTitle(pose.x,pose.y,radius,exclusion)
        const x = safe.x*g.scale, y = safe.y*g.scale, size = p.size/baseline*g.scale*(g.sizeMultiplier ?? 1)
        const selected = !reduced.matches || i % Math.ceil(particles.length/C.squares.reducedCount) === 0
        const visible = selected && x+size >= g.cameraPx-C.squares.overscan && x-size <= g.cameraPx+g.viewportWidth+C.squares.overscan
        const status = visible ? 'true' : 'false'
        if(node.dataset.visible !== status) { node.dataset.visible=status; node.style.visibility=visible?'visible':'hidden' }
        if(!visible) return
        node.style.width = `${size}px`; node.style.height = `${size}px`
        node.style.opacity = String(pose.opacity)
        node.style.transform = `translate3d(${x-size/2}px,${y-size/2}px,0) rotate(${pose.angle}deg)`
      })
    }
    function tick(now) {
      frame=0
      if(disposed||document.hidden||portrait.matches||reduced.matches||!geometry) return
      const dt=previous?Math.min(now-previous,32):0
      previous=now; elapsed+=dt*(geometry.speedMultiplier ?? 1); paint(); start()
    }
    function start() { if(!disposed&&!frame&&!document.hidden&&!portrait.matches&&!reduced.matches&&geometry) frame=requestAnimationFrame(tick) }
    function visibility() { previous=0; if(document.hidden||portrait.matches){cancelAnimationFrame(frame);frame=0}else start() }
    function preference() { cancelAnimationFrame(frame);frame=0;previous=0;paint();start() }
    engine.current = { update(next) {
      if (!next) {
        geometry = null
        cancelAnimationFrame(frame)
        frame = previous = 0
        return
      }
      const resize = geometry?.scale !== next.scale
      geometry = next
      // The panorama already has a continuous particle tick. Other callers
      // retain synchronous painting, as do resize and reduced-motion updates.
      if (!next.deferToTick || resize || reduced.matches || !frame) paint()
      start()
    } }
    paint(); start()
    portrait.addEventListener('change',visibility)
    document.addEventListener('visibilitychange',visibility)
    reduced.addEventListener('change',preference)
    return()=>{disposed=true;cancelAnimationFrame(frame);engine.current=null;portrait.removeEventListener('change',visibility);document.removeEventListener('visibilitychange',visibility);reduced.removeEventListener('change',preference)}
  },[particles])
  return <div className="history-floating-squares" aria-hidden="true" style={{opacity:C.squares.opacity}}>
    {particles.map(p=><img key={p.id} ref={node=>{nodes.current[p.id]=node}} data-square={p.id} src={sources[p.src]} alt="" decoding="async" fetchPriority="low" draggable="false"/>)}
  </div>
})
