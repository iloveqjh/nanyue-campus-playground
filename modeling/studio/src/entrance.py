"""Gateway, avenue detailing and facade lighting, based on school daylight and night photographs."""
from kit import *
from life import *
from plaza import xy
from lobby import CORE
def wash(name,xyz,target,power,width,height=None,color=(1,.653,.354)):
 if not NIGHT:return
 ob=spot(name,'squares',xyz,power,color,width,'AREA')
 ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
 if height:ob.data.shape='RECTANGLE';ob.data.size_y=height
 return ob
def grass(m,x,y,w,d,n,seed):
 r=Random(seed)
 for j in range(4):
  k='lawn'+str(j);mat(k,'草叶 '+str(j),['777d3c','969549','667838','8d9844'][j],.925)
 for i in range(n):
  u=x+w*(r.random()-.5);v=y+d*(r.random()-.5)
  if v<y-d*.5+2.15 and abs(u-x)>w*.5-2:continue
  a=r.random()*tau;z=.628
  for t in range(3):
   h=r.uniform(.035,.092);k='lawn'+str(r.randrange(4))
   m.add([(*pt(u,v,a,.004,-.011),z),(*pt(u,v,a,.006,.012),z),(*pt(u,v,a,.08,.007),z+h)],[(0,1,2)],k)
   a+=2
def entry():
 x,y=xy(886,722);rand=Random(978)
 m=Mesh('一号门 · 草坪与入口铺石','squares')
 b=Mesh('一号门 · 石材分缝、柱脚与照明','squares')
 # Only replace the plain rectangular outer lawn and its entrance-facing corners.
 orig=next(o for o in SC.objects if o.name.endswith('· NY_8f9f62') and o.name.startswith('道路及广场'))
 assert len(orig.data.vertices)==24
 bpy.data.objects.remove(orig,do_unlink=True)
 slab=next(o for o in SC.objects if o.name=='道路及广场 · NY_d7d2c7')
 for p in slab.data.vertices:
  q=slab.matrix_world@p.co
  if abs(q.y+283.8)<.01 and abs(q.x-x)<14:q.y=-277.38;p.co=slab.matrix_world.inverted()@q
 def curved(w,bottom,top,rad):
  a=[]
  for i in range(2):
   for j in range(19):
    t=pi+(i+j/18)*pi/2
    a.append((x+(-1 if not i else 1)*(w*.5-rad)+rad*cos(t),bottom+rad+rad*sin(t)))
  return a+[(x+w*.5,top),(x-w*.5,top)]
 court=curved(27.56,-284.82,-255.45,4.38)
 m.prism(court,.322,.139,'paving')
 m.curb(court,.175,.397,.097,'stone2',.092)
 m.curb(court,.04,.456,.011,'stone',.27)
 lawn=curved(20.77,-281.422,-260.84,2.71)
 # The broad median seen from the station has no decorative beds in its centre.
 grain(mat('entryGrass','正门草坪','9c9f59',.884),'7d863d','b4af66',.524,.037,.42)
 m.prism(lawn,.45,.181,'entryGrass')
 m.curb(lawn+[lawn[0]],.136,.431,.214,'stone2',-.031)
 m.curb(lawn+[lawn[0]],.044,.634,.014,'cement',-.132)
 grass(m,x,-271.173,20.325,20.098,3757,739)
 for s in [-1,1]:
  for t in range(12):m.pane(x+12.122*s,-259.731-1.69*t,2.706,.009,.464,'stone')
  for t in range(27):m.pane(x+(t-13)*.989,-258.371,.012,4.577,.465,'stone')
  for j in range(2):
   y0=y+(-1 if j==0 else 1)*4.391
   for u in [5.764,7.729,9.923]:
    xx=x+s*u;yy=y0+(-1 if j==0 else 1)*.748
    b.pole(xx,yy,.213,.434,.074,'steel',12);b.pole(xx,yy,.178,.506,.024,'warm',12)
    wash('拱柱上照',(xx,yy,.56),(xx,y0,6.47),51 if u==7.729 else 35,.392,.297)
   # Recesses between the stone arch voussoirs.
   for k in range(13):
    a=pi*.5*k/13
    b.beam((x+s*5.018*cos(a),y0-(.392 if j else -.392),4.719+5.018*sin(a)),(x+s*5.705*cos(a),y0-(.392 if j else -.392),4.719+5.705*sin(a)),.029,.033,'stone2')
   for k in range(6):b.box(x+s*5.37,y0+(.399 if not j else -.399),.676,.04,1.268+k*.58,.017,'tile')
   for k in range(5):
    b.box(x+s*(6.388+k*.93),y0+(.654 if not j else -.654),.022,.124,1.064,9.53,'brick')
   for k in range(8):
    b.box(x+s*(.685+1.358*k),y0+(.388 if not j else -.388),.041,.089,10.615,.151,'stone')
  # Brick archway deep reveals.
  for t in range(5):b.pane(x+s*6.941,y-2.621+t*1.352,3.68,.015,1.029,'stone')
  for t in range(3):
   yy=y-2.448+t*2.448
   b.pole(x+s*4.631,yy,.146,.431,.071,'iron')
   b.pole(x+s*4.631,yy,.119,.491,.019,'warm')
   wash('拱门内侧',(x+s*4.631,yy,.531),(x+s*4.257,yy,7.467),16,.24,.444)
  # Kerb arrows, two-way yellow dashes and service lane trees.
  for j in range(14):m.pane(x+s*19.254,-195.192-j*6.435,.139,2.303,.443,'yellow')
  for yy in [-267.445,-227.247]:
   for k in [-1,1]:
    xx=x+s*19.255+k*2.254
    m.pane(xx,yy,.254,3.033,.456,'paint')
    m.flat([(xx-.663,yy+1.041*k),(xx+.663,yy+1.041*k),(xx,yy+2.866*k)],.457,'paint')
  for j in range(6):
   yy=-278.0+j*14.754;xx=x+27.75*s
   if j==3:continue
   tree(xx,yy,rand.uniform(1.624,2.53),rand,'细叶','squares',.033)
   if j<=3:
    for k in range(4):bush(xx+s*rand.uniform(.19,1.209),yy+rand.uniform(-2,2),rand.uniform(.46,.798),rand,.029,'squares')
  for yy in [-277.634,-248.351,-211.5]:
   xx=x+27.475*s
   POOL.put('squares','路灯 1',xx,yy,.207,pi/2*s,1)
   spot('入口庭灯','squares',(xx-1.544*s,yy,6.682),438,(1,.846,.651),1.126,'AREA')
  # Kept low like the newly planted verge in the official entrance photograph.
  for j in range(11):
   xx=x+s*(35.447+j*8.217);yy=-278.874+rand.uniform(-1.38,1.36)
   if s<0 and xx<-45:continue
   tree(xx,yy,rand.uniform(1.338,2.372),rand,'细叶','squares',.062)
   if j%2==0:
    POOL.put('squares','路灯 1',xx+s*3.181,yy,.19,0,.719)
    spot('围墙花园','squares',(xx+s*3.181,yy+1.096,4.626),177,(1,.722,.447),1.183,'AREA')
 for sign in [-1,1]:
  b.box(x,y+sign*4.234,22.36,.095,11.179,.042,'warm')
  b.box(x,y+sign*4.163,22.39,.112,12.641,.046,'warm')
  # The long upper wash lands on the light stone entablature.
  wash('正门檐下',(x,y+sign*5.628,13.179),(x,y+sign*3.913,11.717),191,20.782,.65)
  wash('校门轮廓',(x,y+sign*10.41,6.248),(x,y+sign*3.703,7.489),124,13.29,5.335)
  for i in range(4):
   xx=x+sign*6.02;yy=-271.311+i*6.244
   if i>=2:continue
   b.pane(xx,yy,.117,.117,.648,'stone')
 m.build();b.build()
 camera('40 · 校门与中轴线',(18.292,-339.6,26.35),(18.293,-153,5.1),33)
