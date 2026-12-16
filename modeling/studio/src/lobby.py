"""Make visible recessed interiors for the two dormitory entrances and the shop.
Geometry behind the front glazing is approximate. Millimetre alignments come from the original project.
"""
from kit import *
from life import *
CORE=json.loads((ROOT/'core.json').read_text('utf8'))
class Front:
 def __init__(self,k,m):
  self.k=k;self.m=m;self.x,self.y,self.a,self.w=CORE['buildings'][k]['portal']
 def xy(self,u,d):return pt(self.x,self.y,self.a,u,-d)
 def inv(self,p):
  u,v=pt(0,0,-self.a,p.x-self.x,p.y-self.y);return (u,-v,p.z)
 def block(self,u,d,z,w,t,h,key):
  self.m.box(*self.xy(u,d),w,t,z,h,key,self.a)
 def floor(self,u,d,z,w,t,key):self.m.pane(*self.xy(u,d),w,t,z,key,self.a)
 def lamp(self,u,d,z,w,power):
  data=bpy.data.lights.new(self.k+' · 门厅筒灯','AREA');data.energy=power;data.color=(1,.896,.77);data.shape='DISK';data.size=w
  ob=bpy.data.objects.new(self.k+' · 门厅照明',data);ob.location=(*self.xy(u,d),z);COL['halls'].objects.link(ob)
def split(points,k,s,d):
 p,q=[],[]
 for a,b in zip(points,points[1:]+points[:1]):
  u=(a[k]-d)*s;v=(b[k]-d)*s
  (p if u>=0 else q).append(a)
  if u*v<0:
   c=tuple(x+(y-x)*u/(u-v) for x,y in zip(a,b))
   p.append(c);q.append(c)
 return p,q
def cut(f,centres):
 # Clip only the infill and the front portion of the backing wall.
 for o in list(SC.objects):
  if o.type!='MESH' or not o.name.startswith(f.k+' '+f.k+' 宿舍 · NY_'):continue
  key=o.name.split('NY_')[-1].split('.')[0]
  if key not in ('385065','b69882','e0d8be','a59081','353a40','effaff'):continue
  source=o.data;matrix=o.matrix_world
  points=[f.inv(matrix@p.co) for p in source.vertices];inverse=matrix.inverted()
  faces=[];verts=[];changed=0;indices={}
  for face in source.polygons:
   polys=[[points[v] for v in face.vertices]]
   for c,w,top,shop in centres:
    nx=[]
    for poly in polys:
     # A custom aluminium door frame stands forward of the backing. Leave it and the shop furniture undisturbed.
     if max(v[1] for v in poly)>(.28 if key=='353a40' else .51) or min(v[1] for v in poly)<-.27:
      nx.append(poly);continue
     if key=='353a40' and any(v[1]>.16*1.65 for v in poly):nx.append(poly);continue
     if key=='effaff' and min(v[2] for v in poly)>3.6:nx.append(poly);continue
     planes=[(0,1,c-w*.5),(0,-1,c+w*.5),(2,1,.76),(2,-1,top)]
     if any(max((v[k]-d)*s for v in poly)<.00001 for k,s,d in planes):
      nx.append(poly);continue
     for k,s,d in planes:
      if len(poly)<3:break
      poly,outer=split(poly,k,s,d)
      if len(outer)>2:nx.append(outer)
     changed+=1
    polys=nx
   for poly in polys:
    ids=[]
    for u,d,z in poly:
     sig=tuple(round(v,6) for v in (u,d,z))
     if sig not in indices:
      indices[sig]=len(verts);verts.append(tuple(inverse@Vector((*f.xy(u,d),z))))
     if indices[sig] not in ids:ids.append(indices[sig])
    if len(ids)>=3:faces.append(ids)
  if not changed:continue
  if not faces:
   bpy.data.objects.remove(o,do_unlink=True);continue
  geo=bpy.data.meshes.new(o.name+' · 开洞')
  geo.from_pydata(verts,[],faces)
  for m in source.materials:geo.materials.append(m)
  geo.update();o.data=geo
