import {humanSubjects} from '../researchLibrary/subjects'
import {catalog} from '../researchLibrary/catalog'
import {records} from '../researchLibrary/records'
import {CATEGORIES as naturalCategories,entryById as naturalEntries} from '../../components/naturalTest/data'
import {CATEGORIES as humanCategories,entryById as humanEntries} from '../../components/humanTest/data'
export {records}
const humanLandmarks={ideas:'WHY?',beliefs:'MYTH',society:'08:30',history:'3000 BCE',politics:'PUBLIC',economy:'$',language:'Aa',mind:'MIND',arts:'ACT I',technology:'0101',education:'ABC',urban:'N 23.5°',culture:'ROOTS',law:'§',science:'EVIDENCE'}
export const atlases=Object.fromEntries(Object.entries(catalog).map(([world,book])=>{
 const originals=world==='natural'?naturalCategories:humanCategories, old=world==='natural'?naturalEntries:humanEntries,entries={},heights=[],boardColumns=world==='human'?5:4
 const categories=book.fields.map((f,i)=>{
 // Keep the original artwork when Philosophy no longer has a first article.
 const artKey=f.id==='ideas'?'scientific-method':f.ids[0]
 const base=originals.find(c=>c.entries.includes(artKey))||originals[i%originals.length]
 const boardIndex=i
 const columns=2,height=1000
 heights[Math.floor(i/boardColumns)]=Math.max(heights[Math.floor(i/boardColumns)]||0,height)
 f.ids.forEach((id,j)=>{entries[id]={...(old[id] || (world==='human'?humanSubjects[id]:undefined)),world,category:f.id,x:40+j%columns*540,y:340+Math.floor(j/columns)*290+(j%columns)*18}})
 return {...base,...(world==='human'?{landmark:humanLandmarks[f.id]}:{}),id:f.id,chineseName:f.name,name:f.english.toUpperCase(),introduction:f.question,entries:[...f.ids],width:1120,height,x:(boardIndex%boardColumns)*2800+(boardIndex%2)*120,y:0}
 })
 categories.forEach((c,i)=>{const boardIndex=i;c.y=260+heights.slice(0,Math.floor(boardIndex/boardColumns)).reduce((s,h)=>s+h+850,0)})
 return [world,{categories,entries}]
}))
