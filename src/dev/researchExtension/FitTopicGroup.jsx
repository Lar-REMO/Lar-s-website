import {useLayoutEffect,useRef} from 'react'
// Pack the complete topic group inside the fixed study surface. The production
// camera still owns viewport fitting and all category transitions.
export default function FitTopicGroup({children}){
 const frame=useRef(null),grid=useRef(null)
 useLayoutEffect(()=>{
  const container=frame.current,content=grid.current
  const fit=()=>{
   const cards=[...content.children],width=container.clientWidth-80,height=container.clientHeight-40
   if(!cards.length||width<=0||height<=0)return
   const heights=cards.map(e=>Math.max(190,e.offsetHeight)),gapX=48,gapY=36
   let best=null
   for(let columns=1;columns<=Math.min(4,cards.length);columns++){
    let totalHeight=0
    for(let i=0;i<cards.length;i+=columns)totalHeight+=Math.max(...heights.slice(i,i+columns))+(i?gapY:0)
    const totalWidth=columns*370+(columns-1)*gapX
    const scale=Math.min(1,width/totalWidth,height/totalHeight)
    if(!best||scale>best.scale)best={columns,totalWidth,scale}
   }
   content.style.gridTemplateColumns=`repeat(${best.columns},370px)`
   content.style.left=`${40+(width-best.totalWidth*best.scale)/2}px`
   content.style.transform=`scale(${best.scale})`
  }
  const observer=new ResizeObserver(fit)
  observer.observe(container);[...content.children].forEach(e=>observer.observe(e))
  fit();document.fonts.ready.then(()=>{if(container.isConnected)fit()})
  return()=>observer.disconnect()
 },[children])
 return <div ref={frame} className="rx-contained-entries"><div ref={grid} className="rx-fit-topic-grid">{children}</div>{!children.length && <p className="rx-empty-field">研究室正在整理這個領域的筆記。</p>}</div>
}