def room(f,c,w,depth,top,shop):
 B=f.block;P=f.floor
 B(c,-depth/2,.631,w+.2,depth+.35,.146,'lobby')
 B(c,-depth,0,w+.22,.164,top+.31,'stone2' if not shop else 'pale')
 for s in (-1,1):
  B(c+s*(w/2+.071),-depth/2,.6,.16,depth+.22,top-.49,'panel')
  B(c+s*(w/2-.021),-depth/2,.78,.039,depth-.07,.098,'steel')
 B(c,-depth/2,top,w+.17,depth+.47,.11,'ice')
 for i in np.arange(-w/2,w/2,.91):P(c+i,-depth/2,.783,.009,depth,'stone')
 for i in np.arange(-depth,.06,.91):P(c,i,.784,w,.009,'stone')
 for j in range(3):
  d=-.94-j*depth*.29
  B(c,d,top-.072,w*.835,.21,.063,'soffit')
 for t in [-.217,.217]:f.lamp(c+w*t,-3,top-.14,2.35,175 if NIGHT else 283)
 if shop:
  rng=Random(5412)
  for j in [-1,0,1]:
   d=-2.36 if j!=0 else -4.71
   x=c+w*.317*j
   B(x,d,.805,w*.258,.381,1.664,'pale')
   for k in range(5):
    z=.93+.298*k
    B(x,d+.272,z,w*.26,.373,.061,'cement')
    for i in range(12):
     col=rng.choice(['clay','red','border','bus','yellow','cobalt','ice','turf','cream','wood'])
     B(x+w*.0199*(i-5.5),d+.283,z+.066,.138,.122,rng.uniform(.148,.224),col)
  B(c,-5.71,2.48,w*.78,.151,.203,'red')
  for i in [0,1]:
   x=c+(i*2-1)*1.242*1.65
   f.m.pole(*f.xy(x+.08,1.566),.055,1.534,.173,'cream',10,.064)
   f.m.pole(*f.xy(x+.08,1.566),.068,1.707,.014,'pale',10)
 else:
  B(c,-depth+.11,.78,2.16,.12,2.54,'wood')
  B(c,-depth+.254,.78,1.98,.2,2.39,'eave')
  B(c,-depth+.39,.78,.018,.088,2.39,'iron')
  B(c,-depth+.279,3.28,.412,.102,.106,'iron')
  for j in range(-2,3):
   x=c+j*1.01;z=.792
   B(x,-2.18,z,.231,1.17,.984,'eave')
   B(x,-2.18,z+.989,.238,1.156,.067,'iron')
   B(x,-1.585,z+.811,.177,.027,.073,'signal')
   B(x,-1.903,z+1.044,.148,.163,.231,'steel')
   if j<2:B(x+.42,-2.14,z+.241,.564,.045,.612,'frost')
  for s in [-1,1]:
   x=c+s*(w*.5-.53)
   f.m.pole(*f.xy(x,-3.98),.24,.78,.498,'pale',13,.303)
   for i in range(8):
    a=i*2.399
    f.m.tube((*f.xy(x,-3.98),1.21),(*f.xy(x+.262*cos(a),-3.98+.26*sin(a)),1.93+.17*sin(i)),.094,'L12',6,.018)
   B(c+s*w*.297,-depth+.098,1.38,.645,.059,.98,'wood')
 B(c,-.092,top-.15,.417,.11,.179,'signal' if not shop else 'lamp')
