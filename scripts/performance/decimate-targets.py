"""Run with Blender --background --factory-startup --python this_file.
Only target primitive buffers are replaced; no whole-scene import/export roundtrip.
"""
import bpy,json,struct,os,math,hashlib
from pathlib import Path
root=Path(__file__).resolve().parents[2];os.chdir(root)
source=Path('generated/performance/models/Big-resolution.glb');data=source.read_bytes();jl=struct.unpack_from('<I',data,12)[0];j=json.loads(data[20:20+jl]);before=json.loads(json.dumps(j));binary=data[28+jl:]
out=Path('generated/performance');replacements={};report=[]
formats={5126:'f',5125:'I',5123:'H',5121:'B'};widths={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def read(index):
 a=j['accessors'][index];v=j['bufferViews'][a['bufferView']];fmt='<'+formats[a['componentType']]*widths[a['type']];size=struct.calcsize(fmt);offset=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',size)
 return [struct.unpack_from(fmt,binary,offset+i*stride) for i in range(a['count'])]
def replace(index,values,kind,component=5126):
 a=j['accessors'][index];vi=a['bufferView'];v=j['bufferViews'][vi]
 # Original targeted views each belong to one accessor only.
 assert sum(x.get('bufferView')==vi for x in j['accessors'])==1
 fmt='<'+formats[component]*widths[kind];replacements[vi]=b''.join(struct.pack(fmt,*x) for x in values)
 a.clear();a.update(bufferView=vi,componentType=component,count=len(values),type=kind)
 if kind=='VEC3' and index in position_indices:a.update(min=[min(x[k] for x in values) for k in range(3)],max=[max(x[k] for x in values) for k in range(3)])
 v.pop('byteStride',None)
position_indices=set()
ratios={'Cylinder_0':.11,'Object_2.002':.35,'Object_3':.28,'Object_4.001':.26,'Object_5':.26}
for name,ratio in ratios.items():
 node=next(n for n in j['nodes'] if n.get('name')==name);mesh=j['meshes'][node['mesh']];assert len(mesh['primitives'])==1;p=mesh['primitives'][0];a=p['attributes'];assert set(a)=={'POSITION','NORMAL','TEXCOORD_0'}
 positions=read(a['POSITION']);normals=read(a['NORMAL']);uvs=read(a['TEXCOORD_0']);indices=[x[0] for x in read(p['indices'])];triangles=[indices[i:i+3] for i in range(0,len(indices),3)]
 bm=bpy.data.meshes.new(name);bm.from_pydata(positions,[],triangles);bm.update();uv=bm.uv_layers.new(name='UVMap')
 for loop in bm.loops:uv.data[loop.index].uv=uvs[loop.vertex_index]
 for poly in bm.polygons:poly.use_smooth=True
 bm.normals_split_custom_set_from_vertices(normals)
 obj=bpy.data.objects.new(name,bm);bpy.context.collection.objects.link(obj);bpy.context.view_layer.objects.active=obj;obj.select_set(True)
 mod=obj.modifiers.new('Web test decimate','DECIMATE');mod.decimate_type='COLLAPSE';mod.ratio=ratio;mod.use_collapse_triangulate=True
 deps=bpy.context.evaluated_depsgraph_get();evaluated=obj.evaluated_get(deps);result=evaluated.to_mesh(preserve_all_data_layers=True,depsgraph=deps);result.calc_loop_triangles()
 verts=[];ns=[];tex=[];idx=[];lookup={}
 for tri in result.loop_triangles:
  for li in tri.loops:
   loop=result.loops[li];pos=tuple(result.vertices[loop.vertex_index].co);normal=tuple(result.corner_normals[li].vector);uv=tuple(result.uv_layers.active.data[li].uv);key=struct.pack('<8f',*(pos+normal+uv))
   if key not in lookup:lookup[key]=len(verts);verts.append(pos);ns.append(normal);tex.append(uv)
   idx.append((lookup[key],))
 position_indices.add(a['POSITION']);replace(a['POSITION'],verts,'VEC3');replace(a['NORMAL'],ns,'VEC3');replace(a['TEXCOORD_0'],tex,'VEC2');replace(p['indices'],idx,'SCALAR',5125)
 assert all(math.isfinite(v) for row in verts+ns+tex for v in row)
 entry={'name':name,'material':j['materials'][p['material']]['name'],'beforeTriangles':len(triangles),'afterTriangles':len(idx)//3,'ratio':ratio,'beforeVertices':len(positions),'afterVertices':len(verts)};report.append(entry);print(entry,flush=True)
 evaluated.to_mesh_clear();obj.select_set(False)
# All other JSON structures and all non-target buffer views are untouched.
for key in before:
 if key not in ['buffers','bufferViews','accessors']:assert j[key]==before[key],key
chunks=[];offset=0
for i,v in enumerate(j['bufferViews']):
 b=replacements.get(i,binary[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]);pad=(-offset)%4;chunks.append(bytes(pad));offset+=pad;v['byteOffset']=offset;v['byteLength']=len(b);chunks.append(b);offset+=len(b)
payload=b''.join(chunks)+bytes((-offset)%4);j['buffers'][0]['byteLength']=len(payload);js=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();js+=b' '*((-len(js))%4)
output=struct.pack('<5I',0x46546c67,2,28+len(js)+len(payload),len(js),0x4e4f534a)+js+struct.pack('<2I',len(payload),0x004e4942)+payload
(out/'models/Big-resolution-decimated.glb').write_bytes(output)
summary={'blender':bpy.app.version_string,'source':str(source),'sourceHash':hashlib.sha256(data).hexdigest(),'originalModelBytes':Path('Mode/Big.glb').stat().st_size,'textureOnlyBytes':len(data),'optimizedBytes':len(output),'targets':report,'nonTargetBuffersExact':True,'nodeMaterialHierarchyAnimationsExact':True}
(out/'geometry-resolution-report.json').write_text(json.dumps(summary,indent=2));print(json.dumps(summary),flush=True)
