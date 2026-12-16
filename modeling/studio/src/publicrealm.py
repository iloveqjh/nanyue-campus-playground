"""Station forecourt, line-side details and planted verges. Furnishing and lighting are illustrative."""
from kit import *
from life import *
from plaza import cycles
from station import X as SX, Y as SY,Z as ZS
def bench(m,x,y,z,a,back=True):
 def B(u,v,w,d,h,t,k):
  m.box(*pt(x,y,a,u,v),w,d,z+h,t,k,a)
 for u in (-.824,.824):
  B(u,0,.091,.453,0,.066,'liBlue')
  for s in (-1,1):B(u,s*.169,.049,.053,.058,.347,'steel')
  B(u,0,.066,.468,.373,.056,'steel')
  if back:B(u,.217,.051,.032,.37,.457,'steel')
 for j in range(6):B(0,(j-2.5)*.082,2.217,.071,.427,.041,'wood')
 if back:
  for j in range(3):B(0,.19,2.238,.037,.591+.088*j,.076,'wood')
def binpair(m,x,y,z,a):
 m.box(x,y,.892,.392,z,.064,'iron',a)
 m.box(x,y,.802,.34,z+.063,.851,'eave',a)
 m.box(x,y,.887,.441,z+.896,.061,'steel',a)
 for s in [-1,1]:
  m.box(*pt(x,y,a,.192*s,-.176),.351,.024,z+.148,.479,'cobalt' if s==1 else 'liTurq',a)
  m.box(*pt(x,y,a,.192*s,-.183),.292,.023,z+.681,.113,'iron',a)
  m.box(*pt(x,y,a,.192*s,-.192),.16,.015,z+.433,.065,'ice',a)
def plaza():
 m=Mesh('恩平站 · 铺砖、坡道与接驳侧步道','station');r=Random(6144)
 mat('squareJoint','站前砖缝','607a73',.86)
 for k in range(80):m.pane(-121.868+k*.793,-665.207,.012,45.315,.258,'squareJoint')
 for k in range(58):m.pane(-90.715,-687.846+k*.79,62.591,.012,.258,'squareJoint')
 for k in range(13):
  m.box(-126.676,-645.838-3.213*k,4.34,2.985,.099,.038,'paving')
 for a,b in [(-175.61,-127.68),(-217.77,-194.67)]:
  m.box((a+b)/2,-662.235,b-a,38.699,.113,.015,'turf')
 # Short edges of the coloured square and planter-backed seating.
 for k in range(5):
  y=-648.517-k*8.193
  for x in (-123.81,-57.548):
   m.box(x,y,1.491,4.666,.131,.323,'cement')
   m.pane(x,y,1.279,4.525,.461,'turf')
   for t in range(5):bush(x,y+(t-2)*.825,.583,r,.62,'station')
  bench(m,-127.892,y,.159,-pi*.5)
  if k in [0,3]:binpair(m,-127.892,y-1.84,.166,-pi*.5)
 m.box(-149.482,-687.101,58.987,3.362,.098,.055,'paving')
 m.box(-220.34,-691.228,3.128,54.61,.048,.104,'paving')
 m.line([(-221.27,-700.161),(-210.34,-670.126),(-205.62,-652.651)],3.931,.18,'paving')
 for x in [-164.871,-153.954,-143.101,-131.013]:
  bench(m,x,-706.827,ZS+.166,0)
  if x<-157:binpair(m,x+1.496,-706.882,ZS+.166,0)
 for s in [-1,1]:
  for j in range(20):
   x=-94+10.173*s;y=-706.083-.922*j
   m.pane(x,y,.849,.895,ZS+.171,'stone2')
   for off in (-.109,.003,.117):m.pane(x+off,y,.045,.851,ZS+.178,'yellow')
  for j in range(3):
   x=-99.342+5.352*j
   if s==-1:continue
   m.tube((x,-697.718,1.148),(x,-705.872,4.24),.045,'eave',9)
   for i in range(6):m.pole(x,-697.884-1.587*i,.031,.264+i*.61,.929,'steel',8)
 for s in [-1,1]:
  # Bevel the joint at each end of the glazed upper volume.
  for j in range(7):
   x=SX+s*(43.11+j*3.104)
   m.box(x,SY+2.929,.026,.042,16.84+(abs(x-SX)-39)*.093,1.45,'stone')
  for j in range(14):
   x=SX+s*(.616+4.12*j)
   m.box(x,SY+2.86,.022,.063,9.082+max(0,abs(x-SX)-41)*.132,.984,'stone')
   m.pole(x,SY+1.72,.134,8.987+max(0,abs(x-SX)-41)*.132,.102,'steel')
   m.pole(x,SY+1.72,.114,8.972+max(0,abs(x-SX)-41)*.132,.022,'liSign')
 for t in range(98):
  x=SX-57.61+t*1.176
  m.box(x,SY-.913,.056,.06,3.382,5.466,'iron')
 for t in [3.434,4.212,6.434,8.666]:m.box(SX,SY-.866,115.346,.071,t,.083,'steel')
 for base in [-1,1]:
  x=SX+base*22.417
  for i in range(10):
   v=i/10
   for sign in [-1,1]:
    x1=SX+base*20.86+sign*(5.25+v*3.91)
    m.box(x1,SY+2.376,4.43+v*1.098,.023,ZS+.201+v*6.351,.018,'stone')
 # Existing station photography shows a thin lattice tower beyond the station building.
 u,v=-220.438,-749.443
 for j in range(3):
  a=tau*j/3
  m.tube((*pt(u,v,a,1.873,0),.201),(*pt(u,v,a,.534,0),37.112),.116,'steel',8,.046)
  for k in range(14):
   h=k*2.645;r0=1.873-.094*k;r1=r0-.094
   m.beam((*pt(u,v,a,r0,0),h),(*pt(u,v,a+tau/3,r1,0),h+2.645),.075,.076,'eave')
   m.beam((*pt(u,v,a+tau/3,r0,0),h),(*pt(u,v,a,r1,0),h+2.645),.075,.076,'eave')
  for h in (30.63,34.48):
   m.box(*pt(u,v,a,1.06,0),.348,.451,h,1.956,'tile',a)
 for h in [29.72,33.328]:m.pole(u,v,1.636,h,.136,'steel')
 m.pole(u,v,.121,35.91,2.697,'eave');m.pole(u,v,.158,38.601,.265,'redled')
 # A small bus-turning area and the path between car park and square.
 m.line([(-35.528,-676.711),(-60,-676.506),(-88.716,-676.317)],2.618,.264,'paving')
 for x in [-14.04,0,14.04]:
  for s in [-1,1]:
   m.pane(x+s*6.732,-669.331,.122,6.089,.245,'ice')
  m.pane(x,-672.351,13.51,.122,.246,'paint')
 for y in (-634.12,-631.59,-622.11,-617.44):
  citizen(-52.949,y,pi/2,round(y)%9,.219)
 m.build()
