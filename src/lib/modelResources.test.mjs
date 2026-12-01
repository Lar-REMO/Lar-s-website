import test from 'node:test'
import assert from 'node:assert/strict'
import { ownModelResources } from './modelResources.js'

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
