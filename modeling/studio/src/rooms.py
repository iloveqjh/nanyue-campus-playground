"""Three interior studies. Photo sources establish the forms, NOT the building numbers, orientation or levels."""
from kit import *
from library import cut_groups
from lobby import CORE
class Room:
 def __init__(self,layer,x,y,a,z):
  self.layer=layer;self.x=x;self.y=y;self.a=a;self.z=z
 def point(self,u,v,h):return (*pt(self.x,self.y,self.a,u,v),self.z+h)
 def inv(self,p):return (*pt(0,0,-self.a,p.x-self.x,p.y-self.y),p.z-self.z)
 def trim(self,prefix,voids):cut_groups(prefix,voids,self.inv,self.point)
 def mesh(self,name):return Mesh(name,self.layer)
 def finish(self,m):
  o=m.build();o.location=self.point(0,0,0);o.rotation_euler.z=self.a
  return o
 def cam(self,name,p,t,lens):
  camera(name,self.point(*p),self.point(*t),lens)
 def place(self,key,u,v,h,a=0,s=1):
  POOL.put(self.layer,key,*self.point(u,v,h),self.a+a,s)
 def light(self,label,u,v,h,power,w,d,color=(1,.942,.855),aim=None):
  data=bpy.data.lights.new(label,'AREA');data.energy=power;data.color=color
  data.shape='RECTANGLE';data.size=w;data.size_y=d
  o=bpy.data.objects.new(label,data);o.location=self.point(u,v,h);o.rotation_euler.z=self.a
  COL[self.layer].objects.link(o)
  if aim:o.rotation_euler=(Vector(self.point(*aim))-o.location).to_track_quat('-Z','Y').to_euler()
def make_materials():
 for k,n,c,r,metal in [
  ('chrome','镀铬','ced2d8',.118,.89),('ivory','白色漆面','f9f9f4',.362,.2),
  ('orange','橙色床护栏','f49b12',.394,.124),('grip','踏步胶条','519747',.719,0),
  ('mirror','镜面','e8edef',.012,1),('sanitary','台下盆','eeefeb',.146,.037),
  ('oak2','柜体背板','b5875b',.454,0),('paper','象牙白墙面','efede6',.785,0),
  ('cementgr','哑光地砖','d4d0c8',.324,.066),('bed','床垫','e8e4dc',.81,0),
  ('smoke2','铝门框','323234',.38,.376),('fabric','红色织物','960e20',.726,0),
  ('ruby','座椅侧翼','6d0d1b',.703,0),('golden','木椅背板','a46034',.41,.131),
  ('riser','阶梯灰','5f636c',.69,0),('dark','音响外罩','191c24',.482,.38),
  ('blackboard','绿板','165249',.684,0),('beech','浅榉木','e6d1ac',.486,.083)]:
  mat(k,n,c,r,metal)
 grain(mat('tiles2','水磨石墙面','aaa294',.477),'a69d8f','c4baa9',12,.000731,.226)
 mat('grid','吊顶灯','fff8eb',.27,.027,3.253,3.97)
 mat('stage','报告厅洗墙光','ffdea7',.285,.023,2.983,3.271)
 mat('lightgray','教室显示屏','d9e8ee',.29,.106,.41,.891)
 mat('marker','过道标记','ffefdb',.39,.15,6.31,8.694)
def sink(m):
 # Two actual inset porcelain bowls in a continuous counter, faucets and mirrored cabinets.
 x=1.563
 for j in [-1,1]:
  y=-6.713+j*.597
  m.box(x,y,.564,1.192,.074,.603,'oak2')
  for t in [-1,1]:
   m.box(x-.287,y+t*.298,.027,.591,.091,.681,'liOak')
   m.box(1.648,y+t*.298,.017,.591,1.239,1.067,'mirror')
  for dx in [-.233,.233]:m.box(x+dx,y,.14,1.191,.786,.084,'stone2')
  for dy in [-.448,.448]:m.box(x,y+dy,.351,.296,.786,.084,'stone2')
  xx=1.56
  for k in [-1,1]:
   m.box(xx+.162*k,y,.012,.601,.717,.136,'sanitary')
   m.box(xx,y+.299*k,.333,.017,.718,.136,'sanitary')
  m.box(xx,y,.329,.612,.701,.031,'sanitary')
  m.pole(xx+.04,y,.027,.727,.008,'chrome',18)
  m.pole(x+.225,y,.019,.864,.174,'chrome',14)
  m.pole(x+.225,y,.027,.877,.016,'chrome',16)
  m.tube((x+.225,y,.973),(x+.079,y,.973),.014,'chrome',10)
  m.box(x+.186,y,.113,.027,1.032,.013,'chrome')
 m.box(1.873,-6.713,.019,2.405,.705,.552,'tiles2')
 m.box(1.718,-6.713,.146,2.401,1.211,1.106,'liOak')
 for s in (-1,1):
  y=-6.713+1.053*s
  m.box(1.746,y,.099,.298,1.224,1.103,'liOak')
  for i in range(4):m.box(1.642,y,.184,.306,1.216+i*.367,.021,'liOak')
  for t in (-1,1):m.box(1.648,y+t*.144,.198,.021,1.227,1.103,'liOak')
