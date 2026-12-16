// Parametric shapes for the original campus collection. A character is one
// skinned mesh. Every part below is authored in the same metre-scale bind space.
import * as T from 'three'
const V=T.Vector3,pi=Math.PI,tau=pi*2
const {smoothstep:ss,lerp}=T.MathUtils
export const cream=0xffedc4,honey=0xffc24a,topaz=0xffdf72,ochre=0xd99035,bark=0x75402c,
 jade=0x218e86,petal=0xf98e85,coal=0x31242a,gilt=0xf6b34b,ivory=0xfff8dd,peach=0xffaf83
const color=n=>n?.isColor?n:new T.Color(n)
export const mix=(x,y,t)=>color(x).clone().lerp(color(y),Math.max(0,Math.min(1,t)))
export const gradient=(lo,hi)=>(_,v)=>mix(lo,hi,ss(v,.06,.971))
export const tones=(lo,hi)=>v=>mix(lo,hi,ss(v,.11,.84))
export const signs=[-1,1]
export const side=k=>k>0?'l':'r'
const axes=[new V(1,0,0),new V(0,1,0),new V(0,0,1)]
export function primitives(tools){
 const {pt,oval,tube,grid,bone}=tools
 const blob=(b,c,xyz,size,rot=null,n=26,mat=.17)=>oval(xyz,size,c,b,rot,mat,n)
 const pipe=(b,c,points,segments=20,sides=16,axis=0,mat=.156)=>tube(points,c,b,segments,sides,mat,axes[axis])
 // Vertical profile with optional offsets in depth and width. Two smooth caps
 // and a continuous side avoid seams through cheeks and upper body.
 function form(b,c,center,sections,steps=33,sides=48,mat=.16){
  const path=new T.CatmullRomCurve3(sections.map(s=>new V(s[1],s[0],s[2])),false,'catmullrom',.463)
  const off=new T.CatmullRomCurve3(sections.map(s=>new V(s[4]||0,0,s[3]||0)),false,'catmullrom',.463)
  const rings=Array.from({length:steps+1},(_,i)=>[path.getPoint(i/steps),off.getPoint(i/steps)])
  grid(sides,steps,(u,v,i,j)=>{
   const a=u*tau,[r,d]=rings[j],q=[center[0]+d.x+Math.sin(a)*Math.max(.00001,r.x),center[1]+r.y,center[2]+d.z+Math.cos(a)*Math.max(.00001,r.z)]
   pt(q,typeof c==='function'?c(u,v,q):c,typeof b==='function'?b(v,q):b,null,mat)
  })
 }
 function ring(b,c,xyz,rx,ry,r,rot=null,mat=.38,count=48){
  const spin=rot&&new T.Quaternion().setFromEuler(new T.Euler(...rot))
  grid(count,10,(u,v)=>{
   const a=u*tau,h=v*tau
   const q=new V(Math.cos(a)*(rx+r*Math.cos(h)),Math.sin(a)*(ry+r*Math.cos(h)),Math.sin(h)*r)
   if(spin)q.applyQuaternion(spin)
   pt(q.add(new V(...xyz)).toArray(),c,b,null,mat)
  },true)
 }
 function star(b,c,[x,y,z],r,yaw=0){
  grid(60,12,(u,v)=>{
   const a=tau*u,alpha=pi*(v-.5),size=r*(.787+.209*Math.cos(5*a))*Math.cos(alpha)
   const q=new V(Math.sin(a)*size,Math.cos(a)*size,r*.278*Math.sin(alpha)).applyAxisAngle(axes[1],yaw)
   pt([x+q.x,y+q.y,z+q.z],c,b,null,.445)
  },true,true)
 }
 function blossom(b,[x,y,z],r,tint=0xff91aa){
  for(let i=0;i<5;i++){
   const a=tau*i/5
   blob(b,gradient(tint,ivory),[x+Math.sin(a)*r*.53,y+Math.cos(a)*r*.53,z],[r*.362,r*.519,r*.239],[0,0,-a],15)
  }
  blob(b,0xfda83a,[x,y,z+r*.125],[r*.396,r*.396,r*.224],null,17,.39)
 }
 function leaf(b,c,[x,y,z],r,lean=.5){
  pipe(b,c,[[x,y,z,.002,.003],[x+lean*r*.38,y+r*.31,z,.041*r,.19*r],[x+lean*r*.7,y+r*.66,z+.052*r,.073*r,.253*r],[x+lean*r,y+r,z+.265*r,.001,.001]],17,14,2)
 }
 // Layered sclera, green iris with a limbal ring, brown-black pupil and dual glints.
 function eyes(parent,[spread,y,z],radius=.072,yaw=.33,iris=0x60934c,tag='',lid=true){
  for(const k of signs){
   const x=spread*k,coord=[x,y,z],b=tag+'eye_'+side(k)
   bone(b,parent,...coord)
   const loc=(dx,dy,dz)=>new V(radius*dx,radius*dy,radius*dz).applyAxisAngle(axes[1],k*yaw).add(new V(...coord)).toArray()
   const ball=(c,xy,rad,polish=.77,seg=26)=>blob(b,c,loc(...xy),rad.map(n=>n*radius),[0,k*yaw,0],seg,polish)
   ball(0x794f23,[0,.033,-.092],[1.062,1.106,.539],.28)
   ball(gradient(0xb6c879,0xe7edab),[0,0,.022],[1.031,1.031,.687])
   ball(0x364c2e,[-k*.037,0,.33],[.884,.918,.412])
   ball((u,v)=>mix(iris,0xb4d968,.86*(1-v)+.076*Math.sin(20*tau*u)),[-k*.047,-.011,.407],[.836,.87,.397])
   ball(0x101c19,[-k*.066,.005,.589],[.563,.617,.308],.853,24)
   ball(0xfffff1,[-.226,.315,.882],[.14,.152,.055],1.24,13)
   ball(0xe1ffeb,[.115,.161,.904],[.046,.048,.02],1.14,9)
   if(lid){
    const close='lid_'+side(k)
    bone(close,parent,...coord)
    pipe(close,bark,[-1,-.57,0,.57,1].map(d=>[...loc(d,.24*(1-d*d),.481-.062*d*d),radius*(.032+.055*(1-d*d))]),14,8,1)
   }
  }
 }
 function mouth(b,[x,y,z],w=.077,tilt=0,shade=0x6a352c){
  pipe(b,shade,[-1,-.67,0,.67,1].map(d=>[x+d*w,y+w*.214*d*d+tilt*d,z-.135*w*d*d,w*(.035+.065*(1-d*d))]),17,9,1,.29)
 }
 function cheek(b,[x,y,z],w=.07,c=0xffa079,yaw=.49){
  for(const k of signs)blob(b,c,[k*x,y,z],[w,w*.496,w*.185],[.08,k*yaw,k*.146],18,.24)
 }
 function collar(b,y,z,rx,rz,c=jade){
  ring(b,c,[0,y,z],rx,rz,.032,[pi/2,0,0],.24,60)
  for(const j of [-1,1])ring(b,0xffcc72,[0,y+j*.026,z],rx+.006,rz+.006,.006,[pi/2,0,0])
  ring(b,gilt,[0,y-.044,z+rz+.021],.021,.03,.007)
  blob(b,gradient(0xe59229,0xffe896),[0,y-.107,z+rz+.041],[.054,.06,.031],null,23,.425)
  star(b,ivory,[0,y-.102,z+rz+.067],.036)
 }
 function paws(b,[x,y,z],tint=0x94603e,S=1,hoof=false){
  blob(b,gradient(mix(tint,bark,.32),tint),[x,y,z],[.103*S,.073*S,.12*S],null,22)
  if(hoof){
   for(const k of signs)blob(b,tint,[x+k*.042*S,y-.021*S,z+.038*S],[.057*S,.051*S,.104*S],[0,k*.09,0],16)
   return
  }
  for(let j=-1;j<=1;j++){
   blob(b,gradient(mix(tint,bark,.263),tint),[x+j*.058*S,y-.026*S,z+(.089-.015*Math.abs(j))*S],[.046*S,.045*S,.071*S],[.07,j*.142,0],17,.128)
   blob(b,peach,[x+j*.058*S,y-.063*S,z+(.109-.017*Math.abs(j))*S],[.022*S,.009*S,.022*S],null,11)
  }
 }
 return {blob,pipe,ring,star,leaf,form,blossom,eyes,cheek,mouth,collar,paws}
}