def glowing():
 if not NIGHT:return
 for l in bpy.data.lights:
  if l.type=='SUN':l.energy=.359
  if l.name.startswith('市政灯'):l.energy*=1.49
  if l.name.startswith('行政楼'):l.color=(1,.649,.346)
  if l.name.startswith('门厅泛光'):l.energy*=.698
 # Repeat the warm uplight falloff at the actual floor-to-floor spacing.
 # The source material is shared with housing, so only clone it for teaching blocks.
 groups={}
 for o in SC.objects:
  if o.type!='MESH' or not o.name.startswith(('LIB ','S ','LAB ','N ','ADM ')) or 'NY_b6543d' not in o.name:continue
  orig=o.data.materials[0]
  if orig.name not in groups:
   clone=orig.copy();clone.name='教学楼与图书馆 · 遮阳片向上渐亮'
   nt=clone.node_tree;L=nt.links.new
   def node(k,x,y=-843):
    d=nt.nodes.new('ShaderNode'+k);d.location=(x,y);return d
   def op(o,a,b,x):
    n=node('Math',x);n.operation=o;L(a,n.inputs[0]);n.inputs[1].default_value=b
    return n.outputs[0]
   geom=node('NewGeometry',-1601)
   sep=node('SeparateXYZ',-1386);L(geom.outputs['Position'],sep.inputs[0])
   rel=op('SUBTRACT',sep.outputs[2],.469,-1221)
   z=op('FLOORED_MODULO',rel,4.5375,-1036)
   fall=op('MULTIPLY',z,-.24,-853)
   t=op('ADD',fall,1.132,-665)
   pow1=op('POWER',t,2.78,-469)
   glow=op('MULTIPLY',pow1,.411,-285)
   b=bs(clone);b.inputs['Emission Color'].default_value=(1,.303,.063,1)
   L(glow,b.inputs['Emission Strength'])
   groups[orig.name]=clone
  o.data.materials[0]=groups[orig.name]
 # Light the larger unbroken surfaces and keep most of the trees dark.
 for x,y,u,v,P,w in [(26,100,22,112,526,11),(72,97,72,115,389,10),(-23,156,-12,145,330,11),(-70,109,-73,142,682,15),(-63,-143,-70,-139,417,7),(-48,-165,-59,-147,622,11)]:
  wash('外墙补光',(x,y,.857),(u,v,9.692),P,w,1.48)
 for r in (9.91,10.12):
  for i in range(14):
   a=pi*.5*(i+.5)/14
   x,y=xy(919.5-r*cos(a),654.5+r*sin(a))
   u,v=xy(919.5-9.377*cos(a),654.5+9.377*sin(a))
   if r<10:wash('活动中心上照',(x,y,6.038),(u,v,11.546),59,.453,.312)
   else:wash('活动中心地埋灯',(x,y,.821),(u,v,5.754),23,.41,.364)
def run():
 layer('squares','主入口与沿路照明','campus')
 entry();glowing()
