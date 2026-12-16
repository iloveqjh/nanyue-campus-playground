import * as T from 'three'
import {Forge,slate,brass,ivory,ice} from './alloy.mjs'

const TAU=2*Math.PI,HALF=Math.PI/2
const apertureV=`
varying vec2 coord;
void main(){
 coord=uv*2.-1.;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const apertureF=`
uniform float time,wave;
varying vec2 coord;
float hash(vec2 x){
 vec3 a=fract(vec3(x.xyx)*vec3(.121,.139,.173));
 a+=dot(a,a.yzx+17.21);
 return fract(a.z*(a.x+a.y));
}
float noise(vec2 v){
 vec2 p=floor(v),f=fract(v);f=f*f*(3.-2.*f);
 return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+1.),f.x),f.y);
}
void main(){
 vec2 q=coord;
 float d=length(q);
 if(d>1.)discard;
 float t=time*.87;
 float a=atan(q.y,q.x)+t;
 float rad=d-.42+.071*sin(a*3.+1.5*d-t);
 float twist=2.7*d-.5*t;
 vec2 w=mat2(cos(twist),-sin(twist),sin(twist),cos(twist))*q;
 float v=noise(w*6.+time*.18)*.75+noise(w*15.-t*.49)*.2+noise(w*31.+t*.25)*.13;
 float ribbon=(.5+.5*sin(31.*rad+5.*a+8.*v-t))*.69+.31*v;
 float veins=pow(ribbon,3.)*smoothstep(.15,.81,d);
 float fringe=pow(d,6.);
 float phase=smoothstep(3.9,5.,wave);
 vec3 tint=mix(vec3(1.,.205,.05),vec3(.67,.13,1.),phase);
 vec3 c=mix(vec3(.011,.019,.058),vec3(.17,.031,.24),v*.57+.36*d);
 c+=tint*(veins*1.1+.45*v*d+fringe*.94);
 c+=vec3(1.,.89,.47)*pow(d,19.);
 float pupil=abs(d-.21-.01*sin(a*4.));
 c+=tint*.32*exp(-pupil*86.);
 gl_FragColor=vec4(c,.13+veins*.62+fringe*.34);
}`
const starV=`
attribute vec3 velocity;
uniform float time;
varying float light;
void main(){
 vec3 p=position;
 float t=time*.68+velocity.x;
 float k=fract(position.y+time*velocity.y);
 p.y=k*20.-2.;
 p.x+=2.5*sin(t*.63);p.z+=1.86*cos(t);
 vec4 a=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*a;
 float size=clamp(61./max(1.,-a.z),.5,3.7);
 light=sin(3.14159265*k)*(.53+.23*cos(t*3.1))*smoothstep(1.9,6.5,-a.z);
 gl_PointSize=velocity.z*size;
}`
const starF=`
uniform vec3 hue;
varying float light;
void main(){
 vec2 uv=gl_PointCoord-.5;
 float g=max(0.,1.-length(uv)*2.);
 gl_FragColor=vec4(hue,g*g*light);
}`
// All distant ornaments live outside the lip. The player can move freely
// through the entire floor without invisible obstacles under a floating prop.
export function vista(stage){
 const g=stage.group,arena=stage.siege,clock=stage.game.world.u.tick
 const fire=arena?0xff653a:ice
 const intensity={value:1}
 const portals=new T.Group()
 g.add(portals)
 if(arena){
  const geo=new T.PlaneGeometry(8.09,8.09)
  const mat=new T.ShaderMaterial({vertexShader:apertureV,fragmentShader:apertureF,
   uniforms:{time:clock,wave:intensity},side:T.DoubleSide})
  for(let i=0;i<4;i++){
   const a=i*HALF,wind=new T.Mesh(geo,mat)
   wind.rotation.y=a
   wind.position.set(Math.sin(a)*35.82,3.55,Math.cos(a)*35.82)
   portals.add(wind)
  }
 }
 // Hand-shaped hanging obelisks and distant half-circles give the skyline depth.
 const veil=new Forge(),vein=arena?0x684c75:0x516f88
 let state=18366
 const rnd=()=>((state=Math.imul(state,1664525)+1013904223|0)>>>0)/4294967296
 for(let j=0;j<4;j++){
  const a=j*HALF
  const axis=(x,y,z)=>[Math.cos(a)*x+Math.sin(a)*z,y,Math.cos(a)*z-Math.sin(a)*x]
  if(arena){
   for(const d of [-1,1]){
    for(let i=0;i<4;i++){
     const x=(10+5.1*i)*d,h=6+2.9*Math.sin(i*1.93)+.62*i
     const plate=axis(x,h+.72,46)
     veil.bar(axis(x,-12,46),axis(x,h,46),1.72,slate,.115,.91,8)
     veil.bar(axis(x,h-.51,46),axis(x,h-.26,46),1.25,brass,.39,1.23,8)
     veil.gem(plate,[.74,2.21,.74],vein,.38)
     veil.bar(axis(x,-3,44.82),axis(x,h-.46,45.05),.086,fire,.9,.067,7)
    }
   }
   for(let i=0;i<3;i++)veil.ring(axis(0,2.2,47),17.5+.69*i,i?.062:.33,i===1?fire:brass,i?.74:.28,[0,a,0],null,Math.PI)
  }
  for(let i=0;i<16;i++){
   const x=rnd()*124-62,y=(arena?-.3:-6)+rnd()*14,z=62+rnd()*42
   if(!arena&&Math.abs(x)<23)continue
   const w=(i%3===0?2.84:.64)+rnd()*1.55
   const c=axis(x,y,z)
   veil.add(new T.DodecahedronGeometry(1,0).scale(w,w*.81,w),c,vein,[rnd(),rnd(),rnd()],.125)
   veil.bar(axis(x,y-2.9*w,z),axis(x,y-w*.33,z),.023,slate,.062,w*.83,6)
   if(i%3===0){
    veil.bar(axis(x,y+.38*w,z),axis(x,y+w*.76,z),.93*w,slate,.24,w*1.04,9)
    veil.bar(axis(x,y+w*.76,z),axis(x,y+.81*w,z),w,brass,.32,1.14*w,9)
    veil.bar(axis(x,y+.81*w,z),axis(x,y+w*1.56,z),.43*w,ivory,.046,w*.42,8)
    veil.gem(axis(x,y+1.81*w,z),[w*.36,w*.84,w*.36],fire,.63)
   }
  }
 }
 const tracery=veil.mesh(stage.mat,g)
 const motes=[],speeds=[]
 for(let i=0;i<(arena?1100:530);i++){
  motes.push(rnd()*85-42.5,rnd(),rnd()*85-42.5)
  speeds.push(rnd()*33,rnd()*.069+.029,1.56+rnd()*2.97)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(motes,3))
 geo.setAttribute('velocity',new T.Float32BufferAttribute(speeds,3))
 const mat=new T.ShaderMaterial({vertexShader:starV,fragmentShader:starF,uniforms:{time:clock,hue:{value:new T.Vector3(...(arena?[1,.48,.216]:[.51,1,1]))}},transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 const particles=new T.Points(geo,mat)
 particles.frustumCulled=false;particles.renderOrder=485;g.add(particles)
 return (t,wave)=>{
  intensity.value=wave||1
  tracery.position.y=.367*Math.sin(.65*t)
  particles.visible=stage.game.world.detail!==0
 }
}
