"""Square and walk-scale additions from school footage and the two night clips."""
from kit import *
from life import *
from lobby import CORE,Front
def xy(x,z):return ((x-875)*1.65,(570-z)*1.65)
def topview(x,y,z):return (*xy(x,y),z)
def palm_template():
 m=Mesh('蒲葵 · 树身与叶柄');rng=Random(411)
 m.pole(0,0,.259,0,5.91,'graybark',12,.159)
 m.pole(0,0,.16,5.845,.789,'L11',12,.142)
 for j in range(21):m.pole(0,0,.251-.0041*j,.184+.261*j,.039,'bark',11)
 for j in range(17):
  a=2.399*j+.22;ag=(j+1)/17
  wd=Vector((-sin(a),cos(a),0));out=Vector((cos(a),sin(a),0));up=Vector((0,0,1))
  top=Vector((0,0,6.427-.344*ag))
  def arch(t):
   return top+out*(t*min(2.57,1.18+2.27*ag))+up*(t*(2.742-4.10*ag)+3.78*t*(1-t))
  for k in range(7):m.tube(arch(k/7),arch((k+1)/7),.031-.003*k,'L11',5)
  for k in range(18):
   t=.125+k*.048
   for s in [-1,1]:
    side=wd*s*((.21+.47*sin(t*pi))*rng.uniform(.84,1.13))
    p=arch(t);mid=arch(t+.064)+side*.63-up*.123;tip=arch(t+.124)+side-up*(.27+.35*ag)
    u=out*(.037+.021*sin(t*pi))
    m.add([tuple(c) for c in (p-u,p+u,mid+u,mid-u,tip)],[(0,1,2,3),(3,2,4)],'L1'+str(rng.choice([1,2,2,2,3])))
 for j in range(3):
  a=2.094*j;ca=cos(a);sa=sin(a)
  m.tube((1.08*ca,1.08*sa,0),(.15*ca,.15*sa,2.75),.057,'wood',8)
 m.pole(0,0,.24,2.589,.082,'yellow',12)
 POOL.prototype('广场棕榈',m.build(True))
def blooms():
 for i,c in enumerate(['f99c30','ffcc4a','e86a27','e2654c']):mat('petal'+str(i),'花穗 '+str(i),c)
 for j in range(3):
  m=Mesh('水畔 · 美人蕉 '+str(j));r=Random(119+j)
  for i in range(27):
   a=r.random()*tau;t=r.uniform(0,.57);x=t*cos(a);y=t*sin(a);h=r.uniform(.317,.696)
   def at(t,o,z):return (x+t*cos(a)-o*sin(a),y+t*sin(a)+o*cos(a),z)
   m.add([at(0,0,0),at(.14,.079,h*.56),at(.31,.064,h*.928),at(.42,0,h),at(.319,-.078,h*.914),at(.138,-.088,h*.54),at(.245,0,h*.874)],[(0,1,6,5),(1,2,3,6),(6,3,4,5)],'L'+str(j)+str(r.randrange(1,5)))
   if i%5==0:
    m.tube((x,y,0),(x+.04,y,h+.128),.009,'L21',4)
    for t in range(4):m.ball(x+.057+.047*cos(t*2.4),y+.042*sin(t*2.4),h+.105+.046*t,.046,.037,.072,'petal'+str(r.randrange(4)),5,3)
  POOL.prototype('花丛'+str(j),m.build(True))