def bunk(m,side):
 # A pair of elevated bunks with a central storage stair.
 x=1.279*side;cy=-2.82
 for j in (-1,1):
  y=cy+j*1.335
  m.box(x,y,1.192,2.051,1.807,.061,'liAsh')
  m.box(x,y,1.112,2.007,1.868,.034,'bed')
  for s in (-1,1):
   for t in (-1,1):
    m.box(x+s*.571,y+t*1.021,.047,.046,.004,3.017,'ivory')
   m.box(x+s*.562,y,.065,2.064,1.76,.071,'ivory')
   m.box(x+s*.567,y,.053,2.063,3.007,.029,'ivory')
   m.box(x+s*.558,y,.052,2.051,2.184,.042,'ivory')
   m.box(x+s*.565,y,.046,2.051,2.071,.034,'ivory')
   m.box(x+s*.569,y,.03,2.049,1.834,.229,'orange')
   m.box(x+s*.569,y,.047,.036,1.819,.368,'ivory')
  for k in range(8):m.box(x,y+(k-3.5)*.247,1.124,.045,1.765,.046,'ivory')
  # Desk, open return shelving, wardrobe, cabinet fronts.
  t=y+j*.623
  m.box(x,t,1.136,.767,.739,.047,'liAsh')
  m.box(x,t,1.012,.702,.631,.106,'liOak')
  m.box(x,t+j*.37,1.166,.038,.013,1.745,'liAsh')
  for h in [.79,1.239,1.688]:m.box(x,t+j*.227,1.154,.286,h,.027,'liAsh')
  for k in (-1,0,1):m.box(x+k*.538,t+j*.231,.027,.291,.784,.925,'liAsh')
  m.box(x+side*.529,t,.041,.772,.037,1.631,'liAsh')
  m.box(x+side*.371,t,.325,.666,.048,.585,'oak2')
  m.box(x+side*.371,t-j*.349,.319,.021,.058,.563,'orange')
  m.pole(x+side*.463,t,.013,.556,.048,'chrome')
  # Tall cabinet opposite each stair.
  t=y-j*.626
  m.box(x+side*.304,t,.571,.797,0,1.755,'liOak')
  for k in (-1,1):
   m.box(x+side*.014,t+k*.191,.025,.376,.087,1.576,'liAsh')
   m.box(x-side*.016,t+k*.038,.028,.017,.759,.247,'chrome')
  for t2 in [j*.376]:
   m.box(x-side*.173,t+t2,.397,.034,0,1.751,'liAsh')
  for h in [.076,.472,.909]:m.box(x-side*.133,t,.301,.749,h,.023,'liAsh')
 for i in range(5):
  x0=side*(.818+.216*i);z=.329*(i+1)
  m.box(x0,cy,.219,.585,.001,z,'liOak')
  m.box(x0,cy,.223,.59,z,.029,'liAsh')
  for k in (0,1,2):m.box(x0-side*(.09-k*.012),cy,.005,.57,z+.031,.003,'grip')
 for s in (-1,1):
  poly=[(.731,.031),(1.881,.031),(1.881,1.766),(1.637,1.766),(1.592,1.738),(.946,.676),(.873,.631),(.731,.631)]
  m.cross([(u*side,v) for u,v in poly],cy+s*.306,.024,'liAsh')
