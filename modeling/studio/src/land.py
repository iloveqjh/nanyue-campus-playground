"""Drape a terrain on the Copernicus GLO-30 surface. The inhabited core is locally graded."""
from kit import *
def retire():
 import bmesh
 c=next(c for c in bpy.data.collections if c.name.startswith('06 · 远景示意'))
 for o in list(c.objects):bpy.data.objects.remove(o,do_unlink=True)
 bpy.data.collections.remove(c)
 roadcol=next(c for c in bpy.data.collections if c.name.startswith('02 ·'))
 for o in list(roadcol.objects):
  if o.type!='MESH':continue
  key=o.data.materials[0].name if o.data.materials else ''
  world=[o.matrix_world@Vector(p) for p in o.bound_box]
  x=max(p.x for p in world);y=min(p.y for p in world)
  if (key in ('NY_b4c693','NY_f6f3e8','NY_7f898d','NY_f4f1dc') or o.name in ('大观音山水库','山塘')
      or (x< -294 and key in ('NY_d3ccb8','NY_f5efe1'))):
   bpy.data.objects.remove(o,do_unlink=True)
  elif key=='NY_92ab79':
   # Delete complete connected patches so the four distant proxy hills leave no triangles.
   mesh=bmesh.new();mesh.from_mesh(o.data)
   drop=set()
   for v in mesh.verts:
    if (o.matrix_world@v.co).x< -455:drop.add(v)
   queue=list(drop)
   while queue:
    for e in queue.pop().link_edges:
     for v in e.verts:
      if v not in drop:drop.add(v);queue.append(v)
   bmesh.ops.delete(mesh,geom=list(drop),context='VERTS')
   mesh.to_mesh(o.data);mesh.free();o.data.update()
   o.name='校园内丘陵 · 原图起伏'
   print('Campus hill surface',len(o.data.polygons))
 orig=next(c for c in bpy.data.collections if c.name.startswith('03 ·'))
 for o in list(orig.objects):
  if o.name.startswith(('树冠和灌木','行道树 · 分枝')):bpy.data.objects.remove(o,do_unlink=True)
 orig.name='03 · 一期棕榈'
def area_m():
 m=mat('regional','山林与近郊','648241',.96)
 g=m.node_tree;L=g.links.new;b=bs(m)
 def node(kind,x,y):
  t=g.nodes.new('ShaderNode'+kind);t.location=(x,y);return t
 geo=node('NewGeometry',-1270,-100)
 attr=node('VertexColor',-1270,145);attr.layer_name='地表色'
 def noise(scale,x,y):
  t=node('TexNoise',x,y);t.inputs['Scale'].default_value=scale;t.inputs['Detail'].default_value=4.3
  L(geo.outputs['Position'],t.inputs[0]);return t.outputs[0]
 def mix(col,v,a,x,y):
  t=node('MixRGB',x,y);t.blend_type='MULTIPLY';t.inputs[0].default_value=a
  L(col,t.inputs[1]);L(v,t.inputs[2]);return t.outputs[0]
 nc=noise(1.62,-1010,-12)
 nc2=noise(.092,-1000,-355)
 coarse=mix(attr.outputs[0],nc,.5,-733,32)
 fine=mix(coarse,nc2,.5,-537,32)
 bump=node('Bump',-240,-149);bump.inputs['Strength'].default_value=.41;bump.inputs['Distance'].default_value=.07
 L(nc,bump.inputs['Height']);L(bump.outputs[0],b.inputs['Normal']);L(fine,b.inputs['Base Color'])
 # Hill layers fade towards the horizon with radial distance, independent of camera type.
 distn=node('VectorMath',-748,-436);distn.operation='LENGTH';L(geo.outputs['Position'],distn.inputs[0])
 mp=node('MapRange',-526,-411)
 L(distn.outputs[1],mp.inputs[0]);mp.inputs['From Min'].default_value=988;mp.inputs['From Max'].default_value=6100;mp.inputs['To Max'].default_value=.91
 b.inputs['Emission Color'].default_value=(.028,.043,.085,1) if NIGHT else (.80,1.02,1.27,1)
 L(mp.outputs[0],b.inputs['Emission Strength'])
 return m
