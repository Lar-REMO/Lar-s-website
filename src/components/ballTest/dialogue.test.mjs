import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { parseChatMarkdown, parseOpeningMarkdown } from './dialogueMarkdown.js'

test('all category Markdown files match the complete catalogue in order', async () => {
  const server = await createServer({
    cacheDir: '/tmp/genesis-ball-dialogue-test-cache',
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
  })

  try {
    const { CATEGORIES, DIALOGUE_MARKDOWN, DIALOGUE_CATALOG, OPENING_DIALOGUE, CHAT_DIALOGUE, WORKS } = await server.ssrLoadModule('/src/components/ballTest/data.js')
    assert.equal(Object.keys(DIALOGUE_MARKDOWN).length, 8)
    assert.deepEqual(CHAT_DIALOGUE, parseChatMarkdown(DIALOGUE_MARKDOWN['chats.md']))
    assert.equal(CHAT_DIALOGUE[0].length, 9)
    assert.deepEqual(CHAT_DIALOGUE[0].map(line => line.speaker), ['lar','tivbo','lar','tivbo','lar','lar','lar','tivbo','tivbo'])
    assert.deepEqual(CHAT_DIALOGUE[0].map(({body,face}) => [body,face]), [[7,52],[6,33],[8,58],[8,2],[4,54],[1,44],[4,42],[5,24],[5,12]])
    assert.equal(CHAT_DIALOGUE[0][0].text,'「話說上次放假時玩的搞笑（？）乙女遊戲⋯！真的好好玩啊哈哈哈」')
    assert.equal(CHAT_DIALOGUE[0][8].text,'「⋯⋯慢慢來吧！」')
    assert.deepEqual(DIALOGUE_CATALOG.diagnostics, [])
    assert.deepEqual(CATEGORIES.map(c => c.works.length), [3,3,3,3,3,6])
    assert.equal(Object.keys(WORKS).length, 21)
    for (const category of CATEGORIES) {
      const blocks = DIALOGUE_CATALOG.blocks[category.id]
      assert.deepEqual(blocks.map(b => b.workId), category.works)
      assert.deepEqual(blocks.map(b => b.title), category.works.map(id => WORKS[id].name))
      for (const id of category.works) assert.deepEqual(WORKS[id].dialogue, DIALOGUE_CATALOG.byWorkId[id])
    }
    assert.deepEqual(OPENING_DIALOGUE, parseOpeningMarkdown(DIALOGUE_MARKDOWN['opening.md']))
  } finally {
    await server.close()
  }
})
