"""Rail corridor. Five ways and both platform footprints are from district.json.
Train positions and details are decorative. No timetable or operational simulation.
"""
from kit import *
def track():
 for key,col in [('rail','737881'),('train','f1f3ef'),('belt','234274')]:mat(key,'铁路 · '+key,col,.32,.42)
 steel=Mesh('深湛线 · 线位、轨枕与道砟','rail')
 base=Mesh('站场路基与跨路段','rail');over=Mesh('轨道上方线架 · 示意','rail')
 z=6.83;param={}
 for j,k in enumerate(DATA['rail']):
  c=Curve(DATA['outertracks'][j] if j<2 else WAYS[k]);param[k]=c
  zz=z+.009*j
  steel.line(c,3.89,zz,'gravel')
  for i in range(len(c.p)-1):
   a,b=c.p[i],c.p[i+1]
   for s in [-1,1]:
    t=pt(*a,c.a[i],0,.7175*s);q=pt(*b,c.a[i],0,.7175*s)
    steel.beam((*t,zz+.15),(*q,zz+.15),.088,.163,'rail')
  for d in np.arange(.4,c.length-.3,.8):
   x,y,a=c.at(d)
   if -627<x<362:steel.pane(x,y,2.35,.27,zz+.022,'stone',a+pi*.5)
  # Underside closed at the edges of outer tracks.
  p=c.offset(1.9);q=c.offset(-1.9)
  for i in range(len(p)-1):
   base.prism([q[i],q[i+1],p[i+1],p[i]],5.97,.86,'gravel')
 # A continuous foundation with an opening where the link road passes underneath.
 path=param[1482568742]
 for d in np.arange(0,path.length,20):
  x,y,a=path.at(d+.5*20,-2.32)
  width=46 if -454<x<109 else 33 if -674<x<322 else 12
  base.box(x,y,20.85,width,5.77,1.05,'cement',a)
  if (-582<x<-476) or (-1081<x< -992) or (-910<x< -820) or (175<x<350):
   base.box(x,y,2.41,width-.73,5.29,.55,'cement',a)
   for off in (-width*.3,width*.3):base.pole(*pt(x,y,a,0,off),.93,.25,5.37,'cement',10)
  else:
   base.box(x,y,20.9,width-.22,-.34,6.19,'cement' if width>20 else 'turf',a)
 # Pylons and thin parallel strands. Their spacing is illustrative.
 frames=[]
 for d in np.arange(32,path.length,52):
  x,y,a=path.at(d,-2.31);wide=-653<x<324;span=17.04 if wide else 5.1
  for s in [-1,1]:
   u,v=pt(x,y,a,0,span*s)
   over.box(u,v,.22,.22,6.61,7.11,'eave',a)
   if not wide:over.beam((u,v,13.45),(*pt(x,y,a,0,2.13*s),12.76),.11,.127,'rail')
  if wide:
   for h in (13.29,13.87):over.beam((*pt(x,y,a,0,-span),h),(*pt(x,y,a,0,span),h),.207,.124,'eave')
   for j in range(19):
    t=-span+j*span*2/19
    over.beam((*pt(x,y,a,0,t),13.29),(*pt(x,y,a,0,t+1.74),13.87),.082,.077,'steel')
  frames.append((x,y,a))
 for a,b in zip(frames,frames[1:]):
  for side in (-2.19,2.19):over.beam((*pt(*a,0,side),12.7),(*pt(*b,0,side),12.7),.024,.024,'steel')
 # Retaining edges along the outer line break up the straight ballast silhouette.
 for d in np.arange(0,path.length-9,9):
  x,y,a=path.at(d+4.5,-2.3)
  if -681<x<312:continue
  for s in [-1,1]:
   base.box(*pt(x,y,a,0,s*5.884),9.134,.251,6.556,.547,'cement',a)
   if abs(x)<1444:
    base.box(*pt(x,y,a,0,s*5.882),9.151,.142,7.556,.139,'eave',a)
    for t in (-3,0,3):base.box(*pt(x,y,a,t,s*5.874),.115,.115,7.077,.538,'eave',a)
 for g in [base,steel,over]:g.build()
 return param
