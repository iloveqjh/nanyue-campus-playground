"""Field study in metres. Colour, joint types, tiering and adjacency from IMG_6868/70/71.
Court counts, distances, directions and unobserved portions are a best fit to the guide map.
"""
from kit import *
from life import *
PINK=-3.04
BLUE=-1.46
TENNIS=-3.04
def materials():
 for k,n,c,r,mt in [('aub','球场茄紫','551358',.33,.22),('foam','柱脚软包','74358e',.43,.0),('egg','紫色运动墙','6944a2',.78,0),('chalk','场线白','f4f7ed',.75,0),('basket','篮球架','181624',.32,.44),('apron','橘色支座','f2742e',.5,.03),('steelW','白色钢架','e1e1dc',.42,.29),('shadeW','银白檩条','adb4b4',.36,.51),('lemon','柠黄色座椅','ffcd30',.44,.075),('inknet','球网','20232a',.88,0),('greenpost','网柱','176957',.37,.26),('sea','蓝色练习墙','113967',.74,0),('silt','溪岸碎土','ba9c78',.95,0),('screen','绿色围布','289b7b',.72,0),('foamred','红色阶梯','c54650',.74,0)]:
  mat(k,n,c,r,mt)
 for k,n,c,d in [('teal','网球区','33748b','4587a3'),('tennis','网球场','35435b','465970'),('slate','蓝场','354776','485a86'),('lilac','紫场','504884','665897'),('sky','蓝色缓冲','428aa5','6cabbc'),('pink','粉色缓冲','da8499','e79ba9')]:
  grain(mat(k,n,c,.83),c,d,3.89,.018,.28)
 roof=mat('mem','白色透光膜','e9e4d5',.78,.025,.067,.165)
 # Two-sided translucent membrane admits diffuse sun into the play area.
 g=roof.node_tree;N=g.nodes;L=g.links.new
 a=N.new('ShaderNodeBsdfTranslucent');a.inputs[0].default_value=rgb('fff2d3');a.location=(60,-552)
 mix=N.new('ShaderNodeMixShader');mix.inputs[0].default_value=.42;mix.location=(440,190)
 out=next(n for n in N if n.type=='OUTPUT_MATERIAL');out.location=(700,130)
 L(bs(roof).outputs[0],mix.inputs[1]);L(a.outputs[0],mix.inputs[2]);L(mix.outputs[0],out.inputs['Surface'])
 glass=mat('backglass','透明篮板','abc9ce',.28,.14)
 g=glass.node_tree;N=g.nodes;L=g.links.new
 a=N.new('ShaderNodeBsdfTransparent');mix=N.new('ShaderNodeMixShader');mix.inputs[0].default_value=.79
 L(bs(glass).outputs[0],mix.inputs[1]);L(a.outputs[0],mix.inputs[2]);L(mix.outputs[0],next(n for n in N if n.type=='OUTPUT_MATERIAL').inputs[0])
def net_template():
 # Mesh strips in two 45-degree families. In edit mode the posts remain visible.
 for key,step,h in [('菱形围网',.129,3.6),('拱形围网',.135,1.92)]:
  def build(low):
   m=Mesh(key)
   w=3
   pitch=.457 if low else step
   for s in [-1,1]:
    for i in range(-int(w/pitch)-1,int(h/pitch)+1):
     c=i*pitch;u=max(0,-c);v=min(w,h-c)
     if v-u<.01:continue
     def p(x,z):return (x if s==1 else w-x,0,c+x+z)
     t=.0047 if low else .00272
     m.add([p(u,-t),p(v,-t),p(v,t),p(u,t)],[(0,1,2,3)],'aub')
   return m.build(True)
  POOL.prototype(key,build(False),build(True))
