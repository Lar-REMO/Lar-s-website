import { catalog } from './catalog'
import { humanSubjects } from './subjects'
import { records } from './records'
import { CATEGORIES as NATURAL, entryById as naturalEntries } from '../../components/naturalTest/data'
import { CATEGORIES as HUMAN, entryById as humanEntries } from '../../components/humanTest/data'
// Independent view models; legacy records, artwork and production categories stay untouched.
export function makeAtlas(world) {
 const originals=world==='natural'?NATURAL:HUMAN, oldEntries=world==='natural'?naturalEntries:humanEntries
 const icons=['sun','mountain','cloud','flower','leaf','waves','flower','sun']
 const entries={}; const categories=[]; const rowHeights=[]
 catalog[world].fields.forEach((field,index)=>{
  const original=originals.find(c=>c.entries.includes(field.ids[0])) || originals[index%originals.length]
  const category={...original,id:field.id,name:field.english.toUpperCase(),chineseName:field.name,introduction:field.question,color:original.color,entries:[],width:1120,x:0,y:0}
  const studies=records.filter(record=>record.field===`${world}/${field.id}`)
  // A dialogue-only subject already has its own record card in this view.
  const topics=field.ids.filter(id=>oldEntries[id] || !studies.some(record=>record.id===id))
  const items=[
   {id:`intro-${field.id}`,type:'guide',chineseName:'領域導讀',title:'INTRODUCTION',description:`從這裡開始認識${field.name}。`,field,icon:icons[index%icons.length]},
   ...studies.map(record=>({id:`record-${record.id}`,type:'dialogue',record,chineseName:record.title,title:record.english,description:`${record.members.join('、')}的研究紀錄`,icon:icons[index%icons.length]})),
   ...topics.map(id=>({type:'article',...(oldEntries[id] || humanSubjects[id])})),
  ]
  const columns=items.length>8?3:2
  category.width=columns===3?1680:1120
  items.forEach((item,i)=>{const row=Math.floor(i/columns),column=i%columns; entries[item.id]={...item,category:field.id,field,world,x:40+column*540,y:340+row*290+column*18,detail:item.type==='dialogue'?'RESEARCH DIALOGUE':item.type==='guide'?'INTRODUCTION':'FIELD NOTES'};category.entries.push(item.id)})
  category.height=Math.max(850,380+Math.ceil(items.length/columns)*290)
  const row=Math.floor(index/3);rowHeights[row]=Math.max(rowHeights[row]||0,category.height)
  categories.push(category)
 })
 categories.forEach((c,i)=>{c.x=(i%3)*2800+[180,0,100][i%3];c.y=rowHeights.slice(0,Math.floor(i/3)).reduce((sum,h)=>sum+h+850,260)})
 return {categories,entries}
}
export const atlases={natural:makeAtlas('natural'),human:makeAtlas('human')}
