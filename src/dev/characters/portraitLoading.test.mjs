import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

test('pending or broken images cannot block the ordered character catalogue', async () => {
  const server = await createServer({ cacheDir:'/tmp/genesis-character-loading-test', server:{middlewareMode:true,hmr:false,ws:false}, appType:'custom' })
  const previous = globalThis.Image
  let timer
  // No image ever finishes; loading metadata must still complete promptly.
  globalThis.Image = class { set src(value) {} }
  try {
    const { characters, loadCharacters } = await server.ssrLoadModule('/src/dev/characters/characters.js')
    const result = await Promise.race([
      loadCharacters(),
      new Promise((_, reject) => { timer=setTimeout(()=>reject(new Error('A pending image blocked the catalogue')),100) }),
    ])
    assert.deepEqual(result.map(item=>item.id),characters.map(item=>item.id))
    assert.equal(result.length,new Set(result.map(item=>item.id)).size)
    assert.ok(result.every(item=>item.image && item.name))
    globalThis.Image = class { set src(value) { this.onerror?.() } }
    assert.deepEqual((await loadCharacters()).map(item=>item.id),result.map(item=>item.id))
  } finally {
    clearTimeout(timer)
    if (previous === undefined) delete globalThis.Image
    else globalThis.Image=previous
    await server.close()
  }
})
