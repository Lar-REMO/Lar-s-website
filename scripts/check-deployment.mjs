import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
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
 const html = await readFile('dist/index.html','utf8')
 verifyRootEntry(html,await readFile('dist/CNAME','utf8'))
 const cover = await readFile('Art/website-post.jpg')
 const coverFile = `social/website-post-${createHash('sha256').update(cover).digest('hex').slice(0,10)}.jpg`
 const coverUrl = `https://thewizardsgenesis.com/${coverFile}`
 for (const field of ['og:image','og:image:secure_url','twitter:image']) {
   const attribute = field.startsWith('twitter:') ? 'name' : 'property'
   assert.ok(html.includes(`<meta ${attribute}="${field}" content="${coverUrl}"`), `Sharing image mismatch: ${field}`)
 }
 const structuredData = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])
 assert.equal(structuredData.image, coverUrl, 'JSON-LD must use the current sharing image')
 assert.deepEqual(await readFile(`dist/${coverFile}`), cover, 'Sharing cover must be an unmodified copy of the original')
 async function check(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())await check(file);else if(/\.(?:js|css|html)$/.test(entry.name))assert.ok(!(await readFile(file,'utf8')).includes('/Lar-s-website/'),`Legacy deployment prefix in ${file}`)}}
 await check('dist');console.log('Custom-domain root entry, resource prefixes and CNAME verified')
}
