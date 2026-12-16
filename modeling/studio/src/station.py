"""Station architecture, station square and connected facilities. Front elevation faces +Y."""
from kit import *
from life import *
X=-139.6;Y=-731.8;Z=3.14
def hall():
 rng=Random(5428)
 base=Mesh('恩平站 · 站房基座与玻璃幕墙','station')
 arch=Mesh('恩平站 · 翼形外框、遮阳与斜柱','station')
 detail=Mesh('恩平站 · 雨篷、分格与入口','station')
 sign=Mesh('恩平站 · 站名支架','station')
 mat('smoke','站房低反玻璃','344956',.22,.39)
 mat('window','站厅玻璃','ffd79b' if NIGHT else '355566',.19,.28,.333)
 mat('wn2','暖色偏光','f8dcb9' if NIGHT else '496474',.21,.29,.548)
 mat('railred','站名红字','dc1f21',.44,.17,1.08,.135)
 base.box(X,Y-16.94,128.51,34.2,-.12,Z+.14,'cement')
 base.cross([(X-59,Z),(X+59,Z),(X+62,11.12),(X-62,11.12)],Y-16.23,28.94,'glass')
 base.box(X,Y-17.81,125.65,30.78,10.15,.99,'cement')
 # Upper frame tapers upwards at the ends. Lower and upper edges have different slopes.
 def lower(t):return 9.08+max(0,abs(t)-41)*.132
 def upper(t):return 18.29+max(0,abs(t)-39)*.093
 def prof(x0,x1,z0,z1,front,depth,key):
  arch.cross([(X+x0,z0(x0)),(X+x1,z0(x1)),(X+x1,z1(x1)),(X+x0,z1(x0))],Y+front-depth*.5,depth,key)
 for a,b in [(-65,-41),(-41,41),(41,65)]:
  prof(a,b,lower,lambda t:lower(t)+1.06,2.84,35.3,'ice')
  prof(a,b,lambda t:upper(t)-1.55,upper,2.90,33.1,'pale')
  prof(a,b,lambda t:upper(t)-.17,lambda t:upper(t)+.09,3.02,33.31,'ice')
  prof(a,b,lambda t:lower(t)+.35,lambda t:upper(t)-.8,1.41,31.15,'smoke')
  for dx in np.arange(a,b-.1,1.2):
   xx=X+dx
   arch.box(xx,Y-13.82,.039,32.8,upper(dx)+.084,.077,'eave')
 # The central bright roof contrasts with the two recessed rooftop courtyards.
 arch.box(X,Y-14.92,73.7,32.24,18.25,.65,'pale')
 arch.box(X,Y-13.94,73.42,32.18,18.91,.05,'ice')
 for t in np.arange(-35.7,36,.91):arch.box(X+t,Y-13.97,.04,31.83,18.956,.052,'pale')
 for s in (-1,1):
  arch.cross([(X+s*62.8,lower(63)),(X+s*64.95,lower(65)),(X+s*65.04,upper(65)),(X+s*63,upper(63))],Y-14.04,33.78,'ice')
  arch.box(X+s*64.56,Y-14.51,.57,34.1,11.66,8.79,'pale')
  # Recessed perimeter equipment courts, with pale parapets and transverse beams.
  u=X+s*50.72
  arch.box(u,Y-14.12,24.32,23.18,19.35,.96,'gravel')
  arch.box(u,Y-13.46,22.86,21.86,20.31,.092,'stone')
  for i in range(3):
   for j in range(2):
    xx=u+(i-1)*5.72;yy=Y-18.41+j*9.53
    detail.box(xx,yy,4.56,4.7,20.42,.86,'eave')
    for dx in [-1.14,1.14]:
     for dy in [-1.13,1.13]:
      detail.pole(xx+dx,yy+dy,.862,21.28,.037,'iron')
      detail.ring(xx+dx,yy+dy,.68,.043,21.33,'eave',20)
  for j in (-24.8,-13.6,-2.45):arch.box(u,Y+j,24,.57,20.42,.83,'ice')
  # Signature pairs of angled supports below the larger glazing.
  for sign2 in [-1,1]:
   a=s*20.86+sign2*5.25;b=s*20.86+sign2*9.16
   arch.cross([(X+a-2.23,Z),(X+a+2.23,Z),(X+b+2.86,9.72),(X+b-2.86,9.72)],Y+1.03,2.66,'pale')
  arch.cross([(X+s*57.1,Z),(X+s*58.95,Z),(X+s*63.91,11.936),(X+s*62.1,11.53)],Y-11.75,25.62,'ice')
  for j in range(13):
   yy=Y-1.45-j*2.39
   arch.box(X+s*64.904,yy,.21,2.18,12.71,6.213,'gl2')
   detail.box(X+s*65.06,yy+1.117,.33,.213,12.69,6.39,'ice')
   detail.box(X+s*62,yy,.276,2.12,Z+.19,7.7,'window')
   detail.box(X+s*62.17,yy+1.096,.29,.092,Z+.19,7.8,'steel')
 for j in range(57):
  xx=X+j*2.18-61.1
  detail.box(xx,Y-30.23,2.07,.19,11.32,5.5,'window' if j%3 else 'gl2')
  detail.box(xx+1.053,Y-30.47,.13,.5,10.78,6.34,'ice')
 # Each louvre is geometry. Their shade and opening rhythm carry the elevation at street level.
 n=60
 for j in range(n+1):
  t=-62.7+125.4*j/n;h=upper(t)-lower(t)
  arch.box(X+t,Y+2.16,.403,1.55,lower(t)+.62,h-1.75,'ice')
  if j==n:continue
  tx=t+62.7/n;h=upper(tx)-lower(tx)
  detail.box(X+tx,Y+1.564,1.78,.078,lower(tx)+.97,h-2.38,rng.choice(['window','window','wn2','smoke']) if NIGHT else rng.choice(['window','smoke','gl2']))
  for z in [lower(tx)+2.75,lower(tx)+4.87]:
   if z<upper(tx)-1.73:detail.box(X+tx,Y+1.639,1.88,.104,z,.061,'iron')
  if j%3==0:detail.box(X+tx,Y+2.67,1.58,.081,lower(tx)-.045,.081,'warm')
 for j in range(55):
  t=-58.32+(116.64/54)*j
  detail.box(X+t,Y-1.478,.079,.146,Z,5.96,'steel')
  if j<54:
   detail.box(X+t+1.08,Y-1.55,2.115,.09,Z+.146,5.74,rng.choice(['window','wn2','glass']) if NIGHT else rng.choice(['glass','smoke','window']))
 for h in (Z+.17,Z+2.39,Z+3.87,Z+5.67):detail.box(X,Y-1.38,117.1,.112,h,.086,'iron')
 for dx,s in [(45.15,'进站口'),(-41,'出站口')]:
  x=X+dx
  detail.box(x,Y-.93,12.43,1.61,Z+3.52,.83,'cobalt')
  detail.box(x,Y-1.02,12.87,2.05,Z+4.41,.155,'pale')
  letters('station',s,(x,Y-.095,Z+3.961),2.48,'lamp',pi,.027,1.19)
  for t in range(-4,5):
   detail.box(x+t*1.18,Y-1.33,1.1,.17,Z+.1,3.314,'gl2')
   detail.box(x+t*1.18+.53,Y-1.26,.069,.2,Z+.1,3.4,'eave')
   detail.box(x+t*1.18,Y-1.208,1.09,.051,Z+1.18,.088,'pale')
  spot('站房入口','station',(x,Y+2.16,7.48),441,(1,.84,.64),3.3)
 # Red roof letters read correctly from the square.
 for i,letter in enumerate('恩平站'):
  t=X+(1-i)*7.48
  letters('station',letter,(t,Y+1.82,21.75),4.31,'railred',pi,.128)
  for s in [-1,1]:
   sign.beam((t+s*1.2,Y+.95,18.87),(t+s*1.2,Y+.95,22.34),.085,.106,'steel')
   sign.beam((t+s*1.2,Y-1.42,18.87),(t+s*1.2,Y+.95,22.34),.07,.079,'steel')
  sign.box(t,Y+1.21,4.3,.115,20.45,.081,'steel')
 for j in range(11):
  x=X-55+j*11
  detail.box(x,Y+2.16,7.8,.149,8.998,.078,'lamp')
  if j%2==0:spot('站前灯','station',(x,Y+4.05,8.54),693,(1,.82,.63),6,'AREA')
 for v in [base,arch,detail,sign]:v.build()
