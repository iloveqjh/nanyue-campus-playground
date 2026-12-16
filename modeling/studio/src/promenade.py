"""Pedestrian-level model additions. Fittings and planting follow the old geolocated walk.
Designs behind opaque ground-floor glazing remain explicitly illustrative.
"""
from kit import *
from life import *
from rooms import Room
from lobby import CORE
from library import pot
from publicrealm import bench,binpair
from plaza import cycles,xy
def reception():
 # Fit an illustrative reception area behind the measured front face of the admin portico.
 room=Room('close',*xy(845,654.83),.91,.755)
 room.trim(('行政服务中心 · 前庭与门厅','ADM 行政服务中心 ·'),[(-6.756,6.756,-1.986,5.582,.007,3.011)])
 m=room.mesh('行政服务中心 · 玻璃门、前台和门厅照明（示意）')
 m.box(0,1.72,13.463,7.327,-.153,.149,'lobby')
 m.box(0,1.72,13.481,7.315,2.99,.064,'stone2')
 m.box(0,5.426,13.495,.22,0,3.042,'liOak')
 for s in [-1,1]:
  m.box(6.619*s,1.875,.171,7.217,0,3.061,'panel')
  m.box(4.478*s,5.303,2.823,.096,0,2.651,'glass')
  m.box(4.478*s,5.235,.053,.076,0,2.655,'liBlue')
  m.box(4.478*s,5.233,2.836,.078,1.181,.09,'pale')
  for t in [-1,1]:
   m.box(4.478*s+t*1.388,5.192,.076,.072,.02,2.632,'liBlue')
  pot(m,5.998*s,.067,0,1)
  pot(m,2.293*s,3.768,0,1)
  for j in range(7):m.box(s*(2.683+.128*j),5.166,.047,.192,.114,2.82,'wood')
 m.box(0,3.165,4.221,.735,.002,1.061,'liWhite')
 m.box(0,3.125,4.383,.866,1.037,.074,'liWall')
 m.box(0,2.772,4.181,.094,.115,.471,'liOak')
 m.box(0,2.734,4.147,.049,.113,.028,'grid')
 for u in (-.86,.88):
  m.box(u,3.208,.482,.046,1.164,.286,'liBlue')
  m.box(u,3.165,.052,.057,1.083,.13,'steel')
 for j in range(11):
  u=(j-5)*1.34
  m.box(u,-1.729,.058,.139,.018,2.945,'iron')
  if j<10:
   m.box(u+.67,-1.728,1.305,.027,.023,2.919,'liOpen')
   m.box(u+.67,-1.741,1.276,.054,1.162,.084,'frost')
   m.box(u+.67,-1.731,1.284,.049,1.295,.023,'frost')
 for h in [.022,2.388,2.926]:m.box(0,-1.742,13.421,.137,h,.059,'iron')
 for j in [-1,1]:
  for u in [-2.68,0,2.68]:
   x=u+j*.14
   m.tube((x,-1.891,.731),(x,-1.891,1.794),.023,'chrome',10)
   for h in [.864,1.663]:m.tube((x,-1.891,h),(x,-1.742,h),.018,'chrome',9)
 for j in range(3):
  y=-.792+2.481*j
  m.box(0,y,12.82,.081,2.959,.045,'liRow')
  room.light('门厅线灯',0,y,2.851,91 if NIGHT else 102,11.632,.722,(1,.919,.804))
 for x in [-5.632,-2.821,0,2.821,5.632]:
  m.pole(x,-3.233,.086,3.178,.076,'liSign')
 for side in [-1,1]:
  x=side*5.012
  m.pole(x,-2.858,.27,.002,.557,'pale',16,.361)
  m.pole(x,-2.858,.351,.555,.014,'soil',16)
  room.place('花丛1',x,-2.858,.562,.5,1.012)
 room.finish(m)
 # The frontage is slightly raised relative to the older street.
 m=Mesh('行政服务中心 · 两侧座椅和绿化','close')
 for u in [-10.619,10.324]:
  xx,yy,z=room.point(u,-5.66,-.365)
  bench(m,xx,yy,z,.91)
  binpair(m,*room.point(u+1.873,-5.55,-.36),.91)
  for k in range(5):room.place('花丛'+str(k%3),u+(k-2)*.626,-4.06,-.323,k*.83,.884)
 for k,(x,y) in enumerate([(3.671,-6.1),(4.67,-6.24),(-3.824,-4.487)]):
  u,v,z=room.point(x,y,-.358);citizen(u,v,.292+k*.391,3+k,z,'close')
 m.build()
