"""Peripheral massing from the plan and satellite land-use patterns. Individual elevations are inferred."""
from kit import *
from life import *
def edgeframe(a,b):
 return dist(a,b),atan2(b[1]-a[1],b[0]-a[0])
def residences():
 rng=Random(772)
 outer=Mesh('C 区 · 内庭、树池与连接步道','carea')
 for data in DATA['phaseC']:
  poly=ccw(data['points']);ident=data['id'];m=Mesh(ident+' · 轮廓参考','carea')
  step=3.56;n=data['floors'];h=step*n+.38
  long=max(dist(a,b) for a,b in zip(poly,poly[1:]+poly[:1]))
  m.prism(poly,.06,h,'brick')
  m.prism(poly,h+.06,.24,'pale')
  m.flat(poly,h+.307,'stone')
  for a,b in zip(poly,poly[1:]+poly[:1]):
   l,ang=edgeframe(a,b)
   def at(t,d):return pt(*a,ang,t,-d)
   def block(t,d,w,th,z,ht,mk):m.box(*at(t,d),w,th,z,ht,mk,ang)
   block(l/2,.08,l+.125,.39,.088,.37,'cement')
   block(l/2,.02,l+.081,.261,h+.23,.832,'cream')
   block(l/2,.05,l+.11,.33,h+1.061,.09,'ice')
   block(l/2,.23,l+.144,.511,h-.2,.46,'ice')
   if l<14.8:
    block(l/2,.057,l,.145,.44,h-.58,'cement')
    for j in range(n):block(l*.48,.148,1.42,.093,j*step+.93,2.19,'gl2')
    continue
   block(l/2,.156,l,.442,step+.216,.236,'pale')
   count=max(3,round((l-2.47)/3.84));bay=(l-2.47)/count
   for j in range(n):
    z=j*step+.397
    for i in range(count):
     v=1.235+bay*(i+.5)
     if j==0 and i==count//2 and long<l+.05:
      block(v,.106,3.16,.23,.465,2.99,'gl2')
      block(v,1.11,5.006,2.23,3.482,.28,'eave')
      block(v,1.31,5.8,2.64,.022,.413,'paving')
      for d in [-1,0,1]:block(v+1.4*d,.279,.08,.087,.46,2.98,'pale')
      continue
     col=('nightglass' if NIGHT and rng.random()<.124 else rng.choice(['gl2','glass','smoke']))
     block(v,.084,bay-.81,.155,z+.611,2.241,col)
     block(v,.2,.072,.088,z+.59,2.31,'pale')
     if l>23 and j>0:
      block(v,.418,bay-.16,.899,z+.12,.173,'pale')
      for dz in [.73,1.099]:block(v,.821,bay-.17,.06,z+dz,.052,'steel')
      for u in [v-bay*.467,v+bay*.467]:block(u,.854,.069,.067,z+.25,.906,'steel')
     else:block(v,.195,bay-.587,.326,z+.542,.143,'cream')
   if l>long-.05:
    for t in [l*.4,l*.64]:
     block(t,-4.28,4.63,4.84,h+.27,1.837,'stone2')
     block(t,-4.28,4.85,5.04,h+2.12,.23,'pale')
     block(t,-1.86,3.69,.091,h+.68,1.12,'gl2')
   outer.box(*at(l*.5,1.63),l+1.97,3.49,.027,.113,'paving',ang)
  obj=m.build();obj['参考栋号']=ident;obj['依据']='用户导览图，六层为外观估计，立面与施工现状待复核'
 for a,b in [([(-229,330),(-231,355),(-251,407)],5),([(-141,361),(-169,361),(-193,379)],4),([(-267,493),(-261,516)],3)]:
  outer.line(a,b,.14,'paving')
 for xx,yy in [(-235,390),(-246,414),(-257,460),(-233,487),(-264,406),(-240,522),(-217,418),(-166,366),(-142,356),(-122,342),(-100,308),(-95,289),(-96,267),(-140,312)]:
  tree(xx,yy,rng.uniform(1.95,3.11),rng,'庭树','carea')
  outer.pole(xx,yy,1.11,0,.299,'cement',14)
  outer.pole(xx,yy,.986,.259,.05,'turf',14)
 outer.build()