def dorm():
 layer('room','四人间样板 · 借放 A5 内院侧','campus','参考官网宿舍环境中的橙色四人间。楼栋和层数借位，非原寝室测绘。')
 # The courtyard side provides a real view through the full-height balcony opening.
 b=CORE['buildings']['A5'];p,q=b['points'][5:7];a=atan2(q[1]-p[1],q[0]-p[0])
 x,y=pt(*p,a,10.657,0)
 rm=Room('room',x,y,a,11.334)
 rm.trim('A5 A5 宿舍 ·',[(-1.998,1.998,-8.191,2.958,.003,3.093)])
 m=rm.mesh('四人间 · 门窗、阳台与盥洗台')
 m.box(0,-3.274,3.965,9.741,-.067,.066,'cementgr')
 m.box(0,-3.274,3.965,9.741,3.049,.047,'paper')
 for j in range(6):m.pane((j-2.5)*.611,-4.048,.005,8.131,.001,'stone')
 for j in range(13):m.pane(0,-.332-j*.626,3.88,.005,.0012,'stone')
 for s in (-1,1):
  m.box(s*1.932,-3.35,.119,9.68,-.051,3.163,'paper')
  m.box(s*1.855,-4.21,.035,7.968,0,.071,'tile')
  m.box(s*1.41,-.13,.953,.194,0,3.069,'paper')
  m.box(.897*s,-.115,.067,.174,0,2.364,'smoke2')
  m.box(.449*s,-.113,.859,.017,.041,2.247,'liOpen')
  m.box(s*1.279,-5.426,1.322,.135,.001,3.041,'paper')
  m.box(1.911*s,.792,.12,1.774,0,3.073,'brick')
  m.box(1.845*s,.771,.085,1.58,0,2.986,'paper')
 for h in (.013,2.325):m.box(0,-.121,1.819,.187,h,.066,'smoke2')
 m.box(0,-.117,.053,.117,.051,2.279,'smoke2')
 m.box(0,-.104,1.864,.177,2.373,.68,'paper')
 m.box(0,1.46,3.841,.139,0,.127,'tile')
 for h in [.154,1.239]:m.box(0,1.451,3.824,.048,h,.034,'iron')
 for i in range(26):m.box(-1.795+i*.1436,1.448,.018,.018,.149,1.099,'iron')
 m.box(0,-8.081,3.886,.144,.001,3.059,'paper')
 m.box(.08,-7.969,1.092,.121,.011,2.234,'liOak')
 m.box(.08,-7.881,1.006,.072,.018,2.145,'liAsh')
 m.box(-.288,-7.834,.088,.037,.88,.346,'iron')
 m.box(-.222,-7.786,.179,.056,1.049,.033,'iron')
 m.box(-.772,-6.641,.131,2.35,0,3.024,'paper')
 m.box(-.665,-6.608,.136,.868,.017,2.186,'liOak')
 m.box(-.592,-6.608,.048,.804,.027,2.117,'liAsh')
 m.box(-.552,-6.952,.049,.143,1.077,.048,'iron')
 m.box(.067,-7.987,.419,.135,2.454,.245,'ivory')
 m.box(1.127,-.243,.732,.071,2.414,.367,'ivory')
 m.box(1.127,-.295,.631,.073,2.451,.057,'iron')
 for i in range(8):m.box(1.127,-.301,.616,.059,2.519+i*.029,.011,'ivory')
 sink(m)
 for v in [-1.233,-4.278,-6.918]:
  m.box(0,v,.578,.578,2.974,.077,'pale')
  m.box(0,v,.55,.55,2.967,.027,'grid')
  rm.light('宿舍照明',0,v,2.882,16 if NIGHT else 24,.637,.637,(.931,.967,1))
 rm.light('阳台反射',0,-.299,1.57,5 if NIGHT else 38,1.643,1.986,(.814,.901,1),(0,-3.7,1.281))
 rm.finish(m)
 m=rm.mesh('四人间 · 上床下桌与组合储物踏步')
 for side in [-1,1]:bunk(m,side)
 rm.finish(m)
 rm.cam('41 · 四人间样板',(.0,-.289,1.354),(0,-5.641,1.377),17.2)
 rm.cam('42 · 四人间阳台与洗手台',(-.346,-7.791,1.531),(1.379,-5.661,1.19),13.5)

