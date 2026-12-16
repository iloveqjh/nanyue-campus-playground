"""Local graded 0.5 m surface and a two-level sports approach.
The walk indicates a lower channel, a bridge and a flight of steps. The relative heights are estimates.
"""
from kit import *
from life import *
from courts import PINK,BLUE,TENNIS
STREAM=pad([(86,98),(101,103),(110,123),(117,140),(130,146),(148,150),(169,164),(199,185),(213,193.52),(225.5,200.58)],2)
WATER=-5.16
def distance(x,y,p):
 best=np.full(x.shape,1.e6)
 for (x0,y0),(x1,y1) in zip(p,p[1:]):
  a=x1-x0;b=y1-y0
  r=np.clip(((x-x0)*a+(y-y0)*b)/(a*a+b*b),0,1)
  best=np.minimum(best,(x-x0-r*a)**2+(y-y0-r*b)**2)
 return np.sqrt(best)
def grade(x,y):
 d=distance(x,y,STREAM)
 channel=WATER-.31+np.maximum(0,d-1.55)*.537
 channel+=np.minimum(5.47,np.maximum(0,91-x)*1.3)
 def pit(x0,x1,y0,y1,z,r,s):
  return z+np.maximum.reduce([np.zeros_like(x),np.maximum(x0-x,x-x1)*r,(y0-y)*s,(y-y1)*.36])
 lower=pit(171.67,239.081,206.83,247.01,PINK-.08,1.51,.214)
 upper=pit(171.67,235.02,246.81,319.14,BLUE-.08,.901,1.17)
 tennis=pit(235.11,273.22,233.33,312.1,TENNIS-.08,.663,.642)
 # At borders between levels use precise vertical plinths.
 lower=np.where(y>247,0,lower)
 tennis=np.where((x<235)&(y>247),0,tennis)
 z=np.minimum.reduce([np.zeros_like(x),channel,lower,upper,tennis])
 # Access ramp at the foot of the stone wall; the top is level with the track.
 r=distance(x,y,PATH)
 z=np.minimum(z,walkgrade(y)-.261+np.maximum(0,r-2.368)*.807)
 # Avoid leaving the earlier street suspended over the south edge of the cutting.
 verge=np.interp(x,[152,161,167,174,183,192,201,209.9,218.5,227,234.4,241.4,248.1,254.4,260.1,265.1,269.4,273.7,282],[141.9,141.5,141.6,146.8,156.2,165.1,173.6,181.7,189.3,196.4,202.4,206.9,210.7,214.2,217.8,221.7,226.1,233.4,248])
 z=np.where((x>151)&(x<=286),np.maximum(z,np.minimum(0,(verge+.761-y)*1.538)),z)
 z=np.where((x>115)&(x<151)&(y>148)&(y<154),np.minimum(z,-.24),z)
 return z
