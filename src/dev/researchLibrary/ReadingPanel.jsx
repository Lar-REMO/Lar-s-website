import { useEffect, useRef, useState } from 'react'
import NaturalReadingPanel from '../../components/naturalTest/ReadingPanel'
import HumanReadingPanel from '../../components/humanTest/HumanReadingPanel'
import { humanSubjectContent } from './subjects'
import { entryById as humanEntries } from '../../components/humanTest/data'
import ResearchCategoryCircle from '../../components/naturalTest/ResearchCategoryCircle'
import { ArticleBody } from '../../components/research/ArticleContent'
import ReadingPhoto from '../../components/research/ReadingPhoto'
import { characterAvatars } from '../characters/characters'
import { introduction, contentFor } from './catalog'
const Body=({text})=><ArticleBody content={{paragraphs:[text]}}/>
function Block({text,world}) {
 const speech=text.match(/^@([^\n]+)\n([\s\S]*)/)
 if(speech) return <div className="rla-speech"><img src={characterAvatars[speech[1]]} alt={speech[1]}/><div><strong>{speech[1]}</strong><div className="rla-bubble"><Body text={speech[2]}/></div></div></div>
 if(text.startsWith(':::note')) return <aside className="rla-note"><small>RESEARCH NOTES ／ 研究筆記</small><Body text={text.replace(/^:::note\n?|\n?:::$/g,'')}/></aside>
 const image=text.match(/^!\[(.*?)\]\(([^)]+)\)$/)
 if(image){const legacy=image[2].startsWith('legacy:');return <figure>{legacy?<ReadingPhoto content={contentFor(world,image[2].slice(7))}/>:image[2].startsWith('/')?<img src={image[2]} alt={image[1]} loading="lazy"/>:null}<figcaption>{image[1]}</figcaption></figure>}
 return <Body text={text}/>
}
function NewReadingPanel({entry,open,onClose,categoryColor,backgroundKey}) {
 const [chapter,setChapter]=useState(0),close=useRef(null),scroll=useRef(null)
 const record=entry?.record
 useEffect(()=>{setChapter(0)},[entry?.id])
 useEffect(()=>{if(open)close.current?.focus({preventScroll:true})},[open])
 useEffect(()=>{scroll.current?.scrollTo(0,0)},[entry?.id,chapter])
 const selected=record?.chapters[Math.min(chapter,record.chapters.length-1)]
 return <aside className={`nt-reading rla-reading ${open?'is-open':''}`} inert={!open} aria-hidden={!open} aria-labelledby="rla-title" role="region">
 {open&&<ResearchCategoryCircle key={backgroundKey} color={categoryColor}/>}<div className="nt-reading-dots" aria-hidden="true"/>
 <div className="nt-reading-top"><span>{record?'RESEARCH DIALOGUE':'FIELD INTRODUCTION'}</span><button ref={close} onClick={onClose}>CLOSE ×</button></div>
 <div ref={scroll} className="nt-reading-scroll"><div className="nt-reading-copy"><span className="nt-page-number">{entry?.field?.name}</span><h2 id="rla-title" lang="zh-Hant">{record?.title||entry?.field?.name}</h2><p className="nt-subtitle" lang="en">{record?.english||entry?.field?.english}</p>
 {record?<><p className="rla-draft">介面測試紀錄 · 正式對話待補</p><section className="rla-members" aria-label="參與研究成員">{record.members.map(name=><div key={name}><img src={characterAvatars[name]} alt=""/><span>{name}</span></div>)}</section>
 <details className="rla-chapters"><summary>章節目錄 · {selected?.title} <span>{String(chapter+1).padStart(2,'0')} / {String(record.chapters.length).padStart(2,'0')}</span></summary><nav aria-label="章節目錄">{record.chapters.map((c,i)=><button key={i} aria-current={i===chapter?'step':undefined} onClick={event=>{setChapter(i);event.currentTarget.closest('details').open=false}}>{c.title}</button>)}</nav></details>
 {chapter===0&&record.prologue.map((text,i)=><Body key={i} text={text}/>)}<section className="rla-chapter" key={chapter}><h3>{selected?.title}</h3>{selected?.blocks.map((text,i)=><Block key={i} text={text} world={entry.world}/>)}</section>
 {!!record.sources.length&&<details className="rla-sources"><summary>引用與資料來源</summary>{record.sources.map((text,i)=><Body key={i} text={text}/>)}</details>}
 <nav className="rla-chapter-controls" aria-label="章節切換"><button disabled={chapter===0} onClick={()=>setChapter(c=>c-1)}>← 上一章</button><span>{chapter+1} / {record.chapters.length}</span>{chapter<record.chapters.length-1?<button onClick={()=>setChapter(c=>c+1)}>下一章 →</button>:<button onClick={onClose}>返回研究區 →</button>}</nav>
 </>:entry&&<><Body text={introduction(entry.field)}/><p className="rla-draft">領域導讀初稿・待修繕</p>{!entry.field.ids.length&&<p className="rla-empty">研究室已開放，等待第一份研究紀錄。</p>}</>}
 </div></div></aside>
}
export default function ReadingPanel(props) {
 const entry=props.entry
 if(entry&&entry.type!=='guide'&&entry.type!=='dialogue'){
  if(entry.world==='human')return <HumanReadingPanel {...props} contentOverride={humanSubjectContent[entry.id]} entry={{...entry,category:humanEntries[entry.id]?.category || 'society'}}/>
  return <NaturalReadingPanel {...props}/>
 }
 return <NewReadingPanel {...props}/>
}
