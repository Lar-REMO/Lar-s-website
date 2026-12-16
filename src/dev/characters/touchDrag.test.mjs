import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

function fixture() {
 const source=readFileSync(new URL('./InfinitePortraits.jsx',import.meta.url),'utf8')
 const block=source.slice(source.indexOf('    const down = event =>'),source.indexOf('    const click = event =>'))
 const captures=new Set()
 const element={classList:{add(){},remove(){}},setPointerCapture:id=>captures.add(id),hasPointerCapture:id=>captures.has(id),releasePointerCapture:id=>captures.delete(id)}
 const context={api:{current:{paused:false}},drag:null,moved:false,suppressUntil:0,targetX:24,targetY:26,element,requestPaint(){},Date:{now:()=>1000}}
 vm.createContext(context);vm.runInContext(block+'\nglobalThis.handlers={down,move,end}',context)
 const event=(type,x,target=element)=>({type,target,pointerId:1,pointerType:'touch',isPrimary:true,button:0,clientX:x,clientY:30})
 return {context,event,element,captures}
}
test('transferring implicit touch capture from a card does not terminate the wall drag',()=>{
 const {context:c,event:e,captures}=fixture()
 c.handlers.down(e('pointerdown',20))
 c.handlers.move(e('pointermove',30))
 c.handlers.end(e('lostpointercapture',30,{}))
 assert.equal(c.drag.id,1)
 assert.ok(captures.has(1))
 c.handlers.move(e('pointermove',160))
 assert.equal(c.targetX,164)
 c.handlers.end(e('pointerup',160))
 assert.equal(c.drag,null)
 assert.equal(captures.size,0)
 assert.equal(c.suppressUntil,1350)
})
test('the viewport losing capture or a cancelled pointer still ends dragging',()=>{
 for(const type of ['lostpointercapture','pointercancel']){
  const {context:c,event:e}=fixture()
  c.handlers.down(e('pointerdown',20));c.handlers.move(e('pointermove',40));c.handlers.end(e(type,40))
  assert.equal(c.drag,null)
 }
})
