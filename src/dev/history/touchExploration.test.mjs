import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { eraStops, nextEra, createHistoryTouch } from './touchExploration.js'
import { HISTORY_LABELS } from './labels.js'

const placements=JSON.parse(fs.readFileSync(new URL('./placements.json',import.meta.url)))
const stops=eraStops(placements,HISTORY_LABELS)
test('chronological stops use all eighteen actual people, not lexical asset order, with unchanged endpoints',()=>{
  assert.deepEqual(stops.map(s=>s.id),Array.from({length:18},(_,i)=>`people-${i+1}`))
  assert.equal(stops[0].camera,1);assert.equal(stops.at(-1).camera,0)
  for(let i=1;i<stops.length;i++)assert.ok(stops[i].camera<stops[i-1].camera)
  assert.equal(nextEra(stops,1,true),stops[1].camera)
  assert.equal(nextEra(stops,0,true),0)
  assert.equal(nextEra(stops,1,false),1)
  assert.equal(nextEra(stops,stops[9].camera,false),stops[8].camera)
})

function fixture(callbacks={}) {
  const capture=new Set(),taps=[],swipes=[]
  const target={setPointerCapture:id=>capture.add(id),hasPointerCapture:id=>capture.has(id),releasePointerCapture:id=>capture.delete(id)}
  const controller=createHistoryTouch({tap:(...v)=>taps.push(v),swipe:(...v)=>swipes.push(v),now:()=>100,...callbacks})
  const event=(x,y,extra={})=>({pointerId:1,pointerType:'touch',button:0,isPrimary:true,clientX:x,clientY:y,currentTarget:target,target:{closest:()=>false},detail:1,preventDefault(){this.prevented=true},stopPropagation(){this.stopped=true},...extra})
  return {controller,event,capture,taps,swipes}
}
test('a tap is delivered once, jitter is allowed, and synthetic click cannot activate another feature',()=>{
  const {controller:c,event:e,taps,swipes,capture}=fixture()
  c.start(e(10,20));c.move(e(12,22));c.end(e(12,22));c.end(e(12,22))
  assert.deepEqual(taps,[[12,22]]);assert.deepEqual(swipes,[]);assert.equal(capture.size,0)
  const click=e(12,22);c.click(click);assert.equal(click.prevented,true)
  const keyboard=e(0,0,{detail:0});c.click(keyboard);assert.equal(keyboard.prevented,undefined)
})
test('right swipe advances once on release; left swipe reverses; long gestures cannot skip eras',()=>{
  const {controller:c,event:e,swipes,taps}=fixture()
  c.start(e(50,50));for(let x=60;x<=1000;x+=10)c.move(e(x,50))
  assert.equal(swipes.length,0)
  c.end(e(1000,50));c.end(e(1000,50));assert.deepEqual(swipes,[[true,950]])
  c.start(e(100,50));c.move(e(20,50));c.end(e(20,50))
  assert.deepEqual(swipes.at(-1),[false,80]);assert.deepEqual(taps,[])
})
test('short/vertical drags, out-and-back movement, pinch and cancellation neither tap nor navigate',()=>{
  for(const end of [[20,0],[20,100],[0,0]]) {
    const {controller:c,event:e,taps,swipes}=fixture()
    c.start(e(0,0));c.move(e(20,100));c.end(e(...end))
    assert.deepEqual(taps,[]);assert.deepEqual(swipes,[])
  }
  const {controller:c,event:e,capture,taps,swipes}=fixture()
  c.start(e(0,0));c.start(e(20,0,{pointerId:2,isPrimary:false}));c.end(e(100,0))
  assert.equal(capture.size,0)
  c.start(e(0,0));c.cancel(e(100,0));c.end(e(100,0))
  assert.deepEqual(taps,[]);assert.deepEqual(swipes,[])
  c.start(e(0,0,{pointerType:'mouse'}));c.end(e(100,0,{pointerType:'mouse'}))
  assert.deepEqual(swipes,[])
})

test('native controls keep their click and never become panorama taps or captures',()=>{
  const {controller:c,event:e,taps,swipes,capture}=fixture()
  c.start(e(0,0));c.move(e(100,0));c.end(e(100,0))
  const button=e(5,5,{target:{closest:()=>true}})
  c.start(button);c.end(button);c.click(button)
  assert.equal(button.prevented,undefined)
  assert.equal(capture.size,0)
  assert.deepEqual(taps,[])
  assert.equal(swipes.length,1)
})

