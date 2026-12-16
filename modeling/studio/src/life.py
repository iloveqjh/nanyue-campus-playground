"""Small-scale figures and road furniture. No likenesses, brands or number plates."""
from kit import *
def prepare():
 for k,c in enumerate(['eeeae3','335578','aa4838','969d9e','282e35','617972','d7b16c']):
  mat('body'+str(k),'车漆 '+str(k),c,.24,.4)
 for k,c in enumerate(['ebb894','bd846b','d49a7c','333037','926049','f3ede2','80a2b1','335064','b07153','6a826e','252d35','b79975','a74946']):
  mat('tone'+str(k),'行人 '+str(k),c,.82)
 mat('bus','公交青','289494',.4,.2);mat('signal','青绿','49dc9c',.42,0,2.1,.38)
 for i in range(7):
  key='通勤车 '+str(i);POOL.prototype(key,sedan(i),sedan(i,True))
 POOL.prototype('公交车',bus())
 for i in range(9):POOL.prototype('步行 '+str(i),person(i))
 for i in range(2):POOL.prototype('路灯 '+str(i),lightpost(i))
def sedan(i,low=False):
 m=Mesh('小客车 '+str(i));k='body'+str(i);high=.13 if i%3==0 else 0
 def hull(rows,side):
  v=[];faces=[]
  for x,w,z,h in rows:v+=[(x,-w,z),(x,w,z),(x,w*.97,h),(x,-w*.97,h)]
  for j in range(len(rows)-1):
   for t in range(4):faces.append((4*j+t,4*j+(t+1)%4,4*j+4+(t+1)%4,4*j+4+t))
  faces+=[(3,2,1,0),tuple(range(len(v)-4,len(v)))];m.add(v,faces,side)
 hull([(-2.24,.72,.28,.81),(-2.08,.891,.23,.96),(-1,.9,.21,.97),(1.94,.87,.24,.83),(2.19,.76,.33,.7)],k)
 hull([(-1.87,.836,.91,.955),(-1.09,.68,.923,1.447+high),(-.395,.681,.901,1.491+high),(.51,.67,.9,1.42+high),(1.37,.82,.83,.92)],'glass')
 m.box(-.291,0,1.62,1.34,1.403+high,.06,k)
 m.box(2.175,0,.055,.88,.39,.23,'iron')
 for s in [-1,1]:
  for x in [-1.42,1.39]:
   m.tube((x,s*.73,.315),(x,s*.943,.315),.32,'rubber',10 if not low else 6)
   if not low:
    m.tube((x,s*.95,.315),(x,s*.956,.315),.194,'eave',11)
    m.tube((x,s*.959,.315),(x,s*.97,.315),.11,'steel',10)
  m.box(2.168,.582*s,.098,.37,.562,.107,'lamp')
  m.box(-2.226,.522*s,.06,.432,.64,.149,'redled')
  if low:continue
  m.beam((-.27,.862*s,.92),(-.33,.675*s,1.447+high),.076,.081,'iron')
  m.beam((-1.81,.852*s,.95),(-1.097,.668*s,1.43+high),.092,.087,k)
  m.beam((1.325,.839*s,.89),(.51,.68*s,1.405+high),.085,.083,k)
  m.box(.79,.919*s,.19,.182,.968,.115,k)
  m.box(-.1,s*.9,2.09,.024,.373,.057,'eave')
 return m.build(True)
def bus():
 m=Mesh('低地板公交')
 m.box(0,0,10.65,2.58,.25,2.8,'ice')
 m.box(0,0,10.69,2.611,.385,.74,'bus')
 m.box(0,0,10.78,2.625,1.18,1.58,'glass')
 m.box(-.8,0,5.7,1.89,3.03,.28,'eave')
 for s in [-1,1]:
  for x in [-3.46,3.48]:
   m.tube((x,s*1.17,.48),(x,s*1.34,.48),.49,'rubber',14)
   m.tube((x,s*1.35,.48),(x,s*1.36,.48),.273,'eave',12)
  for i in range(10):m.box(-5.28+i*1.17,s*1.32,.06,.05,1.17,1.61,'iron')
  m.box(5.395,s*.908,.102,.49,.654,.178,'lamp');m.box(-5.36,s*.972,.092,.35,.78,.22,'redled')
 for x in (-1.16,4.12):
  m.box(x,-1.33,1.27,.068,.27,2.44,'iron')
  for k in (-.295,.295):m.box(x+k,-1.366,.514,.012,.44,2.19,'gl2')
 m.box(5.39,0,.067,2.12,2.341,.33,'coal')
 for i in range(12):m.box(5.43,-.85+.148*i,.034,.088,2.42,.135,'warm')
 return m.build(True)
