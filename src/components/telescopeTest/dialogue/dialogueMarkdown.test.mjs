import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { parseTelescopeDialogueMarkdown } from './dialogueMarkdownParser.js'

const markdownUrl = new URL('../../../../content/telescope/dialogue.md', import.meta.url)

test('Markdown contains every Yuta and mode dialogue group with stable cues', async () => {
  const markdown = await readFile(markdownUrl, 'utf8')
  const { yuta, modes } = parseTelescopeDialogueMarkdown(markdown)
  const segmentCount = Object.values(yuta).reduce((count, group) => count + group.segments.length, 0)
    + Object.values(modes).reduce((count, group) => count + group.length, 0)

  assert.equal(Object.keys(yuta).length, 25)
  assert.equal(Object.keys(modes).length, 3)
  assert.equal(segmentCount, 90)
  assert.equal(Object.values(yuta).filter(group => group.trigger.type === 'chat').length, 14)
  assert.deepEqual(Object.keys(modes), ['mode-map', 'mode-view', 'mode-burst'])
  assert.deepEqual(yuta.intro.trigger, { type: 'entry' })
  assert.deepEqual(yuta['random-milestone-5'].trigger, { type: 'random', count: 5 })
  assert.deepEqual(yuta['favorite-10'].trigger, { type: 'favorite', count: 10 })
  assert.equal(yuta.intro.segments[0].text, '哈囉～我早就猜想到這種情況了，所以還內置了影像來教你們使用這個特製望遠鏡喔。\n那麼先從最基本的操作開始吧。')
  assert.equal(yuta.intro.segments[0].motion, '開場')
  assert.equal(yuta.welcome.segments[1].motion, null)
  assert.equal(yuta['chat-14'].segments.at(-1).id, 'chat-14-8')
  assert.equal(modes['mode-map'][1].text, '原本還想加入更多標記功能的，不過最後還是決定讓畫面簡單一些，哈哈。')
  assert.equal(modes['mode-map'][1].motion, '對話-開心')
})

test('dialogue controller still plays Markdown dialogue in order and selects mode lines', async () => {
  const server = await createServer({
    cacheDir: '/tmp/genesis-telescope-dialogue-test-cache',
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
  })

  try {
    const { createDialogueController } = await server.ssrLoadModule('/src/components/telescopeTest/dialogue/dialogueController.js')
    let now = 1000
    const controller = createDialogueController({ now: () => now, random: () => .99, initialEntry: 'intro' })
    const expectedIntro = ['intro-1', 'intro-2', 'intro-3', 'intro-4']

    for (let index = 0; index < expectedIntro.length; index++) {
      assert.equal(controller.getSnapshot().segment.id, expectedIntro[index])
      now += 200
      controller.advance()
    }
    assert.equal(controller.getSnapshot().active, false)

    controller.talk()
    assert.match(controller.getSnapshot().group, /^chat-\d+$/)
    assert.equal(controller.getSnapshot().segment.id, `${controller.getSnapshot().group}-1`)
    now += 200
    controller.advance()
    assert.equal(controller.getSnapshot().segment.id, `${controller.getSnapshot().group}-2`)

    controller.modeSwitched('satellite')
    assert.equal(controller.getSnapshot().group, 'mode-view')
    assert.match(controller.getSnapshot().segment.id, /^mode-view:[123]$/)
  } finally {
    await server.close()
  }
})

test('malformed group or segment metadata is rejected rather than silently ignored', () => {
  const invalid = '# Dialogue\n\n## intro\n<!-- trigger: entry -->\n\n### intro-1 | 動作: 無\n\n台詞\n'
  assert.throws(() => parseTelescopeDialogueMarkdown(invalid), /missing or invalid segment/)
})
