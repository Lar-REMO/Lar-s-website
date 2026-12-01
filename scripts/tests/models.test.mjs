import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {verifyModels} from '../lib/verifiedModels.mjs'
const root=fileURLToPath(new URL('../../',import.meta.url))
const read=file=>{const b=readFileSync(root+file),n=b.readUInt32LE(12);return{json:JSON.parse(b.subarray(20,20+n)),bin:b.subarray(28+n)}}
const targets=new Set(['Cylinder_0','Object_2.002','Object_3','Object_4.001','Object_5'])
const view=(asset,i)=>{const v=asset.json.bufferViews[i];return asset.bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)}
test('production model bytes and original backups match approved exports',()=>{assert.equal(verifyModels(root).models.length,2)})
for(const name of ['Big','globe'])test(`${name}: production export preserves authored scene and all non-target data`,()=>{
 const a=read(`Mode/${name}.glb`),b=read(`Mode/optimized/${name}.glb`),changedAccessors=new Set(),changedViews=new Set()
 for(const key of Object.keys(a.json).filter(k=>!['accessors','bufferViews','buffers'].includes(k)))assert.deepEqual(b.json[key],a.json[key],key)
 if(name==='Big')for(const n of a.json.nodes.filter(n=>targets.has(n.name)))for(const p of a.json.meshes[n.mesh].primitives)for(const i of [...Object.values(p.attributes),p.indices]){changedAccessors.add(i);changedViews.add(a.json.accessors[i].bufferView)}
 const images=name==='Big'?[1,14,26]:[1]
 for(const i of images)changedViews.add(a.json.images[i].bufferView)
 for(let i=0;i<a.json.accessors.length;i++)if(!changedAccessors.has(i))assert.deepEqual(b.json.accessors[i],a.json.accessors[i],`accessor ${i}`)
 for(let i=0;i<a.json.bufferViews.length;i++)if(!changedViews.has(i))assert.deepEqual(view(a,i),view(b,i),`bufferView ${i}`)
 const triangles=asset=>asset.json.meshes.reduce((n,m)=>n+m.primitives.reduce((sum,p)=>sum+asset.json.accessors[p.indices].count/3,0),0)
 assert.equal(triangles(b),name==='Big'?94977:26794)
 if(name==='Big')for(const n of b.json.nodes.filter(n=>targets.has(n.name))){const p=b.json.meshes[n.mesh].primitives[0],attrs=p.attributes;assert.equal(b.json.accessors[attrs.POSITION].count,b.json.accessors[attrs.TEXCOORD_0].count);for(const i of Object.values(attrs)){const ac=b.json.accessors[i],bytes=view(b,ac.bufferView);for(let off=0;off<bytes.length;off+=4)assert.ok(Number.isFinite(bytes.readFloatLE(off)))}const ac=b.json.accessors[p.indices],bytes=view(b,ac.bufferView);for(let k=0;k<ac.count;k++)assert.ok(bytes.readUInt32LE(k*4)<b.json.accessors[attrs.POSITION].count)}
})
test('formal viewers reference optimized assets without experiment branches',()=>{
 for(const[file,model]of[['src/components/MainScene.jsx','Big'],['src/components/GlobeViewer.jsx','globe']]){const source=readFileSync(root+file,'utf8');assert.ok(source.includes(`Mode/optimized/${model}.glb`));assert.doesNotMatch(source,/perfTexture|perfGeometry|selectLabModel|attachLab/)}
 const pkg=JSON.parse(readFileSync(root+'package.json'));assert.ok(!Object.keys(pkg.scripts).some(k=>k.startsWith('perf:')))
})
