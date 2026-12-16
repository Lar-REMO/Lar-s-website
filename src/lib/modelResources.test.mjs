import test from 'node:test'
import assert from 'node:assert/strict'
import { ownModelResources, prepareModelTextures } from './modelResources.js'

test('teardown releases detached preset textures and shared bitmaps once, including late material clones', () => {
  const counts={geometry:0,material:0,clone:0,texture:0,image:0}
  const image={close(){counts.image++}}
  const texture={isTexture:true,image,dispose(){counts.texture++}}
  const material={map:texture,normalMap:texture,dispose(){counts.material++}}
  const geometry={dispose(){counts.geometry++}}
  const node={geometry,material}
  const root={traverse(fn){fn(node);fn(node)}}
  const owned=ownModelResources(root)
  material.map=null;material.normalMap=null
  node.material={map:texture,dispose(){counts.clone++}}
  owned.dispose();owned.dispose()
  assert.deepEqual(counts,{geometry:1,material:1,clone:1,texture:1,image:1})
})

test('images without an explicit close API are preserved safely', () => {
  let disposed=0
  const texture={isTexture:true,image:{width:4,height:4},dispose(){disposed++}}
  const node={material:{map:texture,dispose(){disposed++}}}
  ownModelResources({traverse(fn){fn(node)}}).dispose()
  assert.equal(disposed,2)
})

test('first draw preparation uploads shared visible maps once and skips removed or hidden materials', async () => {
  const map = {isTexture:true, image:{}}
  const hidden = {isTexture:true, image:{}}
  const root = {traverseVisible(visit) {
    visit({material: [{visible:true, map}, {visible:false, map:hidden}]})
    visit({material: {visible:true, normalMap:map, roughnessMap:null}})
  }}
  const uploads = []
  const controller = new AbortController()
  const renderer = {initTexture: value => uploads.push(value)}
  await prepareModelTextures(renderer, root, controller.signal)
  assert.deepEqual(uploads, [map])
  controller.abort()
  await prepareModelTextures(renderer, root, controller.signal)
  assert.equal(uploads.length, 1)
})
