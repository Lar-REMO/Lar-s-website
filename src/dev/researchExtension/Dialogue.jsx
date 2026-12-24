import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {ArticleBody} from '../../components/research/ArticleContent'
import ReadingPhoto from '../../components/research/ReadingPhoto'
import {characterAvatars,characterImages,findCharacterProfile,charactersWithProfiles} from '../characters/characters'
import CharacterFile from '../characters/CharacterFile'
import '../characters/characters.css'
import {catalog,contentFor} from '../researchLibrary/catalog'

// Stable speaker colors, independent of chapter and speaking order.
// Match the existing portraits using production sky/rose/lavender and shelf green.
const speakerBorders={'拉爾':'var(--edition-sky)','緹芙波':'var(--edition-rose)','阿瑞娜':'#C6D483','德俄斯庫里':'var(--edition-lavender)'}
const Body=({text})=><ArticleBody content={{paragraphs:[text]}}/>
function Block({text,world,roles}){
 const legacy=text.match(/^@([^\n]+)\n([\s\S]*)/)
 const inline=text.match(/^([^：\n]+)：([\s\S]*)/)
 const speech=legacy || (inline && characterAvatars[inline[1].trim()] ? [inline[0],inline[1].trim(),inline[2]] : null)
 if(speech)return <div className="rx-dialogue" style={{'--rx-speaker-border':speakerBorders[speech[1]] || 'var(--edition-mint)'}}><div className="rx-avatar"><img src={characterImages[speech[1]] || characterAvatars[speech[1]]} alt={speech[1]}/></div><div className="rx-dialogue-copy"><h3>{speech[1]}{roles?.[speech[1]]?`（${roles[speech[1]]}）`:''}</h3><div className="rx-bubble"><Body text={speech[2]}/></div></div></div>
 if(text.startsWith(':::credit\n'))return <aside className="rx-source-credit"><Body text={text.replace(/^:::credit\n|\n:::$/g,'')}/></aside>
 const image=text.match(/^!\[(.*?)\]\(([^)]+)\)$/)
 if(image)return <figure>{image[2].startsWith('legacy:')?<ReadingPhoto content={contentFor(world,image[2].slice(7))}/>:image[2].startsWith('/')?<img src={image[2]} alt={image[1]}/>:null}<figcaption>{image[1]}</figcaption></figure>
 if(text.startsWith(':::note'))return <aside className="rx-note"><small>RESEARCH NOTES</small><Body text={text.replace(/^:::note\n?|\n?:::$/g,'')}/></aside>
 // Plain prose is narration; headings, quotations and lists retain their styles.
 if(/^(?:#{1,6}\s|>\s?|[-*+]\s|\d+[.)]\s)/.test(text))return <Body text={text}/>
 return <div className="rx-narration"><Body text={text}/></div>
}
// Group consecutive roleplay blocks without changing the one-block-per-click index.
function ReadingBlocks({chapter,shown,active,world}){
 const groups=[]
 chapter.blocks.slice(0,shown).forEach((text,index)=>{
  const context=chapter.blockContexts?.[index]
  let group=groups.at(-1)
  if(!context || group?.context?.id!==context.id){group={context,index,blocks:[]};groups.push(group)}
  group.blocks.push({text,index})
 })
 return groups.map(group=>{
  const blocks=group.blocks.map(({text,index})=><div className="rx-reveal-block" key={`${active}-${index}`}><Block text={text} world={world} roles={group.context?.roles}/></div>)
  return group.context?<section className="rx-roleplay" key={`${active}-roleplay-${group.context.id}`}>{blocks}</section>:blocks
 })
}
export default function Dialogue({record,world,index,onClose}){
 const dialog=useRef(null),timer=useRef(null),[visible,setVisible]=useState(false),[last,setLast]=useState(0)
 useEffect(()=>{if(index===null)return;clearTimeout(timer.current);setLast(index);dialog.current?.showModal();const frame=requestAnimationFrame(()=>setVisible(true));return()=>{cancelAnimationFrame(frame);clearTimeout(timer.current)}},[index])
 useEffect(()=>()=>clearTimeout(timer.current),[])
 const dismiss=()=>{setVisible(false);timer.current=setTimeout(()=>{dialog.current?.close();onClose()},300)}
 const [active,setActive]=useState(0),[member,setMember]=useState(null)
 const log=useRef(null)
 useEffect(()=>{if(index!==null)setActive(index)},[index])
 const [progress,setProgress]=useState({}),[fullChapters,setFullChapters]=useState({})
 const current=record.chapters[active]
 const pending=!current.blocks.some(block=>!block.startsWith('### '))
 const shown=Math.min(progress[active] ?? 1,current.blocks.length)
 const complete=shown===current.blocks.length
 const previousReading=useRef({active,count:shown})
 const reveal=()=>{if(complete)return;setProgress(p=>({...p,[active]:Math.min((p[active] ?? 1)+1,current.blocks.length)}))}
 const showAll=()=>{setFullChapters(p=>({...p,[active]:true}));setProgress(p=>({...p,[active]:current.blocks.length}))}
 useLayoutEffect(()=>{
  const element=log.current,previous=previousReading.current
  if(element){if(previous.active!==active)element.scrollTo({top:0,behavior:'instant'})
   else if(previous.count!==shown)element.scrollTo({top:element.scrollHeight,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}
  previousReading.current={active,count:shown}
 },[active,shown])

 const handleReadingClick=e=>{
  if(e.target.closest('button,a,input,summary,select,textarea,.rx-avatar,[role="button"]'))return
  if(window.getSelection()?.isCollapsed===false)return
  const r=e.currentTarget.getBoundingClientRect()
  if(e.clientX>=r.left+e.currentTarget.clientWidth)return
  reveal()
 }
 const fields=catalog[world].fields
 const fieldIndex=fields.findIndex(field=>field.ids.includes(record.id))
 const subjectIndex=fieldIndex<0?-1:fields[fieldIndex].ids.indexOf(record.id)
 const researchNumber=[fieldIndex+1,subjectIndex+1].map(number=>String(number).padStart(2,'0')).join('')
 const sources=current.sources ?? record.sources
 return createPortal(<><dialog ref={dialog} className="rx-dialog-shell" onCancel={e=>{e.preventDefault();dismiss()}} onKeyDown={e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();dismiss()}}} aria-labelledby="rx-dialog-title"><div className={`rx-conversation-layer ${visible?'is-open':''}`}><div className="rx-conversation-scrim" onClick={dismiss}/><section className="rx-conversation"><aside className="rx-conversation-index"><small>RESEARCH/{researchNumber}</small><h2>{record.title}</h2><p>{record.english}</p><nav aria-label="研究章節">{record.chapters.map((c,i)=><button key={i} aria-current={active===i?'step':undefined} onClick={()=>setActive(i)}><span className="rx-directory-number">{c.title.match(/^\d+/)?.[0] || String(i+1).padStart(2,'0')}</span><span className="rx-directory-title">{c.title.replace(/^\d+／/,'')}</span></button>)}</nav><footer className="rx-members-footer"><h3 className="rx-members-heading"><small>RESEARCH MEMBERS</small><span>參與研究成員</span></h3><div className="rx-conversation-members" data-research-record={record.id}>{record.members.map(name=><button key={name} type="button" className="rx-member-avatar" aria-label={`查看${name}的角色簡介`} aria-haspopup="dialog" onClick={()=>setMember(findCharacterProfile(name))}><img src={characterImages[name] || characterAvatars[name]} alt={name}/></button>)}</div></footer></aside><div className="rx-conversation-main"><header><div><small>CHAPTER {String(active+1).padStart(2,'0')}</small><h2 id="rx-dialog-title">{current.title.replace(/^\d+／/,'')}</h2></div><button autoFocus onClick={dismiss}>CLOSE ×</button></header><div ref={log} className={`rx-conversation-log ${fullChapters[active]?'rx-show-all':''}`} tabIndex={0} aria-label="研究對話內容，點擊或按 Enter 繼續" onClick={handleReadingClick} onKeyDown={e=>{if(e.target===e.currentTarget&&(e.key==='Enter'||e.key===' ')){e.preventDefault();reveal()}}} onLoadCapture={()=>{const e=log.current;if(e&&e.scrollHeight-e.scrollTop-e.clientHeight<350)e.scrollTo({top:e.scrollHeight,behavior:'smooth'})}}><div role="log" aria-live="polite" aria-relevant="additions"><ReadingBlocks chapter={current} shown={shown} active={active} world={world}/>{pending&&<p>本章研究紀錄整理中。</p>}</div></div><footer className="rx-reading-footer">{!pending&&<div className="rx-playback-controls"><span aria-live="polite">{shown} / {current.blocks.length}{complete?' · 本章完':''}</span><button className="rx-continue-hint" disabled={complete} onClick={e=>{e.stopPropagation();reveal()}}>{complete?'本章閱讀完畢':'點擊閱讀區域繼續 · Enter'}</button><button onClick={showAll} disabled={complete}>顯示全部</button></div>}<nav className="rx-reading-pagination" aria-label="章節翻頁">{active>0&&<button className="rx-previous-chapter" onClick={()=>setActive(i=>i-1)}><small>← 上一章</small><span>{record.chapters[active-1].title}</span></button>}{active<record.chapters.length-1&&<button className="rx-next-chapter" onClick={()=>setActive(i=>i+1)}><small>下一章 →</small><span>{record.chapters[active+1].title}</span></button>}</nav>{!!sources.length&&<details className="rx-fixed-sources"><summary>資料來源</summary><div>{sources.map((s,i)=><Body key={i} text={s}/>)}</div></details>}</footer></div></section></div></dialog>{member&&<CharacterFile character={member} characters={charactersWithProfiles} onSelect={id=>setMember(charactersWithProfiles.find(c=>c.id===id))} onClose={()=>setMember(null)}/>}</>,document.body)
}