def chair_model():
 # Red flip-up chairs have a perforated wood front, fabric headrest and side arms.
 m=Mesh('报告厅 · 红色座椅')
 for s in (-1,1):
  m.box(s*.251,.003,.035,.432,.042,.484,'iron')
  m.box(s*.247,-.032,.051,.529,.539,.052,'golden')
  m.box(s*.241,-.032,.059,.511,.441,.102,'ruby')
  m.box(s*.248,-.014,.066,.42,.013,.037,'dark')
 m.beam((0,.124,.301),(0,.257,.961),.451,.112,'fabric')
 m.ball(0,.219,.966,.218,.074,.064,'fabric',12,6)
 m.box(0,.151,.423,.085,.756,.196,'fabric')
 m.box(0,.118,.364,.108,.681,.074,'ruby')
 m.box(0,-.091,.445,.138,.134,.431,'fabric')
 m.box(0,-.163,.426,.026,.136,.379,'golden')
 m.box(0,-.113,.379,.073,.544,.028,'ruby')
 m.box(.153,.113,.043,.013,.931,.021,'yellow')
 for i in range(6):
  for j in range(4):
   m.box(-.154+.061*i,-.177,.016,.005,.199+.071*j,.015,'wood')
 lo=Mesh('报告厅 · 座位预览')
 lo.box(0,.106,.504,.183,.041,.922,'fabric')
 lo.box(0,-.134,.434,.123,.127,.431,'golden')
 POOL.prototype('报告厅座椅',m.build(True),lo.build(True))
