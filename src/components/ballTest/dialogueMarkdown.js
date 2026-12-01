import { parseDialogueScript } from './dialogueCues.js'

export const CATEGORY_DIALOGUE_FILES = Object.freeze({
  movies:'movies.md',games:'games.md',manga:'anime.md',anime:'anime.md',novels:'literature.md',
  'performing-arts':'performing-arts.md',music:'music.md',
})
const uncomment = source => source.replace(/<!--[\s\S]*?-->/g,'')
function chineseNumber(value) {
  const numerals=['','一','二','三','四','五','六','七','八','九']
  if(value<1 || value>99)throw new Error('Ball chat titles support sequential numbering up to 閒聊九十九')
  if(value<=10)return value===10?'十':numerals[value]
  const tens=Math.floor(value/10),ones=value%10
  return `${tens===1?'':numerals[tens]}十${numerals[ones]}`
}
export function parseOpeningMarkdown(source) {
  const body=uncomment(source.replace(/\r\n?/g,'\n')).trim().replace(/^#\s+[^\n]*(?:\n|$)/,'').trim()
  return parseDialogueScript(body,{allowEmpty:true})
}
export function parseChatMarkdown(source,poseLimits={}) {
  const sections=uncomment(source.replace(/\r\n?/g,'\n')).split(/(?=^##[ \t]+)/m)
  const groups=[]
  const titles=new Set()
  for(const section of sections) {
    const heading=section.match(/^##[ \t]+(.+)$/m)
    if(!heading)continue
    const title=heading[1].trim()
    if(!/^閒聊[一二三四五六七八九十百千]+$/u.test(title))throw new Error(`Invalid Ball chat title: ${title}`)
    if(titles.has(title))throw new Error(`Duplicate Ball chat title: ${title}`)
    titles.add(title)
    const body=section.replace(/^##[ \t]+[^\n]*(?:\n|$)/,'').trim()
    // Chat drafts can omit portrait numbers; use the neutral first pose/face.
    const script=body.replace(/^(拉爾|緹芙波)[ \t]*$/gm,'$1（1/1）').replace(/^閒聊[ \t]*$/gm,'')
    const dialogue=parseDialogueScript(script)
    if(!dialogue.length)throw new Error(`Ball chat "${title}" is empty`)
    for(const line of dialogue) {
      const spec=poseLimits[line.speaker]
      if(spec && (line.body>spec.body.poses.length || line.face>spec.face.count)) {
        throw new Error(`Invalid ${line.speaker} pose/face in Ball chat "${title}": ${line.body}/${line.face}`)
      }
    }
    groups.push({title,dialogue})
  }
  const expectedTitles=groups.map((_,index)=>`閒聊${chineseNumber(index+1)}`)
  if(groups.some((group,index)=>group.title!==expectedTitles[index])) {
    throw new Error('Ball chat titles must be consecutive, starting with 閒聊一')
  }
  return groups.map(group=>group.dialogue)
}
export function parseWorkDialogueMarkdown(source) {
  const sections=source.replace(/\r\n?/g,'\n').replace(/<!--(?!\s*workId:)[\s\S]*?-->/g,'').split(/(?=^##[ \t]+.+$)/m)
  return sections.flatMap(section=>{
    const heading=section.match(/^##[ \t]+(.+)$/m)
    if(!heading)return []
    const markers=[...section.matchAll(/<!--\s*workId:\s*([^\s<>]+)\s*-->/g)]
    const title=heading[1].trim()
    if(markers.length!==1)return [{title,workId:null,error:'Each work section needs exactly one workId comment'}]
    const workId=markers[0][1]
    const body=uncomment(section.replace(/^##[ \t]+[^\n]*(?:\n|$)/,'')).trim()
    try {return [{title,workId,dialogue:parseDialogueScript(body,{allowEmpty:true})}]}
    catch(error){return [{title,workId,error:error.message}]}
  })
}

// Authoring mistakes are isolated to their own section. Never use another
// work's dialogue (or the opening) as a fallback for an empty/invalid section.
export function buildDialogueCatalog(files,categories,works,poseLimits={}) {
  const byWorkId=Object.fromEntries(Object.keys(works).map(id=>[id,[]]))
  const diagnostics=[],blocks={}
  const report=(file,workId,message)=>diagnostics.push({file,workId,message})
  const validate=lines=>{
    for(const line of lines) {
      const spec=poseLimits[line.speaker]
      if(spec && (line.body>spec.body.poses.length || line.face>spec.face.count))throw new Error(`Invalid ${line.speaker} body/face: ${line.body}/${line.face}`)
    }
    return lines
  }
  let opening=[]
  if(files['opening.md']===undefined)report('opening.md',null,'Missing opening file')
  else try {opening=validate(parseOpeningMarkdown(files['opening.md']))}catch(error){report('opening.md',null,error.message)}
  for(const category of categories) {
    const file=CATEGORY_DIALOGUE_FILES[category.id],source=files[file]
    if(source===undefined){report(file,null,'Missing category file');blocks[category.id]=[];continue}
    const sections=parseWorkDialogueMarkdown(source),seen=new Set()
    blocks[category.id]=sections
    for(const section of sections) {
      const id=section.workId
      if(!id){report(file,null,section.error);continue}
      if(!category.works.includes(id) || !works[id]){report(file,id,'workId is not in this category');continue}
      if(seen.has(id)) {byWorkId[id]=[];report(file,id,'Duplicate workId');continue}
      seen.add(id)
      if(section.error){report(file,id,section.error);continue}
      try {byWorkId[id]=validate(section.dialogue)}catch(error){report(file,id,error.message)}
    }
    for(const id of category.works)if(!seen.has(id))report(file,id,'Missing work section')
  }
  return {opening,byWorkId,blocks,diagnostics}
}