test('swipe decoding is prepared once per direction without navigating before release',()=>{
  const prepared=[]
  const {controller:c,event:e,swipes}=fixture({prepareSwipe:forward=>prepared.push(forward)})
  c.start(e(0,0));c.move(e(20,0));assert.deepEqual(prepared,[])
  c.move(e(50,0));c.move(e(90,0));assert.deepEqual(prepared,[true])
  c.move(e(-60,0));assert.deepEqual(prepared,[true,false])
  assert.deepEqual(swipes,[])
  c.end(e(-60,0));assert.deepEqual(swipes,[[false,60]])
})

test('actual page touch callbacks reuse hover selection, close on blank, reset on swipe and leave desktop wheel separate',()=>{
  const source=fs.readFileSync(new URL('./HistoryTest.jsx',import.meta.url),'utf8')
  const block=source.slice(source.indexOf('    const touch = createHistoryTouch('),source.indexOf('    function preference()'))
  const context={createHistoryTouch,nextEra,stops,disabledRef:{current:false},ready:true,touchMode:false,touchSelected:-1,hovered:-1,pointerIntent:true,mouse:[0,0],lastPointer:null,ignoreMouseUntil:0,lastWheel:0,arrowDismissed:false,entryRequested:0,target:1,camera:1,touchTransition:null,
    max:1000,width:844,scale:1,touchDevice:false,preparedTouch:null,required:()=>[],loader:{prioritize(){}},
    clock:{now:()=>100},performance:{now:()=>100},pickPerson:x=>x===10?3:x===20?7:-1,request(){},gesture:{input:()=>false},requestEntry(){throw Error('Unexpected entry')},arrow:{current:{dataset:{}}},
  }
  vm.createContext(context)
  vm.runInContext(block+'\nglobalThis.input=touch',context)
  const {event:e}=fixture()
  for(const [x,expected] of [[10,3],[20,7],[99,-1]]) {
    context.input.start(e(x,0));context.input.end(e(x,0));assert.equal(context.touchSelected,expected);assert.equal(context.hovered,expected)
  }
  context.input.start(e(0,0));context.input.move(e(100,0));context.input.end(e(100,0))
  assert.equal(context.target,stops[1].camera);assert.equal(context.touchSelected,-1)
  context.input.start(e(0,0));context.input.move(e(100,0));context.input.end(e(100,0))
  assert.equal(context.target,stops[2].camera)
  assert.ok(source.includes('const travel = Math.abs(dx) > Math.abs(dy) ? dx : -dy'),'desktop wheel mapping remains intact')
})

test('mobile warms only adjacent eras and preserves finger-down priority without draining the panorama',async()=>{
  const {createImageLoader}=await import('./imageLoader.js')
  const started=[],finish=[]
  const assets=Array.from({length:5},(_,i)=>({x:i*100,width:20,src:`/${i}.PNG`}))
  const nodes=assets.map((_,i)=>({dataset:{},naturalWidth:100,naturalHeight:100,
    set src(value){started.push(i)},decode(){return new Promise(resolve=>{finish[i]=resolve})}}))
  const source=fs.readFileSync(new URL('./HistoryTest.jsx',import.meta.url),'utf8')
  const block=source.slice(source.indexOf('    const loader = createImageLoader('),source.indexOf('    function pickPerson('))
  const context={createImageLoader,ASSETS:assets,nodes,alive:true,request(){},touchDevice:true,
    ready:true,nextEra,stops:[1,.75,.5,.25,0].map(camera=>({camera})),visible:true,clock:{now:()=>1000},reduced:{matches:false},openingStart:0,openingDuration:0,performance:{now:()=>1000},
    camera:1,target:1,preparedTouch:null,touchTransition:null,max:400,width:80,scale:1,priorityKey:'',
    required:(at,margin)=>assets.flatMap((a,i)=>a.x+a.width>=at*400-margin&&a.x<=at*400+80+margin?[i]:[]),
  }
  vm.createContext(context)
  vm.runInContext(block+'\nglobalThis.prefetch=prioritize;globalThis.imageLoader=loader',context)
  context.prefetch()
  assert.deepEqual(started,[4,3],'only the current and adjacent era start')
  finish[4]();await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(started,[4,3],'idle mobile must not decode the distant scene')
  context.preparedTouch=.75
  context.prefetch()
  assert.deepEqual(started,[4,3],'finger-down prefetch loads the next stop')
  context.priorityKey='';context.prefetch()
  finish[3]();await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(started,[4,3],'a stationary frame retains prefetch without draining the whole queue')
  assert.equal(context.imageLoader.state[0],'queued')
  assert.equal(context.camera,1,'preloading must not move the camera before release')
  context.preparedTouch=null;context.camera=context.target=.75
  context.prefetch()
  assert.deepEqual(started,[4,3,2],'settling advances the bounded lookahead by one era')
  assert.equal(context.imageLoader.state[0],'queued')
  assert.equal(context.imageLoader.state[1],'queued')
  context.imageLoader.dispose()
})
