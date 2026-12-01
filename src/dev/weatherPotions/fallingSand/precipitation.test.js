import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MATERIAL as M, RULES as R } from './config.js'
import { createWorld, setInput, stepWorld, stopInput } from './simulation.js'
import { spawnAt, precipitationTemperature, precipitationMaterial, snowProbability, applyLocalTemperature, cloudCapacity } from './weather.js'
import { change, updateMaterials } from './materials.js'
import { paintStroke } from './brush.js'

function empty(){
  const w=createWorld({columns:60,rows:60});w.material.fill(M.AIR);w.counts.fill(0);w.counts[M.AIR]=3600
  w.updated.fill(0);w.origin.fill(0);w.age.fill(0);w.temperatureGrid.fill(18);return w
}
const mass=w=>[M.WATER,M.SNOW,M.ICE,M.STEAM,M.CLOUD].reduce((n,k)=>n+w.counts[k],0)
function ratio(temp){const w=createWorld();let snow=0;for(let n=0;n<10000;n++)snow+=precipitationMaterial(w,temp)===M.SNOW;return snow/10000}

test('snow fraction follows temperature continuously, with only a narrow freezing-point mix',()=>{
  assert.equal(ratio(-5),1);assert.equal(ratio(5),0)
  const values=[-.75,0,.75].map(ratio)
  assert.ok(values[0]>.8 && values[1]>.45 && values[1]<.55 && values[2]<.2)
  assert.ok(values[0]>values[1] && values[1]>values[2])
  assert.equal(snowProbability(-1),1);assert.equal(snowProbability(1),0)
})
test('rain sources use the live local formation temperature',()=>{
  for(const type of ['rain'])for(const temp of [-10,10]){
    const w=empty();w.temperature=temp
    assert.ok(spawnAt(w,type,20,45,true))
    assert.equal(w.material[45*60+20],temp<0?M.SNOW:M.WATER)
    assert.equal(w.temperatureGrid[45*60+20],temp)
  }
  const w=empty();w.temperature=10
  applyLocalTemperature(w,45*60+20,-20)
  assert.equal(precipitationTemperature(w,20,45),-10)
  spawnAt(w,'rain',20,45,true);assert.equal(w.material[45*60+20],M.SNOW)
})
test('rain at normal ambient temperature remains rain in the upper atmosphere; cold air still produces snow',()=>{
  const warm=createWorld();warm.temperature=18
  assert.ok(spawnAt(warm,'rain',20,2,true))
  assert.ok(precipitationTemperature(warm,20,2)>R.precipitationMixBand)
  assert.equal(warm.material[2*warm.columns+20],M.WATER)
  const cold=createWorld();cold.temperature=-10
  assert.ok(spawnAt(cold,'rain',20,2,true))
  assert.ok(precipitationTemperature(cold,20,2)<-R.precipitationMixBand)
  assert.equal(cold.material[2*cold.columns+20],M.SNOW)
})
test('cold brush retains its local cooling alongside direct magical snowfall',()=>{
  const w=createWorld();w.temperature=1
  paintStroke(w,'cold',null,{x:150,y:100},1,true)
  assert.ok(w.snowAdded>w.rainAdded);assert.equal(w.material[100*w.columns+150],M.SNOW)
  const offset=w.thermalOffset[100*w.columns+150]
  assert.ok(offset<0);w.tick+=R.fps*R.localThermalSeconds
  assert.ok(precipitationTemperature(w,150,100)>w.temperature+offset)
})
test('cloud precipitation uses live air rather than its stale particle temperature',()=>{
  for(const temp of [-10,35]){
    const w=empty();w.temperature=temp
    for(let y=10;y<15;y++)for(let x=10;x<20;x++){
      const i=y*60+x;change(w,i,M.CLOUD);w.age[i]=400;w.temperatureGrid[i]=temp<0?40:-30
    }
    const before=mass(w)
    for(let n=0;n<90;n++)stepWorld(w)
    assert.ok(w.naturalRain>0)
    if(temp<0)assert.ok(w.counts[M.SNOW]>0)
    else assert.equal(w.counts[M.SNOW],0)
    assert.equal(mass(w),before)
  }
})
test('cloud injection has a world-scaled cap and does not add water beyond that limit',()=>{
  const w=empty(),limit=cloudCapacity(w)
  for(let n=0;n<limit;n++) {
    const x=1+n%(w.columns-2),y=1+Math.floor(n/(w.columns-2))
    change(w,y*w.columns+x,M.CLOUD)
  }
  const massBefore=mass(w)
  assert.equal(w.counts[M.CLOUD],limit)
  assert.equal(spawnAt(w,'cloud',30,10,false),false)
  assert.equal(w.counts[M.CLOUD],limit)
  assert.equal(mass(w),massBefore)
})
test('cloud brush continues for ten seconds without capacity throttling and retains natural rain',()=>{
  const w=createWorld(),capacity=cloudCapacity(w)
  setInput(w,'cloud',{x:105,y:45,mode:'brush',brushSize:'large'},.45)
  let previousAdded=w.cloudAdded
  for(let second=1;second<=10;second++) {
    for(let frame=0;frame<R.fps;frame++)stepWorld(w)
    assert.ok(w.cloudAdded>previousAdded,`cloud input stopped during second ${second}`)
    assert.ok(w.counts[M.CLOUD]<=capacity,`cloud capacity exceeded at second ${second}`)
    previousAdded=w.cloudAdded
  }
  for(let frame=0;frame<12*R.fps;frame++)stepWorld(w)
  assert.ok(w.naturalRain>0)
  assert.ok(w.cloudAdded>previousAdded,'cloud input should refill capacity released by natural rain')
  assert.ok(w.counts[M.CLOUD]<=capacity)
  assert.equal(w.input?.type,'cloud')
  const injected=w.cloudAdded
  stopInput(w)
  for(let frame=0;frame<R.fps;frame++)stepWorld(w)
  assert.equal(w.cloudAdded,injected,'release stops further cloud injection')
})
test('steam waits as vapor while the cloud layer is full',()=>{
  const w=empty(),limit=cloudCapacity(w)
  for(let n=0;n<limit;n++) {
    const x=1+n%(w.columns-2),y=1+Math.floor(n/(w.columns-2))
    change(w,y*w.columns+x,M.CLOUD)
  }
  const vapor=20*w.columns+30
  change(w,vapor,M.STEAM);w.age[vapor]=100;w.tick=1
  w.updated.fill(w.tick);w.updated[vapor]=0
  updateMaterials(w)
  assert.equal(w.counts[M.CLOUD],limit)
  assert.equal(w.counts[M.STEAM],1)
})
test('airborne rain becomes snow in cold air without freezing the sky into ice',()=>{
  const w=empty();w.temperature=-25
  spawnAt(w,'rain',20,8,true)
  // Start as an already-formed warm raindrop, entering a newly cold air mass.
  change(w,8*60+20,M.WATER);w.temperatureGrid[8*60+20]=12;w.origin[8*60+20]=4
  for(let n=0;n<15;n++)stepWorld(w)
  assert.equal(w.counts[M.SNOW],1);assert.equal(w.counts[M.ICE],0);assert.equal(mass(w),1)
})
test('snow melts in warm air and all phase changes conserve water-family cells',()=>{
  const w=empty();w.temperature=30
  for(let x=5;x<55;x++){change(w,5*60+x,M.SNOW);w.temperatureGrid[5*60+x]=25;w.origin[5*60+x]=4}
  for(let n=0;n<60;n++)stepWorld(w)
  assert.ok(w.melted>0);assert.ok(w.counts[M.WATER]>0);assert.equal(mass(w),50)
})
test('cold potion immediately produces only snow at warm temperatures while retaining global cooling',()=>{
  const w=createWorld();w.temperature=30
  setInput(w,'cold',{x:150,y:100,mode:'brush',brushSize:'medium'},1)
  for(let n=0;n<5*R.fps;n++)stepWorld(w)
  assert.ok(w.snowAdded>0);assert.equal(w.rainAdded,0);assert.ok(w.temperature<30)
})
test('magical snow remains snow while airborne in warm air; ordinary snow still melts',()=>{
  const magic=empty(),ordinary=empty()
  for(const w of [magic,ordinary]){
    w.temperature=35
    for(let x=5;x<55;x++)spawnAt(w,'cold',x,3,true)
  }
  for(let i=0;i<ordinary.material.length;i++)if(ordinary.material[i]===M.SNOW)ordinary.origin[i]=4
  for(let n=0;n<60;n++){stepWorld(magic);stepWorld(ordinary)}
  assert.equal(magic.counts[M.SNOW],50);assert.equal(magic.melted,0)
  assert.ok(ordinary.melted>0);assert.equal(mass(magic),50);assert.equal(mass(ordinary),50)
})
test('magical snow visibly accumulates, waits after settling, then thaws gradually without changing water mass',()=>{
  const w=empty();w.temperature=35
  for(let x=0;x<60;x++){const i=48*60+x;change(w,i,M.ROCK);w.origin[i]=2}
  for(let x=5;x<55;x++)spawnAt(w,'cold',x,47,true)
  for(let n=0;n<5*R.fps;n++)stepWorld(w)
  assert.equal(w.counts[M.SNOW],50);assert.equal(w.melted,0)
  for(let n=0;n<4*R.fps;n++)stepWorld(w)
  assert.ok(w.counts[M.SNOW]>0 && w.counts[M.SNOW]<50);assert.ok(w.melted>0)
  assert.equal(mass(w),50)
  for(let n=0;n<40*R.fps;n++)stepWorld(w)
  assert.equal(w.counts[M.SNOW],0);assert.equal(mass(w),50)
})
