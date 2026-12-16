"""A-area: reconstruct observed elevations, lanes and stairways within the earlier footprints.
The height of a gallery was inherited from the previous Blender model.
"""
from kit import *
from life import *
from lobby import CORE
from rooms import Room
from library import cut_groups
from plaza import cycles
def materials():
 for k,n,c,r,*vals in [('bricklite','浅色饰砖','c38070',.78),('blade','遮阳格片','974735',.58),('leafsign','绿色灯箱','21ae54',.28,0,.95,.33),('blueplate','服务牌','283663',.36,.19,.39,.09),('shopred','店招红','ac1736',.43,.19,.34,.06),('dletter','灯箱字','fff7e5',.42,.05,1.687,.273),('hydrant','红色烤漆','ce252e',.357,.16),('gleam','透蓝灰','355366',.14,.43),('dormlight','公寓走道灯','ffdfb3',.32,.0,2.81,.271),('cementblock','花岗石块','848781',.815),('glassbl','玻璃栏板','699ca0',.124,.281)]:
  mat(k,n,c,r,*vals)
 for k,c in [('dormbrick','94513f'),('dormcream','e5d9bf'),('graywall','d7d5cb'),('dg','385065')]:
  src=next(o for o in SC.objects if o.type=='MESH' and '宿舍 · NY_'+c in o.name)
  MAT[k]=src.data.materials[0]
 # Spaced paving slabs: oriented by the surface's tangent and world coordinates.
 for k,n,w,h,gap,colors in [('dormpave','浅灰铺装',.685,.361,.006,['d3d6d4','f0eee9','93968e']),('cob','通道深灰石',.25,.154,.007,['777979','aeaea5','535355']),('sidebrick','红色混拼饰砖',.239,.089,.004,['96382f','c5735b','ae7765']),('sandy','食堂米色面砖',.214,.073,.004,['b48566','e7c4a6','c7a78b'])]:
  a=mat(k,n,colors[1],.79);b=bs(a);m=a.node_tree;L=m.links.new
  geo=m.nodes.new('ShaderNodeNewGeometry');geo.location=(-1480,95)
  brick=m.nodes.new('ShaderNodeTexBrick');brick.location=(-615,155)
  if k in ('sidebrick','sandy'):
   cross=m.nodes.new('ShaderNodeVectorMath');cross.operation='CROSS_PRODUCT';cross.inputs[1].default_value=(0,0,1)
   L(geo.outputs['True Normal'],cross.inputs[0]);cross.location=(-1285,-95)
   dot=m.nodes.new('ShaderNodeVectorMath');dot.operation='DOT_PRODUCT';dot.location=(-1085,67)
   L(geo.outputs['Position'],dot.inputs[0]);L(cross.outputs[0],dot.inputs[1])
   sep=m.nodes.new('ShaderNodeSeparateXYZ');L(geo.outputs['Position'],sep.inputs[0]);sep.location=(-1174,-261)
   comb=m.nodes.new('ShaderNodeCombineXYZ');L(dot.outputs[1],comb.inputs[0]);L(sep.outputs[2],comb.inputs[1]);comb.location=(-842,-63)
   L(comb.outputs[0],brick.inputs['Vector'])
  else:L(geo.outputs['Position'],brick.inputs['Vector'])
  for i,c in enumerate(colors):brick.inputs[1+i].default_value=rgb(c)
  for name,val in [('Scale',1.),('Brick Width',w),('Row Height',h),('Mortar Size',gap),('Mortar Smooth',.34)]:brick.inputs[name].default_value=val
  brick.offset=.5 if k!='dormpave' else 0
  L(brick.outputs['Color'],b.inputs['Base Color'])
  bump=m.nodes.new('ShaderNodeBump');bump.location=(-251,-159);bump.invert=True;bump.inputs['Strength'].default_value=.42;bump.inputs['Distance'].default_value=.012
  L(brick.outputs['Fac'],bump.inputs['Height']);L(bump.outputs[0],b.inputs['Normal'])
def front(k,i):
 p=CORE['buildings'][k]['points']
 a,b=p[(i+1)%len(p)],p[i]
 r=Room('southwalk',.5*(a[0]+b[0]),.5*(a[1]+b[1]),atan2(b[1]-a[1],b[0]-a[0]),0)
 r.l=dist(a,b);r.k=k
 return r
