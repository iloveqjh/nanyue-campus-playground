"""Library study. The original external envelope remains the reference.
All interior dimensions, the gallery-to-stack relationship and the reading room
location are reconstructions from exterior scale and official photo references.
"""
from kit import *
from lobby import split
X,Y,A=32.175,130.35,-.245
Z0=.786
DELTA=4.5375
def world(u,v,z):return (*pt(X,Y,A,u,v),z)
def local(p):return (*pt(0,0,-A,p.x-X,p.y-Y),p.z)
def block(name):
 return Mesh('图书馆 · '+name,'inside')
def finish(m):
 o=m.build();o.location=(X,Y,0);o.rotation_euler[2]=A
 return o
def trim():
 # The imported facade groups contain the faces of an extruded footprint.
 # Subtract the atrium and north reading windows. Preserve material assignments
 # and keep all untouched groups in the building hierarchy.
 voids=[(-17.42,34.93,-9.22,10.91,.755,18.216),(-10.56,10.56,-3.78,3.78,18.216,20.19)]
 for j in range(4):
  base=Z0+DELTA*j
  voids.append((16.845,34.386,10.91,20,base+.146,base+3.056))
 cut_groups('LIB 图书馆 ·',voids,local,world)
def cut_groups(prefix,voids,local,world):
 planes=[[(k//2,1 if k%2==0 else -1,v) for k,v in enumerate(c)] for c in voids]
 for ob in list(SC.objects):
  if ob.type!='MESH' or not ob.name.startswith(prefix):continue
  d=ob.data;tf=ob.matrix_world;it=tf.inverted()
  xyz=[local(tf@v.co) for v in d.vertices];out=[];indices={};verts=[];changed=False;slots=[]
  for face in d.polygons:
   fragment=[[xyz[k] for k in face.vertices]]
   for cutter in planes:
    nxt=[]
    for p in fragment:
     if any(all((q[k]-v)*s<.000003 for q in p) for k,s,v in cutter):
      nxt.append(p);continue
     changed=True
     for k,s,v in cutter:
      if len(p)<3:break
      p,back=split(p,k,s,v)
      if len(back)>2:nxt.append(back)
    fragment=nxt
   for p in fragment:
    ids=[]
    for a in p:
     key=tuple(round(v,5) for v in a)
     if key not in indices:indices[key]=len(verts);verts.append(tuple(it@Vector(world(*a))))
     if indices[key] not in ids:ids.append(indices[key])
    if len(ids)>=3:out.append(ids);slots.append(face.material_index)
  if changed:
   assert out
   g=bpy.data.meshes.new(ob.name+' · 贯通')
   g.from_pydata(verts,[],out)
   for mat0 in d.materials:g.materials.append(mat0)
   g.polygons.foreach_set('material_index',slots);g.update();ob.data=g
def materials():
 m=mat('liOpen','通透玻璃','a3bfc9',.095,.21)
 g=m.node_tree;L=g.links.new
 full=g.nodes.new('ShaderNodeBsdfTransparent');full.location=(12,-293)
 full.inputs[0].default_value=(.972,.991,.999,1)
 mix=g.nodes.new('ShaderNodeMixShader');mix.location=(233,-54)
 mix.inputs[0].default_value=.881
 L(bs(m).outputs[0],mix.inputs[1]);L(full.outputs[0],mix.inputs[2])
 last=next(n for n in g.nodes if n.type=='OUTPUT_MATERIAL');last.location=(440,-40);L(mix.outputs[0],last.inputs[0])
 grain(mat('liOak','枫木饰面','e4b783',.46),'ce9964','eabc87',3.46,.0015,.12)
 grain(mat('liAsh','白蜡木','efd7ac',.45),'e0bf92','ffe9bf',2.16,.0017,.19)
 grain(mat('liWall','走廊石材','524f50',.54),'505154','636368',4.7,.002,.14)
 grain(mat('liFloor','墨灰地面','7b8287',.265,.086),'556067','68777f',4.35,.0014,.18)
 for k,n,c,r in [('liBrass','铜扶手','c88d52',.24),('liWhite','白色烤漆','ececec',.37),('liTurq','阅览区深蓝','12566a',.47),('liGray','阅览室地板','65696d',.58),('liCush','椅背','dfe0dc',.48),('liBlue','冷灰钢材','3c4347',.31)]:
  mat(k,n,c,r,.64 if k=='liBrass' else 0)
 mat('liDot','射灯','fff1d4',.36,0,5.2,6.1)
 mat('liRow','漫射灯','fcf5e6',.36,0,1.06,1.58)
 for key in ['liOak','liAsh']:
  g=MAT[key].node_tree
  t=next(n for n in g.nodes if n.type=='NEW_GEOMETRY')
  n=next(n for n in g.nodes if n.type=='TEX_NOISE')
  scale=g.nodes.new('ShaderNodeVectorMath');scale.operation='MULTIPLY'
  scale.inputs[1].default_value=(13,13,.44);scale.location=(-905,61);t.location=(-1121,66)
  g.links.new(t.outputs['Position'],scale.inputs[0]);g.links.new(scale.outputs[0],n.inputs[0])
 mat('liSign','图书馆 · 灯牌','fff2d8',.26,0,.84,.48)
def light(k,q,pow,sz=2,color=(1,.846,.689),target=None,width=None):
 d=bpy.data.lights.new('图书馆 · '+k,'AREA');d.energy=pow;d.size=sz;d.color=color
 if width:d.shape='RECTANGLE';d.size_y=width
 o=bpy.data.objects.new(d.name,d);o.location=world(*q);o.rotation_euler[2]=A;COL['inside'].objects.link(o)
 if target:o.rotation_euler=(Vector(world(*target))-o.location).to_track_quat('-Z','Y').to_euler()
def loop(a,b,r,off=0):
 return [(cx+(r+off)*cos(th+i*pi/24),cy+(r+off)*sin(th+i*pi/24)) for cx,cy,th in [(a-r,b-r,0),(-a+r,b-r,pi/2),(-a+r,-b+r,pi),(a-r,-b+r,1.5*pi)] for i in range(13)]
def band(m,z,h,layer,offset=0,t=.194):
 p=loop(10.54,4.521,2.54,offset);q=loop(10.54,4.521,2.54,offset+t);n=len(p)
 for i,j in zip(range(n),list(range(1,n))+[0]):
  m.prism([p[i],p[j],q[j],q[i]],z,h,layer)
def slab(m,z,h,layer):
 # Rounded inner gallery, continuous perimeter to the rectangular side bays.
 p=loop(10.54,4.521,2.54,.045)
 q=[]
 for i in range(4):
  u=16.91 if i in (0,3) else -17.32;v=10.62 if i<2 else -9.07
  q.extend([(u,v)]*13)
 for i in range(len(p)):
  j=(i+1)%len(p)
  m.prism([p[i],p[j],q[j]]+([] if q[i]==q[j] else [q[i]]),z,h,layer)
def pot(m,x,y,z,k):
 m.pole(x,y,.14,z,.354,'ice',14,.206)
 m.pole(x,y,.203,z+.351,.02,'soil',14)
 for t in range(14):
  a=2.399*t;base=(x,y,z+.374)
  h=.326+.268*(1+sin(t*.327+k));lr=.12+.169*(1+cos(t*.436+k))
  def leaf(dist,width,elev):
   return (*pt(x,y,a,dist*lr,width),z+.37+h*elev)
  m.add([base,leaf(.39,-.076,.78),leaf(1,0,.91),leaf(.39,.076,.78),leaf(.44,0,.87)],[(0,1,4,3),(1,2,4),(2,3,4)],'L'+str(k%3)+str(1+t%4))
def panel(m,x,y,z,w,h,left=False):
 # Narrow jambs and two inset doors seen through the gallery.
 def b(u,v,t,d,e,f,k):
  a=pi/2 if left else 0
  m.box(*pt(x,y,a,u,v),d,e,z+t,f,k,a)
 b(0,.015,0,w,.096,h,'glass')
 for u in (-w*.5,0,w*.5):b(u,0,0,.065,.175,h,'liBlue')
 b(0,0,h-.072,w,.174,.067,'liBlue')
 b(0,0,h-.362,w,.178,.06,'liBlue')
 b(0,0,.027,w,.178,.079,'steel')
 b(0,0,1.097,w,.13,.082,'tile')
 for u in [-.127,.127]:b(u,0,.82,.038,.258,.654,'eave')
def atrium():
 m=block('中庭 · 天窗与挑廊')
 m.box(-.28,.735,34.2,19.7,.749,.036,'liFloor')
 for j in range(-14,15):m.pane(j*1.2,.75,.0074,19.652,Z0,'steel')
 for j in range(-7,9):m.pane(-.27,j*1.2,34.16,.0074,Z0+.001,'steel')
 for j in range(1,4):
  z=Z0+j*DELTA
  slab(m,z-.603,.602,'liWhite')
  band(m,z-.604,.085,'liWhite',-.056,.295)
  band(m,z-.524,.169,'liWall',.012)
  band(m,z-.334,1.277,'liWhite',-.057,.242)
  band(m,z+.932,.044,'liOak',-.024,.215)
  band(m,z+1.081,.051,'liBrass',.015,.102)
  band(m,z+1.123,.027,'liOak',.007,.129)
  p=loop(10.54,4.521,2.54,.08)
  for a,b in zip(p,p[1:]+p[:1]):
   n=max(1,ceil(dist(a,b)/1.4))
   for i in range(n):
    if n==1 and p.index(a)%3:continue
    x,y=[u+(v-u)*i/n for u,v in zip(a,b)]
    m.pole(x,y,.019,z+.963,.161,'liBrass',6)
  # Soft lines below the nosing match the recessed lighting of the galleries.
  band(m,z-.607,.009,'liRow',.42,.021)
  band(m,z-.607,.009,'liRow',1.47,.028)
  for s in [-1,1]:
   for k in range(-5,6):m.pole(k*2.34,s*5.74,.079,z-.637,.044,'liDot',12)
   for k in range(-2,3):m.pole(11.977*s,k*1.909,.079,z-.637,.047,'liDot',12)
 z=18.134
 for s in [-1,1]:
  m.box(0,7.216 if s>0 else -6.392,34.212,6.883 if s>0 else 5.237,z,.194,'liWhite')
  m.box(13.737 if s>0 else -13.928,0,6.362 if s>0 else 6.746,7.564,z,.194,'liWhite')
  m.box(0,s*3.759,21.15,.066,z,1.615,'liWhite')
  m.box(s*10.52,0,.087,7.53,z,1.615,'liWhite')
 m.pane(0,0,21.12,7.56,19.789,'liOpen')
 for i in range(8):
  x=(i-3.5)*2.961
  m.box(x,0,.173,7.519,18.572,1.196,'liWhite')
  m.box(x,0,.204,7.541,18.561,.07,'liBlue')
  for j in range(-3,4):
   m.pole(x,j*1.071,.086,18.397,.165,'liBlue')
   m.pole(x,j*1.071,.071,18.385,.016,'liDot')
 for i in range(5):m.box(0,(i-2)*1.247,21.076,.065,19.703,.102,'liWhite')
 light('顶光',(0,0,18.21),856 if NIGHT else 2260,18.5,(1,.903,.78) if NIGHT else (.881,.937,1),width=6.5)
 finish(m)
def walls():
 for j in range(4):
  m=block(str(j+1)+' 层 · 门墙与木饰面立柱')
  z=Z0+DELTA*j;h=(18.13-z if j==3 else 3.936)
  m.box(-17.139,.82,.188,19.52,z,h,'liWall')
  # Short glazed bays face the reading area. Leave a central passage.
  for s in [-1,1]:
   y=10.403 if s>0 else -8.91
   m.box(-.12,y,34.131,.154,z,h,'liWall' if s<0 else 'liWhite')
   m.box(-.12,y-s*.121,34.131,.138,z,.117,'liBlue')
   m.box(-.12,y-s*.133,34.131,.165,z+h-.351,.319,'ice')
   for u in [-10.855,-3.624,3.624,10.855]:
    v=5.631*s
    m.box(u,v,.724,.838,z,h,'liOak')
    m.box(u,v,.754,.861,z,.062,'liBlue')
    m.box(u,v,.758,.87,z+h-.04,.04,'liBlue')
    for dx in [-.25,.25]:
     m.box(u+dx,v-s*.419,.014,.009,z+.063,h-.106,'wood')
    if s>0 or j>0:panel(m,u,y-.197*s,z,2.316,h-.348)
   if s==1:
    m.box(-11.62,0,.758,.731,z,h,'liOak')
    m.box(-11.62,0,.767,.74,z,.08,'liBlue')
   if s>0:
    for k in range(13):
     x=(k-6)*2.52
     m.box(x,y-.197,.024,.035,z+.116,h-.116,'eave')
   else:
    for k in range(18):m.box(-16.4+k*1.9,y+.086,.012,.028,z+.116,h-.116,'stone')
    if j==0:
     for i in range(3):
      u=2+i*3.348
      m.box(u,y+.117,.996*2,.145,z,2.815,'steel')
      m.box(u,y+.184,1.895,.126,z+.019,2.744,'stone2' if i==0 else 'eave')
      m.box(u,y+.257,.028,.025,z+.016,2.756,'iron')
      m.box(u-1.117,y+.194,.097,.049,z+1.161,.405,'liBlue')
      m.box(u,y+.245,.391,.057,z+2.896,.158,'iron')
   for x in [-13.914,14.887]:pot(m,x,s*4.432,z,1+j)
  for k in range(5):panel(m,-16.95,(k-2)*3.244,z,2.762,h-.25,True)
  if j==0:
   for u in [4.172,14.69]:pot(m,u,-8.091,z,1)
   for u in [-8.051,5.461,13.92]:pot(m,u,9.68,z,2)
   for i in [-1,1]:pot(m,15.855,i*3.284,z,1)
   for u in [-11.981,-8.377,-4.773]:
    panel(m,u,-8.731,z,3.521,h-.354)
  for v in [-4.143,4.143]:
   m.box(12.095,v,.787,.802,z,h,'liOak')
   m.box(12.095,v,.81,.817,z,.064,'liBlue')
  for dy in (-1,1):
   w=6.084 if dy==-1 else 7.63
   m.box(16.777,(2.831+w*.5)*dy,.188,w,z,h,'liOak' if j==0 else 'liWall')
   for t in range(3):
    m.box(16.694,(2.82+1.94*t)*dy,.036,.026,z,h,'liBlue')
  m.box(16.794,0,.203,5.83,z+h-.531,.53,'liWhite')
  for s in [-1,1]:m.box(16.781,2.848*s,.244,.096,z,h-.46,'liBlue')
  for x,y,t in [(0,6.821,15),(0,-6.489,15),(13.312,0,7),(-13.817,0,7)]:
   power=(159 if j else 202)*(1.18 if not NIGHT else .817)
   light('廊灯',(x,y,z+h-.138),power,t if not x else 2.628,(1,.866,.743),width=2.628 if not x else t)
  if j==0:
   light('一层反射',(7,0,z+2.43),169 if NIGHT else 349,4,(1,.881,.776),(-5,0,z+2.51))
   light('一层补光',(-7,0,z+2.43),152 if NIGHT else 260,4,(1,.847,.691),(7,0,z+2.51))
  for s in [-1,1]:
   for k in range(12):
    x=(k-5.5)*2.491;v=7.375*s
    m.pole(x,v,.112,z+h-.052,.045,'liBlue',12)
    m.pole(x,v,.093,z+h-.06,.044,'liDot',12)
  finish(m)
def bookcases():
 colors=['e0b779','b8cad7','353f72','fffcec','6d7f92','c49075','ede6da','f0f0ea','c75e4b','598c84','575c61','e2be75','396598','d9e5eb']
 for i,c in enumerate(colors):mat('spine'+str(i),'书脊 '+str(i),c,.623)
 for n in range(4):
  r=Random(424+n);m=Mesh('书柜 · 双面 '+str(n))
  m.box(0,0,1.023,.49,0,.115,'liOak')
  for u in [-.493,.493]:m.box(u,0,.039,.544,.095,2.044,'liAsh')
  m.box(0,0,.952,.033,.111,2.018,'liOak')
  m.box(0,0,1.025,.542,2.126,.047,'liAsh')
  for j in range(6):
   z=.119+j*.333
   m.box(0,0,.985,.517,z,.033,'liAsh')
   for s in [-1,1]:
    x=-.467
    while x<.418:
     w=r.uniform(.025,.065);d=r.uniform(.162,.224);h=r.uniform(.193,.292)
     if r.random()<.074:x+=w*1.51;continue
     y=s*(.232-d*.5+r.uniform(-.012,.016))
     c='spine'+str(r.randrange(len(colors)))
     m.box(x+.5*w,y,w-.001,d,z+.034,h,c)
     m.box(x+.5*w,y+d*.5*s,w-.003,.004,z+.069,.029,'liWhite')
     m.pane(x+.5*w,y,w-.008,d-.009,z+.0346+h,'cream')
     x+=w
  for s in [-1,1]:
   m.box(s*.518,0,.021,.238,1.6,.291,'liWhite')
   for t in range(4):m.box(s*.53,0,.009,.162,.04*t+1.682,.018,'liBlue' if t<3 else 'cobalt')
  low=Mesh('书柜 · 编辑视图 '+str(n));low.box(0,0,1.02,.526,0,2.17,'liAsh')
  for t in range(6):low.box(0,0,.924,.535,.154+t*.339,.274,'spine'+str((n+t)%10))
  POOL.prototype('书柜 '+str(n),m.build(True),low.build(True))
def desks():
 m=Mesh('阅览区 · 双人书桌')
 m.box(0,0,1.889,1.392,.722,.056,'liAsh')
 m.box(0,0,1.829,.105,.772,.064,'liWhite')
 m.box(0,0,1.815,.012,.826,.347,'liOpen')
 m.box(0,0,1.882,.074,1.168,.063,'liWhite')
 m.box(0,0,1.772,.051,1.15,.022,'liRow')
 for s in [-1,1]:
  m.box(.891*s,0,.052,1.343,.021,.042,'liWhite')
  m.box(.89*s,0,.04,.044,.779,.424,'liWhite')
  for j in [-1,1]:
   m.box(.891*s,.624*j,.042,.042,.045,.698,'liWhite')
   m.box(.891*s,.624*j,.053,.057,.007,.018,'steel')
 POOL.prototype('阅览桌',m.build(True))
 m=Mesh('阅览区 · 椅')
 m.box(0,0,.418,.482,.407,.045,'liCush')
 m.box(0,0,.334,.335,.366,.043,'eave')
 for i in [-1,1]:
  for j in [-1,1]:
   m.tube((i*.221,j*.207,.024),(i*.157,j*.145,.419),.014,'eave',7)
   m.pole(i*.221,j*.207,.016,0,.031,'iron',7)
 p=[(-.216,-.156),(-.18,-.224),(-.112,-.262),(0,-.276),(.113,-.262),(.19,-.224),(.213,-.16)]
 for a,b in zip(p,p[1:]):
  m.prism([a,b,(b[0]*.951,b[1]+.024),(a[0]*.951,a[1]+.024)],.448,.398,'liCush')
 POOL.prototype('阅览椅',m.build(True))
def study():
 bookcases();desks()
 r=Random(688)
 for j in range(4):
  desk=j in (1,3)
  m=block(str(j+1)+' 层 · '+('自习席位' if desk else '书库与走道'))
  z=Z0+DELTA*j;h=(18.138-z if j==3 else 3.936)
  m.box(25.691,4.034,17.846,25.841,z-.121,.12,'liGray' if desk else 'liFloor')
  m.box(25.71,-8.765,17.852,.215,z,h,'stone2')
  m.box(34.511,4.14,.176,25.878,z,h,'liWall')
  m.box(16.953,13.693,.186,6.775,z,h,'liWall')
  m.box(25.566,4.054,17.721,25.87,z+h-.13,.13,'liBlue')
  m.box(25.584,16.959,17.823,1.81,z+3.05,h-3.05,'liWhite')
  m.box(25.571,16.954,17.726,1.84,z,.167,'liTurq')
  m.pane(25.51,4,17.41,25.272,z+.002,'liGray')
  m.pane(25.5,.166,17.41,2.684,z+.003,'stone' if not desk else 'liGray')
  # Reading wall faces map up. Keep mullions, framing and fins in the original envelope.
  m.box(25.611,16.843,17.554,.018,z+.14,2.919,'liOpen')
  for i in range(12):
   x=16.9+i*1.585
   m.box(x,16.845,.066,.155,z+.146,2.935,'iron')
   if i%2==1:
    m.box(x,17.823,.377,1.212,z+.099,2.976,'brick')
    m.box(x,17.198,.224,.09,z+.117,2.967,'liTurq')
  for t in [.149,2.417,3.044]:
   m.box(25.618,16.821,17.566,.159,z+t,.08,'iron')
  for k in range(15):
   x=17.464+k*1.157
   m.box(x,3.85,.827,24.964,z+h-.303,.104,'liWhite')
   m.box(x,3.85,.836,24.96,z+h-.314,.013,'liRow' if k%4==2 else 'liWhite')
   for t in [-5.875,1.475,8.825,14.98]:
    m.pole(x+.56,t,.067,z+h-.41,.244,'coal',9)
    m.pole(x+.56,t,.047,z+h-.416,.009,'liDot',9)
  for i in range(13):
   m.box(34.411,-8.22+i*1.965,.023,.011,z+.02,h-.13,'steel')
  m.box(34.383,4.13,.063,25.355,z,.094,'liBlue')
  for v in [-4.874,5.096,11.528]:
   panel(m,34.367,v,z,2.564,h-.43,True)
  for v in [-1.645,1.671]:pot(m,33.883,v,z,2)
  if j%2==0:
   m.box(34.372,-.05,.067,2.451,z+.849,1.612,'liWhite')
   m.box(34.311,-.05,.063,2.292,z+.939,1.437,'liTurq')
   letters('inside','阅览区',world(34.24,-.05,z+1.692),1.436,'liSign',A-pi/2,.011)
  for y in [-4.18,3.53,11.61]:
   light('书桌顶光',(25.56,y,z+h-.474),242 if NIGHT else 355,14.481,(1,.941,.884),width=5.476)
  for x in [19.4,31.848]:
   for y in [-7.742,14.615]:
    m.box(x,y,.627,.674,z,h-.193,'liTurq')
    m.box(x,y,.661,.699,z,.088,'liBlue')
  if desk:
   for k in range(5):
    x=19.378+k*3.141
    for l in [-6.057,-4.154,-2.251,2.46,4.363,6.266,8.169,10.072,11.975]:
     POOL.put('inside','阅览桌',*world(x,l,z+.015),A+pi/2,1)
     for v in [-1,1]:
      for u in (-.462,.462):
       POOL.put('inside','阅览椅',*world(x+v*r.uniform(.842,1.017),l+u,z+.015),A+v*pi/2+r.uniform(-.135,.135),1)
      if r.random()<.166:
       m.box(x+.444*v,l+.256,.29,.21,z+.801,.023,'spine'+str(r.randrange(14)),r.uniform(-.268,.184))
  else:
   for k in range(8):
    x=18.557+k*2.093
    for start,n in [(-7.196,6),(2.145,5),(8.81,5)]:
     for u in range(n):POOL.put('inside','书柜 '+str(r.randrange(4)),*world(x,start+u*1.036,z+.013),A+pi/2,1)
   for x in [20.631,25.612,30.591]:
    POOL.put('inside','阅览桌',*world(x,15.416,z+.005),A,1)
    POOL.put('inside','阅览椅',*world(x,14.477,z+.005),A,1)
  finish(m)
def run():
 layer('inside','图书馆 · 中庭、书库和阅览区（推定）','campus','参考学校图书馆实景图。四层回廊、室内样式可见，开间、功能分层和阅览区方位为建模推定。')
 trim();materials();atrium();walls();study()
 camera('36 · 图书馆中庭',world(-10.811,-1.596,2.301),world(8.481,.118,8.828),16)
 camera('37 · 图书馆回廊',world(-10.257,.302,16.126),world(6.728,.181,9.861),17)
 camera('38 · 图书馆书库',world(17.091,-.515,2.216),world(26.335,1.632,2.207),21)
 camera('39 · 图书馆阅览室',world(24.117,-7.361,16.074),world(24.311,11.696,15.664),22)
