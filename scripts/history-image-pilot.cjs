// Offline comparison only: never overwrites or switches production artwork.
const fs=require('node:fs/promises'),path=require('node:path');
const sharp=require(process.env.GENESIS_SHARP_PATH || 'sharp');
const out='docs/validation/loading-strategy/image-pilot';
(async()=>{
 await fs.mkdir(out,{recursive:true});
 const manifest=JSON.parse(await fs.readFile('generated/images/manifest.json'));
 const placements=JSON.parse(await fs.readFile('src/dev/history/placements.json'));
 const inventory=[];
 for(const p of placements){
  const source=`Art/IntroScreen/history/${p.id}.PNG`,m=await sharp(source).metadata();
  const current=manifest.entries.find(e=>e.source===source);
  inventory.push({id:p.id,source,format:m.format,width:m.width,height:m.height,alpha:m.hasAlpha,originalBytes:(await fs.stat(source)).size,current:current.output,currentBytes:current.bytes,display:Object.fromEntries([[1440,900],[1920,1080],[844,390],[568,320]].map(([w,h])=>{const s=Math.max(h/2620,w/12524);return [`${w}x${h}`,{width:+(p.width*s).toFixed(2),height:+(p.height*s).toFixed(2)}]}))});
 }
 await fs.writeFile(out+'/inventory.json',JSON.stringify(inventory,null,2));
 const results=[];
 for(const id of ['map-1','map-13','people-3','layer-1']){
  const item=inventory.find(i=>i.id===id),source=item.source;
  const variants=[['webp-q95',{type:'webp',quality:95}],['webp-q90',{type:'webp',quality:90}],['avif-q80',{type:'avif',quality:80}],['webp-q95-h1280',{type:'webp',quality:95,height:1280}]];
  const reference=await sharp(source).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  for(const [name,v]of variants){
   let pipeline=sharp(source);if(v.height)pipeline=pipeline.resize({height:v.height,withoutEnlargement:true});
   pipeline=v.type==='webp'?pipeline.webp({quality:v.quality,alphaQuality:100,effort:6}):pipeline.avif({quality:v.quality,effort:6,chromaSubsampling:'4:4:4'});
   const file=`${out}/${id}-${name}.${v.type}`;await pipeline.toFile(file);
   const meta=await sharp(file).metadata();let compared=sharp(file);if(v.height)compared=compared.resize(reference.info.width,reference.info.height);
   const data=await compared.ensureAlpha().raw().toBuffer();let squared=0,absolute=0,alphaMax=0;
   // Composite against both light and dark backgrounds to include alpha edges.
   for(let i=0;i<data.length;i+=4){const a=reference.data[i+3]/255,b=data[i+3]/255;alphaMax=Math.max(alphaMax,Math.abs(reference.data[i+3]-data[i+3]));for(const bg of [255,32])for(let c=0;c<3;c++){const d=(reference.data[i+c]*a+bg*(1-a))-(data[i+c]*b+bg*(1-b));absolute+=Math.abs(d);squared+=d*d}}
   const count=data.length/4*6;
   results.push({id,variant:name,file,bytes:(await fs.stat(file)).size,width:meta.width,height:meta.height,alpha:meta.hasAlpha,alphaMaxDifference:alphaMax,compositedMAE:absolute/count,compositedPSNR:10*Math.log10(255*255/(squared/count)),savingVsCurrent:1-(await fs.stat(file)).size/item.currentBytes});
  }
  console.log(id,'done');
 }
 await fs.writeFile(out+'/results.json',JSON.stringify(results,null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