def sign(r,word,x,d,z,w,key='dletter',h=.026):
 return letters('southwalk',word,r.point(x,-d,z),w,key,r.a,h,1.067)
def board(m,r,u,d,z,w,h,text,face='blueplate',glow='dletter',width=None):
 m.box(u,-d,w,.205,z,h,face)
 for s in [-1,1]:m.box(u,-d-.098,w-.022,.031,z+h*(.5+.476*s),.031,'steelW')
 sign(r,text,u,d+.128,z+h*.49,min(w*.906,len(text)*h*.654) if width is None else width,glow)
def glazing(m,u,d,z,w,h,n,glass='dg',key='iron',handle=False):
 m.box(u,-d,w,.118,z,h,glass)
 for i in range(n+1):
  m.box(u+(i/n-.5)*w,-d-.087,.068,.094,z,h,key)
 for hh in (z+.053,z+h*.769,z+h-.047):
  m.box(u,-d-.089,w,.086,hh,.076,key)
 if handle:
  for s in [-1,1]:
   m.box(u+s*.119,-d-.194,.041,.047,z+.749,.812,'chrome')
   for h0 in [.819,1.489]:m.box(u+s*.119,-d-.158,.037,.083,z+h0,.043,'chrome')
def sidewalk(m,w,d=4.559):
 m.box(0,-d*.5,w+.383,d,.082,.267,'dormpave')
 for j in range(2):
  m.box(0,-(1.662-j*.415)*.5,w+.347,1.918-.78*j,.339,.132*(j+1),'paving')
 for dx in [-.061,.061]:m.box(0,-d+.364+dx,w+.308,.047,.35,.014,'steel')
 for x in np.arange(-w*.5,w*.5,.363):m.box(x,-d+.36,.017,.196,.361,.008,'eave')
def entrance(m,r,c,w,tall=True):
 top=7.697 if tall else 4.616
 for s in [-1,1]:
  m.box(c+s*w*.5,-1.175,.553,2.735,.314,top-.309,'sidebrick')
 m.box(c,-2.342,w,.457,top-.414,.462,'sidebrick')
 if tall:
  for i in range(11):m.box(c+w*(i-5)/11,-1.12,.221,2.434,top-.272,.198,'ice')
  for i in range(28):m.box(c+w*(i-13.5)/28,-1.76,.029,.039,4.749,.88,'iron')
  m.box(c,-1.71,w,.071,5.602,.063,'iron')
 m.box(c,-2.31,w,.501,3.639,.979,'sidebrick')
 m.box(c,-2.41,w+.142,.555,3.657,.086,'stone2')
 sign(r,'学生公寓A区'+r.k[1]+'栋',c,2.603,4.101,w*.721)
 for j in range(2):
  m.box(c,-1.412+j*.179,w-.1,3.231-j*.705,.338,.139*(1+j),'dormpave')
 for j in range(6):m.box(c,-.49,w-.419,.165,3.086+.096*j,.051,'iron')
 glazing(m,c,.31,.621,w-.46,2.694,6,'gleam','iron',True)
 for x in [c-w*.27,c+w*.27]:m.box(x,-1.544,.939,.156,3.578,.058,'soffit')
 spot(r.k+'入口','southwalk',r.point(c,-1.592,3.218),125,(1,.842,.68),2.819,'AREA')
