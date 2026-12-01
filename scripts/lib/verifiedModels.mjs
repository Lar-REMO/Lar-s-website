import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import path from 'node:path'
export function verifyModels(root){
 const manifest=JSON.parse(readFileSync(path.join(root,'Mode/optimized/manifest.json'),'utf8'))
 for(const row of manifest.models)for(const[file,digest]of [[row.source,row.sourceSha256],[row.output,row.sha256]]){
  const bytes=readFileSync(path.join(root,file))
  if(createHash('sha256').update(bytes).digest('hex')!==digest)throw Error(`Model differs from approved export: ${file}. Revalidate geometry, textures and interactions before updating the manifest.`)
 }
 return manifest
}
export default function verifiedModels(){let root;return{name:'genesis-approved-models',configResolved(c){root=c.root},buildStart(){verifyModels(root)}}}