def square():
 rng=Random(216)
 plat=Mesh('站前台地 · 入口梯段、护栏与草坡','station');q=Mesh('站前广场 · 拼花与灯柱','station')
 park=Mesh('恩平站停车场与接驳区','station')
 mat('square','站前广场绿','5c9882',.83);mat('border','广场砖橙','bc755b',.8)
 plat.box(-140,-719,151,25.9,-.13,Z+.14,'cement')
 plat.box(-140,-718.57,151.25,26.25,Z,.154,'paving')
 for j in range(28):plat.pane(-213+j*5.45,-718.3,.089,25.66,Z+.161,'stone')
 for j in range(5):plat.pane(-140,-706.26-j*5.41,151.04,.105,Z+.164,'stone')
 for a,b in [(-215,-183.6),(-179.4,-104.35),(-83.65,-64.2)]:
  plat.cross([(a,.01),(b,.01),(b,Z),(a,Z)],-705.9,.88,'cement')
  plat.add([(a,-705.6,Z+.11),(a,-687.44,.118),(b,-687.44,.118),(b,-705.6,Z+.11),(a,-705.6,0),(a,-687.44,0),(b,-687.44,0),(b,-705.6,0)],[(3,2,1,0),(0,1,5,4),(1,2,6,5),(2,3,7,6)],'turf')
  for u in (a,b):
   plat.beam((u,-705.74,Z+.167),(u,-687.37,.19),.241,.15,'cement')
  for j in range(int((b-a)/2.4)):
   bush(a+j*2.38+.7,-689,.85,rng,.57,'station')
 for x,w in [(-94,20.8),(-181.5,4.2)]:
  n=19
  for j in range(n):
   y=-697.91-j*.416
   z=.255+(Z+.15-.255)*(j+1)/n
   plat.box(x,y,w,.45,.117,z-.117,'cement' if j%2==0 else 'paving')
   plat.pane(x,y+.15,w,.037,z+.01,'ice')
  for s in [-1,1]:
   u=x+s*w*.49
   plat.beam((u,-697.67,.29),(u,-705.81,Z+.226),.247,.24,'paving')
   for j in range(7):plat.pole(u,-697.77-j*1.321,.051,.25+j*.50,1.12,'eave',8)
   plat.tube((u,-697.53,1.34),(u,-706.04,4.38),.063,'steel',8)
   for j in range(6):plat.pole(u,-688.08-j*1.89,.044,.21,1.02,'steel',7)
   plat.tube((u,-687.83,1.24),(u,-697.88,1.24),.058,'steel',7)
  plat.box(x,-692.52,w,10.78,.082,.174,'paving')
 q.prism(WAYS[1420396590][:-1],0,.109,'cement')
 q.box(-90.7,-665.2,63.3,45.76,.102,.139,'square')
 for j in range(5):q.pane(-119.45+j*14.47,-665.2,2.08,45.74,.251,'border')
 for j in range(4):q.pane(-90.7,-685.79+j*13.7,63.3,2.2,.254,'border')
 q.pane(-94,-666.21,2.51,41.94,.261,'paving')
 q.box(-142,-640.43,165.49,4.13,.03,.148,'paving')
 q.box(-184.75,-666.7,6,47.46,.03,.14,'paving')
 q.box(-152,-689.32,61.1,3.46,.03,.14,'paving')
 for j in range(12):
  x=-206+j*12
  q.pole(x,-709,.11,Z+.164,5.45,'iron',9,.079)
  q.box(x,-709,.74,.5,Z+5.37,.25,'lamp')
  if j%2==0:spot('站前广场','station',(x,-708.9,8.17),631,(1,.82,.61),2.5)
 for j in range(44):q.pole(-121.84+j*1.448,-642.77,.094,.246,.86,'steel',7)
 for x in (-121.9,-59.82,-189.78,-139.09):
  for y in (-651.63,-680.38):
   q.pole(x,y,.141,.103,7.744,'steel',10,.074)
   q.box(x,y,.89,.879,7.814,.164,'iron')
   for s in (-1,1):
    q.box(x+.477*s,y,.456,.536,7.811,.078,'lamp')
   spot('站前接驳区','station',(x,y,7.76),709,(1,.877,.718),1.713,'AREA')
 for j in range(17):
  citizen(rng.uniform(-115,-70),rng.uniform(-685,-645),rng.uniform(-pi,pi),j,.256)
 for j in range(22):
  citizen(rng.uniform(-181,-83),rng.uniform(-724,-709.5),rng.uniform(-pi,pi),j,Z+.185)
 for j in range(11):
  tree(-197+j*5.67,-646.9,2.91,rng,'庭树','station')
 for j in range(9):
  tree(-53.9+j*6.47,-692.8,2.63,rng,'庭树','station')
 # Parking rows avoid the internal service road.
 park.prism(WAYS[1420396585][:-1],0,.136,'asphalt')
 for i,y in enumerate([-611.2,-623.28,-629.53,-641.6]):
  for j in range(22):
   x=-46.74+j*3.11
   if -27<x< -20:continue
   park.pane(x,y,.113,5.61,.151,'paint')
   if rng.random()<.43:car(x+1.55,y,rng.choice([pi/2,-pi/2]),rng.randrange(7),.144)
  park.pane(-14.23,y+2.75*(1 if i%2==0 else -1),67.47,.12,.157,'paint')
 for j in range(4):
  for x in (-48,21):
   spot('停车场照明','station',(x,-643+j*11,6.512),286,(.82,.932,1),1.612,'AREA')
   POOL.put('station','路灯 1',x,-643+j*11,.154,-pi/2 if x<0 else pi/2)
 for x in (-42.84,-10.9,19.223):
  for j in range(6):bush(x+j*.708,-687.32,.821,rng,.408,'station')
 for j in range(6):
  park.pane(-45+j*12,-653.6,10,1.15,.241,'yellow')
 for x in [4.8,-9.7,-24.1]:
  POOL.put('life','公交车',x,-669.23,.244,0)
 for a in [plat,q,park]:a.build()