def entrances():
 layer('halls','A1、A5 · 玻璃后的局部门厅','campus','入口结构参考夜间走拍，门厅深度、墙面和店内陈设估计。')
 mat('lobby','浅色抛光石','cec2ae',.27,.054)
 mat('panel','门厅墙板','e1c2a2',.67)
 mat('soffit','室内灯带','fff1db',.32,0,3.4,2.67)
 mat('frost','隔片','a8bbb8',.29,.3)
 for m in list(bpy.data.materials):
  if m.name.startswith('公寓细部 · '):
   ix=m.name.split(' · ')[1];v={'玻璃':.894,'侧窗':.765,'磨砂膜':.63}.get(ix)
   if v:
    mix=next(n for n in m.node_tree.nodes if n.type=='MIX_SHADER');mix.inputs[0].default_value=v
 for name in ('A1','A5'):
  m=Mesh(name+' · 门厅空间与顶灯','halls');f=Front(name,m);one=name=='A1'
  c=f.w*(.31 if one else -.308);w=(4.18 if one else 4.82)*1.65
  openings=[(c,w-.162,3.554,False)]
  if one:openings.append((-.24*1.65,5.15*1.65-.057,3.537,True))
  cut(f,openings)
  for u,width,z,shop in openings:room(f,u,width,6.29 if not one else 6.01,z,shop)
  # Extend a paved apron under the entrance steps. The old plan has lawn below the A5 threshold.
  f.block(c,3.632,-.014,w+2.361,3.99,.23,'paving')
  for i in range(12):f.floor(c+(i-5.5)*.7,3.81,.226,.017,3.65,'stone')
  for i in range(5):f.floor(c,3.436+i*.46,.227,w+2.35,.013,'stone')
  for s in [-1,1]:
   x=c+s*(w*.5+.55*1.65)
   f.m.pole(*f.xy(x,2.475),.378,.896,.098,'stone2',22,.383)
   f.m.pole(*f.xy(x,2.475),.358,.991,.025,'soil',22)
   for j in range(26):
    a=j*2.399
    def leaf(rad,z,off):return (*f.xy(x+rad*cos(a)-off*sin(a),2.475+rad*sin(a)+off*cos(a)),z)
    length=.393+.114*sin(7*a);z=1.42+.163*sin(4*a)
    f.m.add([leaf(.059,.966,0),leaf(length*.49,z,.078),leaf(length,z-.082,.0),leaf(length*.49,z,-.078),leaf(length*.51,z+.062,0)],[(0,1,4,3),(1,2,3,4)],'L22' if j%2 else 'L11')
   f.block(c+s*(w*.5+.15),.23,1.996,.253,.083,.339,'cobalt')
  f.block(0,1.274,-.081,f.w+1.21,3.221,.312,'cement')
  if not one:
   f.block(0,5.31,.0,f.w+1.76,6.01,.186,'paving')
   f.block(c,6.973,.013,w+2.345,3.1,.176,'paving')
   for j in range(46):
    f.floor((j-22.5)*.799,5.47,.189,.009,5.79,'stone')
   for j in range(8):f.floor(0,3.27+j*.68,.191,f.w+1.75,.017,'stone')
   for j in range(2):
    f.floor(0,6.27+j*.127,.204,f.w+1.4,.063,'iron')
   for y in [2.8+2.06*j for j in range(5)]:
    for i in [-2,-1]:
     for d in (-1,1):
      xc=i*f.w/5+d*.235*f.w/5;window=.32*f.w/5
      f.block(xc,2.578,(y+.354)*1.65,window-.075,.068,.571,'window' if (i+d+int(y))%3 else 'wn2')
      f.block(xc,2.603,(y+.324)*1.65,window+.14,.214,.092,'cream')
      f.block(xc,2.626,(y+.673)*1.65,window+.02,.07,.071,'iron')
      f.block(xc,2.622,(y+.375)*1.65,.043,.065,.525,'iron')
      for off in (-1,1):
       f.block(xc+off*window*.5,2.62,(y+.358)*1.65,.041,.055,1.987,'iron')
  for k in range(1,6):
   z=(2.8+(k-1)*2.06)*1.65
   for j in range(5):
    if not one and j<2:continue
    u=(j-2)*f.w/5
    if one and k==1 and abs(u-c)<3:continue
    f.block(u,.379,z+2.25,.836,.082,.246,'eave')
    for t in range(4):f.block(u,.43,z+2.286+.047*t,.759,.046,.022,'steel')
    f.block(u+1.26,.385,z+2.24,.361,.056,.163,'cobalt')
    f.block(u,1.676,z+2.92,3.672,.111,.054,'soffit')
  # Rainwater downpipes and sleeve collars on the outermost gallery bays.
  for j in [-2.48,-.51,1.51,2.48]:
   u=j*f.w/5
   if abs(u-c)<w/2+.51:continue
   f.m.pole(*f.xy(u,2.711),.062,.757,20.83,'steel',9)
   for t in range(6):f.m.pole(*f.xy(u,2.711),.083,1.277+t*3.397,.107,'eave',9)
  m.build()

