import test from 'node:test'
import assert from 'node:assert/strict'
import postcss from 'postcss'
import plugin,{referenceMedia,proportionalValue} from './desktopLandscapeCss.mjs'
import { publishedLayoutStyle } from '../src/edition/publishedLayoutStyle.js'
import { desktopRatio } from '../src/edition/desktopLayout.js'
import { geometry } from '../src/dev/characters/gridMath.js'
import { readFileSync } from 'node:fs'
import { layoutTiles } from '../src/components/main/revealConfig.js'
import { storyViewportStyle } from '../src/components/storybookViewport.js'

function matches(query,width,height,pointer) {
  return query.split(',').some(branch=>{
    let matches=true
    for(const item of branch.matchAll(/\(([^)]+)\)/g)) {
      const [key,value]=item[1].split(':').map(s=>s.trim())
      if(key==='orientation')matches&&=value===(width>height?'landscape':'portrait')
      else if(key==='pointer')matches&&=value===pointer
      else if(key.startsWith('min-')||key.startsWith('max-')) {
        const size=key.endsWith('width')?width:height
        matches&&=key.startsWith('min-')?size>=parseFloat(value):size<=parseFloat(value)
      }
    }
    return matches
  })
}
function values(root,selector,width,height,pointer) {
  const result={}
  root.walkRules(rule=>{
    if(rule.selector!==selector)return
    for(let p=rule.parent;p&&p!==root;p=p.parent)if(p.type==='atrule'&&p.name==='media'&&!matches(p.params,width,height,pointer))return
    rule.walkDecls(d=>result[d.prop]=d.value)
  })
  return result
}
test('phone uses proportional desktop composition while fine-pointer desktop keeps its original cascade',async()=>{
  const css='.panel{font-size:20px;gap:24px;grid-template-columns:1fr 2fr}@media(max-width:1200px){body .panel{font-size:80px;display:block}}'
  const result=await postcss([plugin()]).process(css,{from:'/repo/src/panel.css'})
  const root=result.root
  for(const [w,h]of[[568,320],[667,375],[844,390],[932,430],[1024,600],[1133,744],[1366,1024]]) {
    const phone=values(root,'.panel',w,h,'coarse')
    assert.equal(phone['font-size'],'1.3888889vw')
    assert.equal(phone['grid-template-columns'],'1fr 2fr')
    assert.deepEqual(values(root,'body .panel',w,h,'coarse'),{})
  }
  assert.equal(values(root,'.panel',1440,900,'fine')['font-size'],'20px')
  assert.deepEqual(values(root,'body .panel',1024,768,'coarse'),{})
  assert.equal(values(root,'.panel',1024,768,'coarse')['font-size'],'1.3888889vw')
  assert.equal(values(root,'body .panel',844,390,'fine')['font-size'],'80px')
})
test('environmental media survives; viewport decisions come from the reference, not mobile breakpoints',()=>{
  assert.equal(referenceMedia('(max-width:760px)'),false)
  assert.equal(referenceMedia('(min-width:1000px) and (hover:hover)'),'(hover:hover)')
  assert.equal(referenceMedia('(prefers-reduced-motion:reduce) and (pointer:coarse)'),'(prefers-reduced-motion:reduce) and (pointer:coarse)')
  assert.equal(referenceMedia('(orientation:landscape) and (min-height:700px)'), '')
  assert.equal(proportionalValue('url("image-20px.png") 18px 250ms "30px"'),'url("image-20px.png") 1.25vw 250ms "30px"')
})
test('design-coordinate research cards and authored comic text are never scaled a second time',async()=>{
  const result=await postcss([plugin()]).process('.nt-entry{width:320px}.nt-category-title h2{font-size:85px}.nt-decoration-circle{width:460px}.nt-category-menu{width:285px}.field-comic-dialogue{font-size:26px}',{from:'/repo/src/research.css'})
  assert.equal(values(result.root,'.nt-entry',844,390,'coarse').width,'320px')
  assert.equal(values(result.root,'.nt-category-title h2',844,390,'coarse')['font-size'],'85px')
  assert.equal(values(result.root,'.field-comic-dialogue',844,390,'coarse')['font-size'],'26px')
  assert.equal(values(result.root,'.nt-decoration-circle',844,390,'coarse').width,'460px')
  assert.notEqual(values(result.root,'.nt-category-menu',844,390,'coarse').width,'285px')
})
test('flow labels and JS portrait geometry use the same ratio without scaling pointer coordinates',()=>{
  const ratio=desktopRatio({innerWidth:720,matchMedia:()=>({matches:true})})
  assert.equal(ratio,.5)
  const desktop=geometry(1440,900),phone=geometry(720,450,ratio)
  assert.equal(phone.tile,desktop.tile*.5)
  assert.equal(phone.columns,desktop.columns)
  assert.equal(desktopRatio({innerWidth:720,matchMedia:()=>({matches:false})}),1)
  const style={fontSize:'20px',translate:'4px -8px',fontFamily:'My 20px Face',color:'#34465a'}
  const result=publishedLayoutStyle(style)
  assert.equal(result.fontSize,'calc(20 * var(--genesis-ui-unit, 1px))')
  assert.equal(result.fontFamily,style.fontFamily)
  assert.deepEqual(publishedLayoutStyle(result),result)
  assert.equal(style.fontSize,'20px')
})

test('actual Home CSS retains six columns at phone and tablet landscape sizes',async()=>{
  const source=readFileSync(new URL('../src/edition/edition.css',import.meta.url),'utf8')
  const result=await postcss([plugin()]).process(source,{from:'/repo/src/edition/edition.css'})
  for(const [w,h]of[[568,320],[844,390],[1024,600],[1133,744],[1366,1024]]) {
    assert.equal(values(result.root,'.edition-tool-cards',w,h,'coarse')['grid-template-columns'],'repeat(6,minmax(0,1fr))')
  }
  assert.equal(values(result.root,'.edition-tool-cards',1440,900,'fine')['grid-template-columns'],'repeat(6,minmax(0,1fr))')
})