def fence(m,x,y,dx,dy,z,h=3.6,arch=False,wire=True):
 l=hypot(dx,dy);a=atan2(dy,dx);n=max(1,round(l/3.16));w=l/n
 def p(t):return pt(x,y,a,t,0)
 for j in range(n+1):
  m.pole(*p(j*w),.042,z,h,'aub',9)
  m.pole(*p(j*w),.06,z+h-.055,.069,'aub',9)
  m.box(*p(j*w),.152,.135,z,.078,'aub',a)
  if j==n:continue
  if wire:POOL.put('sportshed','拱形围网' if arch else '菱形围网',*p(j*w),z,a,(w/3,1,h/(1.92 if arch else 3.6)))
  for t in (.071,h-.028):
   m.tube((*p(j*w),z+t),(*p((j+1)*w),z+t),.029,'aub',7)
  if arch:
   def q(k):return (*p((j+.5+.49*cos(k))*w),z+h*(.392+.59*sin(k)))
   for k in range(14):m.tube(q(k*pi/14),q((k+1)*pi/14),.026,'aub',6)
def gate(m,x,y,a,z,l=1.93,h=3.6):
 # Hinged leaf swung open away from the walking route.
 fence(m,x,y,l*cos(a),l*sin(a),z,h)
 u,v=pt(x,y,a,l-.055,0)
 m.box(u,v,.146,.093,z+.881,.273,'eave',a)
 m.tube((*pt(u,v,a,.0,-.093),z+1.061),(*pt(u,v,a,-.172,-.093),z+1.061),.023,'pale')
 for e in [.31,h-.47]:m.pole(x,y,.069,z+e,.194,'iron',8)
