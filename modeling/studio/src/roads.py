"""Develop selected road centrelines. Fitted lane splits, crossings, traffic and lamp locations are illustrative."""
from kit import *
from life import *
def busstop(b,x,y,a,name):
 s=1;w=9.3
 for u in (-3.94,-.2,3.94):
  b.pole(*pt(x,y,a,u,.7),.082,.26,3.06,'steel',9)
 for u in [-2.04,2.04]:
  b.box(*pt(x,y,a,u,.67),3.59,.083,.72,2.1,'gl2',a)
  b.box(*pt(x,y,a,u,.595),3.25,.072,.841,1.803,'clear',a)
  b.box(*pt(x,y,a,u,.39),2.76,.46,.824,.11,'wood',a)
  for t in (-.82,.82):b.box(*pt(x,y,a,u+t,.39),.09,.39,.25,.61,'steel',a)
 b.box(x,y,w,2.45,3.31,.157,'eave',a)
 b.box(*pt(x,y,a,0,-1.153),w,.089,2.96,.402,'cobalt',a)
 b.box(*pt(x,y,a,0,-.86),8.37,.103,3.245,.05,'lamp',a)
 letters('streets',name,(*pt(x,y,a,0,-1.216),3.152),1.7,'ice',a,.017)
 for i in range(3):citizen(*pt(x,y,a,.74+i*.79,-.61),a-pi/2,i+2,.318)
 spot('站台照明','streets',(*pt(x,y,a,0,-.6),3.06),68,(.78,.89,1),1.8,'AREA')
