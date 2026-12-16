"""Detail for the blue track visible on the October/November images. Layout of equipment is illustrative."""
from kit import *
from life import *
X=122;Y=247;half=42.18
def stadium(q,r,h,m):
 p=[]
 for j in range(81):
  t=j*pi/80;p.append((X+r*cos(t),Y+half+r*sin(t)))
 for j in range(81):
  t=pi+j*pi/80;p.append((X+r*cos(t),Y-half+r*sin(t)))
 q.flat(p,h,m)
def track():
 q=Mesh('运动场 · 蓝色环道与分道线','sport');g=Mesh('球场 · 草面与球门','sport')
 grain(mat('run','蓝色跑道','076ec4',.83),'0755a0','0683d3',18,.015)
 mat('edgeblue','缓冲区','307fc4',.76)
 for j,c in enumerate(['4e884b','589251','518c4b']):grain(mat('field'+str(j),'草坪 '+str(j),c,.96),['3b763f','438044','3d7b40'][j],['639b57','6ba05d','679c54'][j],6,.02)
 stadium(q,50,.071,'red');stadium(q,48.89,.093,'edgeblue');stadium(q,46.31,.101,'run');stadium(q,36.53,.118,'edgeblue')
 for j in range(9):
  r=36.5+j*1.22
  for sign in [-1,1]:
   q.pane(X+sign*r,Y,.082,half*2,.145,'ice')
   a=0 if sign==1 else pi
   q.ring(X,Y+half*sign,r,.085,.145,'ice',96,a,a+pi)
  if j==8:continue
  a=j*2*pi*1.217/(r+.61)
  q.pane(X+(r+.613)*cos(a),Y+half+(r+.613)*sin(a),1.2,.123,.15,'paint',a)
  for sign in [-1,1]:
   for pos in [-38,-31,0,29,34,39]:
    q.pane(X+sign*(r+.59),Y+pos,.37,.099,.153,'yellow')
 q.pane(X-41.33,Y-half,9.82,.186,.154,'ice')
 q.pane(X-41.33,Y+half,9.82,.186,.154,'ice')
 # Fine auxiliary markings on the straight and a short steeple area.
 for j in range(6):
  q.pane(X-32+j*1.23,Y+65, .071,16.5,.13,'ice')
 for i in range(4):
  q.pane(X+28+i*1.26,Y-62,.067,15.2,.13,'ice')
 for i in range(14):g.pane(X,Y-55+8*i+4,70.31,8.002,.134+i*.0001,'field'+str(i%2))
 g.pane(X,Y,68,.139,.171,'ice');g.ring(X,Y,9.15,.143,.175,'ice',86)
 g.pole(X,Y,.215,.166,.023,'ice')
 for s in [-1,1]:
  g.pane(X+s*34,Y,.139,105,.173,'ice');g.pane(X,Y+s*52.5,68,.135,.173,'ice')
  for dep,w in [(5.5,18.32),(16.5,40.32)]:
   g.pane(X,Y+s*(52.5-dep),w,.139,.173,'ice')
   for t in [-1,1]:g.pane(X+t*w/2,Y+s*(52.5-dep/2),.132,dep,.173,'ice')
  g.ring(X,Y+s*41.5,9.15,.13,.175,'ice',48,-s*pi/2-.92,-s*pi/2+.92)
  g.pole(X,Y+s*41.5,.195,.171,.019,'ice')
  y=Y+s*52.5
  for u in [-3.66,3.66]:
   g.pole(X+u,y,.071,.14,2.45,'ice')
   g.tube((X+u,y,2.57),(X+u,y+s*2.3,.16),.038,'pale')
  g.tube((X-3.66,y,2.56),(X+3.66,y,2.56),.072,'ice',9)
  for j in range(32):
   x=X-3.66+j*7.32/31
   g.tube((x,y,2.54),(x,y+s*2.3,.2),.008,'paint',4)
  for j in range(12):
   y0=y+s*j*2.3/12;z0=2.54-j*2.34/12
   g.tube((X-3.66,y0,z0),(X+3.66,y0,z0),.008,'paint',4)
 q.build();g.build()
def stand():
 m=Mesh('场边 · 台阶、座椅与遮阳板','sport')
 for j in range(9):
  u=X-52.7-.775*j;z=.18+.4*(j+1)
  m.box(u,Y,.788,81.7,0,z,'paving')
  for a in range(5):
   y=Y+(a-2)*16.09
   for k in range(23):
    v=y-6.792+k*.615
    m.box(u+.11,v,.411,.482,z+.09,.121,'edgeblue' if (j+a)%4 else 'ice')
    m.box(u-.086,v,.067,.48,z+.169,.337,'edgeblue' if (j+a)%4 else 'ice')
  for a in range(6):
   y=Y+(a-2.5)*16.09
   m.box(u+.267,y,.381,1.76,z-.41,.238,'cement')
 m.box(X-60,Y,1.09,81.73,.031,4.54,'pale')
 for j in range(10):
  y=Y-40.04+j*8.9
  m.box(X-60,y,.45,.41,3.95,4.65,'steel')
  m.beam((X-60,y,6.03),(X-54,y,8.666),.197,.218,'pale')
  m.beam((X-61.4,y,8.26),(X-50.5,y,9.05),.31,.27,'pale')
  m.box(X-55,y,5,.135,8.45,.051,'lamp')
 for j in range(8):
  m.box(X-60.84+j*1.379,Y,1.408,82.41,8.415+j*.101,.195,'pale' if j%2 else 'ice')
 for x in [69.4,174.52]:
  for y in [184.81,310.64]:
   m.pole(x,y,.188,.05,18.72,'eave',10,.123)
   m.box(x,y,.59,3.38,18.49,1.38,'steel')
   for i in range(5):
    for j in range(2):
     m.box(x+(.32 if x<X else -.32),y-1.24+i*.62,.134,.49,18.53+.684*j,.56,'blueled')
   pole=spot('运动场照明','sport',(x,y,18.05),11097,(.77,.87,1),6.3,'AREA')
   if pole:
    pole.rotation_euler=(Vector((X,(Y+y)*.5,0))-pole.location).to_track_quat('-Z','Y').to_euler()
    pole.data.spread=2.02
 m.build()

def run():
 import courts
 track();stand();courts.run()
 rng=Random(741)
 for j in range(7):tree(193.38+j*9.12,338.12,3.85,rng,'庭树','sport')
 for j in range(13):tree(54.19,186+j*10.75,3.0,rng,'庭树','sport')
 for j in range(8):
  x,y=rng.choice([-1,1])*rng.uniform(37.3,46.12)+X,rng.uniform(Y-40,Y+40)
  citizen(x,y,pi*.5,j,.171,'sport')
