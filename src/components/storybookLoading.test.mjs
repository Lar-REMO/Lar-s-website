import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
const source=readFileSync(new URL('./ComicIntro.jsx',import.meta.url),'utf8')
const block=source.slice(source.indexOf('    const controller = new AbortController()'),source.indexOf('\n  }, [initialItems])'))
const flush=()=>new Promise(r=>setImmediate(r))
function fixture(){
 const images=[],fetches=[],phases=[]
 const context={AbortController,DOMException,Promise,Image:class{
  constructor(){images.push(this)}
  decode(){return new Promise((resolve,reject)=>{this.resolve=resolve;this.reject=reject})}
 },fetch(url){fetches.push(url);return Promise.resolve({ok:true,blob:()=>Promise.resolve('book-blob')})},
 initialItems:[{id:'openbook',src:'/openbook'},...Array.from({length:4},(_,i)=>({id:`storypage${i+1}-1`,src:`/page${i+1}`}))],
 STORY_ENTRANCE_ITEMS:['openbook'],bookAnime:'/book-animation',bookBlobRef:{current:null},assetsRef:{current:null},mountedRef:{current:false},setPhase(p){phases.push(p)}}
 vm.createContext(context);vm.runInContext(`globalThis.cleanup=(()=>{${block}\n})()`,context)
 return {context,images,fetches,phases}
}
test('only entrance and first page gate entry; later pages and book are shared on demand',async()=>{
 const f=fixture();assert.equal(f.images.length,2);assert.deepEqual(f.fetches,[])
 f.images.forEach(i=>i.resolve());await flush();assert.deepEqual(f.phases,['entering'])
 const p=f.context.assetsRef.current.page(2),again=f.context.assetsRef.current.page(2)
 assert.equal(f.images.length,3);assert.equal(f.images[2].src,'/page2')
 f.images[2].resolve();await Promise.all([p,again]);await Promise.all([f.context.assetsRef.current.book(),f.context.assetsRef.current.book()])
 assert.deepEqual(f.fetches,['/book-animation']);assert.equal(f.context.bookBlobRef.current,'book-blob')
 f.context.cleanup()
})
test('late decode cannot change entry phase after cleanup, including StrictMode remount',async()=>{
 const f=fixture();f.context.cleanup();f.context.mountedRef.current=true
 f.images.forEach(i=>i.resolve());await flush();assert.deepEqual(f.phases,[])
})