def platforms():
 slab=Mesh('站台 · 防滑条与铺地','rail');shed=Mesh('站台 · 站棚和柱列','rail')
 for i in range(2):
  pp=WAYS[1420396596+i][:-1]
  slab.prism(pp,-.23,8.41,'cement')
  slab.prism(pp,8.18,.17,'paving')
  x,y=[sum(u)*.25 for u in zip(*pp)]
  a=atan2(pp[0][1]-pp[3][1],pp[0][0]-pp[3][0])
  for s in [-1,1]:
   slab.pane(*pt(x,y,a,0,s*4.92),515,.218,8.362,'yellow',a)
   for j in range(48):slab.pane(*pt(x,y,a,(j-23.5)*10.62,s*3.01),.06,5.8,8.357,'stone',a)
  shed.box(x,y,367.4,11.79,14.038,.284,'pale',a)
  for s in [-1,1]:
   shed.box(*pt(x,y,a,0,s*5.77),368.11,.19,13.933,.65,'ice',a)
   shed.box(*pt(x,y,a,0,s*4.1),367.72,.46,13.71,.38,'eave',a)
  for j in range(27):
   x0=(j-13)*13.94
   u,v=pt(x,y,a,x0,0)
   shed.box(u,v,.514,.692,8.34,5.8,'pale',a)
   shed.box(u,v,.389,11.51,13.64,.421,'ice',a)
   for s in [-1,1]:
    shed.beam((u,v,11.51),(*pt(u,v,a,0,s*3.76),13.84),.28,.35,'ice')
    shed.box(*pt(u,v,a,0,s*3.61),6.5,.171,13.62,.092,'lamp',a)
   if j%4==0:
    spot('站棚灯','rail',(u,v,13.01),481,(.88,.95,1),4.9,'AREA')
    shed.box(u,v,3.91,.231,10.47,1.11,'cobalt',a)
  for j in range(64):shed.box(*pt(x,y,a,(j-31.5)*5.76,0),.098,11.12,14.318,.076,'eave',a)
 slab.build();shed.build()
def train(path):
 body=Mesh('动车 · 流线端部与车厢','train')
 part=Mesh('动车 · 车窗、车门与轮组','train')
 # Local longitudinal axis is the direction in which the outer track was mapped.
 start=path.length*.403;unit=24.71
 def point(d,u,z):
  return (*path.at(d,u)[:2],z+7.18)
 for i in range(8):
  low=start+unit*i+.23;high=low+unit-.46
  def ring(d):
   k=min(1,max(.0,((d-low) if i==0 else (high-d) if i==7 else 9)/7.02))
   w=.077+1.515*sqrt(1-(k-1)**2)
   h=1.081+2.887*(.72*(.5-.5*cos(pi*k))+.28*sqrt(1-(k-1)**2))
   f=.412+.576*(1-k)**3
   section=[(.573,.0),(.788,.038),(.93,.119),(.98,.311),(1,.338),(1,.391),(.994,.448),(.987,.693),(.954,.736),(.917,.828),(.849,.91),(.763,.953),(.53,.987),(.20,1.)]
   return [point(d,w*u,b*(h-f)+f) for u,b in [(-u,b) for u,b in reversed(section)]+section]
  dlist=[low,high]
  if i==0:dlist=[low+j*.33 for j in range(23)]+[high]
  if i==7:dlist=[low]+[high-j*.33 for j in reversed(range(23))]
  for h,(a,b) in enumerate(zip(dlist,dlist[1:])):
   f=ring(a);g=ring(b);l=len(f)
   for j in range(l):
    col='train'
    q=j-14 if j>=14 else 12-j
    if j==13 or q in [0,1]:col='steel'
    if q in [4] and not ((i==0 and h<5) or (i==7 and h>17)):col='belt'
    if q in [6,7] and (i not in [0,7] or (i==0 and h>17) or (i==7 and h<5)):col='iron'
    if (i==0 and 8<h<17) or (i==7 and 5<h<15):
     if j==27 or q>=8:col='glass'
    body.add([f[j],f[(j+1)%l],g[(j+1)%l],g[j]],[(0,1,2,3)],col)
  body.add(ring(low),[tuple(reversed(range(28)))],'train')
  body.add(ring(high),[tuple(range(28))],'train')
  a=low+(7.83 if i==0 else 1);b=high-(7.83 if i==7 else 1)
  for d in np.arange(a+.8,b-.7,1.58):
   for s in [-1,1]:
    x,y,ang=path.at(d,1.57*s)
    part.box(x,y,1.29,.08,9.293,.921,'glass' if not NIGHT or int(d*3)%4==1 else 'nightglass',ang)
  for s in [-1,1]:
   d=b-.26 if i!=7 else a
   x,y,ang=path.at(d,1.602*s)
   part.box(x,y,1.03,.052,8.16,2.42,'eave',ang);part.box(x,y,.61,.065,9.396,.693,'glass',ang)
  if i<7:
   x,y,ang=path.at(high+.235)
   part.box(x,y,.46,2.89,7.91,3.18,'iron',ang)
  for d in [low+4.69,high-4.69]:
   x,y,ang=path.at(d)
   part.box(x,y,3.8,2.2,7.043,.8,'iron',ang)
  if i==0 or i==7:
   d=(low-.02 if not i else high+.02)
   for s in [-1,1]:
    x,y,ang=path.at(d,s*.193)
    part.box(x,y,.049,.055,8.211,.045,'redled' if i==0 else 'lamp',ang)
 tmp=body.build()
 import bmesh
 bm=bmesh.new();bm.from_mesh(tmp.data)
 bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.0001)
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 for f in bm.faces:f.smooth=True
 bm.to_mesh(tmp.data);bm.free();tmp.data.update()
 part.build()
def run():
 layer('train','动车 · 位置与外观示意','district')
 p=track();platforms();train(p[1481098338])

