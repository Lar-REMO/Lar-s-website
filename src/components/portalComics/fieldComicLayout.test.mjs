import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildTextStyle } from '../../dev/textEditorStore.js'

// Values recovered from the author's normal local browser, not a new layout.
for (const [page, offsets] of [['natural', [[-113, 4], [-150, 34]]], ['human', [[-135, 24], [-140, 7]]]]) {
  test(`${page} comic publishes both approved dialogue layouts without editor storage`, () => {
    const config = JSON.parse(readFileSync(new URL(`./${page}ComicTextConfig.json`, import.meta.url)))
    assert.equal(Object.keys(config.registered).length, 2)
    for (const [index, offset] of offsets.entries()) {
      const values = config.registered[`${page}-comic-dialogue-${index + 1}`]
      const style = buildTextStyle({ defaults: values, values,
        coordinateSpace: values.coordinateSpace,
        sourceDefaultKeys: Object.keys(values).filter(key => values[key] !== null) })
      assert.equal(style.translate, `${offset[0]}px ${offset[1]}px`)
      assert.equal(style.fontSize, '32px')
      assert.equal(style.fontFamily, 'var(--sans)')
      assert.equal(style.writingMode, 'vertical-rl')
      assert.equal(style.lineHeight, 1.2)
      assert.equal(style.letterSpacing, '0px')
      assert.equal(style.width, `${values.width}px`)
      assert.equal(style.height, `${values.height}px`)
    }
  })
}