def auditorium():
 layer('aud','报告厅样板 · 借放学生活动中心','campus','以上台正面与侧面两张学校照片为依据，位置、排数、容量和尺度均为示意。')
 grain(mat('panelwood','报告厅木饰面','ae734a',.686),'ab7048','bf8758',4.611,.0019,.173)
 # The 45 m x 26 m brick volume in the activity centre's eastern wing.
 r=Room('aud',91.37,-135.492,-pi/2,.827)
 r.trim('ACT 学生活动中心 ·',[(-11.616,11.618,-2.587,36.014,.004,11.532)])
 chair_model()
 m=r.mesh('报告厅 · 舞台、梯级与双侧通道')
 m.box(0,16.621,23.196,38.321,-.081,.078,'riser')
 m.box(0,1.494,22.681,7.832,.002,.659,'liOak')
 for j in range(27):
  y=-2.241+.285*j
  m.pane(0,y,22.67,.004,.664,'golden')
  for k in range(5):m.pane(-10.97+(j%4)*.55+4.23*k,y+.146,.005,.263,.666,'golden')
 m.box(0,-2.352,23.09,.337,0,11.402,'liWall')
 m.box(0,-2.168,19.36,.082,1.095,8.76,'dark')
 m.box(0,-2.103,18.77,.067,1.414,8.09,'glass')
 for s in (-1,1):
  for j in range(14):
   m.pole(s*(9.494+j*.137),-1.841,.163,.665,10.301,'ruby' if j%2 else 'fabric',12)
  m.box(s*10.42,4.023,1.859,1.672,.021,.644,'liOak')
  for j in range(4):m.box(s*10.42,5.311+.342*j,1.849,.35,0,.645-.158*j,'liOak')
 # Three seating blocks. A cross-aisle separates the front and rear tiers.
 base=.15
 for j in range(21):
  y=8.673+1.096*j+(1.179 if j>=9 else 0)
  z=base+j*.196
  dep=2.275 if j==8 else 1.096
  m.box(0,y+(dep-1.096)*.5,22.641,dep,.003,z-.002,'riser')
  m.box(0,y-.537,22.651,.038,z-.044,.044,'eave')
  for side in [-1,1]:
   m.box(side*6.318,y-.531,.139,.046,z-.102,.029,'marker')
  for count,x in [(7,-8.94),(18,0),(7,8.94)]:
   for i in range(count):
    dx=x+(i-(count-1)*.5)*.574
    r.place('报告厅座椅',dx,y,z+.008,0,1.045)
 m.box(0,33.664,22.879,3.956,.018,4.051,'riser')
 m.box(0,35.536,23.051,.459,0,11.381,'panelwood')
 # Rear control booth glass and paired doors.
 m.box(0,35.252,3.149,.217,6.084,1.418,'iron')
 for i in (-1,0,1):m.box(i,35.108,.94,.14,6.166,1.243,'clear')
 for s in [-1,1]:
  x=s*6.334
  m.box(x,35.128,2.497,.582,4.076,3.482,'wood')
  for side in (-1,1):
   m.box(x+side*.569,34.822,1.117,.099,4.087,2.826,'golden')
   m.box(x+side*.325,34.759,.177,.063,5.017,1.226,'liSign')
  m.box(x,34.796,.374,.22,7.096,.154,'signal')
 r.finish(m)
 m=r.mesh('报告厅 · 吸声墙、吊顶与舞台音响')
 m.box(0,16.595,23.122,37.911,11.381,.104,'paper')
 for side in [-1,1]:
  m.box(side*11.469,16.642,.171,37.965,0,11.463,'dark')
  for i in range(12):
   y=-.65+3.132*i
   m.box(side*11.337,y,.244,3.061,.019,11.39,'panelwood')
   m.box(side*11.186,y,.038,3.02,4.418+i*.127,.029,'oak2')
   if i%2:
    m.box(side*11.076,y,.308,.553,5.087+i*.178,.619,'dark')
    m.box(side*10.913,y,.027,.516,5.144+i*.178,.53,'iron')
    m.box(side*11.001,y,.431,.513,4.911+i*.178,.061,'liRow')
  for j in range(7):
   m.box(side*(9.826-.027*j*j),5.231-j*.049,.766,.827,10.342-j*.352,.334,'dark')
   m.box(side*(9.826-.027*j*j),4.815-j*.049,.68,.04,10.374-j*.352,.214,'iron')
 for i in range(12):
  y=-.626+3.121*i;z=9.626+.098*i
  m.box(0,y,22.721,2.82,z,.431,'liWhite')
  m.box(0,y+1.421,22.729,.277,z+.181,.109,'stage')
  m.box(0,y-.139,22.642,.157,z-.039,.044,'dark')
  for j in range(13):
   for k in (-1,1):
    m.pole((j-6)*1.712+k*.066,y-.143,.047,z-.051,.017,'grid',8)
  r.light('报告厅灯槽',0,y+.886,z-.154,244 if i<10 else 162,20.13,1.69,(1,.911,.84))
  for s in (-1,1):
   if i%2==0:r.light('吸声板反光',s*10.274,y,2.13+i*.32,46,.36,.431,(1,.661,.291),(s*11.323,y,6.226+i*.32))
 for x in [-8.15,-4.72,-1.41,1.41,4.72,8.15]:
  m.box(x,4.418,.714,.521,.666,.37,'dark')
  m.box(x,4.138,.681,.047,.7,.303,'iron')
  for k in range(5):m.box(x,4.111,.656,.009,.735+.05*k,.015,'dark')
 m.box(0,7.77,17.168,.106,9.23,.103,'liBlue')
 for j in range(17):
  u=j-8
  m.box(u,7.77,.088,.081,8.978,.341,'iron')
  m.tube((u,7.826,8.958),(u,7.323,8.702),.141,'dark',12)
  m.tube((u,7.324,8.702),(u,7.283,8.678),.081,'glass',12)
 for u in [-6,0,6]:
  r.light('台口聚光',u,7.47,8.43,515,1.235,1.251,(1,.77,.534),(u,3.445,1.094))
  r.light('座区补光',u,4.534,6.634,451,3.479,1.85,(.862,.9,1),(u,14.667,2.5))
 r.finish(m)
 r.cam('43 · 报告厅舞台',(0,-1.764,2.372),(0,20.53,4.818),14.75)
 r.cam('44 · 报告厅侧廊',(-10.881,8.132,1.743),(3.65,17.991,3.897),19)