PATH=pad([(134,154.09),(146,158.244),(157,165),(167,178),(171.16,192),(175.6,204),(175.6,212)],2)
def walkgrade(y):return .255+np.clip((y-154.89)/51.34,0,1)*(PINK-.255)
def grade_mesh(a,z):
 # Blend into the overlaid high-density mesh within a 7 m border.
 x,y=np.meshgrid(a,a)
 cx=(x>=77)&(x<=301)&(y>=84)&(y<=343)
 patch=z.copy()
 patch[cx]=np.minimum(z[cx],-6.5)
 u,v=np.meshgrid(np.arange(70,308.01,.5),np.arange(77,350.01,.5))
 def interp(x,y):
  i=np.searchsorted(a,x,'right')-1;j=np.searchsorted(a,y,'right')-1
  s=(x-a[i])/(a[i+1]-a[i]);t=(y-a[j])/(a[j+1]-a[j])
  return (z[j,i]*(1-s)+z[j,i+1]*s)*(1-t)+(z[j+1,i]*(1-s)+z[j+1,i+1]*s)*t
 rim=np.clip(np.minimum.reduce([u-70,308-u,v-77,350-v])/7,0,1)
 h=grade(u,v)*rim+interp(u,v)*(1-rim)
 # Use the coarser 1m lattice away from the walk and retain a finer bank profile.
 rows=np.s_[::2,::2];u,v,h=u[rows],v[rows],h[rows]
 d=bpy.data.meshes.new('场边 · 水渠切坡');ny,nx=u.shape
 base=np.arange(nx*ny).reshape(ny,nx)[:-1,:-1].ravel()
 d.vertices.add(u.size);d.vertices.foreach_set('co',np.column_stack((u.ravel(),v.ravel(),h.ravel())).astype('float32').ravel())
 d.loops.add(len(base)*4);d.loops.foreach_set('vertex_index',np.column_stack((base,base+1,base+1+nx,base+nx)).astype('int32').ravel())
 d.polygons.add(len(base));d.polygons.foreach_set('loop_start',np.arange(len(base),dtype='int32')*4)
 d.polygons.foreach_set('use_smooth',np.ones(len(base),dtype=bool))
 d.update(calc_edges=True)
 # Construction bank beyond the overpass and low grass nearer the library.
 d.materials.append(MAT['regional']);d.materials.append(MAT['banks'])
 tint=np.tile(np.array(rgb('a5ba6a'),dtype='float32'),(u.size,1))
 col=np.clip(-h.ravel()/4.38,0,1)
 col[(u.ravel()<134)]*=.38
 clay=(v.ravel()<np.interp(u.ravel(),[k[0] for k in STREAM],[k[1] for k in STREAM]))&(u.ravel()>141)
 tint[:,:3]=tint[:,:3]*(1-col[:,None])+np.where(clay[:,None],np.array(rgb('c09c75')[:3]),np.array(rgb('7a984b')[:3]))*col[:,None]
 data=d.color_attributes.new(name='地表色',type='FLOAT_COLOR',domain='POINT')
 data.data.foreach_set('color',tint.ravel())
 ob=bpy.data.objects.new('食堂、田径场与球馆 · 局部落差',d);COL['sport'].objects.link(ob)
 ob['说明']='按 06:52 至 13:48 画面的相对地势拟合。各标高未实测。'
 return patch

def rail(m,p,z,h=1.168):
 c=Curve(p)
 for t,r in [(h,.045),(h-.397,.026),(.191,.006),(.341,.006),(.489,.006),(.637,.006)]:
  for a,b in zip(p,p[1:]):m.tube((*a,z+t),(*b,z+t),r,'iron' if r>.014 else 'eave',8 if r>.014 else 5)
 n=ceil(c.length/1.947)
 for i in range(n+1):
  x,y,a=c.at(i*c.length/n)
  m.pole(x,y,.048,z,h,'iron',9)
  m.box(x,y,.154,.161,z,.033,'iron',a)
