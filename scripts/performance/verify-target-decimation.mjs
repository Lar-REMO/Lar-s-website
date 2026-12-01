import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
function glb(b){const n=b.readUInt32LE(12);return{j:JSON.parse(b.subarray(20,20+n)),bin:b.subarray(28+n)}}
const a=glb(await readFile('generated/performance/models/Big-resolution.glb')),b=glb(await readFile('generated/performance/models/Big-resolution-decimated.glb'))
const names=['Cylinder_0','Object_2.002','Object_3','Object_4.001','Object_5'],accessors=new Set(),views=new Set()
for(const name of names){const n=a.j.nodes.find(n=>n.name===name);for(const p of a.j.meshes[n.mesh].primitives){for(const i of [...Object.values(p.attributes),p.indices]){accessors.add(i);views.add(a.j.accessors[i].bufferView)}}}
for(const key of Object.keys(a.j).filter(k=>!['buffers','bufferViews','accessors'].includes(k)))assert.deepEqual(b.j[key],a.j[key],key)
let unchangedAccessors=0,unchangedViews=0
for(let i=0;i<a.j.accessors.length;i++)if(!accessors.has(i)){assert.deepEqual(b.j.accessors[i],a.j.accessors[i]);unchangedAccessors++}
for(let i=0;i<a.j.bufferViews.length;i++)if(!views.has(i)){const x=a.j.bufferViews[i],y=b.j.bufferViews[i];assert.deepEqual(a.bin.subarray(x.byteOffset||0,(x.byteOffset||0)+x.byteLength),b.bin.subarray(y.byteOffset||0,(y.byteOffset||0)+y.byteLength));const clean=o=>Object.fromEntries(Object.entries(o).filter(([k])=>k!=='byteOffset'));assert.deepEqual(clean(x),clean(y));unchangedViews++}
const bounds=[]
for(const name of names){const n=b.j.nodes.find(n=>n.name===name),p=b.j.meshes[n.mesh].primitives[0],old=a.j.accessors[p.attributes.POSITION],now=b.j.accessors[p.attributes.POSITION];bounds.push({name,before:{min:old.min,max:old.max},after:{min:now.min,max:now.max}});const ia=b.j.accessors[p.indices],iv=b.j.bufferViews[ia.bufferView];for(let k=0;k<ia.count;k++)assert.ok(b.bin.readUInt32LE(iv.byteOffset+k*4)<now.count)}
const result={unchangedAccessors,unchangedViews,nodesExact:true,materialsExact:true,animationsExact:true,imagesExact:true,indexRangeValid:true,bounds};await writeFile('generated/performance/geometry-verification.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2))
