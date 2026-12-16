"""Modelling primitives in the original Blender metre frame. +Y is map up."""
from math import *
from mathutils import Vector
from pathlib import Path
from random import Random
from collections import defaultdict
import json,bpy
import numpy as np
ROOT=Path(__file__).resolve().parent
DATA=json.loads((ROOT/'layout.json').read_text('utf8'))
OSM=json.loads((ROOT/'district.json').read_text('utf8'))
WAYS={int(k):v['xy'] for k,v in OSM['ways'].items()}
SC=bpy.context.scene
NIGHT=any(c.name.startswith('05 · 夜景') for c in SC.collection.children)
COL={}
MAT={}
def layer(key,name,parent=None,note=None):
 c=bpy.data.collections.new(name)
 (COL[parent] if parent else SC.collection).children.link(c)
 if note:c['说明']=note
 COL[key]=c
 return c
def rgb(x):
 if not isinstance(x,str):return (*x,1) if len(x)==3 else x
 return tuple(((c/255+.055)/1.055)**2.4 if c>10 else c/3294.6 for c in bytes.fromhex(x))+(1.,)
def bs(m):return next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
def mat(key,label,col,rough=.65,metal=0,glow=0,day=0):
 if key in MAT:return MAT[key]
 m=bpy.data.materials.new('05 · '+label)
 m.diffuse_color=rgb(col)
 if not m.node_tree:m.use_nodes=True
 b=bs(m);b.inputs['Base Color'].default_value=rgb(col);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
 if glow or day:
  b.inputs['Emission Color'].default_value=rgb(col)
  b.inputs['Emission Strength'].default_value=glow if NIGHT else day
 MAT[key]=m;return m
def grain(m,dark,light,size=3,dist=.015,strength=.25):
 g=m.node_tree;N=g.nodes;L=g.links.new;b=bs(m)
 tc=N.new('ShaderNodeNewGeometry');tc.location=(-930,10)
 noise=N.new('ShaderNodeTexNoise');noise.location=(-710,10)
 noise.inputs['Scale'].default_value=size;noise.inputs['Detail'].default_value=3.7
 L(tc.outputs['Position'],noise.inputs[0])
 ramp=N.new('ShaderNodeValToRGB');ramp.location=(-477,10)
 for e,col,t in zip(ramp.color_ramp.elements,[dark,light],[.29,.72]):e.color=rgb(col);e.position=t
 L(noise.outputs[0],ramp.inputs[0]);L(ramp.outputs[0],b.inputs['Base Color'])
 if dist:
  bump=N.new('ShaderNodeBump');bump.location=(-215,-188)
  bump.inputs['Distance'].default_value=dist;bump.inputs['Strength'].default_value=strength
  L(noise.outputs[0],bump.inputs['Height']);L(bump.outputs[0],b.inputs['Normal'])
 return m
def base_materials():
 for k,label,c,*p in [
  ('pale','暖白铝板','ebe9df',.34,.25),('ice','瓷白','f3f5f3',.38,.14),('eave','铝合金','a2acb4',.31,.53),
  ('steel','钢构','536166',.39,.54),('iron','深灰金属','253039',.39,.47),('coal','石墨','222730'),
  ('glass','反射玻璃','2a4854',.16,.46),('gl2','侧窗','496977',.2,.36),('clear','厅窗','73949f',.13,.38),
  ('nightglass','有光的窗','ffd9a5' if NIGHT else '304e63',.22,.14,.64),('warm','暖光','ffd197',.31,.1,4.8,.06),('lamp','灯带','fff1d0',.37,0,8,.2),
  ('blueled','冷灯','c3ebff',.38,0,3,.12),('redled','深红灯','ef352c',.38,.04,2.5,.08),('cobalt','标牌蓝','174875',.45,.16,.28),
  ('paint','标线白','e8e6d7',.82),('yellow','标线黄','ffb84b',.56),('red','朱砂','b63427',.49,.12),('tile','浅板岩','bdc2bc',.82),
  ('stone','花岗岩','989994',.72),('stone2','米色石材','d7cfc1',.74),('rubber','橡胶','1b1d20',.86),('soil','泥褐','856749',.86),
  ('wood','木饰面','986447',.63),('clay','砖红','ab563c',.77),('cream','砂岩白','e0d9c7',.84),('pv','光伏面板','1b344e',.24,.46),
  ('bark','木质','584537',.88),('graybark','新枝','736552',.9),
 ]:mat(k,label,c,*p)
 for k,label,a,b,s,d in [('asphalt','道路','34383a','5e6264',7,.021),('paving','铺面','b9b9b4','deddd5',2.8,.013),('cement','水泥','919598','c4c3bb',1.3,.025),('gravel','道砟','595856','8d8983',5,.055),('brick','烧结砖','92402b','bf6b4a',4,.024),('turf','草坡','536735','8da655',.6,.052),('banks','河滩','655940','9b905f',.9,.071),('tan','施工土','9f7351','d2b17c',.132,.14)]:
  grain(mat(k,label,b,.86),a,b,s,d)
 MAT['water']=next(m for m in bpy.data.materials if m.name.startswith('水面 ·'))