test('REMO lattice, target IDs and square proportions follow one shared ratio',()=>{
  const face={x:1000,y:300,width:120,height:100}
  const desktop=layoutTiles(1440,814,face,42,new Map(),1)
  const phone=layoutTiles(720,407,Object.fromEntries(Object.entries(face).map(([key,value])=>[key,value*.5])),42,new Map(),.5)
  assert.equal(phone.size,desktop.size*.5)
  assert.equal(phone.tiles.length,desktop.tiles.length)
  desktop.tiles.forEach((tile,index)=>{
    assert.equal(phone.tiles[index].id,tile.id)
    assert.equal(phone.tiles[index].x,tile.x*.5)
    assert.equal(phone.tiles[index].y,tile.y*.5)
    assert.equal(phone.tiles[index].size,tile.size*.5)
  })
})

test('research panels scale while world-space decorations and atlas icon base do not double-scale',async()=>{
  const source='.ht-message{padding:22px}.ht-diagram{width:310px}.ht-overview-icon{right:16px;width:calc(310px * var(--atlas-scale,.1))}.story-reference-circle{width:calc(1920px * .42 * var(--story-scale))}'
  const {root}=await postcss([plugin()]).process(source,{from:'/repo/src/research.css'})
  assert.equal(values(root,'.ht-message',844,390,'coarse').padding,'1.5277778vw')
  assert.equal(values(root,'.ht-diagram',844,390,'coarse').width,'310px')
  assert.equal(values(root,'.ht-overview-icon',844,390,'coarse').width,'calc(310px * var(--atlas-scale,.1))')
  assert.equal(values(root,'.story-reference-circle',844,390,'coarse').width,'calc(1920px * .42 * var(--story-scale))')
})

test('story text width and font follow the illustration scale, preserving line capacity',()=>{
  const stage={width:1920,height:1080}
  const reference=storyViewportStyle(1440,900,stage)
  const length=(style,key)=>parseFloat(style[key])
  for(const [w,h]of[[568,320],[844,390],[932,430],[1133,744],[1366,1024]]) {
    const phone=storyViewportStyle(w,h,stage)
    const ratio=Math.min(w/stage.width,h/stage.height)/.75
    assert.ok(Math.abs(length(phone,'--story-render-font-size')/length(reference,'--story-render-font-size')-ratio)<1e-8)
    assert.ok(Math.abs(length(phone,'--story-render-width')/length(phone,'--story-render-font-size')-length(reference,'--story-render-width')/length(reference,'--story-render-font-size'))<1e-8)
    assert.ok(length(phone,'--story-render-left')>=0)
    assert.ok(length(phone,'--story-render-left')+length(phone,'--story-render-width')<=w)
  }
})

test('story artboard coordinates are not multiplied by the viewport ratio twice',async()=>{
  const {root}=await postcss([plugin()]).process('.story-narration{max-width:calc(1920px * .38 * var(--story-scale))}',{from:'/repo/src/story.css'})
  assert.equal(values(root,'.story-narration',844,390,'coarse')['max-width'],'calc(1920px * .38 * var(--story-scale))')
})

test('story circle and copy retain their shared geometry and readable font on coarse pointers',async()=>{
  const source=readFileSync(new URL('../src/components/ComicIntro.css',import.meta.url),'utf8')
  const {root}=await postcss([plugin()]).process(source,{from:'/repo/src/components/ComicIntro.css'})
  const frame=values(root,'.story-copy',844,390,'coarse')
  assert.match(frame['--story-circle-size'],/380px/)
  assert.match(frame.left,/16px/)
  const text=values(root,'body .comic-intro .story-copy .story-narration',844,390,'coarse')
  assert.equal(text['font-size'],'clamp(18px, calc(var(--story-circle-size) * .0357), 28.8px)')
})

test('screen-space reading and controls stay outside the desktop cascade',async()=>{
  const from=new URL('../src/edition/compactLandscape.css',import.meta.url)
  const {root}=await postcss([plugin()]).process(readFileSync(from,'utf8'),{from:from.pathname})
  const text=' .natural-test .nt-article-body'.trim()
  const back='.natural-test .nt-back,.natural-test .nt-category-navigation > button'
  for(const [w,h]of[[568,320],[844,390],[932,430],[1024,768]]) {
    assert.equal(values(root,text,w,h,'coarse')['font-size'],'16px')
    assert.equal(values(root,back,w,h,'coarse')['min-height'],'36px')
    assert.equal(values(root,'.pg-game .pg-toolbar',w,h,'coarse')['overflow-x'],'auto')
  }
  for(const [w,h]of[[1440,900],[1366,768],[1920,1080]]) {
    assert.deepEqual(values(root,text,w,h,'fine'),{})
    assert.deepEqual(values(root,back,w,h,'fine'),{})
  }
})

test('desk tools may scroll inside a bounded sidebar at both desktop and touch sizes',async()=>{
  const from=new URL('../src/edition/edition.css',import.meta.url)
  const {root}=await postcss([plugin()]).process(readFileSync(from,'utf8'),{from:from.pathname})
  for(const [w,h,p]of[[1366,768,'fine'],[1440,900,'fine'],[568,320,'coarse'],[844,390,'coarse']]) {
    const nav=values(root,'.edition-lab-index nav',w,h,p)
    assert.equal(nav['overflow-y'],'auto')
    assert.equal(nav['min-height'],'0')
  }
})
