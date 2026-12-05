import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import path from 'node:path'

export default function verifiedFonts() {
  let root
  return {
    name:'genesis-complete-fonts',
    configResolved(config){root=config.root},
    buildStart(){
      const manifest=JSON.parse(readFileSync(path.join(root,'generated/fonts/manifest.json'),'utf8'))
      if(manifest.subset!==false)throw new Error('The full-font archive must remain complete.')
      const slices=JSON.parse(readFileSync(path.join(root,'generated/fonts/chiron-slices/manifest.json'),'utf8'))
      if(!slices.complete || slices.codepoints!==46907 || slices.originalGlyphs!==49458)throw new Error('Incomplete Chiron unicode-range coverage.')
      const covered=new Set(slices.faces.flatMap(face=>face.codepoints))
      if(covered.size!==slices.codepoints)throw new Error('Missing Chiron codepoints in slice manifest.')
      for(const [file,digest] of [[slices.source,slices.sourceSha256],['generated/fonts/chiron-slices/fonts.css',slices.cssSha256],...slices.faces.map(face=>[face.file,face.sha256])]){
        const actual=createHash('sha256').update(readFileSync(path.join(root,file))).digest('hex')
        if(actual!==digest)throw new Error(`Stale font slice: ${file}. Run npm run fonts:slices before building.`)
      }
      for(const row of manifest.fonts)for(const [file,digest]of [[row.source,row.sourceSha256],[row.output,row.sha256]]){
        const actual=createHash('sha256').update(readFileSync(path.join(root,file))).digest('hex')
        if(actual!==digest)throw new Error(`Stale font: ${file}. Run npm run fonts:prepare before building.`)
      }
    },
  }
}