def pt(x,y,a,u,v):
 return (x+cos(a)*u-sin(a)*v,y+sin(a)*u+cos(a)*v)
def pad(poly,n=1,closed=False):
 p=list(poly)
 for _ in range(n):
  q=[]
  for (x,y),(a,b) in zip(p,p[1:]+p[:1] if closed else p[1:]):
   q.extend([(.74*x+.26*a,.74*y+.26*b),(.26*x+.74*a,.26*y+.74*b)])
  p=q if closed else p[:1]+q+p[-1:]
 return p
def ccw(q):
 q=list(q)
 if q[0]==q[-1]:q.pop()
 if sum(x*t-y*s for (x,y),(s,t) in zip(q,q[1:]+q[:1]))<0:q.reverse()
 return q
class Curve:
 def __init__(self,p):
  self.p=[p[0]]+[v for v,u in zip(p[1:],p) if dist(v,u)>.001]
  self.d=[0];self.a=[]
  for (x,y),(s,t) in zip(self.p,self.p[1:]):
   self.d.append(self.d[-1]+hypot(s-x,t-y));self.a.append(atan2(t-y,s-x))
  self.length=self.d[-1]
 def at(self,d,offset=0):
  from bisect import bisect_right
  i=min(len(self.a)-1,max(0,bisect_right(self.d,d)-1))
  a=self.a[i]
  x,y=pt(*self.p[i],a,d-self.d[i],offset)
  return x,y,a
 def offset(self,w):
  ret=[]
  for i,(x,y) in enumerate(self.p):
   p,q=self.a[max(i-1,0)],self.a[min(i,len(self.a)-1)]
   a=atan2(sin(q)+sin(p),cos(q)+cos(p))
   ret.append(pt(x,y,a,0,w/max(.68,cos(p-a))))
  return ret