def terrain():
 with np.load(ROOT/'land.npz') as arr:
  a=arr['axis'];z=arr['height'];t=arr['tint'].astype(float)/255.;trees=arr['trees']
 import banks
 area_m()
 z=banks.grade_mesh(a,z)
 n=len(a);x,y=np.meshgrid(a,a)
 faces=np.arange(n*n).reshape(n,n)[:-1,:-1].ravel()
 data=bpy.data.meshes.new('GLO-30 · 相对标高')
 data.vertices.add(n*n)
 data.vertices.foreach_set('co',np.column_stack((x.ravel(),y.ravel(),z.ravel())).astype('float32').ravel())
 data.loops.add(len(faces)*4)
 data.loops.foreach_set('vertex_index',np.column_stack([faces,faces+1,faces+1+n,faces+n]).astype('int32').ravel())
 data.polygons.add(len(faces))
 data.polygons.foreach_set('loop_start',np.arange(len(faces),dtype='int32')*4)
 data.polygons.foreach_set('use_smooth',np.ones(len(faces),dtype=bool))
 data.update(calc_edges=True)
 attr=data.color_attributes.new(name='地表色',type='FLOAT_COLOR',domain='POINT')
 stop=[0,.24,.42,.67,.92,1]
 palette=np.array([rgb(c) for c in ['b7b395','b9a981','92a667','789750','638749','54834b']])
 col=np.column_stack([np.interp(t.ravel(),stop,c) for c in palette.T])
 mask=np.clip((np.maximum(abs(x+5),abs(y-82)) -298)/166,0,1).ravel()
 lawn=np.array(rgb('a5ba6a'))
 col=col*mask[:,None]+lawn*(1-mask[:,None])
 fog=np.clip((np.hypot(x,y).ravel()-932)/714,0,1)
 col[:,:3]=col[:,:3]*(1-fog[:,None]*.65)+np.array(rgb('375b45'))[:3]*fog[:,None]*.65
 attr.data.foreach_set('color',col.astype('float32').ravel())
 data.materials.append(MAT['regional'])
 ob=bpy.data.objects.new('地形 · 大观音山与恩平站周边',data);COL['land'].objects.link(ob)
 ob['高程来源']='Copernicus GLO-30，约 30 m 采样。校内地坪归零，场地、山脚、河岸与道路做过整平。'
 ob['地表来源']='Sentinel-2 L2A 2026-10-07，按红光与近红外计算植被指数。'
 rng=Random(1176)
 for x,y,h,r,k in trees.tolist():
  # Keep the road-facing forest open. Far woodland forms a low irregular ridge, not a wall of giant trees.
  dist0=hypot(x,y)
  if -302<x<151 and -867<y<-817:continue
  if dist0>1790+rng.uniform(-185,267):continue
  if (-380<y<-304 and -58<x<106 and abs(x-18)<33):continue
  nearstreet=(-540<x<410 and -601<y< -312) or (-330<x<82 and -748<y<-584) or (386<x<485 and -292<y<298)
  if nearstreet:
   if -346<y<-312 or (abs(x-18)<53 and y>-452) or rng.random()<.29:continue
   typ='庭树' if rng.random()<.64 else '林冠';r*=.59
  else:
   typ='林冠' if dist0<845+rng.uniform(-97,119) else '山林'
   if dist0>1030:r=min(14,r);h-=1.132
  v=rng.randrange(4)
  height=min(7.6,r*(.97 if typ=='庭树' else .88))*rng.uniform(.78,1.24)
  if typ=='山林':height*=.87
  POOL.put('woods',typ+str(v),x,y,h-.47,rng.random()*tau,(r,r*rng.uniform(.73,1.06),height))
 # Beyond the image footprint use low canopy masses for distant, elevated slopes.
 # These are atmospheric scenery. No claim is made about individual trees.
 for j,c0 in enumerate(['395847','425e4a','4e6c52','507253']):
  key='distant'+str(j)
  mat(key,'远山混色 '+str(j),c0,.917)
  mb=bs(MAT[key]);mb.inputs['Emission Color'].default_value=(.026,.042,.083,1) if NIGHT else (.753,.976,1.231,1)
  mb.inputs['Emission Strength'].default_value=.142
  m=Mesh('山林远景 '+str(j))
  for k in range(7):
   th=2.399*k
   m.ball(.617*cos(th),.617*sin(th),rng.uniform(.09,.284),.713,.623,rng.uniform(.417,.663),key,5,3,th)
  POOL.prototype('远坡林冠'+str(j),m.build(True,True),POOL.tmpl['山林'+str(j)][1])
 x,y=np.meshgrid(a,a)
 for i,j in zip(*np.where((np.hypot(x,y)>1486)&(np.hypot(x,y)<2561)&(z>13))):
  u,v,H=float(x[i,j]),float(y[i,j]),float(z[i,j])
  if H<=18+rng.random()*11 or rng.random()<.233:continue
  if min(z[i+1,j],z[i,j+1],z[i-1,j],z[i,j-1])<H-29:continue
  step=min(float(a[i+1]-a[i]),float(a[j+1]-a[j]))
  br=rng.uniform(.533,.975)*step
  du,dv=rng.uniform(-.376,.376),rng.uniform(-.376,.376)
  u+=du*step;v+=dv*step
  H+=float(z[i,j+(1 if du>0 else -1)]-H)*abs(du)+float(z[i+(1 if dv>0 else -1),j]-H)*abs(dv)
  POOL.put('woods','远坡林冠'+str(rng.randrange(4)),u,v,H-1.89,rng.random()*tau,(br,br*rng.uniform(.911,1.17),rng.uniform(7.681,15.28)))
 # Original planting references are true base heights. Shrubs are crown centres.
 cams=[o.location.xy for o in SC.objects if o.type=='CAMERA' and o.data.type=='PERSP']
 for k,c,x,y,h,r,t in DATA['plant']:
  # The guide map placed street trees across the photographed escalator and its landing.
  if k=='tree' and any(hypot(x-a0,y-b0)<1.25 for a0,b0 in ((163.91,112.24),(152.223,96.621),(157.829,104.162))):continue
  if x>85 and y>91 and x<248 and y<205:
   if banks.grade(np.array([x]),np.array([y]))[0]<-.4:continue
  near=min((x-i.x)**2+(y-i.y)**2 for i in cams)
  if k=='tree':
   if near<7**2:r*=.7
   name='细叶' if near<105**2 else '庭树'
   POOL.put('green',name+str(rng.randrange(4)),x,y,h-.08,rng.random()*tau,(r*1.10,r*1.048,r*.93+1.07))
  elif k=='shrub':
   POOL.put('green','花篱'+str(rng.randrange(3)),x,y,h*.62,rng.random()*tau,(r,r*.87,t))
  else:
   POOL.put('green','山树'+str(rng.randrange(4)),x,y,h-.6,rng.random()*tau,(r*.96,r*.861,r*.877))
