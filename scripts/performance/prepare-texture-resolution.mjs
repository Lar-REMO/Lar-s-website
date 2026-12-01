// Test-only GLB surgery: preserve JSON identities and every non-image buffer byte.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const require=createRequire(new URL('../../.cache/phase3-tools/package.json',import.meta.url))
const sharp=require('sharp'),out='generated/performance'
await mkdir(out+'/models',{recursive:true})
await mkdir(out+'/texture-comparison',{recursive:true})
const hash=b=>createHash('sha256').update(b).digest('hex')
const report=[]
for(const model of ['Big','globe']){
 const original=await readFile(`Mode/${model}.glb`),jl=original.readUInt32LE(12),j=JSON.parse(original.subarray(20,20+jl)),source=structuredClone(j),bin=original.subarray(28+jl)
 const edits=[]
 for(let i=0;i<j.images.length;i++){
  const im=j.images[i],v=j.bufferViews[im.bufferView],data=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength),meta=await sharp(data).metadata()
  let size,label
  if(im.name==='texture-earth'&&meta.width===8192){size=[4096,2048];label='earth'}
  if(model==='Big'&&meta.width===4096&&j.materials.some(m=>m.name==='InkwellPen'&&j.textures[m.pbrMetallicRoughness?.baseColorTexture?.index]?.source===i)){size=[2048,2048];label='pen'}
  const normalUsed=j.materials.some(m=>m.name==='m_glass'&&j.textures[m.normalTexture?.index]?.source===i)
  if(model==='Big'&&normalUsed){const raw=await sharp(data).ensureAlpha().raw().toBuffer();for(let p=0;p<raw.length;p+=4)assert.deepEqual([...raw.subarray(p,p+4)],[127,128,255,255]);size=[1,1];label='glass-normal'}
  if(!size)continue
  // Linear-light resize for color textures, PNG output retains alpha losslessly after resize.
  const encoded=label==='glass-normal'?await sharp({create:{width:1,height:1,channels:4,background:{r:127,g:128,b:255,alpha:1}}}).png().toBuffer():await sharp(data).gamma().resize(...size,{kernel:'lanczos3'}).gamma().png().toBuffer()
  edits.push({index:i,label,data,encoded,width:meta.width,height:meta.height,target:size,originalView:im.bufferView})
  await writeFile(`${out}/texture-comparison/${model}-${label}-original.png`,data)
  await writeFile(`${out}/texture-comparison/${model}-${label}-optimized.png`,encoded)
 }
 // Repack only image bufferViews, leave all other views' bytes exact; no stale originals.
 const replacements=new Map(edits.map(e=>[e.originalView,e.encoded])),chunks=[];let offset=0
 for(let i=0;i<j.bufferViews.length;i++){
  const v=j.bufferViews[i],bytes=replacements.get(i)||bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)
  const pad=(4-offset%4)%4;if(pad){chunks.push(Buffer.alloc(pad));offset+=pad}
  v.byteOffset=offset;v.byteLength=bytes.length;chunks.push(bytes);offset+=bytes.length
 }
 const tail=(4-offset%4)%4;chunks.push(Buffer.alloc(tail));const payload=Buffer.concat(chunks);j.buffers[0].byteLength=payload.length
 const js=Buffer.from(JSON.stringify(j)),json=Buffer.concat([js,Buffer.alloc((4-js.length%4)%4,32)]),header=Buffer.alloc(20),bh=Buffer.alloc(8)
 header.writeUInt32LE(0x46546c67);header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+payload.length,8);header.writeUInt32LE(json.length,12);header.writeUInt32LE(0x4e4f534a,16);bh.writeUInt32LE(payload.length);bh.writeUInt32LE(0x004e4942,4)
 const output=Buffer.concat([header,json,bh,payload]);await writeFile(`${out}/models/${model}-resolution.glb`,output)
 for(const key of Object.keys(source).filter(k=>!['buffers','bufferViews'].includes(k)))assert.deepEqual(j[key],source[key],key)
 for(let i=0;i<source.bufferViews.length;i++)if(!replacements.has(i)){const a=source.bufferViews[i],b=j.bufferViews[i];assert.deepEqual(bin.subarray(a.byteOffset||0,(a.byteOffset||0)+a.byteLength),payload.subarray(b.byteOffset,b.byteOffset+b.byteLength))}
 report.push({model,originalHash:hash(original),originalBytes:original.length,optimizedBytes:output.length,structureExact:true,nonImageBytesExact:true,edits:edits.map(({data,encoded,...e})=>({...e,originalBytes:data.length,optimizedBytes:encoded.length,estimatedMipBytesBefore:e.width*e.height*4*4/3,estimatedMipBytesAfter:e.target[0]*e.target[1]*4*4/3}))})
 // Full authored export contract, including repeated names and all material assignments.
 await writeFile(`${out}/${model}-export-contract.json`,JSON.stringify({nodes:source.nodes,meshes:source.meshes.map(m=>({name:m.name,materials:m.primitives.map(p=>source.materials[p.material]?.name)})),materials:source.materials.map(m=>m.name),scenes:source.scenes,animations:source.animations},null,2))
}
await writeFile(out+'/texture-resolution-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2))
