import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const root=new URL('../../',import.meta.url)
const manifest=JSON.parse(readFileSync(new URL('generated/fonts/manifest.json',root)))
test('full WOFF2 fonts match the verified originals, variation axes and shaping tables',()=>{
  assert.equal(manifest.subset,false)
  assert.equal(manifest.fonts.length,4)
  for(const row of manifest.fonts){
    const source=readFileSync(new URL(row.source,root)),web=readFileSync(new URL(row.output,root))
    assert.equal(createHash('sha256').update(source).digest('hex'),row.sourceSha256)
    assert.equal(createHash('sha256').update(web).digest('hex'),row.sha256)
    assert.equal(web.subarray(0,4).toString(),'wOF2')
    assert.ok(web.length<source.length)
    assert.equal(row.verification.allTablesEqual,true)
    for(const table of ['cmap','glyf','hmtx','GSUB','GPOS'])assert.equal(row.verification.tables[table],true)
    if(row.source.includes('VariableFont'))for(const table of ['fvar','gvar'])assert.equal(row.verification.tables[table],true)
  }
  const chinese=manifest.fonts[0]
  assert.equal(chinese.verification.glyphs,49458)
  assert.equal(chinese.verification.codepoints,46907)
  assert.deepEqual(chinese.verification.axes,[{tag:'wght',min:200,default:200,max:900}])
})
