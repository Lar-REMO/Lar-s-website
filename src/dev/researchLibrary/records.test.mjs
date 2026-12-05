import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync(new URL('./records.js',import.meta.url),'utf8').replace(/^const files = .*$/m,'const files = {}')
const {parseRecord}=await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`)
const raw=readFileSync(new URL('../../../content/research-library/social-issues.md',import.meta.url),'utf8')

test('roleplay boundaries preserve all paragraphs and original speaker names',()=>{
 const record=parseRecord(raw,'social-issues'),chapter=record.chapters[1]
 assert.equal(record.chapters.length,2)
 assert.equal(record.chapters[0].blocks.length,44)
 assert.ok(record.chapters[0].blockContexts.every(c=>c===null))
 assert.equal(chapter.blocks.length,178)
 const start=chapter.blockContexts.findIndex(Boolean),end=chapter.blockContexts.findLastIndex(Boolean)
 assert.equal(chapter.blocks[start],'### 各個種族的主張')
 assert.equal(chapter.blocks[end],'哈里特：（好想吐槽這個莫名其妙的結束語啊）')
 assert.equal(chapter.blocks[end+1],'### 遊戲結束')
 assert.equal(new Set(chapter.blockContexts.filter(Boolean).map(c=>c.id)).size,1)
 assert.equal(Object.keys(chapter.blockContexts[start].roles).length,6)
 assert.equal(chapter.blocks.filter(b=>b.startsWith(':::roleplay')||b===':::end-roleplay').length,0)
 const paragraphs=raw.split('## 02／社會議題遊戲\n')[1].replace(/^:::roleplay .*\n|^:::end-roleplay\n/gm,'').trim().split(/\n\s*\n/)
 assert.deepEqual(chapter.blocks,paragraphs)
 assert.equal(chapter.blockContexts.at(-1),null)
 assert.ok(chapter.blocks.at(-1).startsWith(':::credit\n'))
})

test('roleplay does not leak to another chapter and markers do not consume reading steps',()=>{
 const record=parseRecord('# 測試\n成員：拉爾\n## 01\n:::roleplay 拉爾=天使族\n拉爾：一\n\n拉爾：（二）\n## 02\n拉爾：三','test')
 assert.deepEqual(record.chapters[0].blocks,['拉爾：一','拉爾：（二）'])
 assert.ok(record.chapters[0].blockContexts.every(c=>c.roles.拉爾==='天使族'))
 assert.deepEqual(record.chapters[1].blockContexts,[null])
})

test('multiple blank lines do not create empty reading steps or disturb roleplay boundaries',()=>{
 const record=parseRecord('# 測試\n成員：拉爾\n## 01\n:::roleplay 拉爾=天使族\n拉爾：一\n\n\n\n拉爾：（二）\n\n \n\t\n拉爾：三\n:::end-roleplay\n\n\n拉爾：四','test')
 const chapter=record.chapters[0]
 assert.deepEqual(chapter.blocks,['拉爾：一','拉爾：（二）','拉爾：三','拉爾：四'])
 assert.equal(chapter.blockContexts.length,4)
 assert.ok(chapter.blockContexts.slice(0,3).every(c=>c.roles.拉爾==='天使族'))
 assert.equal(chapter.blockContexts[3],null)
})
