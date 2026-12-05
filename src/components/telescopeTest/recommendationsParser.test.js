import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import test from 'node:test'
import { parseRecommendations } from './recommendationsParser.js'

const markdownUrl = new URL('../../../content/telescope/recommendations.md', import.meta.url)
const markdown = readFileSync(markdownUrl, 'utf8')
const recommendations = parseRecommendations(markdown)

test('parses all seventeen recommendations in the requested order', () => {
  assert.deepEqual(recommendations.map(place => place.id), [
    'ral', 'il', 'ost', 'yuta', 'reed', 'anpu', 'harriet', 'kane',
    'seth', 'laike', 'vils', 'pato', 'arena', 'dioscuri', 'shiyi', 'farenai', 'isis',
  ])
})

test('validates coordinates, zooms, links, and existing portrait paths', () => {
  for (const place of recommendations) {
    assert.ok(Math.abs(place.latitude) <= 90, place.id)
    assert.ok(Math.abs(place.longitude) <= 180, place.id)
    assert.ok(place.zoom >= 1 && place.zoom <= 16, place.id)
    assert.equal(new URL(place.website).protocol, 'https:')
    assert.ok(existsSync(new URL(`../../../${place.avatarPath}`, import.meta.url)), place.avatarPath)
    assert.match(place.photoPath, /^\/images\/telescope\/recommendations\/.+\.jpg$/)
  }
})

test('uses edited Markdown values when parsed again', () => {
  const updated = markdown.replace(
    '- quote: 怎麼想都是最偉大最帥的地方了吧⋯！！',
    '- quote: Markdown 更新測試',
  )
  assert.equal(parseRecommendations(updated)[0].quote, 'Markdown 更新測試')
})

const withWebsite = value => markdown.replace(/^- website:.*$/m, `- website: ${value}`)

test('normalizes plain URLs and Markdown links, including titles and balanced parentheses', () => {
  const url = 'https://example.com/visit_(world)?lang=zh#map'
  for (const website of [url, `[官方網站](${url})`, `[官方網站](${url} "Visit the world")`, `[官方網站](<${url}> 'Visit')`]) {
    const errors = []
    const places = parseRecommendations(withWebsite(website), {}, { onError: error => errors.push(error) })
    assert.equal(places[0].website, url)
    assert.equal(places.length, 17)
    assert.deepEqual(errors, [])
  }
})

test('rejects insecure or malformed links and identifies the record without losing valid recommendations', () => {
  for (const website of ['http://example.com/', '[官方網站](http://example.com/)', '[網站](javascript:alert(1))', '[網站](https://example.com/', 'not-a-url', 'https://example.com/a b']) {
    const errors = []
    const places = parseRecommendations(withWebsite(website), {}, { onError: error => errors.push(error) })
    assert.deepEqual(places.map(place => place.id), recommendations.slice(1).map(place => place.id))
    assert.equal(errors.length, 1)
    assert.equal(errors[0].id, 'ral')
    assert.equal(errors[0].field, 'website')
    assert.match(errors[0].message, /ral/)
    assert.ok(errors[0].name.includes(recommendations[0].characterName))
  }
})

test('isolates missing fields, invalid coordinates, and duplicate IDs with item-specific diagnostics', () => {
  const first = `## ${markdown.split(/^## /m)[1]}`
  for (const [source, field, expected] of [
    [markdown.replace(/^- latitude:.*$/m, '- latitude: 91'), 'latitude', 16],
    [markdown.replace(/^- photoPath:.*$/m, '- photoPath:'), 'photoPath', 16],
    [markdown + '\n' + first, 'characterId', 17],
  ]) {
    const errors = []
    const places = parseRecommendations(source, {}, { onError: error => errors.push(error) })
    assert.equal(places.length, expected)
    assert.equal(errors.length, 1)
    assert.equal(errors[0].id, 'ral')
    assert.equal(errors[0].field, field)
  }
})
