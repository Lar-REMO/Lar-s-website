import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import optimizedImages from '../lib/optimizedImages.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const read = path => readFileSync(new URL('../../' + path, import.meta.url))
const manifest = JSON.parse(read('generated/images/manifest.json'))
const hash = file => createHash('sha256').update(read(file)).digest('hex')

test('all shipped derivatives are verified, smaller and leave masters intact', () => {
  assert.ok(manifest.entries.length > 0)
  for (const row of manifest.entries) {
    assert.equal(hash(row.source), row.sourceSha256, row.source)
    assert.equal(hash(row.output), row.outputSha256, row.output)
    assert.ok(row.bytes < row.originalBytes, row.source)
    assert.ok(!/Live2D|yuta-live2d|Art\/Main-art\//i.test(row.source), row.source)
    if (row.kind === 'static') assert.equal(row.verification.rgbaExact, true, row.source)
    if (row.kind === 'avatar') {
      assert.ok([256, 768].includes(row.size)); assert.ok(row.verification.alphaExact)
    }
  }
  const animation = manifest.entries.find(x => x.kind === 'animation')
  assert.equal(animation.adopt, false, 'Do not ship animated WebP while Chromium changes its Display P3 colors')
  assert.equal(animation.verification.frames, 8)
  assert.deepEqual(animation.verification.durationsMs, Array(8).fill(185))
  assert.equal(animation.verification.visiblePixelsExact, true)
})

test('Vite redirects PNG imports to derivatives while master and puzzle JPEGs remain unchanged', async () => {
  const plugin = optimizedImages()
  plugin.configResolved({ root, build: { outDir: 'dist' } })
  const source = manifest.entries.find(x => x.source.includes('history/layer-1'))
  const resolved = await plugin.resolveId.call({ resolve: async () => ({ id: root + source.source + '?url' }) }, '/' + source.source + '?url', root + 'src/test.js')
  assert.equal(resolved, root + source.output + '?url')
  assert.equal(await plugin.resolveId('/Art/Main-art/Mainart.JPG', ''), null)
})

test('closed panels do not contain image sources, and revealed content uses UI thumbnails', async () => {
  const server = await createServer({ plugins:[{name:'test-image-panel-text', enforce:'pre', transform(code,id) {
    // These text wrappers use the browser-only editor store; keep text/attributes
    // in the SSR fixture while exercising the real image-bearing components.
    if (/\/(globeTest|telescopeTest)\/Text\.jsx$/.test(id)) return {code:`import { createElement } from 'react'; export default function Text({as='span',children,id,htmlId,...rest}) { return createElement(as,{...rest,id:htmlId},children) }`,map:null}
  }}], server:{middlewareMode:true,hmr:false,ws:false}, appType:'custom' })
  try {
    const { default: StoryDialog } = await server.ssrLoadModule('/src/components/globeTest/StoryDialog.jsx')
    const { ALL_CHAPTERS } = await server.ssrLoadModule('/src/components/globeTest/data.js')
    const { RecommendationCard } = await server.ssrLoadModule('/src/components/telescopeTest/TelescopeTest.jsx')
    const { RECOMMENDATIONS } = await server.ssrLoadModule('/src/components/telescopeTest/observations.js')
    const { characters } = await server.ssrLoadModule('/src/dev/characters/characters.js')
    const render = (Component, props) => renderToStaticMarkup(createElement(Component, props))
    assert.doesNotMatch(render(StoryDialog, {chapterId:null,line:0}), /<img[^>]+src=/)
    const chapter = ALL_CHAPTERS.find(x => x.dialogue.length > 1)
    const opened = render(StoryDialog, {chapterId:chapter.id,line:0})
    assert.match(opened, /<img[^>]+src=/)
    const futureSources = [...opened.matchAll(/<div class="gt-dialogue"[^>]*hidden=""[\s\S]*?<img([^>]*)>/g)]
    assert.ok(futureSources.every(x => !/\ssrc=/.test(x[1])))
    assert.doesNotMatch(render(RecommendationCard, {place:RECOMMENDATIONS[0],imagesActive:false}), /<img[^>]+src=/)
    assert.match(render(RecommendationCard, {place:RECOMMENDATIONS[0],imagesActive:true}), /avatar\/256\//)
    for (const character of characters) {
      assert.match(character.imageSmall, /avatar\/256\//)
      assert.match(character.imageGallery, /avatar\/768\//)
      assert.match(character.image, /Art\/avatar\//)
    }
  } finally { await server.close() }
})


test('both avatar sizes are independently checked before building', () => {
  const directory = mkdtempSync(path.join(tmpdir(), 'genesis-image-integrity-'))
  try {
    mkdirSync(path.join(directory, 'generated/images'), {recursive:true})
    writeFileSync(path.join(directory, 'original.jpg'), 'original-source')
    writeFileSync(path.join(directory, 'small.webp'), 'small')
    writeFileSync(path.join(directory, 'gallery.webp'), 'large')
    const digest = value => createHash('sha256').update(value).digest('hex')
    const common = {source:'original.jpg',kind:'avatar',originalBytes:15,bytes:5,sourceSha256:digest('original-source'),verification:{alphaExact:true,aspectRatioExact:true}}
    writeFileSync(path.join(directory, 'generated/images/manifest.json'), JSON.stringify({entries:[
      {...common,output:'small.webp',outputSha256:digest('small')},
      {...common,output:'gallery.webp',outputSha256:digest('incorrect')},
    ]}))
    const plugin = optimizedImages()
    plugin.configResolved({root:directory,build:{outDir:'dist'}})
    assert.throws(() => plugin.buildStart(), /Stale optimized image: gallery.webp/)
  } finally { rmSync(directory, {recursive:true,force:true}) }
})
