import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
export function verifyRootEntry(html,cname){
 assert.equal(cname.trim(),'thewizardsgenesis.com','Custom domain CNAME must be preserved')
 const resources=[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1])
 assert.ok(resources.some(url=>url.endsWith('.js')),'Missing JavaScript entry')
 for(const url of resources)assert.ok((url === 'https://thewizardsgenesis.com/' || url.startsWith('/assets/') || /^\/icons\/genesis-[a-f0-9]+-(32|48|180|192|512)\.png$/.test(url) || /^\/site-[a-f0-9]+\.webmanifest$/.test(url)),`Entry resource must use custom-domain root: ${url}`)
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 verifyRootEntry(await readFile('dist/index.html','utf8'),await readFile('dist/CNAME','utf8'))
 async function check(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())await check(file);else if(/\.(?:js|css|html)$/.test(entry.name))assert.ok(!(await readFile(file,'utf8')).includes('/Lar-s-website/'),`Legacy deployment prefix in ${file}`)}}
 await check('dist');console.log('Custom-domain root entry, resource prefixes and CNAME verified')
}