def channel():
 rng=Random(816)
 c=Curve(STREAM)
 m=Mesh('教学湖与风雨球场之间 · 溪沟、过水渠与两侧护坡','sportshed')
 m.line(c,4.342,WATER,'water')
 for s in [-1,1]:
  m.line(c,.413,WATER-.039,'banks',s*1.953)
  for j in range(int(c.length*1.14)):
   t=rng.uniform(4,c.length)
   R=rng.uniform(.08,.33);d=rng.uniform(1.472,2.672)
   x,y,a=c.at(t,s*d);h=WATER-.03+max(0,d-2.092)*.47
   m.ball(x,y,h,R,R*rng.uniform(.44,.788),R*.654,rng.choice(['silt','banks','stone']),6,3,a)
   if j%2==0:
    for k in range(5):
     u=x+rng.uniform(-.104,.104);v=y+rng.uniform(-.114,.114)
     m.add([(u-.043,v,h-.127),(u+.045,v,h-.127),(u+rng.uniform(-.2,.2),v+.111,h+rng.uniform(.17,.604))],[(0,1,2)],'L11')
 for j in range(330):
  t=rng.uniform(6,c.length);s=rng.choice([1,-1]);d=rng.uniform(3.04,9.571)
  x,y,a=c.at(t,s*d)
  h=float(grade(np.array([x]),np.array([y]))[0])
  if y<149 and y>131 and x<151:continue
  if x>143 and s==-1:
   R=rng.uniform(.093,.518)
   m.ball(x,y,h,R,.61*R,R*.544,rng.choice(['silt','banks','stone','cement']),6,3,a)
  elif x<115 and j%11==1 and x>93 and y<130:
   tree(x,y,rng.uniform(1.214,2.061),rng,'庭树','sportshed',h-.085)
  elif j%4==0:bush(x,y,rng.uniform(.352,.796),rng,h+.216,'sportshed')
 # Box ends where the channel disappears below the road.
 for t,s in [(4,1),(c.length-1.812,-1)]:
  x,y,a=c.at(t);a+=pi/2
  for u in [-2.171,0,2.171]:
   m.box(*pt(x,y,a,u,0),.221,3.053,WATER-.53,2.94,'cement',a)
  m.box(x,y,5.32,3.22,WATER+2.361,.361,'cement',a)
  for u in [-1.074,1.074]:m.box(*pt(x,y,a,u,.69*s),1.977,.089,WATER,2.443,'coal',a)
  for u in [-1.026,1.026]:
   m.pole(*pt(x,y,a,u,-1.04*s),.041,WATER+2.7,1.23,'steel',7)
 m.build()
 # The deck follows the pre-existing curved road, with an accessible gap at its eastern end.
 m=Mesh('食堂西侧 · 跨渠桥、龙骨与钢索栏杆','sportshed')
 base=[(91.98,149.55),(100.3,146.45),(108.35,143.95),(116.4,141.9),(124.3,140.35),(132.2,139.05),(139.6,137.95),(146.75,136.85),(153.85,135.9),(161,135.45)]
 c=Curve(base)
 m.curb(c,13.956,-.534,.664,'cement');m.line(c,9.725,.356,'asphalt')
 for side in [-1,1]:
  m.curb(c,2.498,.096,.382,'paving',5.81*side)
  m.curb(c,.267,-.316,.939,'stone2',6.944*side)
  m.curb(c,.151,.41,.089,'cream',4.623*side)
  if side<0:rail(m,c.offset(6.934*side),.626)
  else:
   for a,b in [(0,28.31),(34.512,c.length)]:
    pts=[c.at(t,6.934)[:2] for t in np.linspace(a,b,32)]
    rail(m,pts,.626)
  for i in range(56):
   x,y,a=c.at((i+.5)*c.length/56,side*5.807)
   m.pane(x,y,.015,2.391,.484,'stone',a)
  for k in [8.4,31.85,55.91]:
   x,y,a=c.at(k,side*4.81)
   m.pole(x,y,.077,.479,5.62,'steel',10,.052)
   m.beam((x,y,5.914),(*pt(x,y,a,0,-.936*side),6.392),.133,.138,'steel')
   m.box(*pt(x,y,a,0,-1.13*side),.237,.616,6.297,.081,'lamp',a)
   spot('过桥灯','sportshed',(x,y,5.921),163,(1,.834,.63),1.3)
 for d in [0,12,23.5,38,54,67.5]:
  x,y,a=c.at(d)
  m.box(x,y,1.632,13.12,-.97,.465,'cement',a)
  for side in [-1,1]:
   xx,yy=pt(x,y,a,0,side*3.714)
   m.pole(xx,yy,.586,-5.685,4.723,'cement',14)
   m.pole(xx,yy,.93,-1.583,.654,'cement',14,1.197)
 landing=[(122.31,146.05),(123.651,151.485),(127.174,152.449),(131.735,153.46),(134.83,154.54)]
 m.curb(landing,4.461,-.17,.674,'paving')
 for s in [-1,1]:
  rail(m,Curve(landing).offset(s*2.068),.503)
 m.pole(126.672,151.803,.526,-5.438,5.356,'cement',9)
 m.box(123.124,152.874,4.314,3.844,-.47,.822,'paving')
 m.box(123.124,152.874,3.942,3.597,-3.34,3.077,'stone')
 # Wooden rail and stones delineate the new drop along the service road.
 edge=[(163,141.6),(173,143.1),(183.1,156.2),(201,173.6),(218.5,189.3),(227,196.4),(234.4,202.4),(241.4,206.9),(254.4,214.2),(265.1,221.7),(273.7,233.4)]
 m.curb(edge,.797,-1.113,1.348,'stone')
 rail(m,edge,.235)
 for t in range(17):
  x,y,a=Curve(edge).at(t*6.889+1,-.478)
  m.pole(x,y,.254,.24,.116,'stone2',14)
  m.ball(x,y,.514,.211,.211,.211,'cement',10,5)
 m.build()