def pc():
 m=Mesh('电脑室 · 工位')
 m.box(0,0,1.037,.709,.727,.041,'liAsh')
 for s in [-1,1]:
  m.box(.487*s,0,.061,.664,0,.031,'liBlue')
  m.box(.489*s,0,.032,.635,.029,.691,'ivory')
  for i in range(8):
   for t in range(3):
    m.box(s*.508,-.211+t*.211,.009,.016,.108+i*.071,.012,'steel')
 m.box(.0,-.307,.948,.044,.074,.484,'ivory')
 for i in range(13):
  for j in range(6):
   m.box((i-6)*.069,-.33,.009,.006,.147+.064*j,.011,'steel')
 m.box(0,-.134,.201,.162,.768,.013,'iron')
 m.box(0,-.124,.063,.037,.781,.193,'iron')
 m.box(0,-.102,.532,.055,.901,.312,'dark')
 m.box(0,-.071,.506,.006,.921,.274,'glass')
 m.box(0,.121,.388,.126,.773,.017,'dark')
 for i in range(14):
  for j in range(4):
   m.box((i-6.5)*.026,.087+.024*j,.021,.018,.789,.007,'iron')
 m.ball(.317,.124,.791,.034,.059,.019,'iron',9,4)
 m.box(.324,-.166,.201,.341,.062,.424,'dark')
 for t in [-1,1]:
  m.box(t*.146,.454,.044,.28,.011,.418,'eave')
 m.box(0,.451,.389,.377,.425,.049,'liBlue')
 m.box(0,.61,.388,.051,.464,.327,'liBlue')
 low=Mesh('电脑室 · 工位预览')
 low.box(0,0,1,.67,0,.759,'liWhite')
 low.box(0,-.118,.53,.048,.751,.465,'dark')
 POOL.prototype('电脑工位',m.build(True),low.build(True))
def student():
 m=Mesh('阶梯教室 · 折叠桌椅')
 m.box(0,-.223,.607,.332,.742,.034,'beech')
 m.box(0,-.247,.603,.288,.654,.024,'eave')
 m.box(0,-.262,.581,.053,.047,.614,'eave')
 for s in [-1,1]:
  m.box(s*.269,.023,.043,.451,.011,.062,'steel')
  m.box(s*.266,.136,.042,.071,.045,.467,'eave')
  m.box(s*.266,.373,.035,.06,.061,.832,'eave')
  m.box(s*.263,.243,.046,.283,.581,.05,'liBlue')
 m.box(0,.179,.521,.364,.425,.034,'beech')
 m.box(0,.364,.519,.052,.472,.421,'beech')
 m.box(0,.36,.562,.066,.881,.031,'eave')
 m.box(0,.396,.566,.034,.54,.046,'eave')
 POOL.prototype('学生桌椅',m.build(True))