def shop(m,r,c,w,k):
 # No personal notices or phone numbers appear on the recreated storefronts.
 word,face,txt={'water':('一品怡校园水站','pale','blueplate'),'milk':('益禾堂','leafsign','dletter'),'cut':('理 发','wood','dletter'),'food':('校园餐饮','shopred','dletter')}[k]
 edge=2.815 if r.k!='A5' else 2.943
 board(m,r,c,edge,3.404,w,.885,word,face,txt)
 m.box(c,-(edge+.31)*.5,w,edge-.3,4.209,.118,'iron')
 m.box(c,-(edge+.31)*.5,w,edge-.3,3.346,.076,face)
 glazing(m,c,.699,.624,w-.484,2.855,6,'gl2','iron',True)
 for s in [-1,1]:
  m.box(c+s*(w-.182)*.5,-.647,.286,1.557,.4,4.121,'sidebrick')
 m.box(c,-.672,w,1.398,3.293,.175,'iron')
 for i in range(4):
  m.pole(c+(i-1.5)*w*.217,-1.071,.091,3.237,.066,'soffit',12)
  m.box(c+(i-1.5)*w*.248,-.813,w*.191,.028,.716,.276,face)
 if k=='water':
  for j in range(4):
   x=c+w*.243+j*.354
   m.pole(x,-1.313,.156,.61,.417,'cobalt',12,.147)
   m.pole(x,-1.313,.146,1.021,.084,'gl2',10,.066)
   m.pole(x,-1.313,.064,1.098,.081,'blueled',10)
 if k=='milk':
  for j in [-1,1]:
   xx=c+j*2.316
   m.pole(xx,-2.114,.342,1.072,.059,'steel',16)
   m.pole(xx,-2.114,.042,.352,.721,'iron',10)
   m.pole(xx,-2.114,.231,.348,.044,'iron',13)
   for s in [-1,1]:
    x0=xx+s*.629
    for h in [-1,1]:
     for d in [-1,1]:m.pole(x0+.16*h,-2.14+d*.152,.022,.352,.461,'iron',7)
    m.box(x0,-2.14,.41,.441,.786,.035,'wood')
    m.box(x0+.203*s,-2.14,.04,.432,.824,.348,'iron')
  m.box(c,-1.51,.61,.06,.612,1.073,'pale',.21)
  m.box(c,-1.581,.557,.035,.743,.862,'leafsign',.21)
 if k=='cut':
  for j in range(24):m.pole(c+w*.431,-1.504,.129,1.315+j*.063,.064,['blueled','ice','redled'][j%3],10)
 spot(word+' · 招牌','southwalk',r.point(c,-1.743,3.17),97,(.78,.976,.869),2.318,'AREA')
def facade(k,i,c,kind=None):
 r=front(k,i);w=r.l-.355
 rng=Random(int(k[1])+615)
 r.trim(k+' '+k+' 宿舍 · NY_', [(-w*.5,w*.5,-5.893,.45,.116,21.813)])
 m=r.mesh(k+' · 沿街外廊和底商')
 sidewalk(m,w,4.356 if k!='A3' else 4.736)
 # Lifted corridor facades with alternating short and long cut-outs.
 n=round(w/4.777);step=w/n
 m.box(0,.401,w,.283,.153,21.655,'graywall')
 m.box(0,-.969,w,2.547,21.606,.484,'graywall')
 m.box(0,-.986,w,2.464,4.011,.647,'sidebrick')
 for j in range(n):
  u=(j+.5)*step-w/2
  glazing(m,u,.045,.612,step-.063,3.294,4,'dg','iron')
  m.box(u-step/2,-.36,.303,.958,.519,3.788,'sidebrick')
  for h in range(6):m.box(u,-.211,step-.115,.091,3.252+h*.101,.058,'iron')
 for j in range(n+1):
  u=step*j-w*.5
  m.box(u,-.957,.531 if 0<j<n else .646,2.595,4.066,17.714,'sidebrick' if 0<j<n else 'graywall')
 for i in range(5):
  z=4.323+3.447*i
  m.box(0,-.894,w,2.354,z,.256,'paving')
  m.box(0,-2.146,w,.294,z-.153,.523,'sidebrick')
  m.box(0,-1.527,w,.133,z+3.089,.141,'eave')
  for j in range(n):
   u=(j+.5)*step-w/2
   m.box(u-step*.132,.213,.996,.117,z+.252,2.446,'steel')
   m.box(u+step*.187,.218,.972,.139,z+1.131,.993,'clear' if (i+j)%5 else 'nightglass')
   m.box(u,-.283,2.561,.132,z+3.304,.052,'dormlight')
   if abs(u-c)<3.688 and i==0 and k!='A3':continue
   tone='graywall' if (i+j)%3 else 'sandy'
   m.box(u,-2.036,step-.089,.192,z+.224,.981,tone)
   m.box(u,-2.035,step-.091,.269,z+1.186,.092,'stone2')
   m.box(u,-2.067,step-.15,.059,z+1.328,.051,'iron')
   for s in [-1,1]:m.box(u+step*.368*s,-2.078,.043,.068,z+1.188,.174,'iron')
   if (j+i)%3==0:
    m.box(u+(-1 if j%2 else 1)*step*.361,-2.103,step*.313,.311,z+.012,3.184,'sidebrick')
  if not i%2:
   for t in [-.3,.3]:
    spot('外廊灯','southwalk',r.point(t*w,-1.228,z+2.82),102,(1,.836,.681),5.3,'AREA')
 if k in ('A2','A3'):
  if k=='A3':
   m.box(c,-1.256,10.397,2.364,3.682,.947,'sidebrick')
   sign(r,'学生公寓A区3栋',c,2.461,4.107,5.148)
   glazing(m,c,.271,.612,6.473,2.672,6,'gleam','iron',True)
  else:entrance(m,r,c,8.27,True)
 if kind:
  p,w0,key=kind;shop(m,r,p,w0,key)
 if not NIGHT:
  for u in [-.253*w,.253*w]:r.light('外廊漫射光',u,-8.69,9.235,2045,17.2,12.9,(1,.961,.902),(u,-.617,3.14))
 else:
  for u in [-.28*w,.28*w]:r.light('外廊反光',u,-1.2,3.54,136,9.6,2.8,(1,.882,.692))
 r.finish(m)
 return r