def structure():
 # A symmetrical barrel roof, open-web bow trusses and longitudinal arched ties.
 # Each 19 m bay repeats in the long direction. The membrane has shallow transverse sag.
 def bay(low,W,L):
  m=Mesh('膜棚单元')
  R=8 if low else 24;N=3 if low else 10
  def z(u,j):return 8.12+2.12*(1-(u*2/W)**2)+.32*sin(pi*j)
  for k in range(N):
   j=k/N;v=(j-0.5)*L
   for i in range(R):
    x=W*(i/R-.5)
    m.add([(xx,(f-.5)*L,z(xx,f)) for xx,f in ((x,j),(x+W/R,j),(x+W/R,j+1/N),(x,j+1/N))],[(0,1,2,3)],'mem')
  for side in [-.5,.5]:
   v=side*L
   for i in range(R):
    x=W*(i/R-.5);u=x+W/R
    for f in [-.077,-.684]:
     m.tube((x,v,z(x,0)+f),(u,v,z(u,0)+f),.057,'shadeW',7)
    if not low:
     m.tube((x,v,z(x,0)-.67),(x,v,z(x,0)-.084),.022,'shadeW',5)
     m.tube((x,v,z(x,0)-(.67 if i%2 else .084)),(u,v,z(u,0)-(.084 if i%2 else .67)),.024,'shadeW',5)
  if not low:
   for i in range(11):
    x=(i/10-.5)*W
    for j in range(N):
     m.tube((x,L*(j/N-.5),z(x,j/N)-.038),(x,L*((j+1)/N-.5),z(x,(j+1)/N)-.038),.066 if i%5==0 else .017,'shadeW',7)
   for x in (-W*.5,W*.5):
    for t in (-.867,-.071):m.tube((x,-.5*L,8.12+t),(x,.5*L,8.12+t),.047,'steelW')
    for j in range(8):
     m.tube((x,L*(j/8-.5),8.12-(.86 if j%2 else .091)),(x,L*((j+1)/8-.5),8.12-(.091 if j%2 else .86)),.026,'steelW',5)
  return m.build(True)
 for L in [6,6.25]:
  POOL.prototype('拱棚单元'+str(L),bay(False,19,L),bay(True,19,L))
 m=Mesh('柱座、护垫与照明','sportshed')
 # clamping bands, U-braces and pairs of tilted lamps
 for x,y,z,n,rows,L in [(178,211,PINK,3,6,6),(178,247,BLUE,3,12,6),(235,237,TENNIS,2,12,6.25)]:
  for i in range(n):
   for j in range(rows):
    POOL.put('sportshed','拱棚单元'+str(L),x+(i+.5)*19,y+L*(j+.5),z)
  for i in range(n+1):
   for j in range(0,rows+1,2):
    u,v=x+i*19,y+j*L
    if y==211 and j==rows:continue
    if x==235 and not i:u+=.33
    if x==178 and i==3:u-=.205
    m.pole(u,v,.131,z,8.221,'steelW',12)
    m.pole(u,v,.191,z+.02,1.674,'foam',14)
    m.pole(u,v,.286,z,.144,'foam' if y==211 else 'teal',14,.171)
    m.box(u-.192,v,.022,.043,z+.109,1.511,'aub')
    for t in [1.64,5.812,7.205,7.673]:m.pole(u,v,.152,z+t,.071,'steelW',12)
    for s in [-1,1]:
     if i==0 and s==-1 or i==n and s==1:continue
     m.tube((u,v,z+5.981),(u+s*1.51,v,z+7.896),.054,'steelW',9)
     m.tube((u,v,z+6.573),(u+s*.844,v,z+6.288),.033,'iron',6)
     m.beam((u+s*.666,v,z+6.39),(u+s*1.149,v,z+6.152),.301,.107,'rubber')
     m.beam((u+s*.711,v,z+6.309),(u+s*1.135,v,z+6.094),.262,.039,'blueled')
    if i<n and j<rows and j%4==0:
     spot('球场 · 膜棚照明','sportshed',(u+9.5,v+L*1.81,z+7.87),891,(.84,.911,1),8.36,'AREA')
  if not NIGHT:
   for ii in range(n):
    for jj in range(int(rows/6)):
     light=bpy.data.lights.new('棚顶漫射天光','AREA');light.energy=1772;light.color=(1,.925,.82);light.shape='RECTANGLE';light.size=15;light.size_y=27
     o=bpy.data.objects.new('棚顶漫射天光',light);o.location=(x+9.5+19*ii,y+L*(3+6*jj),z+7.198);COL['sportshed'].objects.link(o)
  for s in [0,n]:
   u=x+s*19
   m.box(u,y+rows*L/2,.28,rows*L,7.91+z,.194,'ice')
   for j in [0,rows]:
    v=y+j*L
    m.pole(u+.269,v,.062,z+.112,7.91,'pale',8)
    for h in (1,3,5,7):m.box(u+.18,v,.301,.143,z+h,.049,'eave')
 m.build()