def build():
 rng=Random(22103)
 asphalt=Mesh('发展大道 · 六车道及辅路','streets')
 mark=Mesh('车道分线、斑马线与路缘','streets')
 decor=Mesh('中分带、公交候车亭与路口','streets')
 lights=Mesh('路口灯与过街标志','streets')
 def skip(k,x,y,r=0):
  if k=='avenue':
   return any(abs(x-u)<a+r for u,a in [(-493,7),(-218,12),(18,30),(245,17),(338,21)])
  if k=='east':return any(abs(y-u)<a+r for u,a in [(-302,22),(-99,17),(342,13)])
  if k=='branch':return x<369
  if k=='district':return min(hypot(x-u,y-v) for u,v in [(-50,-592),(-205,-670),(34,-558),(161,-507)])<12+r
  return False
 for i,(id,p,w,cl) in enumerate(DATA['roads']):
  c=Curve(p);major=cl in ['main','east'];medium=cl in ['collector','approach']
  z=.265 if major else .235 if medium else .19 if cl=='village' else .218
  z+=i*.0007
  asphalt.line(c,w+(.42 if major or medium else .22),z,'asphalt' if cl!='village' else 'cement')
  if cl=='county':
   mark.line(c,.189,z+.012,'yellow')
   for side in [-1,1]:mark.line(c,.114,z+.021,'paint',side*(w/2-.254))
   for d in np.arange(0,c.length-12,18):
    x,y,a=c.at(d)
    if -1042<x<-995 and -816<y<-758:continue
    side=1 if rng.random()<.5 else -1
    tree(*pt(x,y,a,0,side*(w/2+2.83)),rng.uniform(2.51,4.27),rng,'庭树','streets',.074)
   continue
  if cl=='in' or cl=='slip':
   asphalt.line(c,w+.86,z-.018,'paving')
   continue
  if cl=='village':continue
  if major or medium:
   for sign in [-1,1]:asphalt.line(c,4.19 if major else 2.64,.171+i*.0008,'paving',sign*(w/2+(2 if major else 1.26)))
   if major:
    # Median islands have regular openings at the principal connections.
    for d in np.arange(1.69,c.length,3.38):
     x,y,a=c.at(d)
     if skip(id,x,y,1):continue
     decor.box(x,y,3.43,1.78,z,.169,'cement',a)
     decor.pane(x,y,3.401,1.44,z+.177,'turf',a)
     if -516<x<375:
      for t in [-1.06,0,1.06]:
       decor.ball(*pt(x,y,a,t,0),z+.62,.65,.55,.514,'turf',8,4,a)
   chunks=range(0,int(c.length),3)
   for start in chunks:
    x,y,a=c.at(start+1.49)
    if skip(id,x,y):continue
    for side in [-1,1]:
     mark.pane(*pt(x,y,a,0,side*(w/2-.29)),3.05,.156,z+.014,'paint',a)
     if major:
      mark.pane(*pt(x,y,a,0,side*1.16),3.05,.13,z+.016,'yellow',a)
      if start%9==0:
       for offset in (4.61,8.025):mark.pane(*pt(x,y,a,0,side*offset),3.34,.164,z+.021,'paint',a)
     elif cl=='collector':
      mark.pane(*pt(x,y,a,0,side*.11),3.085,.106,z+.014,'yellow',a)
      if start%9==0:mark.pane(*pt(x,y,a,0,side*3.32),3.22,.13,z+.018,'paint',a)
     else:mark.pane(x,y,2.25,.104,z+.016,'yellow',a)
     if side==1 and cl=='approach':break
   for d in np.arange(13,c.length-6,30 if major else 36):
    x,y,a=c.at(d)
    if skip(id,x,y,2):continue
    if (id=='district' and -563<x< -475 and y< -757) or (hypot(x,y)>1655 and not major):continue
    if not major:x,y,a=c.at(d,-w*.5-1)
    POOL.put('streets','路灯 '+('0' if major else '1'),x,y,z+.12 if major else .15,a)
    if (major and abs(x)<768 and y<488) or (not major and -784<y<188 and -516<x<517):
     spot('市政灯','streets',(x,y,9.04 if major else 6.33),1081 if major else 626,(1,.8,.56),2.1,'AREA')
   for d in np.arange(5,c.length-5,8.9 if major else 12.7):
    x,y,a=c.at(d)
    if skip(id,x,y,3) or (id=='district' and y< -720):continue
    for side in [-1,1]:
     if rng.random()<.123 or hypot(x,y)>1700 or (id=='district' and -573<x< -475 and y< -755):continue
     u,v,_=c.at(d,side*(w*.5+(3.3 if major else 2.21)))
     if (id=='avenue' and (abs(u-76)<13 or (side>0 and abs(u)<250))) or (id=='east' and abs(v+60)<11):continue
     if id=='district' and -277<u<44 and v< -592 and side==1:continue
     if id=='axis' and v< -632:continue
     if id=='approach' and v< -631:continue
     if -273<u<46 and -788<v< -603:continue
     tree(u,v,rng.uniform(2.27,3.42),rng,'细叶' if -336<u<425 and -502<v<49 else '庭树','streets',.11)
     if major:
      decor.box(u,v,2,1.65,.17,.154,'cement',a);decor.pane(u,v,1.71,1.37,.334,'turf',a)
   for d in np.arange(23,c.length-12,31 if major else 60):
    s=rng.choice([-1,1])
    x,y,a=c.at(d+rng.uniform(-8,9),s*rng.choice([2.94,6.27,9.85] if major else [1.73] if cl=='approach' else [1.7,4.75]))
    if hypot(x,y)>1530 or skip(id,x,y,2) or (id=='avenue' and abs(x-77)<15):continue
    car(x,y,a+(pi if s>0 else 0),rng.choice([0,0,0,1,2,3,4,5]),z+.004)
  elif cl=='service':
   for side in (-1,1):mark.line(c,.117,z+.012,'paint',side*(.5*w-.198))
 # Fine markings on the boulevard-facing approaches. Crossings stop at the curb.
 for x,y,a in [(-230,-304,0),(48,-303.77,.003),(316,-302.2,-.02),(350.9,-83,1.493)]:
  for j in range(-13,14):
   if abs(j)<2:continue
   mark.pane(*pt(x,y,a,0,j*.855),4.36,.448,.298,'paint',a)
  for s in [-1,1]:
   lights.pole(*pt(x,y,a,3.02*s,12.59*s),.089,.17,5.47,'steel',9)
   lights.box(*pt(x,y,a,3.02*s,12.59*s),.26,.56,4.23,1.46,'iron',a)
   for j in range(3):
    c1=pt(x,y,a,3.02*s+s*.122,12.59*s);c2=pt(x,y,a,3.02*s+s*.163,12.59*s)
    lights.tube((*c1,4.5+.46*j),(*c2,4.5+.46*j),.138,'signal' if j==0 else 'coal',10)
   for lane in (2.75,6.42,9.67):
    cx,cy=pt(x,y,a,s*10,s*lane)
    mark.pane(cx,cy,3.87,.172,.292,'paint',a)
    mark.flat([pt(cx,cy,a,-2.83*s,0),pt(cx,cy,a,-1.31*s,-.51),pt(cx,cy,a,-1.31*s,.51)],.293,'paint')
 for x in (0,36):
  for j in range(-5,6):mark.pane(x+j*.79,-288,.406,3.08,.343,'paint')
 busstop(decor,76,-290.43,0,'南粤学院南门')
 busstop(decor,339.5,-57.4,pi/2+.072,'南粤学院东门')
 POOL.put('life','公交车',77,-293.84,.272,pi)
 POOL.put('life','公交车',-49,-664,.248,-pi/2)
 for v in [asphalt,mark,decor,lights]:v.build()
def parking():
 rng=Random(902)
 for x,y,w,rows in [(935,701,56,3),(770,704,38,2)]:
  for i in range(rows):
   by=(570-y-(i-(rows-1)*.5)*7.44)*1.65
   for j in range(int((w-8)/1.83)):
    bx=(x-w*.5+4+1.83*(j+.5)-875)*1.65
    if rng.random()<.59:car(bx,by,rng.choice([pi/2,-pi/2])+rng.uniform(-.038,.038),rng.choice([0,0,0,0,1,2,3,4,4,5]),.48)
def run():
 build();parking()

