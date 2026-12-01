import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { parseCharacterProfile } from './profileMarkdown.js'

test('each character Markdown profile is valid and matches its filename and portrait', async () => {
  const directory = new URL('../../../content/characters/', import.meta.url)
  const portraitDirectory = new URL('../../../Art/avatar/', import.meta.url)
  const files = (await readdir(directory)).filter(file => file.endsWith('.md')).sort()
  const portraits = await readdir(portraitDirectory)
  assert.ok(files.length > 0)
  const portraitIds = portraits
    .filter(file => /\.(jpg|jpeg|png|webp|avif|gif)$/i.test(file))
    .map(file => file.replace(/\.[^.]+$/, ''))
    .sort()
  assert.deepEqual(files.map(file => file.slice(0, -3)), portraitIds, 'every portrait should have one Markdown profile')

  for (const file of files) {
    const id = file.slice(0, -3)
    const profile = parseCharacterProfile(await readFile(new URL(file, directory), 'utf8'))
    const portrait = portraits.find(name => name.replace(/\.[^.]+$/, '') === id)

    assert.equal(profile.name, id, `${file} should use its filename as its character ID`)
    assert.ok(portrait, `${file} should match a portrait`)
    assert.ok((await readFile(new URL(portrait, portraitDirectory))).length > 0)
  }
})

test('Markdown biography parsing preserves paragraph breaks and dialogue spacing', () => {
  const markdown = `---
name: "測試角色"
age: ""
affiliation: ""
specialties: []
projects: []
---
## 人物介紹正文

第一段。

「獨立對話。」

最後一段。`
  const profile = parseCharacterProfile(markdown)
  assert.equal(profile.biography, '第一段。\n\n「獨立對話。」\n\n最後一段。')
})