def garden():
 X,Y=xy(889,544);rng=Random(507)
 m=Mesh('立德树人 · 红砖环道与灰石内圈','close')
 seat=Mesh('弧形白色座椅与树穴','close')
 for i,c in enumerate(['cc745d','d88469','d87a64','db9278','c46654','d68574']):
  mat('paver'+str(i),'透水砖 '+str(i),c,.82)
 for i,c in enumerate(['5e6668','63686d','747a7b','727575']):mat('slab'+str(i),'深色收边石 '+str(i),c,.68)
 def oval(r,t,z):return X+1.071*r*cos(t),Y+.96*r*sin(t),z
 # Alternating staggered joints. All rows are actual geometry, including the dark border inside the paving.
 for j in range(16):
  r0=7.254+j*.314;r1=r0+.314;h=.572+(15-j)*.004
  n=round(tau*(r1+r0)*.5/(.615 if j<4 else .471))
  for k in range(n):
   a=tau*(k+.5*(j%2))/n;b=a+tau/n-.0012
   m.add([oval(r0+.006,a,h),oval(r1,a,h),oval(r1,b,h),oval(r0+.006,b,h)],[(0,1,2,3)],'slab'+str(rng.randrange(4)) if j<4 else 'paver'+str(rng.randrange(6)))
 for j in range(160):
  a=tau*j/160;b=a+tau/160
  m.add([oval(7.254,a,.627),oval(7.39,a,.828),oval(7.39,b,.828),oval(7.254,b,.627)],[(0,1,2,3)],'slab1')
  m.add([oval(12.28,a,.576),oval(12.28,a,.154),oval(12.28,b,.154),oval(12.28,b,.576)],[(0,1,2,3)],'cement')
 for s in (-1,1):
  for i in range(15):
   t=-1.247+i*.044;dt=.0434
   def v(r,t):return X+s*cos(t)*r,Y+sin(t)*r
   q=[v(14.03,t),v(14.72,t),v(14.72,t+dt),v(14.03,t+dt)]
   seat.prism(q,.15,.669,'ice')
  px=X+13.85*s;py=Y-4.9
  seat.pole(px,py,2.43,0,.511,'turf',40);seat.ring(px,py,2.19,.165,.523,'paving',64)
  POOL.put('close','广场棕榈',px,py,.511,rng.uniform(0,tau),1.18 if s>0 else 1.08)
  for i in range(15):
   u,v=pt(px,py,i*tau/15,1.51,0)
   POOL.put('close','花丛'+str(i%3),u,v,.518,rng.random()*tau,.76)
 # A low planted strip and the visible warm flower borders behind the inscription.
 for l,r in [(-12.24,-4.96),(2.68,11.98)]:
  qp=[]
  for i in range(16):
   t=l+i*(r-l)/15
   px=X+t;py=Y+sqrt(max(1,12.9**2-t*t))*.941
   qp.append((px,py))
  for k in range(len(qp)-1):
   x0,y0=qp[k];x1,y1=qp[k+1]
   seat.prism([(x0,y0),(x1,y1),(x1,y1+1.62),(x0,y0+1.62)],.082,.411,'turf')
   for j in range(2):
    u,v=x0+rng.uniform(0,.38),y0+rng.uniform(.1,1.49)
    POOL.put('close','花丛'+str(k%3),u,v,.489,rng.random()*tau,rng.uniform(.62,1.13))
 # Raised edging and six recessed fixtures on the south approach.
 for s in [-1,1]:
  seat.box(X+s*3.12,Y-15.83,1.13,5.5,-.02,.22,'paving')
  for j in range(5):
   px=X+s*(4.02+rng.uniform(.1,1.1));py=Y-14.04-j*1.31
   POOL.put('close','花丛'+str(j%3),px,py,.19,rng.random()*tau,rng.uniform(.64,1.16))
 for i in range(6):
  x=X+(i-2.5)*2.18
  seat.pole(x,Y-5.47,.109,1.076,.047,'iron',12)
  seat.pole(x,Y-5.47,.089,1.127,.011,'warm',12)
 m.build();seat.build()
 for j in range(11):
  x=19+j*3.42;y=90.8+sin(j*.39)*2.1
  if j in (4,5,6):continue
  POOL.put('close','花丛'+str(j%3),x,y,.155,rng.random()*tau,1.1)
def bench(m,x,y,a,h):
 for j in range(5):m.box(*pt(x,y,a,0,(j-2)*.102),2.09,.092,h+.413,.058,'wood',a)
 for s in (-1,1):
  p,q=pt(x,y,a,s*.783,0)
  m.box(p,q,.083,.46,h,.432,'steel',a)
  m.box(*pt(p,q,a,0,.219),.071,.064,h+.241,.666,'steel',a)
 for j in range(3):m.box(*pt(x,y,a,0,.243),2.09,.061,h+.564+.12*j,.098,'wood',a)
def bike_model():
 for idx,clr in enumerate(['yellow','eave','bus','red']):
  m=Mesh('单车 '+str(idx))
  for x in [-.54,.54]:
   def hoop(r,j):
    a=tau*j/22
    return (x+r*cos(a),0,.321+r*sin(a))
   for j in range(22):m.tube(hoop(.318,j),hoop(.318,j+1),.022,'rubber',5)
   for j in range(8):m.tube((x,0,.321),hoop(.311,j*22/8),.004,'eave',3)
  joints=[(-.54,0,.32),(-.17,0,.74),(.33,0,.73),(-.044,0,.32),(.54,0,.32),(.272,0,.991),(-.19,0,.837)]
  for i,j in [(0,6),(6,3),(3,0),(3,2),(1,2),(5,4)]:m.tube(joints[i],joints[j],.025,clr,6)
  m.box(-.19,0,.232,.131,.81,.071,'coal')
  m.tube((.259,-.23,.99),(.259,.23,.99),.024,'iron',6)
  m.tube((-.04,-.144,.322),(-.04,.144,.322),.038,'iron',6)
  POOL.prototype('单车'+str(idx),m.build(True))