def icon(m,y,h,v,k):
 # Flat sports pictograms on the actual purple wall. Each pose is built from tapered strokes.
 def p(u,z):return (172.289,y+v*u,h+v*z)
 def line(q,w=.061):
  for a,b in zip(q,q[1:]):
   m.tube(p(*a),p(*b),v*w,'chalk',7)
  for x,z in q:m.ball(*p(x,z),.021,v*w,v*w,'chalk',7,4)
 def hoop(u,z,r):
  q=[(u+r*cos(i*tau/23),z+r*sin(i*tau/23)) for i in range(24)]
  line(q,.017)
 if k==1:
  for u in [-.354,.354]:hoop(u,.292,.282)
  line([(-.354,.292),(.072,.292),(-.206,.658),(-.354,.292)],.029)
  line([(.072,.292),(.289,.639),(.354,.292)],.036)
  line([(-.186,.693),(.159,1.067),(.282,.739)],.069)
  line([(-.175,.681),(.154,.551),(-.028,.124)],.066)
  m.ball(*p(.251,1.208),.036,.119*v,.119*v,'chalk')
  return
 legs=[ [(-.49,.3),(-.317,.438),(-.257,.71),(.046,.818),(.26,.502),(.569,.32)],
 [(-.47,.06),(-.254,.448),(.0,.755),(.312,.644),(.56,.344)],
 [(-.371,.344),(-.22,.526),(-.17,.766),(.274,.838),(.413,.528)],
 [(-.46,.319),(-.122,.617),(.124,.712),(.28,.307),(.367,.064)] ][k%4]
 arms=[ [(-.462,1.105),(-.26,1.306),(.087,1.147),(.258,1.103),(.474,1.398)],
 [(-.578,1.02),(-.337,1.293),(.021,1.096),(.178,1.374),(.456,1.2)],
 [(-.377,1.308),(-.224,1.0),(.048,1.207),(.23,1.537),(.212,1.842)],
 [(-.627,1.084),(-.313,.93),(.124,1.154),(.321,1.342),(.464,1.63)] ][k%4]
 line(legs,.088);line(arms,.06);line([(-.061,.784),(.064,1.154)],.136)
 m.ball(*p(.085,1.395),.047,.119*v,.119*v,'chalk')
 if k%4==2:m.ball(*p(.228,1.966),.056,.123*v,.125*v,'chalk')
 if k%4==0:hoop(.565,1.592,.141);line([(.483,1.348),(.521,1.493)],.028)
