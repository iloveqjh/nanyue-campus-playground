"""Life by the southern pond, opposite A4, at the dining hall and on the ramp to the sports facilities."""
from kit import *
from life import *
from precinct import front,board,sidewalk,glazing,ball,street_tree,sign
from rooms import Room
from publicrealm import binpair
def parcel():
 r=front('A3',1);w=r.l-.372
 m=r.mesh('A3 东侧 · 校园服务站和柜格')
 # Replace a two-level patch of balcony trim with the projecting service entrance.
 r.trim('A3 A3 宿舍 · NY_', [(-w*.5+.69,w*.5-.69,-6.142,.124,.077,7.53)])
 m.box(.0,.096,w-.639,.172,.312,7.51,'graywall')
 sidewalk(m,w,5.83)
 for j in range(4):
  x=j*7.5-11.25
  glazing(m,x,.457,.597,7.299,3.16,6,'dg','iron',True)
  m.box(x,-1.168,7.524,2.727,3.853,.841,'sidebrick')
  m.box(x-3.732,-.677,.431,1.692,.609,3.386,'sidebrick')
  m.box(x,-1.044,7.61,2.355,4.581,.513,'graywall')
  m.box(x,-1.923,7.602,.319,4.993,.759,'graywall')
  m.box(x-3.732,-.958,.688,2.261,4.001,3.571,'sidebrick')
  m.box(x,-.09,7.523,.282,4.889,2.618,'gl2')
  for k in range(6):m.box(x,-.694,7.319,.142,3.102+k*.092,.052,'iron')
 m.box(0,-2.66,w-.613,.204,7.233,.542,'sidebrick')
 board(m,r,.42,2.758,3.394,13.441,1.157,'京东校园服务站','shopred','dletter',4.89)
 for xx in [-1.973,2.829]:
  m.box(xx,-1.717,3.363,1.217,.576,2.197,'shopred')
  m.box(xx,-1.673,3.446,1.527,2.851,.135,'hydrant')
  for j in range(7):
   for v in range(5):
    u=xx+(j-3)*.462
    m.box(u,-2.345,.45,.05,.641+v*.411,.394,'red' if j==3 and v==2 else 'hydrant')
    m.box(u+.156,-2.381,.081,.007,.663+v*.411,.023,'pale')
  m.box(xx,-2.425,.323,.062,1.49,.319,'iron')
  m.box(xx,-2.462,.29,.055,1.544,.23,'blueled')
  m.box(xx,-2.413,3.242,.297,2.786,.028,'soffit')
 r.light('取件柜下照',.381,-2.657,3.166,131 if NIGHT else 323,10.982,1.621)
 if not NIGHT:r.light('服务站柔光',0,-7.687,9,1532,18.36,9.27,(1,.944,.851),(0,0,3.117))
 r.cam('70 · 校园服务站',(9.653,-12.59,2.283),(-1.66,-1.118,4.313),23)
 r.finish(m)
