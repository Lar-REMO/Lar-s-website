const CUSTOM_GESTURES='canvas, .maplibregl-map, .history-viewport, .ball-cover-window, .nt-viewport, .cw-viewport, .pg-long-viewer-viewport, .wp-potions > button'
const TAP_SURFACES='.field-comic-frame, .comic-intro, .t-comic-page'

export function nativeScrollSurface(target,doc,style) {
  if(!target?.closest || target.closest(CUSTOM_GESTURES))return null
  for(let node=target;node;node=node.parentElement) {
    const computed=style(node)
    if((/auto|scroll/.test(computed.overflowY) && node.scrollHeight>node.clientHeight+1) ||
       (/auto|scroll/.test(computed.overflowX) && node.scrollWidth>node.clientWidth+1))return node
  }
  if(doc.scrollingElement?.scrollHeight>doc.scrollingElement?.clientHeight+1)return doc.scrollingElement
  return target.closest(TAP_SURFACES)
}

// Do not prevent a single pointer/touch/scroll event or take pointer capture.
// Only suppress the synthetic click after a real pan, including iOS cancellation.
export function installNativeTouchScroll(doc,{style=getComputedStyle,now=()=>performance.now()}={}) {
  let gesture=null
  const down=event=>{
    gesture=null
    if(event.pointerType!=='touch'||!event.isPrimary)return
    const surface=nativeScrollSurface(event.target,doc,style)
    if(surface)gesture={surface,id:event.pointerId,x:event.clientX,y:event.clientY,moved:false,until:Infinity}
  }
  const move=event=>{
    if(gesture?.id===event.pointerId && Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)>8)gesture.moved=true
  }
  const end=event=>{
    if(gesture?.id!==event.pointerId)return
    move(event)
    if(event.type==='pointercancel')gesture.moved=true
    gesture.until=now()+600
  }
  const scroll=event=>{
    if(gesture&&(event.target===gesture.surface || (event.target===doc&&gesture.surface===doc.scrollingElement))) {
      gesture.moved=true
      if(gesture.until!==Infinity)gesture.until=now()+600
    }
  }
  const click=event=>{
    if(event.detail!==0&&gesture?.moved&&now()<gesture.until&&gesture.surface.contains(event.target)) {
      event.preventDefault();event.stopPropagation()
    }
  }
  const blur=()=>{gesture=null}
  for(const [name,handler] of [['pointerdown',down],['pointermove',move],['pointerup',end],['pointercancel',end],['scroll',scroll]])doc.addEventListener(name,handler,{capture:true,passive:true})
  doc.addEventListener('click',click,{capture:true})
  doc.defaultView?.addEventListener('blur',blur)
  return ()=>{
    for(const [name,handler] of [['pointerdown',down],['pointermove',move],['pointerup',end],['pointercancel',end],['scroll',scroll],['click',click]])doc.removeEventListener(name,handler,{capture:true})
    doc.defaultView?.removeEventListener('blur',blur);gesture=null
  }
}