def sporthall():
 m=Mesh('活动中心 · 架空羽毛球场与挑檐','close')
 x,y=xy(920.45,652.04)
 # A visible suspended grid, a fine mesh net and court-side benches.
 for i in range(11):
  h=1.448+.081*i
  m.box(x,y,.014,6.619,h,.007,'coal')
 for i in range(-46,47):m.box(x,y+i*.071,.012,.007,1.459,.841,'rubber')
 m.box(x,y,.056,6.768,2.269,.045,'ice')
 for dx in (-5.234,-1.758,1.721,5.242):
  for dy in (-2.447,.586,3.297):
   u,v=x+dx,y+dy
   m.box(u,v,1.132,.214,5.268,.096,'steel')
   m.box(u,v,1.091,.18,5.245,.039,'grid')
   for s in [-1,1]:m.pole(u+s*.464,v,.009,5.351,.445,'steel',6)
 for dx in (-4.183,4.022):
  bench(m,x+dx,y-4.139,.722,pi)
 binpair(m,x-5.893,y-4.173,.727,pi)
 # Ball tubes and a resting racket near the far side.
 for i in range(4):
  u,v=x+5.922+i*.079,y-3.5
  m.pole(u,v,.036,.735,.383,'cobalt',10)
  m.pole(u,v,.038,1.112,.037,'ice',10)
 m.ring(x+5.84,y-3.224,.131,.015,.748,'red',32)
 m.box(x+5.561,y-3.224,.325,.024,.739,.029,'iron')
 for i in range(9):m.box(x+5.84,y-3.318+i*.023,.193,.004,.743,.006,'whiteNet')
 for i in range(6):
  u,v=x+5.254+i*.179,y+1.793
  m.ball(u,v,.764,.014,.014,.013,'cream',7,3)
  m.pole(u,v,.014,.766,.047,'ice',8,.031)
 # Arc joints, a cap, fascia trim and the perimeter slot drain.
 x,y=xy(919.5,654.5)
 def arc(a,rad):return x-cos(a)*rad,y-sin(a)*rad
 for j in range(57):
  t=pi*j/112
  if j%4==0:m.box(*arc(t,15.694),.026,.038,5.894,7.467,'brick',t)
  if j==56:continue
  for h,d,k in [(5.818,.134,'stone2'),(5.961,.071,'clay'),(13.248,.099,'brick'),(13.498,.053,'pale')]:
   m.beam((*arc(t,15.728),h),(*arc(t+pi/112,15.728),h),.158,d,k)
  for rd in [16.82,17.0]:
   m.beam((*arc(t,rd),.539),(*arc(t+pi/112,rd),.539),.027,.019,'steel')
  if j%6==1:
   m.pole(*arc(t,16.488),.172,.547,.059,'steel')
   m.pole(*arc(t,16.488),.117,.607,.018,'warm')
  for k in range(4):
   a=t+k*pi/448
   m.beam((*arc(a,16.832),.542),(*arc(a,16.994),.542),.013,.013,'steel')
 for j in range(8):m.box(84.164+j*4.224,-149.99,1.137,.081,5.771,.067,'liRow')
 for s in [-1,1]:
  for j in range(5):
   u=92+6.422*j;v=-149.866
   m.box(u+s*.138,v,.051,.052,1.293,.952,'chrome')
   m.box(u+s*1.093,v,.059,.092,.757,3.609,'steel')
  x,y=xy(919.5,654.5)
  t=.776+s*.442
  a,b=arc(t,19.579)
  bench(m,a,b,.266,t+pi/2)
  for j in range(5):POOL.put('close','花丛'+str(j%3),*pt(a,b,t+pi/2,(j-2)*.631,.761),.301,j,1.151)
 cycles(m,87.875,-157.442,0,12,.256)
 for j,(x,y) in enumerate([(55.567,-154.343),(56.063,-154.991),(72.654,-157.885),(87.752,-156.142)]):
  citizen(x,y,.716+j*.84,6+j,.271,'close')
 m.build()
def bridge():
 m=Mesh('自度桥 · 节点、檐下筒灯与桥头花境','close')
 x,y=xy(865.5,634)
 for j in range(8):
  u=x+(j-3.5)*3.91875
  m.box(u,y,.189,5.764,5.478,.064,'wood')
  for s in [-1,1]:
   v=y+1.672*s
   m.pole(u,v,.092,5.411,.071,'liBlue')
   m.pole(u,v,.078,5.397,.021,'grid')
 for side in [-1,1]:
  v=y+3.048*side
  for j in range(9):
   u=x+(j-4)*3.91875;h=1.652 if j%2 else 5.267
   m.box(u,v-side*.181,.348,.038,h-.172,.343,'wood')
   for du in [-.104,.104]:
    for dz in [-.102,.102]:m.tube((u+du,v-side*.199,h+dz),(u+du,v-side*.228,h+dz),.026,'steel',8)
  m.box(x,v,.164+31.43,.111,2.706,.078,'wood')
  for j in range(23):m.box(x+(j-11)*1.31,v,.114,.06,1.384,.026,'eave')
 for side in [-1,1]:
  x2,y2=.246,y+side*4.476
  m.box(x2,y2,2.444,1.046,.138,.439,'stone2')
  m.pane(x2,y2,2.313,.945,.585,'soil')
  for j in range(4):POOL.put('close','花丛'+str(j%3),x2+(j-1.5)*.552,y2,.592,j,.883)
 # A walker near the end gives the covered span a scale cue.
 citizen(-3.416,y-1.391,pi,3,1.422,'close')
 for j in range(6):
  u,v=xy(875.558-1.093*j,613.71+j*3.071)
  for k in range(3):POOL.put('close','花丛'+str((j+k)%3),u-.492,v+k*.553,.181,j+k,.721)
 m.build()
def run():
 mat('whiteNet','球网线','d6dad4',.679)
 reception();sporthall();bridge()