def terraces():
 rng=Random(669)
 m=Mesh('跑道至球馆 · 两级台阶与紫色运动剪影墙','sportshed')
 m.box(174.987,227.335,6.44,39.525,PINK-.73,.738,'paving')
 m.box(174.984,285.6,6.445,74.18,BLUE-.68,.683,'paving')
 m.box(171.557,262,1.393,114.117,PINK-.869,4.216,'egg')
 for y in np.arange(205.4,319,3.75):
  m.box(172.245,y,.032,.02,PINK-.34,3.686,'aub')
  for h in [-1.114,-.354]:m.pole(172.251,y+.09,.033,h,.07,'steel')
 for i,y in enumerate([209.36,214.36,219.36,224.36,229.36,234.36,239.36,244.36]):icon(m,y,PINK+.664,.995,i)
 for i in range(8):icon(m,254+8.52*i,BLUE+.23,.74,i%4)
 from courts import fence
 fence(m,172.15,205.12,0,113.93,.291,1.88,True)
 for j in range(10):
  y=242.96+.361*j+(.918 if j>=5 else 0);d=1.319 if j==4 else .378
  m.box(175.093,y+(.461 if j==4 else 0),5.599,d,PINK,((j+1)/10)*(BLUE-PINK)+.016,'paving')
  m.box(175.093,y-.144,5.513,.038,PINK+((j+1)/10)*(BLUE-PINK)+.017,.011,'stone')
 m.box(177.942,244.54,.254,5.273,PINK-.1,1.746,'egg')
 m.box(175.087,247.963,5.586,1.404,PINK,BLUE-PINK+.014,'paving')
 for side in [-1,1]:
  for z,y in [(PINK,210.03),(BLUE,250.25)]:
   for j in range(9):m.pane(175.128,y+j*3.776,5.606,.016,z+.012,'stone')
 m.box(206.622,209.13,62.81,3.79,PINK-.4,.411,'paving')
 m.box(237.05,222.229,3.568,29.842,PINK-.481,.491,'paving')
 for j in range(44):m.pane(175.27+j*1.44,209.119,.012,3.628,PINK+.015,'stone')
 for j in range(19):m.pane(237.051,210.605+j*1.384,3.53,.012,PINK+.018,'stone')
 for x,y in [(176.5,210.145),(237.95,228.916)]:
  m.box(x,y,.677,.492,PINK,.966,'pale')
  m.box(x,y,.704,.52,PINK+.935,.113,'eave')
 for y in [217,223,229]:
  x=240.41
  z=float(grade(np.array([x]),np.array([y]))[0])
  tree(x,y,2.31,rng,'庭树','sportshed',z-.137)
  for j in range(3):
   a=j*tau/3
   m.tube((x+.915*cos(a),y+.915*sin(a),z-.414),(x,y,z+1.823),.044,'wood')
 # Three flag poles near the level change.
 for i in [-1,0,1]:
  u,v=168.583,230.12+2.446*i;H=13.28-.93*abs(i)
  m.pole(u,v,.53,.126,.413,'stone2',18)
  m.pole(u,v,.104,.528,H,'steelW',10,.054)
  m.ball(u,v,H+.548,.111,.111,.128,'yellow',9,4)
  k='red' if not i else 'chalk'
  for j in range(14):
   def p(t,d):return u+t,v+.199*sin(t*4.21),H+.204-d-.147*t+.082*sin(6*t)
   x=j*2.28/14;xf=(j+1)*2.28/14
   m.add([p(x,0),p(xf,0),p(xf,1.415),p(x,1.415)],[(0,1,2,3)],k)
 m.build()