def bleacher():
 def bench(low):
  m=Mesh('网球长椅')
  # Ovoid handrails and inset feet.
  for x in [-.805,.805]:
   for y in [-.233,.234]:
    m.pole(x,y,.026,.008,.512,'ice',10)
    m.pole(x,y,.031,.0,.058,'rubber',9)
   pts=[(x,-.233,.49)]+[(x,-.116-.117*cos(j*pi/16),.504+.117*sin(j*pi/16)) for j in range(9)]
   pts+=[(x,.116+.117*sin(j*pi/16),.504+.117*cos(j*pi/16)) for j in range(9)]
   for p,q in zip(pts,pts[1:]):m.tube(p,q,.025,'ice',8)
  profile=[(-.25,.351),(-.25,.398),(-.228,.414),(.127,.414),(.157,.421),(.187,.445),(.201,.482),(.277,.848),(.291,.865),(.341,.871),(.342,.856),(.316,.844),(.22,.421),(.187,.393),(.13,.389),(-.221,.389),(-.222,.351)]
  if low:m.box(0,0,1.582,.494,.379,.05,'lemon');m.box(0,.224,1.582,.044,.412,.403,'lemon')
  else:
   for a,b in zip(profile,profile[1:]+profile[:1]):
    (u,v),(p,q)=a,b
    holes=a in [profile[2],profile[6]]
    def at(x,t):return x,u+(p-u)*t,v+(q-v)*t
    spans=[(-.79,.79,0,1)] if not holes else [(-.79,-.751,0,1),(.751,.79,0,1),(-.751,.751,0,.071),(-.751,.751,.929,1)]
    for x,y,b0,b1 in spans:m.add([at(x,b0),at(y,b0),at(y,b1),at(x,b1)],[(0,1,2,3)],'lemon')
    if not holes:continue
    # Dark inner pressings make the perforation legible from the reverse side too.
    m.add([(x,yy+.0023,zz-.0019) for x,yy,zz in [at(-.75,.071),at(.75,.071),at(.75,.93),at(-.75,.93)]],[(0,1,2,3)],'iron')
    for i in range(75):
     for j in range(16):
      x=(i-37)*.020027;t=(j-7.5)*.053625+.5
      pnts=[]
      for scale in [1,.514]:
       for k in range(8):
        th=tau*k/8;R=scale/(max(abs(cos(th)),abs(sin(th))) if scale==1 else 1)
        pnts.append(at(x+.01002*cos(th)*R,t+.02682*sin(th)*R))
      m.add(pnts,[(k,(k+1)%8,8+(k+1)%8,8+k) for k in range(8)],'lemon')
   for d in [.79,-.79]:
    m.add([(d,*p) for p in profile],[tuple(range(len(profile)))],'lemon')
  for x in [-.634,0,.634]:m.box(x,.018,.031,.43,.338,.056,'lemon')
  for y in [-.196,.163]:m.box(0,y,1.628,.029,.318,.036,'lemon')
  return m.build(True)
 POOL.prototype('黄色长椅',bench(False),bench(True))
 m=Mesh('黄色茶几')
 m.box(0,0,.614,.572,.531,.047,'lemon')
 for x in [-.257,.257]:
  for y in [-.224,.224]:
   m.pole(x,y,.021,0,.538,'lemon',8)
   m.pole(x,y,.025,0,.053,'rubber',8)
  m.box(x,0,.023,.45,.243,.025,'lemon')
 m.box(0,0,.515,.033,.233,.033,'lemon')
 POOL.prototype('黄色茶几',m.build(True))
def basket():
 m=Mesh('落地篮球架')
 m.box(0,.0,.203,.223,.031,3.576,'basket')
 m.beam((0,.0,3.518),(0,.501,3.916),.199,.188,'basket')
 m.beam((0,.452,3.871),(0,2.286,3.639),.194,.184,'basket')
 m.beam((0,.398,3.838),(0,2.213,3.188),.075,.066,'basket')
 m.add([(x*w,y*w,z) for z,w in [(.001,.281),(.811,.161)] for x,y in [(-1,-1),(1,-1),(1,1),(-1,1)]],[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,4+(i+1)%4,i+4) for i in range(4)],'apron')
 for a in [0,pi*.5,pi,pi*1.5]:
  for u in [-.096,0,.096]:
   m.beam((*pt(0,0,a,u,.281),.041),(*pt(0,0,a,u,.196),.618),.036,.011,'chalk')
 for s in [-1,1]:
  m.beam((s*.12,0,3.451),(s*.648,2.201,3.51),.031,.032,'iron')
  m.box(.897*s,2.265,.046,.083,2.906,1.108,'chalk')
  m.box(s*.282,2.308,.036,.031,3.01,.473,'chalk')
  for z in [3.014,3.464]:m.box(.141*s,2.313,.298,.029,z,.031,'chalk')
 for z in [2.929,4.012]:m.box(0,2.274,1.821,.092,z,.041,'chalk')
 m.box(0,2.256,1.779,.03,2.94,1.082,'backglass')
 m.box(0,2.363,.188,.225,2.998,.059,'red')
 m.ring(0,2.669,.231,.035,3.058,'red',32)
 for i in range(12):
  a=tau*i/12
  for s in [-1,1]:m.tube((.229*cos(a),2.669+.229*sin(a),3.052),(.144*cos(a+s*.593),2.669+.144*sin(a+s*.593),2.673),.004,'chalk',4)
 POOL.prototype('球架',m.build(True))
