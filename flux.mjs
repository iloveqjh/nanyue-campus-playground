// Transient strokes are batched into one streaming triangle list, including the
// flight trails, light rings and particles of all concurrent encounters.
import * as T from 'three'
import {FractureFX} from './fracture-effects.mjs'
const V=T.Vector3,TAU=Math.PI*2,up=new V(0,1,0)
const sat=t=>Math.max(0,Math.min(1,t)),rnd=Math.random
const va=new V(),vb=new V(),vc=new V(),vd=new V(),ve=new V()
export const glow=[[.16,1,.96],[1,.397,.084],[.667,.325,1],[1,.19,.32],[.48,1,.218],[1,.883,.417]]
const white=[1,.979,.894]
export class Flux {
 constructor(g){
  this.game=g;this.group=new T.Group()
  this.group.name='裂隙 · 光带与余烬'
  g.scene.add(this.group);g.world.extras.push(this.group)
  this.list=[];this.sparks=[];this.flares=[];this.count=0;this.clock=0
  const geo=this.geo=new T.BufferGeometry()
  const plane=(k,n)=>{const a=new T.BufferAttribute(new Float32Array(43008*n),n).setUsage(T.DynamicDrawUsage);geo.setAttribute(k,a);return a}
  this.p=plane('position',3);this.c=plane('pigment',4);this.st=plane('uv',2)
  const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,forceSinglePass:true,
   vertexShader:`attribute vec4 pigment;varying vec4 c;varying vec2 st;
   void main(){st=uv;c=pigment;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec4 c;varying vec2 st;
   void main(){float k=max(0.,1.-dot(st,st));gl_FragColor=vec4(c.rgb,c.a*k*k);}`
  })
  this.mesh=new T.Mesh(geo,mat);this.mesh.frustumCulled=false;this.mesh.renderOrder=945
  this.group.add(this.mesh);this.mesh.visible=false
  this.fracture=new FractureFX(g,this)
  this.right=new V();this.top=new V();this.eye=g.camera.position
 }
 clear(){this.fracture.clear();this.list.length=this.sparks.length=0;this.count=0;this.mesh.visible=false}
 effect(fn,max,delay=0){
  if(this.list.length>384)this.list.shift()
  this.list.push({fn,t:-delay,max})
 }
 corner(p,c,a,x=0,y=0){
  const i=this.count++
  this.p.setXYZ(i,p.x,p.y,p.z);this.c.setXYZW(i,c[0],c[1],c[2],a);this.st.setXY(i,x,y)
 }
 patch(a,b,c,d,hue,alpha,blur){
  if(this.count>43000||alpha<=.001)return
  this.corner(a,hue,alpha,-blur,-1);this.corner(b,hue,alpha,blur,-1);this.corner(c,hue,alpha,blur,1)
  this.corner(a,hue,alpha,-blur,-1);this.corner(c,hue,alpha,blur,1);this.corner(d,hue,alpha,-blur,1)
 }
 dot(p,r,c,a,ratio=1){
  va.copy(p).addScaledVector(this.right,-r).addScaledVector(this.top,-r*ratio)
  vb.copy(va).addScaledVector(this.right,r*2)
  vc.copy(vb).addScaledVector(this.top,r*2*ratio)
  vd.copy(va).addScaledVector(this.top,r*2*ratio)
  this.patch(va,vb,vc,vd,c,a,1)
 }
 beam(a,b,r,c,alpha,r2=r){
  const axis=ve.subVectors(b,a).cross(va.subVectors(a,this.eye)).normalize()
  va.copy(a).addScaledVector(axis,r);vb.copy(b).addScaledVector(axis,r2)
  vc.copy(b).addScaledVector(axis,-r2);vd.copy(a).addScaledVector(axis,-r)
  this.patch(va,vb,vc,vd,c,alpha,0)
 }
 ring(p,r,thickness,c,alpha,axis=up,phase=0,len=TAU,segments=46){
  const x=new V(0,0,1)
  if(Math.abs(axis.z)>.9)x.set(1,0,0)
  x.cross(axis).normalize();const y=x.clone().cross(axis).normalize()
  const at=(d,v)=>v.copy(p).addScaledVector(x,r*Math.cos(d)).addScaledVector(y,r*Math.sin(d))
  const a=at(phase,new V()),b=new V()
  for(let i=1;i<=segments;i++){
   at(phase+i/segments*len,b);this.beam(a,b,thickness,c,alpha);a.copy(b)
  }
 }
 motes(p,c,n,r,speed,g=5,life=.62){
  const room=450-this.sparks.length
  for(let i=0;i<Math.min(n,room);i++){
   const v=new V(rnd()-.5,rnd()-.37,rnd()-.5).normalize().multiplyScalar(speed*(.24+.76*rnd()))
   this.sparks.push({p:p.clone(),v,c:rnd()>.77?white:c,t:0,g,life:life*(.46+rnd()*.75),r:r*(.5+rnd())})
  }
 }
 flash(p,c,size,t=.22){
  this.effect(k=>{
   this.dot(p,size*(.6+k*.58),c,1-k)
   this.dot(p,size*.37,white,(1-k)**2*1.8)
   this.dot(p,size*1.26,c,.67*(1-k),.052)
  },t)
 }
 tracer(start,end,idx,big=false){
  const c=glow[idx],d=start.distanceTo(end)
  this.flash(start,c,.34,.116)
  this.effect(k=>{
   const a=start.clone().lerp(end,k*.56),v=1-k
   this.beam(a,end,big?.25:.082,c,v)
   this.beam(a,end,big?.051:.022,white,v)
   this.dot(end,.72,c,v)
  },big?.28:.116)
  if(big)for(let j=0;j<5;j++){
   const p=start.clone().lerp(end,(j+1)/6),n=end.clone().sub(start).normalize()
   this.effect(k=>this.ring(p,.13+.47*k,.06,c,1-k,n,0,TAU,20),.31,j*.015)
  }
 }
 bolt(a,b,c,duration,hit){
  const dir=b.clone().sub(a).normalize(),x=dir.clone().cross(up).normalize(),y=dir.clone().cross(x)
  let past=a.clone()
  this.flash(a,c,1.1)
  this.effect((k,t)=>{
   const at=a.clone().lerp(b,k)
   this.beam(past,at,.16,c,1,.25)
   this.beam(a.clone().lerp(b,Math.max(0,k-.21)),at,.031,c,.89,.26)
   this.dot(at,.84,c,1.24);this.dot(at,.28,white,2)
   for(const side of [-1,1]){
    const trail=at.clone()
    for(let j=0;j<13;j++){
     const ang=t*21-j*.35
     const next=at.clone().addScaledVector(dir,-j*.234).addScaledVector(x,side*.232*Math.cos(ang)).addScaledVector(y,side*.232*Math.sin(ang))
     this.beam(trail,next,.055,c,(13-j)*.102);trail.copy(next)
    }
   }
   past=at
   if(k===1)hit()
  },duration)
 }
 burst(p,i,r=1){
  const c=glow[i]
  this.flash(p,c,r*1.4,.37)
  this.motes(p,c,Math.min(112,Math.floor(r*22+9)),.05+.012*r,3+r*3.4,10,.47+r*.104)
  const offsets=Array.from({length:7},()=>new V(rnd()-.5,rnd()-.35,rnd()-.5).multiplyScalar(r*1.16))
  this.effect(k=>{
   const fade=(1-k)**1.7,scale=1-(1-k)**3
   this.ring(p,r*scale,.034+r*.071*(1-k),c,1-k)
   if(r>1.4){
    this.ring(p,r*scale*.86,.083,c,1-k,this.right)
    this.ring(p,r*scale*.82,.153,c,fade,new V(.65,.41,.2).normalize())
   }
   for(const offset of offsets){
    const a=p.clone().addScaledVector(offset,scale)
    this.dot(a,(.2+k)*r*.74,c,fade*.68)
    this.beam(a,a.clone().addScaledVector(offset,.7),.036*r,c,fade*.73,.004)
   }
  },.48+r*.039)
 }
 rend(p,dir,r,h){
  const c=glow[2],right=new V(-dir.z,0,dir.x).normalize()
  const ang=up.clone().addScaledVector(right,.24).normalize()
  const side=right.addScaledVector(up,-.24).normalize()
  const a=p.clone().addScaledVector(ang,-h),b=p.clone().addScaledVector(ang,h)
  const pause=.098
  this.effect(k=>{
   const end=b.clone().lerp(a,sat(k*5.6)),alpha=(1-k)**.65
   this.beam(b,end,(1-k)*r*.34,c,.61*alpha)
   this.beam(b,end,(1-k)*r*.064,white,1.54*alpha)
   for(const q of [1,-1]){
    let old=b
    for(let j=1;j<=16;j++){
     const f=j/16,v=b.clone().lerp(end,f).addScaledVector(side,q*Math.sin(f*3.14)*r*(.12+k*.94))
     this.beam(old,v,(1-k)*r*.038,c,alpha);old=v
    }
   }
  },.92)
  this.effect(k=>{
   const axis=dir.clone()
   for(let i=0;i<3;i++)this.ring(p,r*(.46+i*.19+k*.55),.014*r,c,(1-k)*.95,axis,k*(i+1)*2.8+i*2,5.28)
  },.78,pause)
  for(let j=0;j<9;j++){
   const point=b.clone().lerp(a,j/8)
   this.effect(k=>{if(k===1){this.flash(point,c,r*.53);this.motes(point,c,14,.072,r*1.21,2,.89)}},.001,pause+j*.024)
  }
 }
 tick(dt){
  this.count=0;this.clock+=dt
  this.fracture.tick(dt)
  this.right.set(1,0,0).applyQuaternion(this.game.camera.quaternion)
  this.top.set(0,1,0).applyQuaternion(this.game.camera.quaternion)
  for(let i=this.list.length-1;i>=0;i--){
   const e=this.list[i]
   e.t+=dt
   if(e.t<0)continue
   e.fn(sat(e.t/e.max),e.t)
   if(e.t>=e.max)this.list.splice(i,1)
  }
  for(let i=this.sparks.length-1;i>=0;i--){
   const e=this.sparks[i]
   e.t+=dt
   if(e.t>=e.life){this.sparks[i]=this.sparks[this.sparks.length-1];this.sparks.pop();continue}
   const a=1-e.t/e.life
   const old=e.p.clone().addScaledVector(e.v,-.023)
   e.p.addScaledVector(e.v,dt);e.v.y-=e.g*dt
   this.dot(e.p,e.r*2.2,e.c,.54*a);this.beam(old,e.p,e.r*.12,e.c,a,e.r*.65)
  }
 }
 flush(){
  this.mesh.visible=this.count>0
  if(this.count){
   this.geo.setDrawRange(0,this.count)
   for(const a of [this.p,this.c,this.st]){
    a.clearUpdateRanges();a.addUpdateRange(0,this.count*a.itemSize);a.needsUpdate=true
   }
  }
 }
}