def laundry():
 for j in range(6):
  m=Mesh('晾晒 '+str(j))
  k=['tone4','ivory','body3','body1','tone5','body6'][j]
  m.tube((0,0,.026),(0,0,-.122),.007,'steel',5)
  for s in [-1,1]:m.tube((.21*s,0,-.207),(0,0,-.119),.007,'eave',5)
  if j<4:
   p=[(-.112,-.14),(-.222,-.171),(-.385,-.324),(-.267,-.424),(-.171,-.368),(-.192,-.811),(.195,-.811),(.178,-.382),(.241,-.431),(.373,-.331),(.222,-.181),(.109,-.154),(0,-.212)]
  else:p=[(-.194,-.181),(-.189,-.879),(-.054,-.879),(0,-.519),(.058,-.861),(.164,-.864),(.186,-.181)]
  m.cross(p,.0,.068,k)
  POOL.prototype('衣物'+str(j),m.build(True))
def balconies(k,i,live=False):
 r=front(k,i);width=r.l-.227;R=Random(int(k[1])*124+i)
 # Carve the projecting surface furniture, keeping the back wall and the existing window to the model dorm intact.
 old=k=='A5'
 prefix=k+' '+k+' 宿舍 · NY_'
 r.trim(prefix,[(-width*.5,width*.5,-2.709,.173,.188,21.694)])
 m=r.mesh(k+' · 内院阳台、竖格与百叶 '+str(i))
 n=max(3,round(width/4.231));step=width/n
 m.box(0,-.923,width+.03,2.442,21.373,.534,'graywall')
 for j in range(n+1):
  u=step*j-width/2
  k0='sidebrick' if j%4 else 'graywall'
  m.box(u,-.96,.352,2.306,4.113,17.479,k0)
  if not j%2:
   m.box(u,-.41,.412,1.613,.26,3.872,'sidebrick')
  if j not in [0,n] and not j%3:
   for a in range(5):
    for h in range(13):m.box(u,-2.117,.711,.083,4.661+a*3.429+h*.206,.087,'blade')
  if j%5==1:m.pole(u+.226,-1.68,.042,.417,20.95,'ice',7)
 for z in [.416,4.113,7.56,10.994,14.428,17.862]:
  m.box(0,-.912,width+.316,2.345,z,.249,'paving')
  m.box(0,-2.031,width+.36,.207,z-.233,.624,'sidebrick' if z<=4.113 or k=='A7' else 'bricklite')
 for j in range(n):
  u=(j+.5)*step-width*.5
  glazing(m,u,.067,.646,step-.084,3.313,3,'dg')
  for f in range(5):
   z=4.113+3.435*f
   if not (old and i==5 and f==2 and abs(u-(r.l*.5-10.657))<3.42):
    m.box(u,.211,step,.153,z+.094,3.462,'graywall')
    glazing(m,u-.076,.008,z+.28,step*.774,2.556,3,'nightglass' if R.random()<.216 else 'dg')
    m.box(u+.874,-.155,.373,.111,z+1.601,.313,'cream')
   m.box(u,-1.982,step-.096,.065,z+1.297,.083,'iron')
   m.box(u,-1.997,step-.158,.06,z+.446,.052,'iron')
   for p in range(17):m.box(u+step*.0535*(p-8),-1.984,.028,.038,z+.449,.831,'iron')
   m.box(u,-1.274,step-.19,.052,z+2.852,.052,'steel')
   for s in [-1,1]:m.pole(u+s*step*.35,-1.271,.014,z+2.893,.432,'steel',6)
   if live and R.random()<.721:
    for t in range(R.randint(2,6)):
     r.place('衣物'+str(R.randrange(6)),u+(t-2)*.471,-1.267,z+2.84,R.uniform(-1.34,1.34),R.uniform(.819,1.409))
   if j%2:
    m.box(u,-.862,.879,.101,z+3.074,.044,'dormlight')
 r.finish(m)
