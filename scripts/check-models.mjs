import {fileURLToPath} from 'node:url'
import {verifyModels} from './lib/verifiedModels.mjs'
const manifest=verifyModels(fileURLToPath(new URL('../',import.meta.url)))
for(const row of manifest.models)console.log(`${row.output}: ${row.bytes} bytes; approved model and original backup verified`)
if(process.argv.includes('--dist')){
 const {readdir,readFile}=await import('node:fs/promises'),{createHash}=await import('node:crypto')
 const files=await readdir(new URL('../dist/assets/',import.meta.url)),counts=new Map()
 for(const file of files.filter(f=>f.endsWith('.glb'))){const bytes=await readFile(new URL('../dist/assets/'+file,import.meta.url)),digest=createHash('sha256').update(bytes).digest('hex');counts.set(digest,(counts.get(digest)||0)+1)}
 for(const row of manifest.models){if(counts.get(row.sha256)!==1||counts.has(row.sourceSha256))throw Error(`Build must contain one optimized model and no original backup: ${row.output}`)}
 console.log('dist verified: each approved model emitted exactly once; original backups excluded')
}