def classroom():
 student();pc()
 layer('class','阶梯教室与机房样板 · 借放实验楼','campus','对照室内环境图。按楼壳内可用空间放置，未核实楼层、实际教室位置和工位数量。')
 p,q=CORE['buildings']['LAB']['points'][1:3];a=atan2(q[1]-p[1],q[0]-p[0])
 x,y=pt(*p,a,23.611,0)
 for j in [0,1]:
  r=Room('class',x,y,a,9.874+4.5375*j)
  r.trim('LAB 实验楼 ·',[(-9.72,9.72,-11.782,-.657,.002,4.071),(-9.34,9.34,-.66,2.836,1.483,3.774)])
  m=r.mesh('实验楼 · '+('计算机室' if j else '阶梯教室'))
  m.box(0,-5.99,19.41,11.577,-.158,.153,'liGray' if j else 'tile')
  m.box(0,-5.96,19.366,11.471,4.021,.121,'liBlue')
  for s in (-1,1):
   m.box(s*9.596,-5.91,.215,11.628,-.01,4.075,'paper')
   m.box(s*9.465,-5.91,.049,11.641,0,.088,'liBlue')
  m.box(0,-11.484,19.18,.186,-.054,4.06,'paper')
  m.box(0,-.799,19.171,.186,-.021,1.525,'paper')
  m.box(0,-.864,19.157,.243,3.722,.419,'paper')
  m.box(0,-.226,18.689,.021,1.494,2.271,'liOpen')
  for t in range(14):
   u=(t-6.5)*1.429
   m.box(u,-.23,.057,.131,1.479,2.28,'iron')
   if t%2==1:
    m.box(u,.451,.279,1.158,1.459,2.323,'brick')
    m.box(u,-.56,.321,1.086,1.446,2.361,'paper')
  for z in [1.477,3.231,3.748]:m.box(0,-.241,18.697,.158,z,.047,'iron')
  m.box(0,-.511,18.98,1.216,1.447,.067,'stone2')
  for s in (-1,1):
   m.box(s*9.351,-.462,.324,1.071,.06,3.925,'paper')
   m.box(s*6.796,-11.316,1.721,.157,0,2.482,'wood')
   for v in [-1,1]:
    u=s*6.796+.405*v
    m.box(u,-11.198,.802,.102,.012,2.433,'liOak')
    m.box(u-v*.321,-11.139,.034,.056,.814,.363,'eave')
    m.tube((u,-11.128,1.673),(u,-11.202,1.673),.202,'liBlue',24)
    m.tube((u,-11.126,1.673),(u,-11.189,1.673),.174,'glass',24)
   m.box(6.796*s,-11.228,.37,.184,2.568,.165,'signal')
   m.box(7.425*s,-11.047,1.428,.171,2.987,.826,'iron')
   m.box(7.425*s,-10.948,1.386,.014,3.009,.779,'glass')
  m.box(0,-11.315,6.412,.174,1.144,1.556,'dark')
  for t in range(3):
   m.box((t-1)*2.114,-11.186,2.079,.111,1.182,1.478,'lightgray' if t!=1 and j==0 else 'blackboard')
  m.box(0,-11.082,6.351,.159,1.112,.051,'eave')
  m.box(.061,-11.129,.638,.193,2.989,.301,'liBlue')
  for k in range(3):m.box(-.11+.121*k,-11.02,.088,.009,3.075,.104,'redled')
  u=2.874
  m.box(u,-9.938,1.237,.649,.024,.944,'eave')
  m.box(u,-9.943,1.322,.765,.968,.068,'liAsh')
  m.box(u,-10.271,1.327,.061,1.028,.137,'golden')
  for s in [-1,1]:m.box(u+s*.536,-9.584,.071,.096,.082,.791,'ice')
  for t in range(7):
   v=-10.711+1.457*t
   m.box(0,v,18.972,1.044,3.787,.15,'liWhite')
   for col in range(6):
    x=(col-2.5)*2.989
    m.box(x,v+.617,2.541,.069,3.609,.081,'liBlue')
    m.box(x,v+.617,2.433,.059,3.589,.042,'grid')
    for s in [-1,1]:m.pole(x+s*.869,v+.617,.005,3.685,.361,'steel',5)
   if t in (1,4):
    for s in (-1,1):
     m.box(s*4.225,v,1.057,.991,3.614,.231,'ice')
     m.box(s*4.225,v,.884,.781,3.599,.058,'tile')
     for k in range(14):m.box(s*4.225,v+(k-6.5)*.053,.751,.031,3.593,.031,'eave')
  for vv in [-9.47,-6.25,-2.97]:
   r.light('教室格栅灯',0,vv,3.451,167 if NIGHT else 277,16.787,1.643,(.917,.951,1))
  if not NIGHT:r.light('教室窗边漫射',0,-1.144,2.675,378,15,1.545,(.821,.916,1),(0,-5.051,1.223))
  if j:
   for a0 in range(24):m.pane(-9.117+.794*a0,-6.124,.009,10.485,.001,'stone2')
   for b0 in range(13):m.pane(0,-10.619+b0*.801,18.664,.009,.002,'stone2')
   for k in range(5):
    for n in range(12):
     u=(n-5.5)*1.058+(-.986 if n<6 else .986)
     r.place('电脑工位',u,-8.023+1.337*k,.006)
   for k in range(2):
    m.box(-8.908,-2.699+k*1.233,.781,.993,0,2.028,'liBlue')
    m.box(-8.496,-2.699+k*1.233,.055,.921,.079,1.841,'glass')
    for v in range(14):m.box(-8.459,-2.699+k*1.233,.036,.876,.19+v*.116,.048,'iron')
   r.cam('46 · 机房',(-8.588,-10.119,1.712),(.891,-4.643,1.568),18.2)
  else:
   for k in range(6):
    v=-7.376+k*.936;top=(k+1)*.145
    m.box(0,v,18.853,.936,-.003,top,'cementgr')
    m.box(0,v-.449,18.881,.038,top-.035,.038,'steel')
    for dx,n in [(-6.187,6),(0,10),(6.187,6)]:
     for i in range(n):r.place('学生桌椅',dx+(i-(n-1)*.5)*.651,v,top+.006)
   m.box(0,-1.569,18.825,1.484,-.005,.871,'cementgr')
   r.cam('45 · 阶梯教室',(-8.526,-9.262,1.765),(.124,-5.523,1.471),19.3)
  r.finish(m)
def run():
 make_materials();dorm();auditorium();classroom()
