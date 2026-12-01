import test from 'node:test'
import assert from 'node:assert/strict'
import {createPageLoader,installPageIntentPreload} from './pagePreload.js'

test('intent and navigation share the same in-flight module and successful result',async()=>{
 let resolve,calls=0;const module={default:()=>null},load=createPageLoader(()=>{calls++;return new Promise(done=>{resolve=done})})
 const hover=load(),navigation=load();assert.equal(hover,navigation);await Promise.resolve();assert.equal(calls,1);resolve(module);assert.equal(await navigation,module);assert.equal(await load(),module);assert.equal(calls,1)
})
test('failed speculative import can recover on actual navigation',async()=>{
 let calls=0;const module={default:()=>null},load=createPageLoader(()=>{if(++calls===1)throw Error('offline');return module})
 await assert.rejects(load(),/offline/);assert.equal(await load(),module);assert.equal(calls,2)
})
test('prefetch is driven by active pointer or keyboard intent and releases listeners',()=>{
 const listeners=new Map(),calls=[],document={addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:(name,fn)=>{assert.equal(listeners.get(name),fn);listeners.delete(name)}}
 const clean=installPageIntentPreload(document,(screen,tool)=>calls.push({screen,tool}))
 const target=link=>({closest:()=>link}),link={dataset:{preloadTool:'potion'},closest:()=>null}
 listeners.get('pointerover')({target:target(null)})
 listeners.get('pointerover')({pointerType:'touch',target:target(link)})
 listeners.get('focusin')({target:target({...link,disabled:true})})
 listeners.get('focusin')({target:target({...link,closest:()=>({inert:true})})})
 assert.equal(calls.length,0)
 listeners.get('pointerover')({pointerType:'mouse',target:target(link)})
 listeners.get('focusin')({target:target({...link,dataset:{preloadScreen:'home'}})})
 assert.deepEqual(calls,[{screen:undefined,tool:'potion'},{screen:'home',tool:undefined}]);clean();assert.equal(listeners.size,0)
})