def annex():
 m=Mesh('站侧配楼与旅游集散中心外廓','station')
 for x,y,w,d,h,n in [(-237,-748,49.86,26.6,14.6,4),(-16,-707.5,31.9,13.7,7.8,2)]:
  m.box(x,y,w,d,.022,h,'cream')
  m.box(x,y,w+.69,d+.63,h,.24,'pale')
  m.box(x,y,w-1,d-1,h+.253,.043,'stone')
  m.box(x+w*.21,y,5.28,4.86,h+.28,2.83,'eave')
  for j in range(n):
   z=.6+j*h/n
   for i in range(int(w/3.1)):
    m.box(x-w*.45+i*3.1,y+d*.5,2.04,.13,z+.5,1.8,'gl2' if (i+2*j)%5 else 'nightglass')
   m.box(x,y+d*.5,w+.17,.56,z+2.54,.19,'ice')
 m.box(-17.4,-698.82,26.75,5.3,3.5,.23,'eave')
 for x in [-29,-23,-17,-11,-5]:m.pole(x,-696.68,.125,.021,3.51,'pale')
 for dx in (-20,20):
  for k in range(6):
   m.box(-237+dx,-759+4.2*k,.162,2.47,4.05,6.8,'gl2')
 m.build()
def run():
 hall();square();annex()

