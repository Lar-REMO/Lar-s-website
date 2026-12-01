import test from 'node:test'
import assert from 'node:assert/strict'
import { buildDialogueCatalog, parseChatMarkdown, parseOpeningMarkdown, parseWorkDialogueMarkdown } from './dialogueMarkdown.js'
import { createDialogueSession, dialogueSessionReducer, sessionDialogue } from './dialogueSession.js'
import { dialoguePortraits, parseCharacterCue } from './dialogueCues.js'
import { readFileSync } from 'node:fs'

test('authored chats load with optional portrait cues and draft separators', () => {
  const source=readFileSync(new URL('../../../content/ball/dialogue/chats.md',import.meta.url),'utf8')
  const groups=parseChatMarkdown(source)
  assert.ok(groups.length>=6)
  assert.ok(groups.every(group=>group.length>0))
  assert.equal(groups[0].at(-1).text,'「⋯⋯慢慢來吧！」')
  const secondCue=source.split('## 閒聊二')[1].trim().split('\n')[0]
  assert.deepEqual(groups[1][0],{...parseCharacterCue(secondCue),text:'「？！喜歡的角色出了周邊⋯⋯」'})
})

test('omitted chat portraits use neutral cues without swallowing speakers or draft separators', () => {
  const groups=parseChatMarkdown('## 閒聊一\n拉爾\n「一」\n緹芙波\n「二」\n閒聊\n## 閒聊二\n拉爾（4/57）\n「三」')
  assert.deepEqual(groups,[[
    {speaker:'lar',body:1,face:1,transition:0,text:'「一」'},
    {speaker:'tivbo',body:1,face:1,transition:0,text:'「二」'},
  ],[{speaker:'lar',body:4,face:57,transition:0,text:'「三」'}]])
})

test('quotes, multiline text, repeated speakers and optional transition numbers', () => {
  const lines = parseOpeningMarkdown('# 開場\r\n<!-- 說明 -->\r\n拉爾（6/52）\r\n「第一行\r\n第二行」\r\n拉爾（6/52/4）\r\n「下一句」\r\n拉爾（6/52/4）\r\n「再一句」')
  assert.equal(lines[0].text,'「第一行\n第二行」')
  assert.deepEqual(lines.map(l => l.transition),[0,4,4])
  assert.equal(dialoguePortraits(lines,1).lar.cueIndex,1)
  assert.equal(dialoguePortraits(lines,2).lar.cueIndex,2)
})
const categories = [{id:'movies',works:['a','b']}]
const works = {a:{dialogue:[]},b:{dialogue:[]}}
const section = (id,text='') => `## 可修改的名稱\n<!-- workId: ${id} -->\n${text}\n`
const cue = '拉爾（1/1/3）\n「測試」'
const catalog = source => buildDialogueCatalog({'opening.md':'# 開場','movies.md':source},categories,works)

test('stable ID mapping, empty placeholders and comments never become dialogue', () => {
  const result = catalog(`<!--\n## 範例\n-->\n${section('a',cue)}${section('b','<!-- 待填 -->\n緹芙波（3/34）\n「」')}`)
  assert.deepEqual(result.diagnostics,[])
  assert.equal(result.byWorkId.a[0].transition,3)
  assert.deepEqual(result.byWorkId.b,[])
  assert.deepEqual(parseOpeningMarkdown('# 開場\n<!-- 待填 -->'),[])
  assert.deepEqual(parseWorkDialogueMarkdown(section('a','拉爾（1/1）'))[0].dialogue,[])
})

test('chat Markdown groups stay ordered and use existing pose cue parsing', () => {
  const groups=parseChatMarkdown(`<!-- ## 忽略 -->\n## 閒聊一\n\n拉爾（7/52）\n「第一句」\n\n緹芙波（6/33）\n「第二句」\n\n## 閒聊二\n\n拉爾（8/58）\n「第三句」`,{
    lar:{body:{poses:Array(8).fill('pose')},face:{count:58}},
    tivbo:{body:{poses:Array(8).fill('pose')},face:{count:33}},
  })
  assert.deepEqual(groups.map(group=>group.map(line=>line.text)),[['「第一句」','「第二句」'],['「第三句」']])
  assert.deepEqual(dialoguePortraits(groups[0],0).lar,{body:7,face:52,transition:0,cueIndex:0})
  assert.throws(()=>parseChatMarkdown('## 閒聊一\n\n拉爾（99/52）\n「超出立繪編號」',{lar:{body:{poses:['pose']},face:{count:52}}}),/Invalid lar pose\/face/)
  assert.throws(()=>parseChatMarkdown('## 閒聊二\n\n拉爾（1/1）\n「跳號」'),/consecutive/)
})

test('invalid, duplicate, missing and wrong-category sections cannot mix works', () => {
  for(const source of [section('a','拉爾（1/1/9）\n「錯誤」'),section('a',cue)+section('a',cue),section('foreign',cue)]) {
    const result = catalog(source+section('b',cue))
    assert.deepEqual(result.byWorkId.a,[])
    assert.equal(result.byWorkId.b.length,1)
    assert.ok(result.diagnostics.length)
  }
  const result = buildDialogueCatalog({'opening.md':cue,'movies.md':section('a','拉爾（99/1）\n「錯誤」')+section('b',cue)},categories,works,{lar:{body:{poses:[1]},face:{count:1}}})
  assert.deepEqual(result.byWorkId.a,[])
  assert.equal(result.byWorkId.b.length,1)
  assert.match(result.diagnostics[0].message,/Invalid/)
})

test('switches cancel old sessions and empty works never fall back to opening', () => {
  const opening = parseOpeningMarkdown('# 開場\n'+cue)
  const data = {a:{dialogue:opening},b:{dialogue:[]}}
  let state = createDialogueSession()
  assert.equal(sessionDialogue(state,opening,data),opening)
  state = dialogueSessionReducer(state,{type:'work',workId:'a'})
  const revision = state.revision
  state = dialogueSessionReducer(state,{type:'work',workId:'a'})
  assert.ok(state.revision>revision)
  assert.equal(state.line,0)
  state = dialogueSessionReducer(state,{type:'work',workId:'b'})
  assert.deepEqual(sessionDialogue(state,opening,data),[])
  state = dialogueSessionReducer(state,{type:'clear'})
  assert.deepEqual(sessionDialogue(state,opening,data),[])
  state = dialogueSessionReducer(state,{type:'work',workId:'a'})
  state = dialogueSessionReducer(state,{type:'advance',length:2})
  assert.equal(state.line,1)
  assert.equal(state.done,false)
  state = dialogueSessionReducer(state,{type:'advance',length:2})
  assert.equal(state.done,true)
})

test('chat sessions start each Markdown group in order and cycle after the last group',()=>{
  const chats=[[{speaker:'lar',text:'一'}],[{speaker:'tivbo',text:'二'}]]
  let state=createDialogueSession()
  state=dialogueSessionReducer(state,{type:'clear'})
  state=dialogueSessionReducer(state,{type:'chat',length:chats.length})
  assert.deepEqual(sessionDialogue(state,[],{},chats),chats[0])
  state=dialogueSessionReducer(state,{type:'advance',length:1})
  assert.equal(state.done,true)
  state=dialogueSessionReducer(state,{type:'chat',length:chats.length})
  assert.deepEqual(sessionDialogue(state,[],{},chats),chats[1])
  state=dialogueSessionReducer(state,{type:'chat',length:chats.length})
  assert.deepEqual(sessionDialogue(state,[],{},chats),chats[0])
})
