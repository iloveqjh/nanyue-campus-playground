"""Read the native 0.5 releases with Blender. No arbitrary file scripts are enabled."""
from pathlib import Path
import bpy,sys,numpy as np,json
from mathutils import Vector
sc=bpy.context.scene
night='夜景' in sc.name
assert sc.name.endswith('0.5')
base=Path(__file__).resolve().parent/'cache'
base.mkdir(exist_ok=True)
materials={}
meshes=[]
places=[]
arrays={}
lights=[]
cams={}
def srgb(c):
 return ''.join('%02x'%int(255*min(1,max(0,12.92*d if d<.0031308 else d**(1/2.4)*1.055-.055))+.5) for d in c[:3])
def mat(m):
 if not m:return '-'
 if m.name in materials:return m.name
 b=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None) if m.node_tree else None
 a={'diff':srgb(m.diffuse_color),'base':srgb(b.inputs['Base Color'].default_value) if b else None}
 if b:
  a.update(glow=float(b.inputs['Emission Strength'].default_value),em=srgb(b.inputs['Emission Color'].default_value),metal=round(b.inputs['Metallic'].default_value,2),rough=round(b.inputs['Roughness'].default_value,2))
  for k,label in [('Base Color','mod'),('Emission Strength','dynamic')]:
   if b.inputs[k].is_linked:a[label]=b.inputs[k].links[0].from_node.type
 materials[m.name]=a
 return m.name
def read(a,k,w=3,d='f'):
 t=np.empty(len(a)*w,dtype=d);a.foreach_get(k,t)
 return t.reshape(len(a),w) if w>1 else t
def save(ob,proto=False):
 d=ob.data
 mats=[mat(slot.material) for slot in ob.material_slots] or ['-']
 if night:return
 ix=str(len(meshes))
 d.calc_loop_triangles()
 p=read(d.vertices,'co')
 if not proto:
  tr=np.array(ob.matrix_world,'f')
  p=p@tr[:3,:3].T+tr[:3,3]
 tt=read(d.loop_triangles,'vertices',3,'i')
 mi=read(d.loop_triangles,'material_index',1,'i')
 if not len(tt):return
 rec={'n':ob.name,'c':ob.users_collection[0].name if ob.users_collection else '模板','m':mats,'id':ob.get('id'),'bb':[p.min(0).round(3).tolist(),p.max(0).round(3).tolist()],'v':len(p),'t':len(tt),'key':ix,'proto':proto,'mods':[m.type for m in ob.modifiers]}
 meshes.append(rec)
 arrays['p'+ix]=p;arrays['i'+ix]=tt;arrays['m'+ix]=mi.astype('uint16')
 return ix
templates={}
for o in sc.objects:
 if o.hide_render:continue
 if o.type=='LIGHT':
  d=o.data;lights.append([o.name,list(o.matrix_world.translation),srgb(d.color),d.energy,d.type,list(o.matrix_world.to_quaternion()@Vector((0,0,-1))),d.size if d.type=='AREA' else getattr(d,'shadow_soft_size',0)])
 elif o.type=='CAMERA':
  cams[o.name[:2]]=[o.name[5:],list(o.matrix_world.translation),list(o.matrix_world.to_quaternion()@Vector((0,0,-1))),o.data.lens,o.data.shift_y]
 elif o.type=='MESH':
  if '实例数量' in o:
   instances=[]
   for node in o.modifiers[0].node_group.nodes:
    if node.bl_idname!='GeometryNodeObjectInfo':continue
    obj=node.inputs['Object'].default_value
    if obj.name not in templates:templates[obj.name]=save(obj,True)
    instances.append(templates[obj.name])
   if not night:
    p=read(o.data.vertices,'co')
    arr=np.column_stack([p,read(o.data.attributes['spin'].data,'vector')[:,2],read(o.data.attributes['size'].data,'vector')])
    key='a%d'%len(places)
    arrays[key]=arr
    assert len(instances)>0
    places.append(dict(n=o.name,c=o.users_collection[0].name,protos=instances,key=key))
  else:save(o)
 else: print('SKIP',o.type,o.name)
 assert not (o.name.startswith('A5 · 穿廊、') and o.type!='MESH')
 if o.name.startswith('A5 · 穿廊、'):
  walkway=[list(o.matrix_world@Vector((3.216,y,.55))) for y in [-6,-3.105,19.431,30]]
if not night:
 np.savez(base/'geometry.npz',**arrays)
 print('DIRECT',sum(o['t'] for o in meshes if not o['proto']),'INSTANCES',sum(len(arrays[a['key']]) for a in places),'TEMPLATES',len(templates))
print('META',night,len(materials),len(lights),len(cams),walkway)
(base/('night.json' if night else 'scene.json')).write_text(json.dumps(dict(materials=materials,places=places,meshes=meshes,lights=lights,cams=cams,walk=walkway),ensure_ascii=False),encoding='utf8')
