import {useEffect,useRef,useState} from 'react'
import {ArticleBody} from '../../components/research/ArticleContent'
// Compact view over the same parsed content/characters profiles as CharacterFile.
export default function MemberProfile({character,onClose}){
 const dialog=useRef(null),timer=useRef(null),[closing,setClosing]=useState(false)
 useEffect(()=>{const element=dialog.current;element.showModal();return()=>{clearTimeout(timer.current);element.close()}},[])
 const dismiss=()=>{if(closing)return;setClosing(true);timer.current=setTimeout(onClose,window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:180)}
 return <dialog ref={dialog} className={`rx-member-profile ${closing?'is-closing':''}`} aria-labelledby="rx-member-name" onCancel={e=>{e.preventDefault();e.stopPropagation();dismiss()}} onKeyDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()}}}>
 <header><small>GENESIS / PERSONNEL ARCHIVE</small><button autoFocus onClick={dismiss} aria-label="關閉角色簡介">CLOSE ×</button></header>
 <div className="rx-member-summary"><img src={character.image} alt={character.name}/><div><h2 id="rx-member-name">{character.name}</h2><p>{[character.age,character.affiliation].filter(Boolean).join(' · ')}</p>{!!character.specialties?.length&&<p><small>研究專長</small><br/>{character.specialties.join('、')}</p>}</div></div>
 <section className="rx-member-biography" aria-label="角色簡介" tabIndex={0}><ArticleBody content={{paragraphs:character.biography?character.biography.split(/\n\s*\n/):[]}}/></section>
 </dialog>
}
