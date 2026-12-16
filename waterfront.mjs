import * as T from 'three'
import {Forge} from './alloy.mjs'
import sites from './cache/waterfront.json'

const pi=Math.PI,TAU=pi*2
const bob=new T.Object3D()
function blossom(){
 const f=new Forge()
 // Curled petals and a pair of notched leaves. No alpha-test cards.
 for(const ring of [0,1]){
  const petals=ring?7:9
  for(let j=0;j<petals;j++){
   const a=TAU*j/petals+ring*.27
   const points=[]
   for(let row=0;row<=5;row++)for(let col=-1;col<=1;col++){
    const t=row/5,side=col*(.012+.088*Math.sin(t*pi))
    const out=t*(ring?.162:.284)
    const height=.039+t*t*(ring?.181:.105)+side*side*6.7
    points.push(out*Math.cos(a)-side*Math.sin(a),height,out*Math.sin(a)+side*Math.cos(a))
   }
   const g=new T.BufferGeometry(),idx=[]
   for(let row=0;row<5;row++)for(let col=0;col<2;col++){
    const m=row*3+col
    idx.push(m,m+1,m+3,m+1,m+4,m+3)
   }
   g.setAttribute('position',new T.Float32BufferAttribute(points,3))
   g.setIndex(idx);g.computeVertexNormals()
   f.add(g,null,ring?0xffbdae:0xfff0db,null,.76)
  }
 }
 f.bar([0,.038,0],[0,.142,0],.036,0xffc657,1,.053,8)
 for(const k of [-1,1]){
  const d=k>0?.238:.174
  f.add(new T.CircleGeometry(d,17,k*.8,5.87),[k*.246,.024,-.15],0x3c8258,[-pi/2,0,0])
 }
 return f.geometry()
}
function lantern(){
 const f=new Forge()
 f.bar([0,-.223,0],[0,.184,0],.204,0xff8244,.892,.255,12)
 f.bar([0,.184,0],[0,.229,0],.256,0xffba69,.75,.168,12)
 f.bar([0,-.274,0],[0,-.223,0],.151,0xffb35d,.86,.202,12)
 for(const [y,r] of [[-.269,.151],[.224,.174]]){
  f.bar([0,y-.024,0],[0,y+.023,0],r,0x763f25,.04,r,12)
  f.bar([0,y-.009,0],[0,y+.004,0],r*1.036,0xffd172,.914,r*1.036,12)
 }
 for(let i=0;i<8;i++){
  const a=i*pi/4,x=Math.cos(a),z=Math.sin(a)
  f.bar([x*.204,-.222,z*.204],[x*.256,.185,z*.256],.0045,0xab4a2a,.174,.005,4)
 }
 f.bar([0,-.481,0],[0,-.251,0],.014,0xf38743,.751,.009,6)
 f.gem([0,-.487,0],[.031,.054,.031],0xffdc8a,.971)
 return f.geometry()
}
function shaders(u){
 return new T.ShaderMaterial({
  uniforms:{time:u.tick,dark:u.dark},side:T.DoubleSide,
  vertexShader:`
attribute vec3 dye;
attribute vec2 finish;
varying vec3 light,normalW,pos;
varying float shade;
uniform float time,dark;
void main(){
 vec4 pt=instanceMatrix*vec4(position,1.);
 pos=pt.xyz;
 normalW=normalize(mat3(instanceMatrix)*normal);
 float tone=fract(instanceMatrix[3].z*.2712);
 float soft=.88+.072*sin(time*3.27+pt.x*2.1)+.041*cos(pt.z*.25+time*7.13);
 light=dye*mix(vec3(.97,.81,.93),vec3(1.02,1.15,.96),tone);
 shade=finish.x*soft;
 gl_Position=projectionMatrix*modelViewMatrix*pt;
}`,
  fragmentShader:`
varying vec3 light,normalW,pos;
varying float shade;
uniform float dark;
void main(){
 float v=abs(dot(normalize(cameraPosition-pos),normalize(normalW)));
 float warmth=.435+.38*v+.23*max(normalW.y,0.);
 vec3 col=light*warmth*mix(1.04,.43,dark);
 float lit=shade*dark;
 col+=lit*(.85*light+vec3(.3,.161,.052)*v);
 gl_FragColor=vec4(col,lit);
}`
 })
}
// Each sprite uses the same instance transform as the corresponding light.
// Offset in view space so it stays round in the main camera and in reflections.
function glow(core,u){
 const plane=new T.PlaneGeometry(1,1)
 const haze=new T.InstancedMesh(plane,new T.ShaderMaterial({
  uniforms:{dark:u.dark},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
varying vec2 st;
varying vec3 hue;
uniform float dark;
void main(){
 vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,.021,0.,1.);
 float s=length(instanceMatrix[0].xyz);
 float k=clamp(-p.z*.033,1.65,6.4)*s;
 hue=mix(vec3(1.,.21,.043),vec3(1.,.69,.173),fract(instanceMatrix[3].z*.2712));
 p.xy+=position.xy*k;p.z+=s*.31;
 st=uv*2.-1.;gl_Position=projectionMatrix*p;
}`,
  fragmentShader:`
uniform float dark;
varying vec2 st;
varying vec3 hue;
void main(){
 float d=dot(st,st);
 float alpha=exp(-d*6.1)*.36+exp(-d*39.)*.46;
 gl_FragColor=vec4(hue,dark*alpha);
}`
 }),core.instanceMatrix.count)
 haze.instanceMatrix=core.instanceMatrix;haze.frustumCulled=false;haze.renderOrder=19
 return haze
}
export class Waterfront{
 constructor(g){
  this.g=g
  this.group=new T.Group()
  this.group.name='湖上花灯'
  const mat=shaders(g.world.u)
  const water=this.lotuses=new T.InstancedMesh(blossom(),mat,sites.length)
  const sky=this.lamps=new T.InstancedMesh(lantern(),mat,128)
  for(const obj of [water,sky]){
   obj.instanceMatrix.setUsage(T.DynamicDrawUsage);obj.frustumCulled=false
   this.group.add(obj)
  }
  this.aura=glow(sky,g.world.u);this.foot=glow(water,g.world.u)
  this.group.add(this.aura,this.foot)
  // Keep the luminous points in the water reflection pass.
  g.scene.add(this.group)
  this.pref=document.getElementById('festival')
  try{this.pref.checked=localStorage.getItem('nanyue.lanterns')!=='off'}catch{}
  this.pref.onchange=()=>{try{localStorage.setItem('nanyue.lanterns',this.pref.checked?'on':'off')}catch{};g.needsRender=true}
 }
 update(t){
  const g=this.g,cam=g.camera.position,u=g.world.u,dark=u.dark.value
  this.group.visible=!g.cast?.home&&!g.tourMode&&this.pref.checked&&!g.trials.timed&&cam.y<116&&g.world.quality!==0
  if(!this.group.visible)return
  let n=0,m=0
  const q=g.world.quality
  const night=T.MathUtils.smoothstep(dark,.14,.69)
  for(let i=0;i<sites.length;i++){
   const [x,y,z,r]=sites[i],d=(cam.x-x)**2+(cam.z-z)**2
   if(d<Math.pow(38+20*q,2)&&(i%3!==2||d<196)){
    const k=.91+.39*Math.sin(i*47.6)
    bob.position.set(x+.08*Math.sin(.74*t+i),y+.018+.015*Math.cos(t*1.43+i),z+.09*Math.cos(t*.33+4*i))
    bob.scale.setScalar(k);bob.rotation.set(.035*Math.sin(t+i),i*4.61+.075*t,.052*Math.cos(.47*t+i))
    bob.updateMatrix();this.lotuses.setMatrixAt(n++,bob.matrix)
   }
   if(night>0&&m<128&&d<280*280&&(r>3||i%8===0)){
    const v=(t*(.009+.005*(i%5)/5)+i*.618033)%1
    const k=night*(1.09+.43*Math.cos(i*1.543))*T.MathUtils.smoothstep(v,0,.124)*(1-T.MathUtils.smoothstep(v,.838,1))
    if(k<.034)continue
    const h=2.1+v*(25+(i%8)*2.76)
    const a=i*31.76+t*.34
    bob.position.set(x+.67*Math.cos(a),y+h+.22*Math.sin(a*1.12),z+.54*Math.sin(a))
    bob.scale.setScalar(k);bob.rotation.set(.051*Math.cos(a),a*.197,.082*Math.sin(a*1.43))
    bob.updateMatrix();this.lamps.setMatrixAt(m++,bob.matrix)
   }
  }
  this.lotuses.count=this.foot.count=n
  this.lamps.count=this.aura.count=m
  this.lotuses.visible=!!n
  this.aura.visible=this.lamps.visible=!!m
  this.foot.visible=n>0&&night>.04
  if(n)this.lotuses.instanceMatrix.needsUpdate=true
  if(m)this.lamps.instanceMatrix.needsUpdate=true
 }
}
