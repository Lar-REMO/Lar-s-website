import { useLayoutEffect, useRef } from 'react'
import { createScrollPathMap } from './scrollPathMap'
import { getViewportSnapshot, subscribeViewport } from '../../lib/viewport'

export default function HomeGeometry() {
  const root = useRef(null), svg = useRef(null), line = useRef(null), lead = useRef(null)
  useLayoutEffect(() => {
    const host = root.current.parentElement
    const hero = host.querySelector('.edition-hero')
    const footer = host.parentElement.querySelector('.site-footer')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let frame=0,measureFrame=0,total=1,homeTop=0,pathWidth=1,mapHeight=()=>0,lastDrawn=-1
    const paint = () => {
      frame=0
      // Rasterize only the visible viewport. Path coordinates remain in Home's
      // document space, so its shape and scroll-to-length mapping do not change.
      const viewportTop=window.scrollY-homeTop
      const viewportHeight=getViewportSnapshot().height
      svg.current.style.transform=`translateY(${viewportTop}px)`
      svg.current.setAttribute('viewBox', `0 ${viewportTop} ${pathWidth} ${viewportHeight}`)
      const targetY=window.scrollY-homeTop+viewportHeight*.82
      const drawn=reduced.matches?total:mapHeight(targetY)
      if (drawn !== lastDrawn) {
        line.current.style.strokeDashoffset=String(total-drawn)
        root.current.dataset.drawMapped=(drawn/total).toFixed(4)
        lastDrawn=drawn
      }
      const tip=line.current.getPointAtLength(drawn)
      root.current.dataset.tipX=tip.x.toFixed(1)
      root.current.dataset.tipY=(tip.y+homeTop-window.scrollY).toFixed(1)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(paint) }
    const measure = () => {
      measureFrame=0
      const history = host.querySelector('#home-history')
      const characters = host.querySelector('#home-characters')
      const gallery = host.querySelector('#home-puzzle-gallery')
      const wishbox = host.querySelector('#wishbox')
      const author = host.querySelector('#home-author')
      const w = host.clientWidth, fullHeight = host.offsetHeight, hh = hero.offsetHeight
      pathWidth=w;lastDrawn=-1
      // Preserve every pre-existing Hero/Explore anchor. The added section
      // extends the path instead of stretching the old composition.
      const h = history?.offsetTop || characters?.offsetTop || fullHeight
      const canvasHeight = fullHeight + (footer?.offsetHeight || 0)
      root.current.style.height = `${canvasHeight}px`
      root.current.style.bottom = 'auto'
      // Trace coordinates measured in the 2048 × 1164 reference image.
      // One isotropic scale preserves the ellipse and bending radii; subtract
      // Home's document offset because the reference includes the header.
      const scale = w / 2048
      homeTop = host.getBoundingClientRect().top + window.scrollY
      const subtitle = hero.querySelector('#hero-title em').getBoundingClientRect()
      // Reference subtitle line center: y=610. The loop is anchored to this
      // content landmark, so a shorter viewport cannot leave it hanging lower.
      const loopShift = Math.min(0, (subtitle.top + subtitle.height / 2 + window.scrollY) - 610 * scale)
      const point = (x, y, shift = 0) => `${x * scale} ${y * scale - homeTop + loopShift * shift}`
      const upper = `M ${point(-20, 88)}
        C ${point(170, -74)}, ${point(390, -100)}, ${point(550, 94)}
        C ${point(680, 251.625)}, ${point(721, 444, 1)}, ${point(697, 575, 1)}
        C ${point(684.1755725, 645, 1)}, ${point(610, 755, 1)}, ${point(542, 741, 1)}
        C ${point(491, 730.5, 1)}, ${point(469, 690, 1)}, ${point(503, 647, 1)}
        C ${point(537, 604, 1)}, ${point(607, 605, 1)}, ${point(660, 657, 1)}
        C ${point(735, 730.5849056604, 1)}, ${point(780, 938, .5)}, ${point(680, 1164)}`
      const endX = 680 * scale, endY = 1164 * scale - homeTop
      // Keep the pre-loop-adjustment lower anchors, including the original
      // .23w / h-.045hh endpoint. Only its entry handle matches the raised
      // loop tangent. Append a tangent continuation beyond the document edge.
      const lower = ` C ${endX - 50 * scale} ${endY + 113 * scale - loopShift * .25}, ${.26*w} ${hh+.52*(h-hh)}, ${.18*w} ${hh+.58*(h-hh)} C ${.10*w} ${hh+.64*(h-hh)}, ${.022*w} ${hh+.60*(h-hh)}, ${.022*w} ${hh+.76*(h-hh)} C ${.022*w} ${hh+.92*(h-hh)}, ${.11*w} ${h-.02*hh}, ${.23*w} ${h-.045*hh}`
      const characterEnd = gallery?.offsetTop || wishbox?.offsetTop || fullHeight
      const wishStart = wishbox?.offsetTop || fullHeight
      const cs = characters?.offsetTop || h
      const ch = characterEnd - cs
      const historyHeight = cs - h
      // A broad central loop, drawn behind the heading and panorama. Match
      // the incoming/outgoing tangents without routing around content edges.
      const historyBridge = history
        ? ` C ${.43*w} ${h-.09*hh}, ${.79*w} ${h+.05*historyHeight}, ${.79*w} ${h+.28*historyHeight}
            C ${.79*w} ${h+.60*historyHeight}, ${.25*w} ${h+.72*historyHeight}, ${.25*w} ${h+.40*historyHeight}
            C ${.25*w} ${h+.16*historyHeight}, ${.64*w} ${h+.16*historyHeight}, ${.64*w} ${h+.45*historyHeight}
            C ${.64*w} ${h+.80*historyHeight}, ${.17*w} ${cs-.0325*hh}, ${.23*w} ${cs-.045*hh}` : ''
      // A single continuous stroke loops behind the portrait collection, then
      // passes into the footer. It uses the same scroll-driven drawing loop.
      const continuation = characters
        ? ` C ${.29*w} ${cs-.0575*hh}, ${.39*w} ${cs+.02*ch}, ${.43*w} ${cs+.18*ch}
            C ${.52*w} ${cs+.54*ch}, ${.25*w} ${cs+.88*ch}, ${.07*w} ${cs+.65*ch}
            C ${-.025*w} ${cs+.48*ch}, ${.025*w} ${cs+.23*ch}, ${.12*w} ${cs+.25*ch}
            C ${.25*w} ${cs+.28*ch}, ${.10*w} ${cs+.90*ch}, ${.28*w} ${cs+.96*ch}`
        : ` C ${.29*w} ${cs-.0575*hh}, ${.36*w} ${canvasHeight+.02*hh}, ${.36*w} ${canvasHeight+.20*hh}`
      const wishEnd = author?.offsetTop || fullHeight
      const wh = wishEnd - wishStart
      // One generous tilted loop crosses the centre of the collection,
      // passing beneath the frame. Keep the original Wishbox entry tangent.
      const gh = gallery?.offsetHeight || 0
      const galleryBridge = gallery
        ? ` C ${.46*w} ${characterEnd+.02*ch}, ${.80*w} ${characterEnd+.05*gh}, ${.80*w} ${characterEnd+.28*gh}
            C ${.80*w} ${characterEnd+.56*gh}, ${.38*w} ${characterEnd+.70*gh}, ${.27*w} ${characterEnd+.46*gh}
            C ${.16*w} ${characterEnd+.22*gh}, ${.46*w} ${characterEnd+.10*gh}, ${.53*w} ${characterEnd+.34*gh}
            C ${.60*w} ${characterEnd+.58*gh}, ${.025*w} ${wishStart-.20*gh}, ${.025*w} ${wishStart}` : ''
      const terminal = author?.querySelector('.ha-thread-end')?.getBoundingClientRect()
      const terminalX = terminal ? terminal.left + terminal.width / 2 : .36*w
      const terminalY = terminal ? terminal.top + terminal.height / 2 + window.scrollY - homeTop : canvasHeight+.20*hh
      const authorTail = author && terminal
        ? ` C ${.34*w} ${wishEnd+.11*author.offsetHeight}, ${terminalX-72} ${terminalY-60}, ${terminalX} ${terminalY}`
        : ` C ${.34*w} ${canvasHeight+.04*hh}, ${.36*w} ${canvasHeight+.12*hh}, ${.36*w} ${canvasHeight+.20*hh}`
      // Keep the portrait loop's original anchors. Beyond it, the same stroke
      // takes a quiet detour left of the letter. End at the author's small seal,
      // leaving future credits/footer content independent of this path's anchors.
      const ending = wishbox
        ? ` C ${gallery ? .025*w : .37*w} ${wishStart+(gallery ? .12 : .01)*wh}, ${.43*w} ${wishStart+.04*wh}, ${.30*w} ${wishStart+.18*wh}
            C ${.18*w} ${wishStart+.33*wh}, ${.12*w} ${wishStart+.50*wh}, ${.15*w} ${wishStart+.73*wh}
            C ${.17*w} ${wishStart+.91*wh}, ${.28*w} ${wishEnd-.03*wh}, ${.31*w} ${wishEnd+.02*hh}
            ${authorTail}`
        : characters ? ` C ${.37*w} ${cs+.99*ch}, ${.43*w} ${canvasHeight+.02*hh}, ${.43*w} ${canvasHeight+.20*hh}` : ''
      svg.current.setAttribute('viewBox', `0 0 ${w} ${canvasHeight}`)
      lead.current.setAttribute('d', upper)
      line.current.setAttribute('d', upper + lower + historyBridge + continuation + galleryBridge + ending)
      total = line.current.getTotalLength()
      // Rebuild from the actual responsive path, including all current sections.
      const samples=Array.from({length:769},(_,index)=>{
        const length=total*index/768
        return {length,y:line.current.getPointAtLength(length).y}
      })
      mapHeight=createScrollPathMap(samples)
      line.current.style.strokeDasharray=`${total} ${total}`
      cancelAnimationFrame(frame)
      paint()
    }
    const scheduleMeasure = () => { if (!measureFrame) measureFrame=requestAnimationFrame(measure) }
    const observer = new ResizeObserver(scheduleMeasure)
    observer.observe(host); observer.observe(hero)
    if (footer) observer.observe(footer)
    window.addEventListener('scroll', schedule, { passive: true })
    const unsubscribeViewport=subscribeViewport(scheduleMeasure)
    reduced.addEventListener('change', schedule)
    measure()
    return () => {
      observer.disconnect(); cancelAnimationFrame(frame); cancelAnimationFrame(measureFrame)
      window.removeEventListener('scroll', schedule); unsubscribeViewport()
      reduced.removeEventListener('change', schedule)
    }
  }, [])
  return <div className="home-geometry" ref={root} aria-hidden="true" data-dev-text-dynamic>
    <svg className="home-geometry-curve" ref={svg} preserveAspectRatio="xMinYMin meet">
      <path ref={lead} fill="none" stroke="none" />
      <path ref={line} fill="none" stroke="#55b6cb" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </div>
}