def passage():
 r=front('A5',0)
 # Ground-level arcade from the long shop frontage through to the C-shaped yard.
 names=('A5 A5 宿舍 ·','A5 · 内院阳台')
 r.trim(names,[(1.426,4.988,-3.081,19.855,.267,3.659)])
 m=r.mesh('A5 · 穿廊、理发店和饮品店')
 for s in [-1,1]:
  x=3.21+1.831*s
  m.box(x,8.994,.107,18.41,.374,3.392,'sidebrick' if s>0 else 'graywall')
  m.box(x,8.914,.188,18.31,.363,.148,'stone')
  for i in range(5):m.box(x,1.67+i*3.38,.186,.23,.41,3.136,'dormcream')
 m.box(3.21,8.397,3.719,20.751,.143,.259,'dormpave')
 m.box(3.21,8.317,3.773,21.49,3.544,.179,'graywall')
 for i in range(5):
  y=.833+i*3.633
  m.box(3.208,y,1.542,.182,3.417,.149,'soffit')
  if not i%2:r.light('穿廊顶灯',3.21,y,3.317,76,1.36,.544)
 m.box(3.214,-1.821,3.602,2.825,.199,.207,'dormpave')
 m.box(3.214,18.913,3.741,2.813,.223,.186,'dormpave')
 # Coat the original non-lettered sign and fit the two shop bays beside the passage.
 shop(m,r,-2.848,7.303,'cut')
 shop(m,r,12.251,8.616,'milk')
 for s in [-1,1]:
  m.box(12.251+s*4.401,-1.442,.489,3.467,.214,7.862,'sidebrick')
 m.box(12.251,-2.816,9.063,.449,7.729,.472,'sidebrick')
 for j in range(14):m.box(8.366+j*.594,-1.418,.177,2.497,7.704,.207,'pale')
 for c,w in [(-2.846,7.912),(12.239,9.328)]:
  for j in range(2):m.box(c,-1.546,w+.368,3.823-j*.592,.19,.207+j*.183,'dormpave')
 for x in (16.226,17.086):
  m.pole(x,-4.041,.089,.195,.718,'hydrant',12)
  m.pole(x,-4.041,.131,.876,.253,'hydrant',12,.077)
  m.tube((x-.173,-4.041,.857),(x+.173,-4.041,.857),.074,'hydrant',9)
  m.pole(x,-4.041,.027,1.148,.057,'eave',8)
 if not NIGHT:
  r.light('A5 院内天光',.6,28,18.951,4584,10.342,21.421,(1,.934,.878))
  r.light('A5 院内漫射',1.652,29.1,5.771,981,7.274,9.847,(1,.952,.869),(0,14,5.644))
  r.light('A5 店铺补光',10.456,-8.751,7.351,1369,16.248,6.442,(1,.964,.899),(9.774,0,1.8))
 r.cam('63 · A5 商铺与穿廊',(4.284,-9.686,2.137),(8.626,-.592,3.24),17.5)
 r.cam('64 · A5 内院',(.484,37.726,2.289),(-2.115,15.33,7.244),19)
 r.cam('65 · A5 穿廊',(3.077,14.544,1.99),(3.469,-4.094,1.894),21)
 r.finish(m)
def ball(m,x,y,z):
 m.pole(x,y,.198,z,.085,'stone',17,.157)
 m.ball(x,y,z+.294,.231,.231,.23,'cement',14,8)
