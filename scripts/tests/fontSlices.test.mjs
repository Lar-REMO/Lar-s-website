import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const root=new URL('../../',import.meta.url)
const read=p=>readFileSync(new URL(p,root))
const hash=p=>createHash('sha256').update(read(p)).digest('hex')
test('unicode-range faces retain the complete verified repertoire and original archive',()=>{
 const m=JSON.parse(read('generated/fonts/chiron-slices/manifest.json'))
 assert.equal(m.complete,true);assert.equal(m.codepoints,46907);assert.equal(m.originalGlyphs,49458)
 assert.equal(hash(m.source),m.sourceSha256)
 assert.deepEqual(m.verified.shapingWeights,[200,400,500,700,900])
 for(const flag of ['outlines','metrics','variableDeltas','variationSequences'])assert.equal(m.verified[flag],true)
 assert.equal(new Set(m.faces.flatMap(f=>f.codepoints)).size,46907)
 const css=read('generated/fonts/chiron-slices/fonts.css').toString()
 assert.equal(hash('generated/fonts/chiron-slices/fonts.css'),m.cssSha256)
 for(const f of m.faces){
  assert.equal(hash(f.file),f.sha256)
  assert.equal(read(f.file).subarray(0,4).toString(),'wOF2')
  assert.ok(css.includes(`unicode-range: ${f.unicodeRange};`))
 }
 assert.equal(JSON.parse(read('generated/fonts/manifest.json')).subset,false)
 const styles=read('src/styles.css').toString()
 assert.ok(styles.startsWith("@import '../generated/fonts/chiron-slices/fonts.css'"))
 assert.ok(!styles.includes('ChironSungHK-VariableFont_wght.woff2'))
})