def train_bits():
 m=Mesh('站台导向牌、候车长凳与动车表面细节','rail')
 r=Random(361);path=Curve(WAYS[1481098338]);start=path.length*.403;unit=24.71
 for i in range(2):
  p=WAYS[1420396596+i][:-1]
  x,y=[sum(u)*.25 for u in zip(*p)]
  a=atan2(p[0][1]-p[-1][1],p[0][0]-p[-1][0])
  for side in [-1,1]:
   m.pane(*pt(x,y,a,0,side*5.447),515.294,.148,8.366,'stone',a)
   for k in range(139):
    u=(k-69)*3.649
    m.pane(*pt(x,y,a,u,side*5.33),1.58,.068,8.369,'paint',a)
  for j in range(27):
   u=(j-13)*13.94
   if j%4==0:
    for s in (-1,1):
     letters('rail','恩平',(*pt(x,y,a,u,-.157*s),11.211),.85,'liSign',a+(pi if s<0 else 0),.012,1.48)
     letters('rail','ENPING',(*pt(x,y,a,u,-.158*s),10.75),.688,'liSign',a+(pi if s<0 else 0),.008,1.01)
   if j%4==1:
    for s in (-1,1):bench(m,*pt(x,y,a,u+4.82,s*.571),8.358,a+(pi if s>0 else 0))
    binpair(m,*pt(x,y,a,u+6.632,-.132),8.355,a)
   if j%3==1 and -228<x+u<-115:
    for k in range(3):citizen(*pt(x,y,a,u+r.uniform(2.785,6.212),r.uniform(-3.84,-1.73)),a,k+i,8.365,'rail')
 for i in range(8):
  low=start+unit*i+.23;high=low+unit-.46
  for d in [low+8.812,high-8.81]:
   x,y,a=path.at(d)
   m.box(x,y,3.452,1.61,11.064,.206,'tile',a)
   for t in range(14):m.box(*pt(x,y,a,(t-6.5)*.219,0),.153,1.249,11.269,.012,'steel',a)
  for s in (-1,1):
   a=low+(7.832 if i==0 else 1.028);b=high-(7.831 if i==7 else 1.019)
   x,y,phi=path.at((a+b)*.5,1.544*s)
   m.box(x,y,b-a,.049,8.881,.064,'belt',phi)
   for d in (a+.59,b-.38):
    u,v,ph=path.at(d,1.612*s)
    m.box(u,v,.143,.052,8.928,.084,'warm',ph)
  for d in [low+4.69,high-4.69]:
   for dt in (-1.231,1.231):
    x,y,a=path.at(d+dt)
    for s in [-1,1]:
     m.tube((*pt(x,y,a,0,.887*s),7.478),(*pt(x,y,a,0,1.037*s),7.478),.385,'liBlue',12)
 for d,k in [(start+.23,1),(start+.23+unit*8-.46,-1)]:
  x,y,a=path.at(d)
  m.ball(x,y,8.211,.127,.182,.064,'train',12,6,a)
  for s in (-1,1):
   m.ball(*pt(x,y,a,1.22*k,.875*s),8.386,.51,.093,.082,'iron',14,6,a)
   m.ball(*pt(x,y,a,1.237*k,.943*s),8.39,.272,.052,.038,'redled' if k==1 else 'lamp',10,5,a)

 # A narrow paved margin, drainage channel and riparian planting on the pond side.
 m.line([(-425,-821.763),(-295,-822.664),(-63,-824.796),(14,-825.215),(197,-822.17)],2.465,.17,'cement')
 m.line([(-406,-823.357),(-295,-824.241),(-63,-826.327),(18,-826.79),(198,-824.702)],.253,.174,'steel')
 for i in range(207):
  x=-414+i*2.32
  if r.random()<.063:continue
  y=-827.661-.008*x
  bush(x,y,r.uniform(.786,1.487),r,.276,'rail')
  if i%4==0 and x<-98:
   tree(x,y-r.uniform(1.426,4.175),r.uniform(1.821,3.161),r,'庭树','rail',.012)
  if i%5==0:
   m.pole(x,y+2.338,.058,.153,1.278,'liBlue',7)
 for h in (.559,1.319):m.beam((-414,-821.966,h),(59,-825.793,h),.034,.034,'steel')
 m.build()
 camera('47 · 站台一侧',(-52.984,-806.58,9.944),(-80.67,-813.201,9.323),40)
 camera('48 · 恩平站前步行道',(-98.16,-657.46,1.936),(-133,-736,9.314),26)
