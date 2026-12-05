import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolveConfig} from 'vite'
import {verifyRootEntry} from '../check-deployment.mjs'
test('custom domain builds at root and publishes the configured CNAME',async()=>{
 const config=await resolveConfig({logLevel:'silent'},'build')
 assert.equal(config.base,'/')
 assert.equal(readFileSync(new URL('../../public/CNAME',import.meta.url),'utf8').trim(),'thewizardsgenesis.com')
})
test('deployment rejects the subdirectory entry that caused the white screen',()=>{
 verifyRootEntry('<script src="/assets/app.js"></script><link href="/assets/app.css">','thewizardsgenesis.com\n')
 assert.throws(()=>verifyRootEntry('<script src="/Lar-s-website/assets/app.js"></script>','thewizardsgenesis.com'),/custom-domain root/)
 assert.throws(()=>verifyRootEntry('<script src="/assets/app.js"></script>','other.example'),/CNAME/)
})
test('only the portrait inline image is exempt from network resource paths',()=>{
 const entry='<script src="/assets/app.js"></script>'
 const pixel='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
 verifyRootEntry(`${entry}<img src="${pixel}">`,'thewizardsgenesis.com')
 for(const element of [`<script src="${pixel}"></script>`,`<link href="${pixel}">`,'<img src="data:image/svg+xml,untrusted">','<img src="https://other.example/image.png">','<img src="/Lar-s-website/image.png">']){
  assert.throws(()=>verifyRootEntry(entry+element,'thewizardsgenesis.com'),/custom-domain root/)
 }
})