def basketball(m,x,y,z,lower):
 lane='pink' if lower else 'sky'
 m.pane(x,y,18.962,35.946,z+.001,lane)
 m.pane(x,y,15,28,z+.007,'lilac' if lower else 'slate')
 m.pane(x,y,15,.068,z+.014,'chalk')
 m.pole(x,y,1.827,z+.007,.005,lane,48);m.ring(x,y,1.806,.07,z+.017,'chalk',48)
 for s in [-1,1]:
  m.pane(x+7.5*s,y,.078,28,z+.02,'chalk');m.pane(x,y+14*s,15.07,.078,z+.02,'chalk')
  m.pane(x,y+s*11.13,4.93,5.64,z+.012,lane)
  m.ring(x,y+8.21*s,1.8,.067,z+.018,'chalk',40)
  m.ring(x,y+12.43*s,6.73,.067,z+.018,'chalk',68,-s*pi/2-pi*.475,-s*pi/2+pi*.475)
  m.ring(x,y+12.43*s,1.22,.071,z+.017,'chalk',32,-s*pi/2-pi*.5,-s*pi/2+pi*.5)
  m.pane(x,y+8.21*s,4.99,.074,z+.017,'chalk')
  for k in [-1,1]:
   m.pane(x+2.45*k,y+11.11*s,.07,5.8,z+.017,'chalk')
   m.pane(x+6.706*k,y+13.467*s,.071,1.166,z+.019,'chalk')
   for t in [10,10.94,12.08]:m.pane(x+2.58*k,y+t*s,.24,.061,z+.019,'chalk')
  POOL.put('sportshed','球架',x,y+15.094*s,z+.011,pi if s>0 else 0)
  for j in range(24):m.pane(x+(j-11.5)*.786,y+s*16.337,.247,.046,z+.012,'coal')
def tennis(m,x,y,z):
 m.pane(x,y,10.972,23.774,z+.017,'tennis')
 m.pane(x,y,.057,12.815,z+.025,'chalk')
 for s in (-1,1):
  for dx in (5.486,4.116):m.pane(x+dx*s,y,.058,23.791,z+.023,'chalk')
  for dy,w in [(11.886,11.051),(6.4,8.23)]:m.pane(x,y+dy*s,w,.062,z+.024,'chalk')
  m.pane(x,y+11.787*s,.052,.194,z+.024,'chalk')
  m.pole(x+6.401*s,y,.056,z,1.141,'greenpost',12)
  m.pole(x+6.401*s,y,.079,z+.037,.131,'greenpost',12)
  def top(k):return z+.941+.14*(k/100)**1.3
  for j in range(100):
   x0=x+j*s*.064;x1=x0+s*.064
   m.box(x0,y,.007,.006,z+.057,top(j)-z-.061,'inknet')
   m.beam((x0,y,top(j)),(x1,y,top(j+1)),.023,.047,'chalk')
  for j in range(17):
   for k in range(3):
    h=.052+j*.051
    m.beam((x+k*s*2.133,y,z+h+(top(k*33.33)-z-.932)*j/17),(x+(k+1)*s*2.133,y,z+h+(top((k+1)*33.333)-z-.932)*j/17),.007,.008,'inknet')
  for t in np.arange(0,18,.69):m.pane(x+s*8.579,y+t,.061,.246,z+.027,'coal')
 for j in range(2):
  for d in (-1,1):
   xx=x+(9.012 if x<254 else -9.012);yy=y+(-4.031 if j==0 else 4.121)
   ang=-pi/2 if x<254 else pi/2
   POOL.put('sportshed','黄色长椅',xx,yy+d*1.218,z+.008,ang)
  POOL.put('sportshed','黄色茶几',xx,yy,z+.008,ang)
