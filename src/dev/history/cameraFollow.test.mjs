import test from 'node:test'
import assert from 'node:assert/strict'
import { followWheelCamera as follow } from './cameraFollow.js'

test('discrete wheel destinations are approached monotonically without extra travel', () => {
  let camera=1
  const first=follow(camera,.5,1/60,8000)
  assert.ok(first<1 && first>.5)
  for(let frame=0;frame<100;frame++) {
    const next=follow(camera,.5,1/60,8000)
    assert.ok(next<=camera && next>=.5)
    camera=next
  }
  assert.equal(camera,.5)
})
test('equal elapsed time gives equal motion at 60 and 120 Hz', () => {
  let a=1,b=1
  for(let i=0;i<12;i++)a=follow(a,0,1/60,8000)
  for(let i=0;i<24;i++)b=follow(b,0,1/120,8000)
  assert.ok(Math.abs(a-b)<1e-12)
})
test('reversal is immediate, endpoints snap exactly, and reduced motion stays direct', () => {
  const camera=follow(1,0,1/60,8000)
  assert.ok(follow(camera,1,1/60,8000)>camera)
  assert.equal(follow(.00001,0,1/60,8000),0)
  assert.equal(follow(.99999,1,1/60,8000),1)
  assert.equal(follow(1,0,1/60,8000,true),0)
  assert.equal(follow(1,0,1/60,0),0)
})
