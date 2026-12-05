import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { parseCredits } from './creditsMarkdown.js'

test('public Markdown retains every model attribution and separates internal notes', () => {
  const markdown = readFileSync(new URL('../../../content/credits.md', import.meta.url), 'utf8')
  const audit = JSON.parse(readFileSync(new URL('../../../docs/AttributionModelSources.json', import.meta.url)))
  const parsed = parseCredits(markdown)
  const models = parsed.sections.find(section => section.title === '3D 模型與素材授權')
  assert.equal(models.entries.length, 13)
  // Preserve the author's current declarations where the original audit had
  // no modification report. Canonical work links identify the same models;
  // the originally supplied short links remain in the audit archive.
  const publishedModifications = {
    自然研究筆記: '無',
    懷錶: '無',
    墨水瓶與羽毛筆: '修改貼圖',
    放大鏡: '修改紀錄待確認',
  }
  assert.equal(new Set(audit.models.map(model => model.modelUid)).size, 13)
  for (const model of audit.models) {
    const body = models.entries.find(entry => entry.title === model.siteObject)?.body
    for (const value of [model.originalTitle, model.author, model.authorUrl, model.sourceUrl, model.license, model.licenseUrl]) assert.ok(body?.includes(value), value)
    assert.equal(new URL(model.sourceUrl).pathname.split('-').at(-1), model.modelUid)
    assert.match(model.shortUrl, /^https:\/\/skfb\.ly\/[A-Za-z0-9]+$/)
    const expectedModification = model.userReportedModifications ?? publishedModifications[model.siteObject]
    assert.ok(expectedModification, `Missing modification expectation: ${model.siteObject}`)
    assert.equal(body.match(/^- 修改：(.+)$/m)?.[1], expectedModification, model.siteObject)
  }
  assert.ok(!markdown.includes('posterSources.json'))
  assert.ok(!markdown.includes('核對日期'))
  assert.ok(readFileSync(new URL('../../../docs/CreditsAudit.md', import.meta.url), 'utf8').includes('pending-permission'))
  const edited = parseCredits('# 改標題\r\n\r\n## 新分類\r\n\r\n簡介\r\n\r\n### 新來源\r\n\r\n- 資料\r\n')
  assert.equal(edited.title, '改標題')
  assert.equal(edited.sections[0].entries[0].title, '新來源')
  assert.ok(edited.sections[0].entries[0].body.includes('- 資料'))
})

test('credits render headings, lists and safe links with no internal paths or raw syntax', async () => {
  const server = await createServer({ cacheDir: '/tmp/genesis-credits-render-cache', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom' })
  try {
    const { default: HomeCredits } = await server.ssrLoadModule('/src/components/main/HomeCredits.jsx')
    const { renderMarkdownBlock } = await server.ssrLoadModule('/src/components/research/ArticleContent.jsx')
    const html = renderToStaticMarkup(createElement(HomeCredits))
    const parsed = parseCredits(readFileSync(new URL('../../../content/credits.md', import.meta.url), 'utf8'))
    assert.equal((html.match(/<details /g) || []).length, parsed.sections.length + 1)
    assert.ok(html.includes('<details class="hc-sheet"><summary class="hc-heading">'))
    assert.equal((html.match(/<details[^>]*\sopen(?:[=>\s])/g) || []).length, 0)
    assert.ok(html.includes('<h2 id="home-credits-title">參考資料與素材來源</h2>'))
    assert.equal((html.match(/<h4>/g) || []).length, parsed.sections.reduce((sum, section) => sum + section.entries.length, 0))
    assert.ok(html.includes('<ul>'))
    assert.ok(!/\]\(|(?:^|>)#{1,3} |\.\.\/docs\//.test(html))
    const links = [...html.matchAll(/<a href="([^"]+)" target="_blank" rel="noopener noreferrer"/g)]
    assert.ok(links.length > 70)
    assert.equal((html.match(/<a /g) || []).length, links.length)
    for (const [, href] of links) {
      assert.ok(href.startsWith('https://') || href.startsWith('/licenses/'), href)
      if (href.startsWith('/licenses/')) assert.ok(readFileSync(new URL(`../../../public${href}`, import.meta.url), 'utf8').length)
    }
    const inline = renderToStaticMarkup(createElement('div', null, renderMarkdownBlock('**重點** 與 `code`，以及 [來源](https://example.com/a_(b))。', 'test')))
    assert.ok(inline.includes('<strong>重點</strong>'))
    assert.ok(inline.includes('<code>code</code>'))
    assert.ok(inline.includes('href="https://example.com/a_(b)"'))
  } finally { await server.close() }
})