def north():
 m=Mesh('北侧施工用地 · 地表与框架示意','carea')
 f=Mesh('北侧施工用地 · 临时围挡与塔吊','carea')
 # Do not fill the north-east parcel with finished buildings.
 m.flat([(-116,528),(-53,568),(118,545),(228,526),(289,416),(182,381),(42,374),(-13,341),(-52,423)],.083,'tan')
 m.flat([(-56,511),(59,546),(133,499),(69,418),(-29,437)],.123,'banks')
 roads=[[(370,349),(309,362),(155,360),(77,367),(9,396),(-48,422)],[(356,355),(343,515),(180,533),(-104,555)],[(90,365),(98,430),(129,528)],[(180,366),(183,454),(130,504),(47,472),(-35,468)]]
 for j,q in enumerate(roads):m.line(pad(q,2),7.66,.152+j*.015,'cement')
 for x,y,w,d,a,n in [(-11,481,47,23,-.274,2),(21,426,56,18,-.213,1),(153,398,48,22,-.082,2),(75,511,38,26,-.03,1)]:
  m.box(x,y,w+4,d+3,.105,.34,'paving',a)
  for i in range(n):
   z=.31+i*3.47
   for u in range(7):
    for v in range(4):
     m.box(*pt(x,y,a,w*(u/6-.5),d*(v/3-.5)),.537,.538,z,3.71,'cement',a)
   m.box(x,y,w+1.119,d+1.113,z+3.38,.27,'paving',a)
  m.box(*pt(x,y,a,-w*.18,0),6.8,6.2,3.6*n,.74,'stone',a)
 for i in range(54):
  x=-31+i*5.953
  f.box(x,352,5.814,.165,0,2.12,'clear')
  f.box(x+2.94,352,.156,.229,0,2.25,'pale')
 def crane(x,y,z,r):
  for dx in [-.82,.82]:
   for dy in [-.82,.82]:f.pole(x+dx,y+dy,.105,0,z,'yellow',6)
  for j in range(13):
   for dx in [-.82,.82]:
    f.beam((x+dx,y-.82,j*z/13),(x+dx,y+.82,(j+1)*z/13),.085,.077,'yellow')
    f.beam((x-.82,y+dx,j*z/13),(x+.82,y+dx,(j+1)*z/13),.085,.077,'yellow')
  f.box(x,y,2.81,2.64,z,.43,'yellow')
  f.box(x,y-1.53,1.79,1.8,z+.38,1.53,'gl2')
  u,v=pt(x,y,r,16,0);f.box(u,v,58,1.11,z+1.98,.26,'yellow',r);f.box(u,v,57.81,.26,z+3.19,.15,'yellow',r)
  for j in range(28):f.beam((*pt(x,y,r,j*2-12,0),z+2.08),(*pt(x,y,r,j*2-10,0),z+3.24),.102,.105,'yellow')
  f.pole(x,y,.19,z+2.37,6.42,'yellow',6)
  for j in [-12,18,43]:f.tube((x,y,z+8.77),(*pt(x,y,r,j,0),z+3.04),.042,'steel',5)
  f.box(*pt(x,y,r,-10,0),3.71,1.92,z+.46,1.53,'cement',r)
 crane(49,448,31.11,.418)
 m.build();f.build()
def industrial():
 rng=Random(832)
 q=Mesh('大道西侧 · 园区与工地轮廓示意','edge')
 poly=WAYS[1420396582][:-1]
 q.flat(poly,.084,'tan')
 q.flat([(-579,-507),(-1005,-438),(-998,-274),(-934,-168),(-752,-269),(-577,-332)],.119,'cement')
 for j,path in enumerate([[(-929,-95),(-820,-329),(-733,-480)],[(-998,-307),(-725,-371),(-568,-381)],[(-582,-332),(-590,-437),(-967,-407)]]):q.line(pad(path),10,.14+j*.013,'asphalt')
 for i,(x,y,w,d,a,h) in enumerate([(-915,-231,59,48,-.529,21),(-834,-278,67,47,-.51,18),(-901,-338,72,37,-.27,11),(-658,-356,97,43,-.214,9),(-762,-422,47,46,-.21,18),(-701,-455,68,38,-.214,13)]):
  q.box(x,y,w,d,.14,h,'stone2',a)
  q.box(x,y,w+.57,d+.65,h+.139,.63,'pale',a)
  for s in (-1,1):
   for j in range(round(h/3.6)):
    q.box(*pt(x,y,a,0,s*d*.5),w-.71,.106,.98+j*3.61,1.728,'gl2',a)
   for j in range(13):
    q.box(*pt(x,y,a,w*(j/12-.5),s*d*.5),.56,.641,.181,h,'cement',a)
  for j in range(17):
   q.box(*pt(x,y,a,(j-8)*w/17,0),.19,d-.51,h+.762,.095,'eave',a)
  for j in range(5):
   q.box(*pt(x,y,a,(j-2)*3.7,-.211*d),2.71,5.05,h+.66,1.65,'stone',a)
 for j in range(12):q.box(-955+j*14,-408,10,4,.185,3.1,'cobalt' if j%3 else 'eave',-.09)
 q.build()
def inside(x,y,p):
 cross=False
 for (a,b),(s,t) in zip(p,p[1:]+p[:1]):
  if ((b>y)!=(t>y)) and x<(s-a)*(y-b)/(t-b)+a:cross=not cross
 return cross
def villages():
 rng=Random(563)
 m=Mesh('沿线村落 · 低层体量示意','edge')
 for k in DATA['village']:
  poly=WAYS[k][:-1];m.flat(poly,.127,'cement')
  xx,yy=zip(*poly)
  a=rng.uniform(-.32,.32)
  for x in np.arange(min(xx)+4,max(xx)-2,13.8):
   for y in np.arange(min(yy)+4,max(yy)-2,14.9):
    if not inside(x,y,poly) or rng.random()<.13:continue
    h=rng.choice([4.1,7.2,7.3,10.1]);w=rng.uniform(7.4,10);d=rng.uniform(7.8,11.5)
    m.box(x,y,w,d,.13,h,rng.choice(['cream','paving','clay','stone2']),a)
    m.box(x,y,w+.738,d+.451,h+.13,.37,rng.choice(['brick','paving','stone','eave']),a)
    for s in [-1,1]:
     for j in range(int(h/3)):
      for t in (-.3,0,.3):m.box(*pt(x,y,a,w*t,s*d*.5),1.42,.105,1.24+j*3.11,1.58,'glass' if rng.random()>.15 else 'nightglass',a)
    if h>5:m.pole(x+1.3,y+1,.74,h+.48,1.61,'eave')
 m.build()
def run():
 residences();north();industrial();villages()

