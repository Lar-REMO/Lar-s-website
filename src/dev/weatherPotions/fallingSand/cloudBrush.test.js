import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, setInput, stopInput, stepWorld } from './simulation.js'
import { paintStroke } from './brush.js'
import { brushSettings } from './brushSettings.js'
import { cloudCapacity, spawnAt } from './weather.js'
import { MATERIAL as M, RULES as R } from './config.js'

const mass=w=>[M.CLOUD,M.WATER,M.SNOW,M.ICE,M.STEAM].reduce((n,k)=>n+w.counts[k],0)
function fullClouds() {
  const w=createWorld({columns:60,rows:60})
  w.material.fill(M.AIR);w.counts.fill(0);w.counts[M.AIR]=w.material.length
  for(let n=0;n<cloudCapacity(w);n++) {
    const i=(1+Math.floor(n/58))*60+1+n%58
    w.material[i]=M.CLOUD;w.counts[M.CLOUD]++;w.counts[M.AIR]--
    w.age[i]=100+n;w.tint[i]=n%256
  }
  return w
}
test('tap and sparse/coalesced fast drags immediately leave a connected cloud footprint for every size',()=>{
  const counts=[]
  for(const size of ['small','medium','large']) {
    const w=createWorld(),before=w.cloudAdded
    assert.ok(paintStroke(w,'cloud',null,{x:15,y:43},.45,true,size)>=3)
    counts.push(w.cloudAdded-before)
    assert.ok(paintStroke(w,'cloud',{x:15,y:43},{x:195,y:43},.45,false,size)>0)
    for(let x=15;x<=195;x++)assert.equal(w.material[43*w.columns+x],M.CLOUD,`${size}: gap ${x}`)
    assert.ok(w.counts[M.CLOUD]<=cloudCapacity(w))
  }
  assert.ok(counts[0]<counts[1]&&counts[1]<counts[2],String(counts))
})
test('repeated samples in one tick do not multiply the stationary stamp',()=>{
  const w=createWorld(),point={x:110,y:43}
  paintStroke(w,'cloud',null,point,.45,true,'large')
  const added=w.cloudAdded
  for(let n=0;n<200;n++)paintStroke(w,'cloud',point,point,.45,false,'large')
  assert.equal(w.cloudAdded,added)
})
test('large stationary cloud brush starts strongly, continues for ten seconds, and stops on release',()=>{
  const w=createWorld(),at={x:110,y:43},size='large'
  paintStroke(w,'cloud',null,at,.45,true,size)
  setInput(w,'cloud',{...at,mode:'brush',brushSize:size},.45)
  let previous=w.cloudAdded
  for(let second=0;second<10;second++) {
    for(let f=0;f<R.fps;f++)stepWorld(w)
    assert.ok(w.cloudAdded>previous,`stopped at second ${second+1}`)
    if(second===0)assert.ok(w.cloudAdded-previous>200)
    previous=w.cloudAdded
  }
  stopInput(w);for(let f=0;f<30;f++)stepWorld(w)
  assert.equal(w.cloudAdded,previous)
})
test('capacity pressure reuses old distant clouds without losing water or resetting maturity',()=>{
  const w=fullClouds(),before=mass(w),injected=w.injected,added=w.cloudAdded
  const destination=22*w.columns+45
  const oldest=Math.max(...w.age)
  assert.equal(spawnAt(w,'cloud',45,22,true,2),true)
  assert.equal(w.material[destination],M.CLOUD)
  assert.equal(w.age[destination],oldest)
  assert.equal(w.counts[M.CLOUD],cloudCapacity(w))
  assert.equal(mass(w),before);assert.equal(w.injected,injected);assert.equal(w.cloudAdded,added)
  const actual=new Uint32Array(w.counts.length)
  for(const kind of w.material)actual[kind]++
  assert.deepEqual(w.counts,actual)
})
test('near-capacity brush retains its full emission rate instead of dividing remaining space by maturity time',()=>{
  const w=fullClouds(),before=w.moves
  setInput(w,'cloud',{x:45,y:22,mode:'brush',brushSize:'small'},.45)
  // One second in one fixed input location: mature-cloud pressure must not
  // reduce the requested rate to zero. No physics movement obscures the count.
  return import('./weather.js').then(({inject})=>{
    for(let tick=0;tick<30;tick++){w.tick++;inject(w,1/30)}
    assert.ok(w.moves-before>=Math.floor(brushSettings('cloud',.45,'small').flow*w.columns/210)-1)
    assert.equal(w.counts[M.CLOUD],cloudCapacity(w))
  })
})
test('repeated ten-second sweeps keep painting under pressure and preserve accounting',()=>{
  const w=createWorld();let point={x:20,y:43}
  const initialMass=mass(w)
  for(let second=0;second<10;second++) {
    let placed=0
    for(let f=0;f<30;f++) {
      const next={x:20+((second*30+f)%60)*175/59,y:43+Math.floor(second/2)*4}
      placed+=paintStroke(w,'cloud',point,next,.45,false,'large')
      setInput(w,'cloud',{...next,mode:'brush',brushSize:'large'},.45)
      stepWorld(w);point=next
    }
    assert.ok(placed>0,`brush stopped during sweep ${second+1}`)
    assert.ok(w.counts[M.CLOUD]<=cloudCapacity(w))
  }
  assert.equal(mass(w),initialMass+w.cloudAdded)
  stopInput(w);const added=w.cloudAdded
  for(let n=0;n<30;n++)stepWorld(w)
  assert.equal(w.cloudAdded,added)
})
