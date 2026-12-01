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
      if(manifest.subset!==false)throw new Error('Full font data is required; subsetting is disabled.')
      for(const row of manifest.fonts)for(const [file,digest]of [[row.source,row.sourceSha256],[row.output,row.sha256]]){
        const actual=createHash('sha256').update(readFileSync(path.join(root,file))).digest('hex')
        if(actual!==digest)throw new Error(`Stale font: ${file}. Run npm run fonts:prepare before building.`)
      }
    },
  }
}
