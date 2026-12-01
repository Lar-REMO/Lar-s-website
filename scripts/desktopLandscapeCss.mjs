// One desktop reference, shared by every page; no mobile-specific rearrangement.
import { REFERENCE, COMPACT } from '../src/edition/desktopLayout.js'
export { REFERENCE, COMPACT }
const OUTSIDE_COMPACT = '(orientation:portrait), (min-width:1441px), (pointer:fine), (pointer:none)'
const viewportFeature = /\b(?:min-|max-)?(?:width|height)\s*:|orientation\s*:/i

export function referenceMedia(query) {
  const remaining = query.split(',').flatMap(branch => {
    let valid = true
    const text = branch.replace(/\(\s*(?:(min|max)-)?(width|height)\s*:\s*([\d.]+)px\s*\)/gi, (_,bound,axis,number) => {
      const value=REFERENCE[axis],limit=Number(number)
      valid &&= bound==='min'?value>=limit:bound==='max'?value<=limit:value===limit
      return ''
    }).replace(/\(\s*orientation\s*:\s*(landscape|portrait)\s*\)/gi,(_,orientation)=>{
      valid &&= orientation==='landscape'; return ''
    }).replace(/\s+/g,' ').replace(/\band\s+(?=and\b)/gi,'').replace(/^\s*and\b|\band\s*$/gi,'').trim()
    return valid?[text]:[]
  })
  if(!remaining.length)return false
  if(remaining.some(text=>!text))return ''
  return remaining.join(', ')
}

export function proportionalValue(value) {
  // Never rewrite URLs or quoted content. Percentages, viewport/container units,
  // colors, timing, angles and unitless values retain their original meaning.
  return value.replace(/url\([^)]*\)|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|(-?\d*\.?\d+)px\b/g,(match,number)=>
    number===undefined?match:Number(number)===0?'0':`${Number((Number(number)*100/REFERENCE.width).toFixed(7))}vw`)
}

export default function desktopLandscapeCss() {
  return { postcssPlugin:'genesis-desktop-landscape', OnceExit(root,{postcss}) {
    const file=(root.source?.input.file??'').replaceAll('\\','/')
    if(!file.includes('/src/') || file.includes('/vendor/') || file.endsWith('/compactLandscape.css'))return
    const originals=[...root.nodes],compact=postcss.atRule({name:'media',params:COMPACT})
    function project(nodes,destination) {
      for(const node of nodes) {
        if(node.type==='rule') {
          const copy=node.clone()
          // These worlds already use their own reference-coordinate camera /
          // design-space transform. Scaling their pixels twice breaks hit maps.
          const designSpace=/\.(?:nt-(?:world|category|category-title|category-number|category-intro|category-circle|decoration[\w-]*|title-decoration[\w-]*|entry[\w-]*|read|level[\w-]*)|ht-(?:landmark|diagram|pattern)|story-reference-circle|story-copy[\w-]*|field-comic-dialogue|b-comic-dialogue[\w-]*|t-dialogue[\w-]*)(?![\w-])/.test(node.selector)
          if(!designSpace)copy.walkDecls(decl=>{
            if (decl.value.includes('var(--story-scale')) return
            if (decl.value.includes('var(--atlas-scale')) {
              // Icon base dimensions already follow the atlas camera. Its
              // viewport-space padding cap must still shrink with the label.
              decl.value=decl.value.replace(/calc\(100% - (\d*\.?\d+px)\)/g,(_,padding)=>`calc(100% - ${proportionalValue(padding)})`)
            } else decl.value=proportionalValue(decl.value)
          })
          destination.append(copy)
        } else if(node.type==='atrule' && node.name==='media') {
          const query=referenceMedia(node.params)
          if(query===false)continue
          if(query==='')project(node.nodes,destination)
          else { const wrapper=postcss.atRule({name:'media',params:query});project(node.nodes,wrapper);destination.append(wrapper) }
        } else if(node.type==='atrule' && ['supports','layer','container'].includes(node.name) && node.nodes) {
          const wrapper=node.clone({nodes:[]});project(node.nodes,wrapper);destination.append(wrapper)
        }
      }
    }
    project(originals,compact)
    // The conflicting narrow/short viewport rules must not run underneath the
    // projected design, regardless of specificity or lazy CSS loading order.
    root.walkAtRules('media',node=>{
      if(!viewportFeature.test(node.params))return
      const wrapper=postcss.atRule({name:'media',params:OUTSIDE_COMPACT})
      node.replaceWith(wrapper);wrapper.append(node)
    })
    if(compact.nodes?.length)root.append(compact)
  } }
}