def annex():
 # Low return wing on the pond side of the A block; the length and exact offset are unknown.
 r=Room('southwalk',250.236,-29.616,-.314,0)
 m=r.mesh('水边二层配楼与警务工作站 · 外形估计')
 w=20.612;h=7.99
 m.box(0,5.326,w,10.561,.041,h,'graywall')
 m.box(0,5.327,w+.268,10.752,3.943,4.306,'sidebrick')
 m.box(0,5.348,w+.398,10.924,8.241,.23,'pale')
 m.pane(0,5.373,w-.171,10.341,8.486,'cement')
 m.box(0,-.762,w+.84,1.946,.012,.513,'dormpave')
 m.box(0,-1.484,w+1.184,1.415,.056,.331,'dormpave')
 for i in range(7):
  x=(i-3)*2.873
  if i<4:glazing(m,x,.031,.793,1.924,2.853,2,'clear')
  if i<3:glazing(m,x,.151,4.464,2.875,3.065,2,'gleam')
  else:
   glazing(m,x,.147,4.721,1.591,2.422,2,'gleam')
   for s in [-1,1]:m.beam((x+s*.676,-.193,6.772),(x+s*.676,-.516,6.037),.049,.052,'iron')
   m.beam((x,-.189,6.777),(x,-.526,6.056),1.305,.055,'clear')
 m.box(0,-.241,20.974,.362,3.805,.339,'pale')
 m.box(5.386,-.136,8.544,.275,.477,3.153,'blueplate')
 m.box(5.386,-.28,8.544,.064,1.388,1.777,'pale')
 board(m,r,5.386,.438,3.068,8.594,.722,'警务工作站','blueplate','dletter',2.62)
 glazing(m,5.372,.344,.535,3.121,2.596,4,'gl2','iron',True)
 for x in [2.51,8.173]:
  m.box(x,-.367,1.405,.072,1.546,1.448,'blueplate')
  m.box(x,-.414,1.326,.046,1.586,1.179,'ivory')
  for j in range(5):m.box(x,-.454,1.123-j*.034,.011,1.839+.195*j,.044,'eave')
 for side in [-1,1]:
  for i in range(5):
   y=1.061+i*2.096
   for b,z in enumerate([.71,4.46]):
    m.box(side*(10.392+.105*b),y,.176,1.872, z,2.851,'gl2')
    m.box(side*(10.492+.105*b),y,.077,.062,z,2.891,'iron')
    m.box(side*(10.489+.105*b),y,.071,1.934,z+1.99,.066,'iron')
 m.box(10.926,2.34,1.392,3.934,3.231,.109,'clear')
 for y in [.42,1.622,3.08,4.28]:m.box(10.903,y,1.371,.059,3.13,.113,'iron')
 m.box(0,-2.943,w+1.39,2.391,.013,.227,'dormpave')
 m.box(-.52,-4.268,w+.32,.237,.068,.185,'wood')
 r.light('配楼入口灯',5.016,-.791,3.045,85 if NIGHT else 135,4.118,1.435)
 r.cam('71 · 湖畔配楼',(14.496,-4.53,2.022),(2.116,.054,3.592),21)
 r.finish(m)
 m=Mesh('南湖 · 湖畔慢行路、石凳与草径','southwalk')
 c=Curve(pad([(118.527,42.46),(138.144,37.993),(169.129,23.711),(198.754,.452),(221.495,-16.641),(239.715,-29.748),(266.352,-42.426),(280.128,-47.715),(297.921,-35.704),(312.314,-18.749)],3))
 rng=Random(9752)
 m.curb(c,3.184,.099,.172,'dormpave')
 for side in [-1,1]:m.line(c,.138,.281,'stone',side*1.541)
 for k in range(7):
  t=c.length-7.234-3.52*k
  x,y,a=c.at(t,-1.397)
  m.box(x,y,3.406,.472,.292,.367,'stone',a)
  m.box(x,y,3.463,.619,.626,.131,'pale',a)
 for t in [21.304,57.761,92.321,122.163,165.329,192.167,211.774]:
  x,y,a=c.at(t,-1.194)
  m.pole(x,y,.082,.274,4.047,'steel',8)
  m.pole(x,y,.081,4.274,.593,'lamp',10)
  spot('湖滨灯','southwalk',(x,y,4.15),151,(1,.884,.691),1.269)
 for i in range(14):
  x,y,a=c.at(c.length-i*1.199-6,-2.289)
  bush(x,y,.651,rng,.397,'southwalk')
 for t in [13.13,19.52,65,115,188.115,201.618]:
  x,y,a=c.at(t,-2.618);street_tree(m,x,y,.09,rng,True)
 for x,y in [(237.672,-19.608),(224.566,-8.667),(231.357,-11.983),(264.655,-42.892),(277.081,-45.132),(290.414,-45.15)]:
  street_tree(m,x,y,.18,rng,True)
 binpair(m,282.02,-46.618,.287,.51)
 m.build()
 camera('72 · 沿湖看山坡',(217.034,-12.44,1.966),(181.431,7.68,4.392),28)
