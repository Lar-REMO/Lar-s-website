import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

test('earth shelf stays independent and its index never falls back to lab works', async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' })
  try {
    const { EARTH_RECOMMENDATIONS: earth } = await server.ssrLoadModule('/src/components/ballTest/earthRecommendations.js')
    const { CATEGORIES, WORKS } = await server.ssrLoadModule('/src/components/ballTest/data.js')
    assert.notEqual(earth.works, WORKS)
    assert.deepEqual(earth.works, {})
    assert.deepEqual(earth.categories.map(c => c.id), CATEGORIES.map(c => c.id))
    earth.categories.forEach((category, index) => {
      assert.notEqual(category.works, CATEGORIES[index].works)
      assert.deepEqual(category.works, [])
    })
    assert.deepEqual(earth.openingDialogue, [])
    assert.deepEqual(earth.chatDialogue, [])
    assert.equal(earth.submissionFormUrl, '')
    const { default: Index } = await server.ssrLoadModule('/src/components/ballTest/WorkIndexDialog.jsx')
    const html = renderToStaticMarkup(createElement(Index, { open: true, categories: earth.categories, works: earth.works, showPosterNotice: false, onClose() {}, onSelect() {} }))
    assert.match(html, /找到 0 件作品/)
    assert.doesNotMatch(html, /PERSONA 3|DEADPOOL|圖片來源與權利聲明/)
  } finally {
    await server.close()
  }
})