def outskirts():
 r=Random(782)
 m=Mesh('大道路侧 · 林带与草沟','streets')
 av=Curve(DATA['roads'][0][1]);east=Curve(DATA['roads'][1][1])
 for c in (av,east):
  for d in np.arange(0,c.length-1,4.31):
   x,y,a=c.at(d)
   if c is av and (not -468<x<318 or abs(x-16)<41 or abs(x+215)<21 or abs(x-247)<51 or abs(x+146)<12):continue
   if c is east and (not -261<y<438 or abs(y+106)<54 or abs(y-328)<13):continue
   for t in (0,1):
    u,v=pt(x,y,a,t*2.147,-18.812)
    if r.random()<.11:continue
    bush(u,v,r.uniform(.764,1.156),r,.23,'streets')
   if r.random()<.18:continue
   dist1=r.uniform(21,42)
   u,v=pt(x,y,a,r.uniform(-1.936,1.936),-dist1)
   tree(u,v,r.uniform(1.934,4.314),r,'细叶' if -167<u<226 and v< -314 else '庭树','streets',.057)
 for j in range(15):
  x=-197+8.23*j
  if abs(x+147)<11:continue
  tree(x,-282.19+r.uniform(-1.12,1.01),r.uniform(1.781,2.714),r,'细叶','streets',.046)
 for j in range(18):
  x=143.7+9.6*j
  if abs(x-231)<10:continue
  tree(x,-278.13+r.uniform(-1.41,1.18),r.uniform(1.724,2.751),r,'庭树','streets',.066)
 # Continuous edge of the on-campus parking and a narrow planting band.
 for y in (-236.481,-196.537):
  for i in range(49):
   x=54.16+i*1.882
   if 78<x<93:continue
   if i%5==0:tree(x,y,1.64,r,'细叶','streets',.083)
   else:bush(x,y,.847,r,.348,'streets')
  m.box(107.37,y,73.15,.894,.047,.108,'turf')
 m.build()
def run():
 plaza();train_bits();outskirts()
