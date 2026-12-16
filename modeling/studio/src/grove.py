"""Shared botanical meshes with distinct viewport and render crowns."""
from kit import *
def leaves():
 for c,pal in enumerate([['193e2a','34602d','4d7635','719342','93ad48'],['193d30','2b5944','417b4d','679451','85a550'],['1e4931','456637','678538','90a343','adc24c'],['203d31','355a35','577946','739553','91b158']]):
  for j,col in enumerate(pal):
   key=f'L{c}{j}';m=mat(key,'叶片 '+str(c)+' · '+str(j),col,.73)
   b=bs(m);b.inputs['Specular IOR Level'].default_value=.23
   rc=np.array(rgb(col))[:3]
   grain(m,tuple(rc*.51),tuple(rc*1.48),3.6,.137,.66)
   if j>=2:
    m.diffuse_color=rgb(col);g=m.node_tree;L=g.links.new
    tr=g.nodes.new('ShaderNodeBsdfTranslucent');tr.inputs[0].default_value=rgb(col);tr.location=(20,-303)
    mix=g.nodes.new('ShaderNodeMixShader');mix.location=(242,-75)
    out=next(t for t in g.nodes if t.type=='OUTPUT_MATERIAL');out.location=(465,-65)
    mix.inputs[0].default_value=.16;L(b.outputs[0],mix.inputs[1]);L(tr.outputs[0],mix.inputs[2]);L(mix.outputs[0],out.inputs[0])
def leafcloud(mesh,rng,ctr,span,tone,n,bush=False):
 # Groups of folded leaf pairs, varied in size and in inclination.
 for j in range(n):
  a=rng.uniform(0,tau);ca,sa=cos(a),sin(a)
  rr=sqrt(rng.random());hd=.56*sqrt(1-rr**2)*rng.uniform(-.9,1.15)
  anchor=Vector((ctr[0]+span*rr*ca,ctr[1]+span*rr*sa,ctr[2]+span*hd))
  z=rng.uniform(-.7,.47);s=span*rng.uniform(.18,.47)
  u=Vector((ca,sa,z))*s;v=Vector((-sa,ca,0))*s*.41
  mid=anchor+u*.53+Vector((0,0,s*.15));tip=anchor+u
  shade=rng.choices([1,2,3,4],[2,5,3,1])[0]
  mesh.add([tuple(p) for p in [anchor,mid+v,tip,mid-v,mid+Vector((0,0,s*.13))]],[(0,3,4,1),(3,2,1,4)],'L'+str(tone)+str(shade))
def broad(name,idx,res):
 m=Mesh(name);r=Random(89132+idx+res*19)
 c=idx%4;key=lambda k:'L'+str(c)+str(k)
 R=r.uniform
 # A slightly bent leader. Adult tree height is roughly 2.35 times the supplied radius.
 joints=[(0,0,0),(.022,-.015,.57),(.051,.018,.94),(.06,-.01,1.38),(-.08,-.1,1.87)]
 for i in range(4):m.tube(joints[i],joints[i+1],.06-.008*i,'bark',8 if res else 5,.054-.01*i)
 for i in range(10 if res else 5):
  a=i*2.4+R(-.19,.19);h=i/10 if res else i/5
  k=(1-h)**.66;radius=.62*k+.055;z=1.23+.88*h+R(-.05,.11)
  X=radius*cos(a);Y=radius*sin(a)
  p=joints[1 if i<5 else 2];q=(X*.45,Y*.42,z*.78);v=(X,Y,z)
  m.tube(p,q,.032,'bark',6 if res else 4,.02)
  m.tube(q,v,.021,'graybark',5 if res else 4,.009)
  if not res:
   m.ball(X,Y,z,.52,.46,.58,key(i%3+1),5,3,a);continue
  for j in range(6):
   u=j*tau/5+a+.08;radius=R(.175,.378) if j<5 else .023
   size=R(.195,.337)
   bx=X+radius*cos(u);by=Y+radius*sin(u);bz=z+R(-.118,.135)+(.192 if j==5 else .0)
   m.tube((X*.72,Y*.72,z*.86),(bx,by,bz),.012,'graybark',4,.004)
   m.ball(bx,by,bz,size*.88,size*.69,size*R(.54,.91),key(1+r.randrange(2) if j<5 else 2),7 if res==2 else 6,4 if res==2 else 3,u)
   leafcloud(m,r,(bx,by,bz),size*1.13,c,38 if res==2 else 14)
 return m.build(True,True)
def shrub(name,i,high):
 m=Mesh(name);r=Random(i*34+18);c=[1,2,0][i]
 for j in range(12 if high else 4):
  a=j*2.4;d=.71*sqrt(1-(j/12)**2)
  x,y=d*cos(a),d*sin(a);z=.54*(j/12)-.053
  m.ball(x,y,z,.47,.37,.42,f'L{c}{1+j%2}',6,3,a)
  if high:leafcloud(m,r,(x,y,z),.57,c,35,True)
 return m.build(True,False)
def cover(name,i,n):
 m=Mesh(name);r=Random(286+i)
 key=lambda j:f'L{i}{j}'
 if n>0:m.tube((0,0,-.23),(0,0,1.34),.106,'bark',5,.037)
 for j in range((2,5,12)[n]):
  a=j*2.42+hypot(i*.52,.028)
  d=(.095 if not j else r.uniform(.34,.67)) if n else .27
  x,y=d*cos(a),d*sin(a)
  z=(1.32 if not j else r.uniform(.64,1.47)) + .12*i/3
  s=(.95 if not n else .69 if not j else r.uniform(.44,.67))
  dx=s*r.uniform(.83,1.14);dy=s*r.uniform(.73,1.01);dz=s*r.uniform(.95,1.53)
  m.ball(x,y,z,dx,dy,dz,key(1+(j+i)%2 if z<1.27 else 2+(j+i)%2),6 if n<2 else 7,4 if n<2 else 5,a)
  if n==2:
   if name.startswith('山树'):
    leafcloud(m,r,(x,y,z+.366*s),s*1.34,i,26)
    for k in range(7):
     a=k*2.44+j*.467
     kx,ky=x+cos(a)*dx*.896,y+sin(a)*dy*.927;kz=z+dz*r.uniform(-.06,.68)
     m.ball(kx,ky,kz,s*.439,s*.391,s*.398,key(1+r.randrange(3)),6,3,a)
     leafcloud(m,r,(kx,ky,kz+.114*s),s*.599,i,9)
   else:
    leafcloud(m,r,(x,y,z+.21),s*1.23,i,8)
 return m.build(True,True)
def generate():
 leaves()
 for i in range(4):
  low=broad('树影 · '+str(i),i,0)
  for label,res in [('庭树',1),('细叶',2)]:
   name=label+str(i);POOL.prototype(name,broad(name,i,res),low)
  low=cover('林影 · '+str(i),i,0)
  for label,res in [('林冠',2),('山林',1),('山树',2)]:
   name=label+str(i);POOL.prototype(name,cover(name,i,res) if res else low,low if res else None)
  if i<3:
   name='花篱'+str(i);POOL.prototype(name,shrub(name,i,True),shrub(name+' · 预览',i,False))

