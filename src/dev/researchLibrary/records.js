// Content-driven records: adding a Markdown file requires no reader changes.
const files = import.meta.glob('/content/research-library/*.md', { eager:true, query:'?raw', import:'default' })
export function parseRecord(raw, id) {
 const lines = raw.replace(/\r/g,'').split('\n'); const metadata = {}; const chapters = []; let chapter; let buffer = []; const prologue = []; let inSources=false; let chapterSources=false; const sources=[]; let roleplay=null; let roleplayId=0
 const flush = () => {
  const text=buffer.join('\n').trim()
  if(text) {
   const target=inSources ? (chapterSources ? chapter.sources : sources) : chapter ? chapter.blocks : prologue
   const members=(metadata.成員 || '').split('、').map(name=>name.trim())
   const blocks=text.split(/\n(?:[ \t]*\n)+/).flatMap(block=>{
    const parts=[];let lines=[]
    for(const line of block.split('\n')) {
     const speaker=line.match(/^([^：\n]+)：/)
     if(speaker && members.includes(speaker[1].trim()) && lines.length){parts.push(lines.join('\n'));lines=[]}
     lines.push(line)
    }
    if(lines.length)parts.push(lines.join('\n'))
    return parts
   })
   target.push(...blocks)
   if(chapter && !inSources){
    chapter.blockContexts ??= Array(target.length-blocks.length).fill(null)
    chapter.blockContexts.push(...blocks.map(()=>roleplay))
   }
  }
  buffer=[]
 }
 for (const line of lines) {
  if(line.startsWith(':::roleplay ')) {
   flush()
   roleplay={id:++roleplayId,roles:Object.fromEntries(line.slice(12).split('|').map(pair=>pair.split('=').map(s=>s.trim())))}
   continue
  }
  if(line===':::end-roleplay'){flush();roleplay=null;continue}
  const meta=line.match(/^(英文|領域|成員|中板塊)：(.*)$/)
  if (meta) { metadata[meta[1]]=meta[2].trim(); continue }
  if (line.startsWith('# ')) { metadata.title=line.slice(2); continue }
  if (line==='### 參考資料' && chapter) { flush(); inSources=true; chapterSources=true; chapter.sources=[]; continue }
  if (line==='## 參考資料') { flush(); inSources=true; chapterSources=false; continue }
  if (line.startsWith('## ')) { flush(); inSources=false; chapterSources=false; roleplay=null; chapter={title:line.slice(3),blocks:[]};chapters.push(chapter) } else buffer.push(line)
 }
 flush()
 if(!chapters.length) chapters.push({title:'研究紀錄',blocks:prologue.splice(0)})
 return {id,title:metadata.title,english:metadata.英文,subject:metadata.中板塊,field:metadata.領域,sources,prologue,members:metadata.成員?.split('、') || [],chapters}
}
export const records=Object.entries(files).map(([path, raw])=>parseRecord(raw,path.split('/').pop().replace('.md','')))
