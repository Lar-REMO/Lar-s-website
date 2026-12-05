import { useEffect, useState } from 'react'
import NaturalTest from '../../components/naturalTest/NaturalTest'
import NaturalCanvas from './NaturalCanvas'
import HumanCanvas from './HumanCanvas'
import ReadingPanel from './ReadingPanel'
import { PlainText } from './PlainText'
import { atlases } from './atlasData'
import '../../components/humanTest/HumanTest.css'
import './ResearchLibrary.css'
const readWorld=()=>new URLSearchParams(location.hash.slice(1)).get('world')==='human'?'human':'natural'
export default function ResearchLibrary(){
 const [world,setWorld]=useState(readWorld)
 useEffect(()=>{const sync=()=>setWorld(readWorld());window.addEventListener('hashchange',sync);return()=>window.removeEventListener('hashchange',sync)},[])
 return <div className="research-library-test"><NaturalTest key={world} onBack={()=>{location.href='/'}} categories={atlases[world].categories} TextComponent={PlainText} CanvasComponent={world==='human'?HumanCanvas:NaturalCanvas} PanelComponent={ReadingPanel} pageId={`research-library-${world}`} title={world==='natural'?'NATURAL WORLD':'HUMAN WORLD'} tagline={world==='natural'?'A student atlas of curious things':'Civilizations, collected with curiosity'} className={`rla-atlas ${world==='human'?'human-test':''}`} minimumScale={.06}/><nav className="rla-world-switch" aria-label="測試研究世界"><span>獨立測試</span><button aria-pressed={world==='natural'} onClick={()=>{location.hash='world=natural'}}>自然</button><button aria-pressed={world==='human'} onClick={()=>{location.hash='world=human'}}>人文</button></nav></div>
}
