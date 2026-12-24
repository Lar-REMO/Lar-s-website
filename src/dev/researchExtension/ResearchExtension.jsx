import {useEffect,useState} from 'react'
import NaturalTest from '../../components/naturalTest/NaturalTest'
import StudyCanvas from './StudyCanvas'
import {atlases} from './data'
import ReadingPanel from './ReadingPanel'
import {PlainText} from '../researchLibrary/PlainText'
import '../../components/humanTest/HumanTest.css'
import './extension.css'
const canvases=Object.fromEntries(['natural','human'].map(world=>[world,function Canvas(props){return <StudyCanvas {...props} world={world}/>}]))
const fixedBounds=(_viewport,c)=>({x:c.x,y:c.y,width:1120,height:1000})
const readWorld=()=>new URLSearchParams(location.hash.slice(1)).get('world')==='human'?'human':'natural'
export function NaturalResearchPage(props){return <ResearchExtension {...props} initialWorld="natural"/>}
export function HumanResearchPage(props){return <ResearchExtension {...props} initialWorld="human"/>}
export default function ResearchExtension({initialWorld,onNavigate,onBack,entranceReady,revealOnMount}={}){
 const [world,setWorld]=useState(()=>initialWorld || readWorld())
 useEffect(()=>{if(initialWorld)return;const sync=()=>setWorld(readWorld());addEventListener('hashchange',sync);return()=>removeEventListener('hashchange',sync)},[initialWorld])
 const switchWorld=next=>{if(onNavigate)onNavigate(`${next}-test`);else location.hash=`world=${next}`}
 return <div className="research-extension"><NaturalTest onNavigate={onNavigate} entranceReady={entranceReady} revealOnMount={revealOnMount} categoryBounds={fixedBounds} key={world} categories={atlases[world].categories} CanvasComponent={canvases[world]} PanelComponent={ReadingPanel} TextComponent={PlainText} pageId={`research-extension-${world}`} title={world==='natural'?'NATURAL WORLD':'HUMAN WORLD'} tagline={world==='natural'?'A student atlas of curious things':'Civilizations, collected with curiosity'} className={`rx-atlas ${world==='human'?'human-test':''}`} minimumScale={.04} onBack={onBack || (()=>{location.href='/'})}/><nav className="rx-worlds" aria-label="自然與人文頁面切換"><button onClick={()=>switchWorld('natural')} aria-pressed={world==='natural'}>自然</button><button onClick={()=>switchWorld('human')} aria-pressed={world==='human'}>人文</button></nav></div>
}