class Mesh:
 def __init__(self,name,c=None):
  self.name=name;self.col=c;self.v=[];self.f=[];self.idx=[];self.keys={}
 def add(self,points,faces,key):
  i=len(self.v);self.v.extend(points)
  k=self.keys.setdefault(key,len(self.keys))
  for f in faces:self.f.append(tuple(i+a for a in f));self.idx.append(k)
 def flat(self,q,z,m):
  q=ccw(q);self.add([(x,y,z) for x,y in q],[tuple(range(len(q)))],m)
 def prism(self,q,z,h,m):
  q=ccw(q);n=len(q)
  self.add([(x,y,t) for t in (z,z+h) for x,y in q],[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],m)
 def cross(self,q,y,d,m):
  q=ccw(q);n=len(q)
  self.add([(x,t,z) for t in (y-d/2,y+d/2) for x,z in q],[tuple(range(n)),tuple(reversed(range(n,n*2)))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],m)
 def box(self,x,y,w,d,z,h,m,a=0):
  s=w*.5;t=d*.5
  self.prism([pt(x,y,a,u,v) for u,v in [(-s,-t),(s,-t),(s,t),(-s,t)]],z,h,m)
 def pane(self,x,y,w,d,z,m,a=0):
  self.flat([pt(x,y,a,u*w,v*d) for u,v in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]],z,m)
 def pole(self,x,y,r,z,h,m,n=12,r1=None):
  self.tube((x,y,z),(x,y,z+h),r,m,n,r1)
 def tube(self,p,q,r,m,n=7,r1=None):
  u=Vector(q)-Vector(p)
  if u.length<.0001:return
  u.normalize();v=u.orthogonal().normalized();w=u.cross(v)
  t=[Vector(c)+(v*cos(i*tau/n)+w*sin(i*tau/n))*R for c,R in ((p,r),(q,r if r1==None else r1)) for i in range(n)]
  self.add([tuple(x) for x in t],[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],m)
 def beam(self,p,q,w,d,m):
  u=Vector(q)-Vector(p)
  if u.length<.0001:return
  u.normalize();v=Vector((0,0,1)).cross(u)
  if v.length<.0001:v=Vector((1,0,0))
  v.normalize();t=u.cross(v)
  self.add([tuple(Vector(c)+v*(s*w)+t*(j*d)) for c in (p,q) for s,j in ((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5))],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m)
 def ball(self,x,y,z,rx,ry,rz,m,n=10,t=5,angle=0):
  p=[(x,y,z-rz)]
  for j in range(1,t):
   for i in range(n):
    a=tau*i/n;f=sin(j*pi/t)
    p.append((*pt(x,y,angle,rx*cos(a)*f,ry*sin(a)*f),z-rz*cos(j*pi/t)))
  p.append((x,y,z+rz))
  f=[]
  for i in range(n):
   u=i+1;v=(i+1)%n+1
   f+=[(0,v,u),(len(p)-1,u+n*(t-2),v+n*(t-2))]
   for j in range(t-2):f.append((u+n*j,v+n*j,v+n*j+n,u+n*j+n))
  self.add(p,f,m)
 def line(self,pts,w,z,m,off=0):
  c=pts if isinstance(pts,Curve) else Curve(pts)
  a=c.offset(off-w*.5);b=c.offset(off+w*.5);n=len(a)
  self.add([(x,y,z) for x,y in a+b],[(i,i+1,n+i+1,n+i) for i in range(n-1)],m)
 def curb(self,p,w,z,h,m,off=0):
  c=p if isinstance(p,Curve) else Curve(p)
  a=c.offset(off-w*.5);b=c.offset(off+w*.5)
  for i in range(len(a)-1):self.prism([a[i],a[i+1],b[i+1],b[i]],z,h,m)
 def ring(self,x,y,r,w,z,m,n=64,start=0,end=tau):
  p=[(x+(r+s)*cos(start+(end-start)*i/n),y+(r+s)*sin(start+(end-start)*i/n),z) for s in [w*.5,-w*.5] for i in range(n+1)]
  self.add(p,[(i,i+1,i+n+2,i+n+1) for i in range(n)],m)
 def build(self,proto=False,smooth=False):
  if not self.f:raise ValueError('empty '+self.name)
  d=bpy.data.meshes.new(self.name);d.from_pydata(self.v,[],self.f)
  for k in self.keys:d.materials.append(MAT[k])
  d.polygons.foreach_set('material_index',self.idx)
  if smooth:d.polygons.foreach_set('use_smooth',np.ones(len(self.f),dtype=bool))
  d.update()
  ob=bpy.data.objects.new(self.name,d)
  if not proto:COL[self.col].objects.link(ob)
  self.v.clear();self.f.clear();self.idx.clear()
  return ob