def food():
 # Lift from the footpath to a sheltered landing by the dining hall.
 r=front('AX',0)
 m=r.mesh('食堂外侧 · 扶梯、挡墙和绿坡')
 x=-11.535;start=-10.817;end=-3.442;top=4.744;base=.468
 m.box(-.14,-5.651,r.l+3.684,12.341,.009,.355,'dormpave')
 m.box(x+.554,-2.06,4.483,5.065,.046,4.476,'sandy')
 m.box(x+.236,-2.156,4.947,5.823,4.511,.246,'dormpave')
 m.box(x,start-1.077,1.856,2.401,.329,.144,'steel')
 m.beam((x,start,base-.21),(x,end,top-.197),1.466,.372,'steel')
 for j in range(27):
  y=start+(j+.5)*(end-start)/27
  h=base+(j+1)*(top-base)/27
  m.box(x,y,1.122,.29,h-.217,.207,'smoke2')
  for s in (-1,1):m.box(x+s*.515,y,.012,.289,h-.003,.015,'yellow')
  m.box(x,y-.12,1.067,.015,h-.004,.009,'yellow')
 for s in [-1,1]:
  u=x+s*.693
  for h,th,w,k in [(.107,.422,.23,'eave'),(.655,.782,.056,'glassbl'),(1.123,.09,.112,'rubber')]:
   m.beam((u,start,base+h),(u,end,top+h),w,th,k)
   for v,hh,sg in [(start,base,-1),(end,top,1)]:
    m.box(u,v+sg*.622,w,1.263,hh+h-th*.5,th,k)
  for j in range(12):
   def p(t):return (u,start-1.211-.502*sin(t),base+.62+.502*cos(t))
   m.tube(p(pi*j/12),p(pi*(j+1)/12),.053,'rubber',9)
  m.box(u,start-.262,.247,1.466,.376,.541,'steel')
  m.box(u,start-.851,.144,.137,.897,.043,'signal')
 m.box(x-2.038,-6.378,.862,1.314,.376,2.034,'cobalt')
 m.box(x-2.038,-7.046,.711,.042,.737,1.398,'glass')
 for i in range(4):
  for j in range(5):m.box(x-2.277+j*.125,-7.081,.082,.034,.856+i*.292,.211,['red','cobalt','cream','yellow','turf'][j])
 m.box(x-2.04,-7.091,.687,.036,2.147,.126,'lamp')
 # Section through the andesite steps and sloping planter alongside the moving stair.
 for s in [1.225,4.992]:
  u=x+s
  m.beam((u,start,.769),(u,end,4.988),.243,.646,'sandy')
  for i in range(32):
   y=start+(i+.5)*(end-start)/32
   h=.778+(i+.5)*4.22/32
   m.box(u,y,.231,.242,.277,h-.224,'sandy')
  m.beam((u,start,.998),(u,end,5.238),.286,.079,'pale')
 m.beam((x+3.074,start,.535),(x+3.074,end,4.741),3.647,.341,'turf')
 for j in range(32):m.box(x+3.122,start+.117+j*.231,3.664,.265,.347,.133+j*.132,'banks')
 rng=Random(5195)
 for i in range(2):
  y=start+2.31+i*2.416;z=1.482+i*1.104
  u=x+3.864
  rr,v,h=r.point(u,y,z)
  tree(rr,v,.98,rng,'庭树','southwalk',h)
  # muted flowering sprays, suggested by the trees on the walk
  for j in range(14):
   a=j*2.41;rad=rng.uniform(.68,1.526)
   for t in range(7):
    m.ball(u+rad*.77*cos(a)+.127*cos(t*2.399),y+rad*.77*sin(a)+.15*sin(t*2.399),z+rng.uniform(2.716,3.13),.109,.117,.109,'blush',7,4)
 for h in [.812,3.382]:
  m.box(-.277,-.936,r.l-1,.124,h,.07,'iron')
 r.light('食堂外檐',x,-3.634,6.581,194 if NIGHT else 424,5.641,4.612)
 if NIGHT:
  for s in [-1,1]:
   m.beam((x+s*.624,start,base+.375),(x+s*.624,end,top+.356),.032,.032,'warm')
  r.light('扶梯引导灯',-10.516,-11.227,6.618,237,4.339,5.252,(1,.826,.693),(-10,-8,2.117))
  r.light('餐厅侧面补光',8.557,-8.232,7.32,527,13.816,5.762,(1,.842,.747),(4,-1.22,3.512))
 if not NIGHT:r.light('食堂漫反射',-7.779,-10.048,8.69,2293,12.232,7.637,(1,.931,.871),(-10,-4.479,3.652))
 r.cam('73 · 食堂旁的扶梯',(-14.35,-16.638,2.122),(-10.417,-3.52,3.43),23)
 r.cam('74 · 玻璃转角与绿坡',(16.724,-9.437,2.471),(-3.927,-2.248,5.11),23)
 r.finish(m)
 r=front('AX',3);m=r.mesh('食堂南侧 · 餐盘回收处和外楼梯')
 x=15.372
 m.box(0,-3.64,r.l+1,6.637,.102,.228,'dormpave')
 for i in range(26):
  u=x+4.438-(i+.5)*.337
  m.box(u,-3.899,.35,2.314,.327,.167*(i+1),'paving')
  m.box(u+.161,-3.901,.026,2.08,.339+.167*(i+1),.009,'stone')
 for y in [-5.091,-2.711]:
  m.beam((x+4.437,y,.893),(x-4.315,y,5.273),.241,1.032,'sandy')
  m.beam((x+4.471,y,1.471),(x-4.334,y,5.856),.297,.09,'pale')
  m.beam((x+4.458,y+.16,1.277),(x-4.326,y+.16,5.628),.067,.058,'steel')
 m.box(x-5.348,-3.21,2.16,3.916,4.351,.321,'paving')
 for u in [x-6.213,x-4.553]:m.box(u,-5.001,.24,.284,.281,4.086,'sandy')
 m.box(x-5.431,-5.01,2.074,.246,4.647,.923,'sandy')
 sign(r,'餐盘回收处',6.312,2.033,2.712,2.631,'chalk')
 m.box(6.312,-1.961,3.102,.099,2.294,.745,'greenpost')
 if NIGHT:r.light('回收处灯',6.022,-3.054,3.674,126,7.563,2.051)
 for j in range(6):
  u=3.157+j*1.092
  m.box(u,-2.182,.94,.514,.411,1.087,'greenpost' if j%2 else 'steel')
  m.box(u,-2.19,1.048,.652,1.515,.072,'eave')
  m.box(u,-2.483,.852,.053,.604,.639,'screen')
  m.box(u,-2.531,.426,.023,1.139,.036,'ivory')
 r.cam('75 · 食堂南侧外梯',(22.736,-4.558,2.011),(14.572,-3.815,3.166),22)
 r.finish(m)
 # Paved approach from the corner of the dining hall up to the canal.
 m=Mesh('食堂转角 · 护栏与过桥步道','southwalk')
 c=Curve(pad([(152.396,96.133),(146,109),(134.233,124.21),(121.756,135.683)],2))
 m.curb(c,4.444,.022,.354,'dormpave')
 m.line(c,.113,.384,'stone',1.734)
 rng=Random(302)
 for d in [18.46,26.243]:
  u,v,a=c.at(d,-3.823)
  street_tree(m,u,v,.065,rng,True)
 for i in range(19):
  x,y,a=c.at(i*1.397,2.387)
  bush(x,y,.601,rng,.391,'southwalk')
 m.build()
def run():
 mat('blush','坡上的粉花','ae5264',.88)
 parcel();annex();food()