def person(i):
 r=Random(706+i)
 m=Mesh('行人 '+str(i))
 def T(j):return 'tone'+str(j)
 skin=T(i%3);shirt=T(5+i%8);leg=T(7 if i%3==0 else 10 if i%3==1 else 11)
 h=1.0;phase=[.0,.24,.17,.12,.02,.19,.0,.22,.13][i];stance=r.uniform(.088,.126)
 m.tube((0,0,.82),(.028,0,1.29),.142,shirt,8,.161)
 m.ball(.029,0,1.283,.14,.214,.109,shirt,9,5)
 m.pole(.035,0,.059,1.317,.14,skin,7)
 m.ball(.031,0,1.541,.104,.094,.137,skin,10,6)
 m.ball(.011,0,1.603,.113,.105,.098,T(3 if i%2 else 4),10,5)
 if i%3==2:m.ball(-.075,0,1.493,.071,.084,.144,T(3 if i%2 else 4))
 if i%4==1:m.box(.128,0,.153,.185,1.617,.022,shirt)
 if i%2==0:m.ball(-.142,0,1.13,.093,.152,.234,T(3),8,5)
 for s in (-1,1):
  a=(.02,s*stance*.71,.866);b=(phase*s*.58+.032,s*stance*.83,.51);c=(phase*s,s*stance,.101+(.064 if phase>.13 and s==-1 else 0))
  m.tube(a,b,.08,leg,7,.069);m.tube(b,c,.071,leg,7,.048)
  m.ball(c[0]+.048,c[1],c[2]-.05,.131,.061,.053,'pale',8,4)
  a=(.026,.183*s,1.294);b=(-phase*s*.46-.01,.227*s,1.055)
  c=(-phase*s*.91+.072,.207*s,.83+.067*i/8)
  m.tube(a,b,.068,shirt,7,.051);m.tube(b,c,.047,skin if i%2 else shirt,7,.033)
  m.ball(*c,.044,.038,.072,skin,7,4)
 return m.build(True,True)
def lightpost(i):
 m=Mesh('市政灯具 '+str(i));H=9.3 if not i else 6.55
 m.pole(0,0,.141,0,.92,'steel',8,.118);m.pole(0,0,.087,.86,H-.92,'eave',8,.054)
 for s in ([-1,1] if i==0 else [1]):
  m.tube((0,0,H-.34),(0,s*1.59,H+.21),.049,'steel',7,.039)
  m.box(0,s*1.72,.41,.93,H+.159,.097,'steel')
  m.box(0,s*1.79,.32,.731,H+.126,.041,'lamp')
 return m.build(True)
def citizen(x,y,a,i,z=.29,layer='life'):
 POOL.put(layer,'步行 '+str(i%9),x,y,z,a,.97+(i*7%9)*.014)
def car(x,y,a,i,z=.257):
 POOL.put('life','通勤车 '+str(i%7),x,y,z,a,.95+(i%4)*.039)
def tree(x,y,r,rand,kind='庭树',layer='green',h=0):
 POOL.put(layer,kind+str(rand.randrange(4)),x,y,h-.035,rand.random()*tau,(r,r*rand.uniform(.87,1.07),r*.91+.85))
def bush(x,y,r,rand,z=.28,c='green'):
 POOL.put(c,'花篱'+str(rand.randrange(3)),x,y,z,rand.random()*tau,(r,.9*r,r*.86))