def cycles(m,x,y,a,n,h=.248,col='close'):
 rng=Random(int(x*433))
 for i in range(n):
  u,v=pt(x,y,a,(i-(n-1)*.5)*.762,0)
  for k in [-1,1]:
   m.tube((*pt(u,v,a,.227*k,.552),h),(*pt(u,v,a,.227*k,.552),h+.522),.029,'eave',6)
  m.box(*pt(u,v,a,0,.552),.47,.054,h+.505,.05,'eave',a)
  if i%5!=1:POOL.put(col,'单车'+str(rng.randrange(4)),u,v,h+.011,a+pi/2+rng.uniform(-.153,.141),1)
def dorms():
 r=Random(511);m=Mesh('宿舍与餐厅 · 入户铺地与街道家具','close')
 f=Front('A1',m)
 for j in range(3):
  x,y=f.xy(-13.7+j*1.97,2.649)
  POOL.put('close','花丛'+str(j),x,y,.789,r.random()*tau,.83)
 cycles(m,*f.xy(-11.5,9.31),f.a,7,.31)
 for u,d,j in [(-5.77,4.48,2),(-6.61,4.252,7),(14,5.78,4)]:
  x,y=f.xy(u,d);citizen(x,y,f.a-pi*.66,j,.324,'close')
 # The A5 entrance joins the street across a tiled apron with a channel drain.
 f=Front('A5',m)
 for s in (-1,1):
  x,y=f.xy(3.853+s*3.617,4.48)
  m.box(x,y,4.54,.891,.18,.427,'stone2',f.a)
  for j in range(7):
   u,v=pt(x,y,f.a,(j-3)*.584,0)
   POOL.put('close','花丛'+str(j%3),u,v,.613,r.random()*tau,.761)
 cycles(m,*f.xy(11.41,5.23),f.a,7,.219)
 # Dining hall. Use the same outward normal as the return counter.
 f=Front('AX',m)
 for i in range(4):
  poly=CORE['buildings']['AX']['points']
  p,q=poly[(i+1)%4],poly[i];f.x,f.y=[(u+v)/2 for u,v in zip(p,q)]
  f.w=dist(p,q);f.a=atan2(q[1]-p[1],q[0]-p[0])
  for j in range(17):
   u=-f.w*.5+1.14+j*(f.w-2.28)/16
   for z in [5.76,10.08]:
    f.block(u,2.495,z,.055,.096,2.54,'eave')
    f.block(u,2.516,z+1.84,2.46,.105,.065,'iron')
   if j%3==0:f.block(u,2.088,4.369,1.97,.178,.073,'soffit')
  for z in [5.7,8.35,10.02,12.65]:
   f.block(0,2.434,z,f.w-.831,.391,.095,'pale')
  f.block(0,2.526,4.344,f.w+2.7,.366,.162,'stone')
  for j in range(15):
   f.block((j-7)*f.w/15,1.623,4.453,.084,1.45,.147,'eave')
  if i!=3:continue
  f.block(0,2.124,.069,f.w+.81,4.284,.24,'paving')
  for j in range(38):f.floor((j-18.5)*1.148,2.125,.317,.016,4.06,'stone')
  for j in (-1,1):
   x=f.w*j*.145
   f.block(x,.665,.519,4.47,.275,3.39,'gl2')
   for k in range(5):
    f.block(x+(k-2)*1.087,.847,.534,.079,.238,3.48,'steel')
   f.block(x,.865,1.84,4.41,.051,.146,'stone')
   f.block(x,1.073,3.952,4.86,1.09,.166,'pale')
   for s in (-1,1):f.block(x+s*.144,.987,1.363,.048,.073,1.067,'eave')
  for j in range(4):
   u=f.w*.21+(j-1.5)*2.178
   f.block(u,1.36,.41,2.084,.59,1.104,'eave')
   f.block(u,1.362,1.545,2.209,.719,.106,'steel')
   for t in range(5):
    f.block(u,1.341,1.657+t*.043,.59,.451,.034,'ice' if t%2==0 else 'stone2')
  for j in range(3):citizen(*f.xy(5+j*1.15,3.331),f.a+pi/2,j,.314,'close')
 m.build()
def run():
 palm_template();blooms();bike_model();garden();dorms()

