import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import NaturalCanvas from '../../components/naturalTest/ResearchCanvas'
import HumanCanvas from '../../components/humanTest/HumanCanvas'
import ResearchIcon from '../../components/naturalTest/ResearchIcon'
import HumanIcon from '../../components/humanTest/HumanIcon'
import BilingualTitle from '../../components/research/BilingualTitle'
import AtlasLabels from './AtlasLabels'
import FitTopicGroup from './FitTopicGroup'
import Dialogue from './Dialogue'
import {humanSubjects} from '../researchLibrary/subjects'
import {atlases,records} from './data'
// Fixed-size nodes on expanding rings: more chapters expand the map, never shrink cards.
export function chapterLayout(count){
 const result=[];let remaining=count,index=0,ring=0
 while(remaining>0){const capacity=6+ring*4,n=Math.min(capacity,remaining),rx=610+ring*420,ry=330+ring*240
 for(let j=0;j<n;j++){const angle=-Math.PI/2+j*Math.PI*2/n+(ring%2)*.18;result.push({x:Math.cos(angle)*rx,y:Math.sin(angle)*ry+(j%2?15:-15),index:index++})}
 remaining-=n;ring++}
 return result
}
function MindMap({study,expanded,exiting,exitStage,onIntro,onChapter}){
 const [hover,setHover]=useState(null),{entry,category,record,cx,cy,nodes}=study
 const radius=Math.max(850,...nodes.map(n=>Math.abs(n.x)+170)),height=Math.max(510,...nodes.map(n=>Math.abs(n.y)+100))
 return <div className="rx-study-map" data-expanded={expanded} data-exiting={exiting} data-exit-stage={exitStage} style={{left:cx,top:cy,'--study-color':category.color,'--origin-x':`${study.origin.x}px`,'--origin-y':`${study.origin.y}px`}} aria-label={`${entry.chineseName}研究心智圖`}>
 <svg className="rx-study-links" style={{left:-radius,top:-height}} width={radius*2} height={height*2} viewBox={`${-radius} ${-height} ${radius*2} ${height*2}`} aria-hidden="true">{nodes.map(n=>{const start=Math.min(185/(Math.abs(n.x)||1),95/(Math.abs(n.y)||1)),end=Math.min(135/(Math.abs(n.x)||1),52/(Math.abs(n.y)||1));return <path key={n.index} style={{'--node-delay':`${Math.min(n.index*45,180)}ms`}} className={hover===n.index?'is-hovered':''} d={`M ${n.x*start} ${n.y*start} L ${n.x*(1-end)} ${n.y*(1-end)}`}/>})}</svg>
 <small className="rx-study-label">RESEARCH ROUTES ／ {entry.title}</small>
 <button className="nt-entry is-reading-entry rx-study-center" onClick={e=>onIntro(e.currentTarget)} aria-label={`閱讀${entry.chineseName}導讀`}><span className="nt-entry-icon">{entry.world==='human'?<HumanIcon kind={category.decoration}/>:<ResearchIcon type={entry.icon}/>}</span><span className="nt-entry-copy"><strong><BilingualTitle chinese={entry.chineseName} english={entry.title}/></strong><span className="nt-entry-description">{entry.description}</span><span className="nt-read">領域筆記 · READ ↗</span></span></button>
 {nodes.map(n=><button key={n.index} className="rx-study-node" style={{left:n.x-135,top:n.y-52,'--from-x':`${-n.x}px`,'--from-y':`${-n.y}px`,'--node-order':n.index,'--node-delay':`${Math.min(n.index*45,180)}ms`}} onMouseEnter={()=>setHover(n.index)} onMouseLeave={()=>setHover(null)} onFocus={()=>setHover(n.index)} onBlur={()=>setHover(null)} onClick={()=>onChapter(n.index)} aria-haspopup="dialog"><small>CHAPTER {String(n.index+1).padStart(2,'0')} <span>↗</span></small><strong>{record.chapters[n.index].title.replace(/^\d+／/,'')}</strong></button>)}
 <small className="rx-study-caption">FIELD RESEARCH · 點擊中央閱讀導讀，探索周圍的研究章節</small>
 </div>
}
export default function StudyCanvas(props){
 const data=atlases[props.world],Base=props.world==='human'?HumanCanvas:NaturalCanvas
 const [study,setStudy]=useState(null),[chapter,setChapter]=useState(null),[anchor,setAnchor]=useState(null),[expanded,setExpanded]=useState(false),[exitStage,setExitStage]=useState(null)
 const latest=useRef(study);latest.current=study
 useLayoutEffect(()=>{setAnchor(props.camera.worldRef.current)},[props.camera.worldRef])
 const lifecycle=useRef({timer:null,fallback:null,frame:null,exiting:false,generation:0})
 const clear=useCallback(()=>{lifecycle.current.generation++;clearTimeout(lifecycle.current.timer);clearTimeout(lifecycle.current.fallback);cancelAnimationFrame(lifecycle.current.frame)},[])
 useEffect(()=>clear,[clear])
 const exit=useCallback(()=>{const current=latest.current;if(!current||lifecycle.current.exiting)return
 clear();const generation=lifecycle.current.generation;lifecycle.current.exiting=true
 const page=props.camera.viewportRef.current?.closest('main')
 const center=props.camera.worldRef.current?.querySelector('.rx-study-center')
 if(center)center.style.setProperty('--exit-center-transform',getComputedStyle(center).transform)
 const finish=()=>{if(generation!==lifecycle.current.generation)return;page?.setAttribute('data-study-restored','true');page?.removeAttribute('data-study-open');page?.removeAttribute('data-study-returning');setStudy(null);setExitStage(null);lifecycle.current.exiting=false;current.trigger?.focus({preventScroll:true})}
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
 setExpanded(false);setExitStage('fold');setChapter(null)
 const returnCamera=()=>{if(generation!==lifecycle.current.generation)return;setExitStage('return')
 let handedOff=false
 const handoff=()=>{if(handedOff||generation!==lifecycle.current.generation)return;handedOff=true;clearTimeout(lifecycle.current.fallback)
 setExitStage('handoff');page?.setAttribute('data-study-returning','true')
 lifecycle.current.timer=setTimeout(finish,reduced?0:180)
 }
 // An explicit zoom/drag may interrupt the camera callback; never strand the map.
 lifecycle.current.fallback=setTimeout(handoff,reduced?0:460)
 props.camera.restore(current.saved,{duration:400,onComplete:handoff})}

 if(reduced){returnCamera()}else lifecycle.current.timer=setTimeout(returnCamera,130)
 },[props.camera.restore,props.camera.worldRef,props.camera.viewportRef,clear])

 useLayoutEffect(()=>{if(!study)return;lifecycle.current.frame=requestAnimationFrame(()=>{if(lifecycle.current.exiting)return;lifecycle.current.frame=requestAnimationFrame(()=>{if(!lifecycle.current.exiting&&latest.current===study)setExpanded(true)})});return()=>cancelAnimationFrame(lifecycle.current.frame)},[study])

 useLayoutEffect(()=>{const page=props.camera.viewportRef.current?.closest('main');if(study){page?.setAttribute('data-study-open','true');page?.removeAttribute('data-study-restored')}else page?.removeAttribute('data-study-open');return()=>{page?.removeAttribute('data-study-open');page?.removeAttribute('data-study-returning')}},[study,props.camera.viewportRef])
 useLayoutEffect(()=>{props.camera.viewportRef.current?.closest('main')?.removeAttribute('data-study-restored')},[props.detailCategory,props.camera.viewportRef])
 useEffect(()=>{if(study&&props.detailCategory!==study.category.id){clear();lifecycle.current.exiting=false;setExpanded(false);setExitStage(null);setStudy(null);setChapter(null)}},[props.detailCategory,study,clear])
 useEffect(()=>{if(!study)return;const key=e=>{if(e.key==='Escape'&&!props.readingEntryId&&!document.querySelector('dialog[open]'))exit()};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[study,props.readingEntryId,exit])
 const open=(entry,category,element)=>{
 if(latest.current||lifecycle.current.exiting)return
 const record=records.find(r=>r.id===entry.id&&r.field===`${entry.world}/${category.id}`)
 if(!record){
 const matrix=new DOMMatrixReadOnly(props.camera.worldRef.current.style.transform)
 const viewport=props.camera.viewportRef.current.getBoundingClientRect(),rect=element.getBoundingClientRect()
 const x=(rect.left-viewport.left-matrix.e+rect.width/2)/matrix.a-category.x-185
 const y=(rect.top-viewport.top-matrix.f+rect.height/2)/matrix.a-category.y-element.offsetHeight/2
 props.onOpen({...entry,x,y},category,element);return
 }
 const nodes=chapterLayout(record.chapters.length),cx=category.x+560,cy=category.y+500
 const matrix=new DOMMatrixReadOnly(props.camera.worldRef.current.style.transform)
 const viewport=props.camera.viewportRef.current.getBoundingClientRect(),rect=element.getBoundingClientRect()
 const origin={x:(rect.left-viewport.left-matrix.e)/matrix.a+185-cx,y:(rect.top-viewport.top-matrix.f)/matrix.a+95-cy}
 clear();setExpanded(false);setExitStage(null)
 const next={entry,category,record,cx,cy,nodes,origin,saved:props.camera.snapshot(),trigger:element};setStudy(next)
 const halfWidth=Math.max(850,...nodes.map(n=>Math.abs(n.x)+170)),halfHeight=Math.max(510,...nodes.map(n=>Math.abs(n.y)+100))
 props.camera.fit({x:cx-halfWidth,y:cy-halfHeight,width:halfWidth*2,height:halfHeight*2})
 }
 useEffect(()=>{
 if(props.world!=='human')return
 const handler=event=>{const subject=humanSubjects[event.detail?.id];if(!subject)return;const category=data.categories.find(c=>c.entries.includes('sociology'));if(category)open({...subject,world:'human',category:category.id},category,event.detail.element)}
 window.addEventListener('research-open-topic',handler)
 return()=>window.removeEventListener('research-open-topic',handler)
 })
 return <><Base {...props} {...data} contained EntryContainerComponent={FitTopicGroup} LabelsComponent={AtlasLabels} onOpen={open} onBlankClick={e=>{if(study){if(e.target.closest('button,a,input,textarea,select,[role="button"]'))return;exit();e.stopPropagation()}else props.onBlankClick(e)}}/>{study&&anchor&&createPortal(<MindMap study={study} expanded={expanded} exiting={lifecycle.current.exiting} exitStage={exitStage} onChapter={i=>{if(!lifecycle.current.exiting)setChapter(i)}} onIntro={element=>{if(!lifecycle.current.exiting)props.onOpen({...study.entry,x:375,y:405},study.category,element)}}/>,anchor)}{study&&<Dialogue record={study.record} world={props.world} index={chapter} onClose={()=>setChapter(null)}/>}</>
}
