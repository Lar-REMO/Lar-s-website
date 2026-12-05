import test from 'node:test'
import assert from 'node:assert/strict'
import { createPresentationClock } from './portraitGate.js'
test('presentation clock preserves animation progress across repeated rotations',()=>{
 let real=100;const clock=createPresentationClock(()=>real)
 assert.equal(clock.now(),100);clock.pause();real=900;clock.pause()
 assert.equal(clock.now(),100);clock.resume();assert.equal(clock.now(),100)
 real=1000;assert.equal(clock.now(),200);clock.pause();real=2000;clock.resume()
 assert.equal(clock.now(),200);assert.equal(clock.now(2050),250)
})