def street_tree(m,x,y,z,R,k=0):
 tree(x,y,R.uniform(1.913,2.485),R,'庭树','southwalk',z)
 for j in range(3):
  a=tau*j/3+.267
  m.tube((x+.957*cos(a),y+.957*sin(a),z),(x,y,z+2.23),.048,'wood')
 for h in [1.94,2.083]:m.pole(x,y,.137,z+h,.073,'greenpost',8)
 if k:
  m.pole(x,y,1.368,z-.338,.411,'turf',23)
  for j in range(12):
   a=tau*j/12
   bush(x+.862*cos(a),y+.862*sin(a),.551,R,z+.22,'southwalk')
def avenue():
 m=Mesh('宿舍前街 · 铺石、人行道和树池','southwalk')
 R=Random(8029)
 # Original road centreline from the visitor map, with the observed pedestrian finish.
 c=Curve(pad([(139.48,87.83),(181.72,52.79),(214.88,26.71),(232.65,11.55),(300.843,-1.489)],3))
 m.curb(c,12.512,.095,.242,'dormpave')
 m.line(c,4.19,.343,'cob')
 for s in [-1,1]:
  m.line(c,.151,.349,'stone2',s*2.167)
  for off in [4.045,4.114]:m.line(c,.034,.35,'iron',off*s)
 for d in [3.19,10.577,21.76,38.14,81.48,89.71,98.94,125.26,138.71,151,160.41]:
  x,y,a=c.at(d,3.388)
  m.box(x,y,5.662,1.779,.333,.141,'turf',a)
  street_tree(m,x,y,.461,R)
 for d in [0.511,62.12,114.71,176.69]:
  for j in [-1,0,1]:
   x,y,a=c.at(d,j*1.537);ball(m,x,y,.354)
 for t in [23.44,55.877,94.61,134.62,171.53]:
  x,y,a=c.at(t,3.691)
  m.pole(x,y,.091,.341,5.663,'steel',9,.071)
  m.pole(x,y,.081,5.933,.535,'lamp',10)
  m.pole(x,y,.097,6.461,.178,'iron',10)
  spot('沿街庭灯','southwalk',(x,y,5.746),162,(1,.891,.773),.912)
 for j,(t,d) in enumerate([(76.54,-2.454),(78.127,-2.467),(133.968,1.095),(153.212,-3.026),(165.41,2.984)]):
  x,y,a=c.at(t,d);citizen(x,y,a+.92*j,j,.355,'southwalk')
 # Inner yards are pedestrian surfaces, not asphalt.
 for p in [[(229.22,59.26),(256.13,45.587),(265.1,45.66),(266,13.73),(253,7.09),(235.37,12.493),(244.5,25.68),(247,31.5),(220,45.446)],[(258.91,47.92),(292,42.1),(290.26,19.9),(261.3,22)]]:
  m.prism(p,.02,.26,'dormpave')
 m.line([(262,28),(260,48),(254,61.1),(237.3,83.2)],3.721,.283,'dormpave')
 for x,y in [(249.11,38.88),(257.307,30.071),(282.3,36.29),(278.31,31.974),(257.914,14.26)]:
  street_tree(m,x,y,.322,R,1)
 m.prism([(239.2,7),(242.07,10.22),(256.17,12.81),(271.567,12.91),(290,9.545),(295,-9.901),(239,-2.4)],.042,.239,'dormpave')
 m.build()

def run():
 layer('southwalk','A 区步行街 · 走拍 00:00–06:52','campus','视频能确认多处门牌、廊道与周边关系。店铺开间、立面尺寸、室外楼梯位置与通道走向为近似。')
 materials();laundry()
 a=facade('A2',1,-9.31)
 b=facade('A3',0,1.463)
 c=facade('A4',2,0,(-1.61,7.796,'water'))
 for k,i in [('A5',3),('A5',4),('A5',5),('A4',4),('A4',5),('A4',6),('A7',0),('A8',0)]:balconies(k,i,k=='A5')
 bpy.context.view_layer.update() # The passage cutter needs the courtyard facade's final matrix.
 passage();avenue()
 a.cam('66 · 学生公寓 A2',(-6.62,-9.785,2.169),(-9.365,0,4.045),17.7)
 b.cam('67 · A3 沿街外廊',(-14.564,-9.176,2.101),(1.68,-1.1,4.234),26)
 c.cam('68 · 校园水站',(7.409,-11.911,2.133),(-6.21,0,4.549),22)
 camera('69 · A 区街角',(231.66,12.395,2.293),(188.2,46.304,6.57),24)
 import campuslife
 campuslife.run()
 # CROSSING