def water():
 ponds=Mesh('沿线水塘与青南角干渠','water');lake=Mesh('大观音水库 · 库岸','water');rocks=Mesh('水际 · 芦苇与砂石','water')
 rng=Random(122)
 for k,p,z in DATA['ponds']:
  dst=lake if k==1420396578 else ponds
  dst.flat(p,z+(.14 if dst==lake else .0),'water')
  line=Curve(p+p[:1]);dst.line(line,2 if dst==lake else 1.25,z+.022,'banks')
  for j in range(int(line.length/(1.9 if dst==lake else 5.2))):
   x,y,a=line.at(rng.random()*line.length)
   h=z+rng.uniform(.05,.13);R=rng.uniform(.22,.88)
   rocks.ball(x,y,h,R,.67*R,.48*R,'banks' if rng.random()<.66 else 'stone',6,3,a)
   if rng.random()<.4:
    for t in range(5):
     px,py=pt(x,y,a,rng.uniform(-.7,.7),rng.uniform(-.3,.3))
     H=rng.uniform(.3,.95)
     rocks.add([(px-.07,py,h-.1),(px+.07,py+.04,h-.1),(px+rng.uniform(-.34,.34),py+rng.uniform(-.4,.4),h+H)],[(0,1,2)],'turf')
 canal=Curve(DATA['canal'])
 ponds.line(canal,5.2,.054,'banks');ponds.line(canal,3.75,.078,'water')
 for side in [-1,1]:ponds.line(canal,.56,.114,'cement',side*2.13)
 lake.build();ponds.build();rocks.build()
def run():
 retire();terrain();water()