class Reuse:
 def __init__(self):self.points=defaultdict(list);self.tmpl={}
 def prototype(self,name,hi,low=None):self.tmpl[name]=(hi,low)
 def put(self,collection,name,x,y,z,a=0,s=1):
  self.points[collection,name].append((x,y,z,a,(s,s,s) if isinstance(s,(int,float,np.generic)) else s))
 def finish(self):
  cnt=0;hi=0;lo=0
  for (col,key),v in self.points.items():
   high,low=self.tmpl[key];cnt+=len(v)
   hi+=len(v)*len(high.data.loop_triangles);lo+=len(v)*len((low or high).data.loop_triangles)
   obj=bpy.data.objects.new(key+' × '+str(len(v)),bpy.data.meshes.new(key+' · 分布'))
   COL[col].objects.link(obj);d=obj.data;d.from_pydata([p[:3] for p in v],[],[])
   for name,f in [('spin',lambda p:(0,0,p[3])),('size',lambda p:p[4])]:
    at=d.attributes.new(name=name,type='FLOAT_VECTOR',domain='POINT')
    at.data.foreach_set('vector',np.array([f(p) for p in v],dtype='float32').ravel())
   d.update();obj['实例数量']=len(v)
   g=bpy.data.node_groups.new('布置 · '+key,'GeometryNodeTree')
   for tp in ('INPUT','OUTPUT'):g.interface.new_socket(name='Geometry',in_out=tp,socket_type='NodeSocketGeometry')
   def node(kind,x,y):
    n=g.nodes.new(kind);n.location=(x,y);return n
   L=g.links.new
   ins=node('NodeGroupInput',-500,300);out=node('NodeGroupOutput',420,190)
   inst=node('GeometryNodeInstanceOnPoints',160,160);L(ins.outputs[0],inst.inputs['Points'])
   L(inst.outputs[0],out.inputs[0])
   def source(ob,y):
    t=node('GeometryNodeObjectInfo',-655,y);t.inputs['Object'].default_value=ob
    return t.outputs['Geometry']
   src=source(high,110)
   if low:
    switch=node('GeometryNodeSwitch',-343,70);switch.input_type='GEOMETRY'
    L(node('GeometryNodeIsViewport',-665,242).outputs[0],switch.inputs['Switch'])
    L(src,switch.inputs['False']);L(source(low,-153),switch.inputs['True'])
    src=switch.outputs[0]
   L(src,inst.inputs['Instance'])
   for j,(name,slot) in enumerate([('spin','Rotation'),('size','Scale')]):
    attr=node('GeometryNodeInputNamedAttribute',-125,-112-j*187);attr.data_type='FLOAT_VECTOR'
    attr.inputs['Name'].default_value=name;L(attr.outputs[0],inst.inputs[slot])
   obj.modifiers.new('共享实例','NODES').node_group=g
  print('PLACEMENTS',cnt,'RENDER TRI EQUIVALENT',hi,'VIEW',lo,flush=True)
  SC['布置数量']=cnt
POOL=Reuse()
def spot(label,layer,xyz,energy,color,size=2,kind='POINT'):
 if not NIGHT:return
 d=bpy.data.lights.new(label,type=kind);d.energy=energy;d.color=color
 if kind=='POINT':d.shadow_soft_size=size
 if kind=='AREA':d.shape='DISK';d.size=size
 ob=bpy.data.objects.new(label,d);ob.location=xyz;COL[layer].objects.link(ob)
 return ob
def letters(col,name,xyz,width,key='red',angle=0,depth=.08,sp=1.12):
 global _font
 if '_font' not in globals():
  import os
  paths=[Path(os.environ.get('NY_FONT','')),Path('C:/Windows/Fonts/msyhbd.ttc'),Path('C:/Windows/Fonts/simhei.ttf')]
  _font=bpy.data.fonts.load(str(next(p for p in paths if p.is_file())))
 data=bpy.data.curves.new(name,'FONT');data.font=_font;data.body=name;data.space_character=sp
 data.align_x='CENTER';data.align_y='CENTER';data.extrude=depth/width*max(1,len(name))
 ob=bpy.data.objects.new(name,data);ob.location=xyz;ob.rotation_euler=(pi/2,0,angle)
 COL[col].objects.link(ob);ob.data.materials.append(MAT[key])
 bpy.context.view_layer.update()
 dep=bpy.context.evaluated_depsgraph_get()
 mesh=bpy.data.meshes.new_from_object(ob.evaluated_get(dep),depsgraph=dep)
 span=max(v.co.x for v in mesh.vertices)-min(v.co.x for v in mesh.vertices)
 new=bpy.data.objects.new('字牌 · '+name,mesh);new.location=xyz;new.scale=(width/span,)*3;new.rotation_euler=ob.rotation_euler
 COL[col].objects.link(new);bpy.data.objects.remove(ob,do_unlink=True);bpy.data.curves.remove(data)
 if not len(mesh.materials):mesh.materials.append(MAT[key])
 return new
def camera(label,pos,target,lens=42,ortho=0,shift=0):
 d=bpy.data.cameras.new(label);d.lens=lens;d.clip_end=24000;d.clip_start=.13;d.shift_y=shift
 if ortho:d.type='ORTHO';d.ortho_scale=ortho
 ob=bpy.data.objects.new(label,d)
 ob.location=pos;ob.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
 COL['views'].objects.link(ob)
 return ob

