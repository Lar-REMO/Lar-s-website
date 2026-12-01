import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'

test('published note actions keep authored placement without DEV editor styles and preserve visibility rules',async()=>{
 const server=await createServer({plugins:[{name:'note-production-editor-fixture',enforce:'pre',transform(code,id){
  if(id.endsWith('/src/dev/useEditableText.js'))return{code:'let style; export const setEditorStyle=value=>{style=value}; export const useEditableText=()=>({ref:null,props:style?{style}:{},text:undefined})',map:null}
  if(id.endsWith('/src/dev/textEditorStore.js'))return{code:'export const useTextEditorState=()=>({data:{}})',map:null}
 }}],server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'})
 try{
  const {default:Stack}=await server.ssrLoadModule('/src/components/BigIntroductionStack.jsx')
  const {setEditorStyle}=await server.ssrLoadModule('/src/dev/useEditableText.js')
  const note=id=>({interactionId:id,imageSrc:'/note.png',offsetX:0,offsetY:0,rotation:0})
  const render=(id,props={})=>renderToStaticMarkup(createElement(Stack,{stack:[note(id)],isOpen:true,actions:{interactionId:id,replayableStory:true},...props}))
  for(const[id,x,y]of[['globe',74.44,82.42],['telescope',74.33,80.57],['book-open1',74.66,80.76],['book-close1',74.86,81.33],['ball',74.53,82.26],['potion',74.56,81.65]]){
   const html=render(id);assert.match(html,new RegExp(`class="big-introduction-stack__actions" style="left:${x}%;top:${y}%`),id)
   assert.equal((html.match(/data-enter-for=/g)||[]).length,1);assert.match(html,/重播故事/)
  }
  assert.doesNotMatch(render('telescope',{actions:null}),/data-enter-for=/)
  assert.doesNotMatch(render('telescope',{isOpen:false}),/data-enter-for=/)
  assert.doesNotMatch(render('telescope',{actions:{interactionId:'ball'}}),/data-enter-for=/)
  assert.doesNotMatch(render('telescope',{stack:[note('telescope'),note('catcup')]}),/data-enter-for=/)
  assert.doesNotMatch(render('globe',{actions:{interactionId:'globe',replayableStory:false}}),/重播故事/)
  setEditorStyle({left:'65%',top:'77%'})
  const overridden=render('telescope').match(/<div[^>]*class="big-introduction-stack__actions"[^>]*>/)[0]
  assert.match(overridden,/style="left:65%;top:77%/)
 }finally{await server.close()}
})
