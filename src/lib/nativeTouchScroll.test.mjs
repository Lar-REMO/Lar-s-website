import test from 'node:test'
import assert from 'node:assert/strict'
import { installNativeTouchScroll,nativeScrollSurface } from './nativeTouchScroll.js'

function fixture(custom=false) {
  const doc=new EventTarget()
  const surface={scrollHeight:500,clientHeight:100,closest:()=>null,contains:node=>node===target}
  const target={parentElement:surface,closest:query=>custom&&query.includes('canvas')?target:null}
  const style=node=>({overflowY:node===surface?'auto':'visible',overflowX:'visible'})
  let time=0
  const dispose=installNativeTouchScroll(doc,{style,now:()=>time})
  function send(type,extra={}) {
    const event=new Event(type,{cancelable:true})
    Object.defineProperty(event,'target',{value:target})
    Object.assign(event,{pointerType:'touch',pointerId:1,isPrimary:true,clientX:0,clientY:0,detail:1,...extra})
    doc.dispatchEvent(event);return event
  }
  return {doc,send,dispose,target,surface,style,advance:ms=>time+=ms}
}
test('native pan is never prevented or captured; only its trailing click is suppressed',()=>{
  const {send,dispose}=fixture()
  assert.equal(send('pointerdown').defaultPrevented,false)
  assert.equal(send('pointermove',{clientY:60}).defaultPrevented,false)
  send('pointercancel',{clientY:60})
  assert.equal(send('click').defaultPrevented,true)
  send('pointerdown');send('pointerup')
  assert.equal(send('click').defaultPrevented,false,'fresh tap immediately after scrolling works')
  dispose()
})
test('desktop, keyboard, dedicated canvases and cleanup cannot be intercepted',()=>{
  const f=fixture()
  f.send('pointerdown');f.send('pointermove',{clientY:60});f.send('pointerup',{clientY:60})
  assert.equal(f.send('click',{detail:0}).defaultPrevented,false)
  f.send('pointerdown',{pointerType:'mouse'})
  assert.equal(f.send('click').defaultPrevented,false)
  f.dispose();f.send('pointerdown');f.send('pointermove',{clientY:80})
  assert.equal(f.send('click').defaultPrevented,false)
  const canvas=fixture(true)
  assert.equal(nativeScrollSurface(canvas.target,canvas.doc,canvas.style),null)
  canvas.send('pointerdown');canvas.send('pointermove',{clientY:80})
  assert.equal(canvas.send('click').defaultPrevented,false)
  canvas.dispose()
})