def run():
 layer('sportshed','风雨球场 · 走拍 08:32–13:48','sport','实拍的拱形白膜、紫色围网、两色篮球场、网球场和网椅。场地数量和间距为估算。')
 materials();net_template();bleacher();basket();structure()
 m=Mesh('场地 · 两级篮球场与球线','sportshed')
 for j,z in enumerate([PINK,BLUE,BLUE]):
  y=229+36*j
  m.box(206.5,y,57,36,z-.388,.388,'pink' if not j else 'sky')
  for i in range(3):basketball(m,187.5+i*19,y,z,not j)
 m.box(206.5,246.89,57,.214,PINK,BLUE-PINK,'egg')
 for j in [1,2]:
  for i in range(59):m.pane(178.94+.941*i,211+j*36+.068,.52,.076,BLUE+.015,'chalk')
 for j in range(3):m.box(206.5,317.046+j*.706,57.09,.732,BLUE,.394*(j+1),'foamred')
 for j in range(4):m.box(234.65-j*.53,283,.542,71.97,BLUE,.273*(4-j),'egg')
 m.build()
 m=Mesh('网球场 · 练习墙与四片网球场地示意','sportshed')
 m.box(254,274.5,38.01,75.012,TENNIS-.52,.52,'teal')
 for i in range(2):
  for j in range(2):
   tennis(m,244.5+i*19,255.75+j*37.5,TENNIS)
 m.box(235.086,279,.159,65.981,TENNIS-.191,3.438,'sea')
 m.box(235.171,279,.021,65.981,TENNIS+1.108,.046,'chalk')
 m.box(235.098,279,.184,65.981,TENNIS+3.201,.073,'greenpost')
 m.box(235.181,279,.016,65.981,TENNIS+.054,.255,'teal')
 for i in [0,1]:
  word=letters('sportshed','USG 南粤学院',(246.6+i*19,240.652,TENNIS+.017),5.45,'chalk',0,.003)
  word.rotation_euler=(0,0,0)
 m.build()
 m=Mesh('紫色菱形围网 · 三个敞开入口','sportshed')
 for p in [(178,211,57,0,PINK),(235,211,0,35.954,PINK),(178,211,0,9,PINK),(178,223.5,0,23.5,PINK),(178,247,57,0,BLUE),(178,247,0,1.91,BLUE),(178,252,0,67,BLUE),(178,319,57,0,BLUE),(235,247,0,65,BLUE),(235,312,0,7,BLUE),(235,237,1.82,0,TENNIS),(239.52,237,33.48,0,TENNIS),(273,237,0,75,TENNIS),(235,312,38,0,TENNIS),(235,274.5,17.36,0,TENNIS),(255.64,274.5,17.36,0,TENNIS)]:
  fence(m,*p)
 gate(m,178,220,-.037,PINK,2.42)
 gate(m,178,248.91,.193,BLUE,2.54)
 gate(m,236.82,237,1.66,TENNIS,2.1)
 # Sight boards along the construction side.
 for i in range(29):
  x=179.125+i*3.21
  m.box(x,325.7,3.189,.043,-1.8,4.22,'screen')
  m.pole(x-1.587,325.7,.056,-1.8,4.28,'eave')
 m.build()
 camera('51 · 网球场黄椅',(257.399,249.722,TENNIS+1.394),(251.16,254.422,TENNIS+1.166),21)
 camera('52 · 蓝场与膜棚',(181.138,250.675,BLUE+1.71),(208.618,262.381,BLUE+3.658),18)
 camera('53 · 粉紫色篮球场',(180.605,212.572,PINK+1.711),(202.389,224.253,PINK+4.606),20)
 camera('54 · 网球场入口',(238.513,238.323,TENNIS+1.66),(245.561,256.783,TENNIS+3.121),19)

