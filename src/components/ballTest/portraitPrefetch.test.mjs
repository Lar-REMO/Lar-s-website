import test from 'node:test'
import assert from 'node:assert/strict'
import { prefetchPortrait } from './portraitPrefetch.js'
const pair = id => ({bodyUrl:`${id}-body`,faceUrl:`${id}-face`})
test('one upcoming cue waits for idle and never reloads the retained body',async()=>{
  const calls=[];let run
  const current=pair('current'),next={...current,faceUrl:'next-face'}
  const job=prefetchPortrait(current,next,url=>{calls.push(url);return Promise.resolve()},callback=>{run=callback;return()=>{}})
  assert.deepEqual(calls,[])
  run();await job.finished
  assert.deepEqual(calls,['next-face'])
})
test('switching session cancels queued prefetch and failures remain owned by display requests',async()=>{
  const calls=[];let run,cancelled=false
  const job=prefetchPortrait(pair('current'),pair('old-work'),url=>{calls.push(url);return Promise.resolve()},callback=>{run=callback;return()=>{cancelled=true}})
  job.cancel();run();await job.finished
  assert.equal(cancelled,true);assert.equal(calls.length,0)
  await prefetchPortrait(pair('current'),pair('next'),()=>Promise.reject(Error('decode'))).finished
})