def ramp():
 m=Mesh('场边下坡 · 路面分缝、矮灯和石墙','sportshed')
 c=Curve(PATH)
 rng=Random(523)
 n=ceil(c.length/1.096)
 for j in range(n):
  p=j*c.length/n;q=(j+1)*c.length/n
  def v(t,d,r=0):
   x,y,a=c.at(t,d);return x,y,walkgrade(y)+r
  m.add([v(t,d,h) for h in [-.355,.011] for t,d in [(p,-1.998),(q,-1.998),(q,1.998),(p,1.998)]],[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],'paving')
  # Retaining edge beneath the path spans the exposed bank.
  m.add([v(t,d,h) for h in [-5.35,-.16] for t,d in [(p,-1.907),(q,-1.907),(q,-1.236),(p,-1.236)]],[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],'stone')
  m.beam(v(p,-1.98,.013),v(p,1.98,.013),.013,.009,'stone')
  if j%9==6:
   x,y,z=v(p,-2.23,-.345)
   m.pole(x,y,.078,z,1.121,'iron',10)
   m.pole(x,y,.087,z+1.079,.108,'lamp',10)
   m.pole(x,y,.091,z+1.186,.035,'iron',10)
   spot('溪岸矮灯','sportshed',(x,y,z+1.32),34,(1,.824,.616),.34)
  if j in (11,29,49):
   x,y,z=v(p,.721,.023);m.pole(x,y,.298,z,.018,'steel',22)
   m.pole(x,y,.241,z+.018,.009,'iron',20)
  if j>7:
   x,y,z=v(p,2.21);u,w,g=v(q,2.21)
   for h in [z]:
    m.beam((x,y,h*.5-.27),(u,w,g*.5-.27),.496,abs(z)+.839,'banks')
   for k in range(ceil((.238-z)/.411)):
    for t in [0,.55]:
     x,y,z0=v(p+t*(q-p),2.072,.204+k*.412)
     if z0>.53:continue
     m.ball(x+rng.uniform(-.06,.06),y+rng.uniform(-.13,.13),z0+rng.uniform(-.058,.058),rng.uniform(.321,.514),rng.uniform(.21,.345),rng.uniform(.215,.313),'cement' if rng.random()<.513 else 'stone',8,4,c.at(p)[2])
 m.build()
def field_edge():
 from courts import fence
 m=Mesh('运动场 · 拱形紫栏、球员入口及延伸看台','sportshed')
 for h,s in [(204.82,1),(289.18,-1)]:
  for i in range(46):
   if (not s==-1 and i in range(23,26)) or (s==-1 and i in range(35,38)):continue
   def p(t):
    a=(pi if s==1 else 0)+pi*t/46
    return 122+50.02*cos(a),h+50.02*sin(a)
   x,y=p(i);u,v=p(i+1)
   fence(m,x,y,u-x,v-y,.121,1.862,True)
 for y in (204.83,284.81):
  for j in range(15):m.box(60.2+j*.748,y+(-11 if y<247 else 11),.754,21.537,0,5.672-j*.351,'cement')
  m.box(65.587,y+(-21.368 if y<247 else 21.368),11.494,.463,0,.931,'brick')
  for j in range(15):
   m.box(59.968+j*.742,y+(-21.214 if y<247 else 21.214),.763,.331,0,6.529-j*.378,'brick')
  for j in range(8):m.box(61.602+j*.921,y+(-16.59 if y<247 else 16.59),.42,3.9,5.161-j*.419,.222,'stone2')
 for x in [71.987]:
  for y,h in [(204.83,32.53),(243.758,45.341)]:fence(m,x,y,0,h,.15,1.846,True)
 m.box(170.547,261,2.38,115.53,-1.613,1.713,'red')
 for j in range(61):
  x=76.201+j*.922
  m.pane(x,292,.18,.068,.158,'chalk')
 m.build()
def run():
 channel();terraces();ramp();field_edge()
 camera('55 · 运动剪影墙',(175.612,211.514,PINK+1.613),(172.329,231.945,PINK+2.044),20)
 camera('56 · 球场入口上台阶',(175.356,237.303,PINK+1.657),(178.904,251.362,PINK+2.415),21)
 camera('57 · 看台与拱栏',(124.84,155.273,1.743),(97.053,207.88,4.72),26)
 camera('58 · 溪边看宿舍',(161.04,170.5,2.09),(203,158,-1.8),19)
 camera('59 · 桥上看食堂',(118.377,135.738,2.096),(166.271,99.744,5.521),29)
 camera('61 · 沿溪下坡',(162,168,1.939),(187,224,-.608),20)
 camera('62 · 从桥头看水渠',(130.994,145.41,2.293),(151.864,156.511,-3.615),21)
 camera('60 · 从跑道看风雨棚',(139.02,177.479,1.824),(187.392,248.419,2.27),30)

