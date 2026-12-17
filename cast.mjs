import * as T from 'three'
import {indirect} from './light-field.mjs'
import {localLights} from './surface.mjs'
import {unpack,clamp} from './packet.mjs'
import {displaySet,reach} from './implements.mjs'
import {outfit} from './alloy.mjs'
import {Stride} from './gait.mjs'
import {Plumes,finishes,unlocked} from './plumes.mjs'
import {family, familyRows, collections} from './family-data.mjs'
import {Kin} from './kin.mjs'

const V=T.Vector3,Q=T.Quaternion,PI=Math.PI,damp=T.MathUtils.damp
const neutral=new Q(),qA=new Q(),qB=new Q(),tmp=new V(),unitY=new V(0,1,0)
const $=id=>document.getElementById(id)
export const roster=[
 ['ji','林霁','摄影社',1.735,'#f9ac8c'],
 ['yan','程砚','机械师',1.806,'#f4d38a'],
 ['xing','星遥','观星师',1.74,'#b4b1ff'],
 ['yao','曜','仿生人',1.88,'#8aefe5'],
 ['lin','纪岚','田径队员',1.71,'#e2fcac'],
 ['snow','银雪','旅行者',1.77,'#95d5ff'],
 ...familyRows
]
const vertex=`
#include <common>
#include <skinning_pars_vertex>
attribute vec3 eyelid;
attribute float baked;
varying float crevice;
uniform float blink;
varying vec2 st;
varying vec3 n,p;
void main(){
 mat4 skin=skinWeight.x*getBoneMatrix(skinIndex.x)+skinWeight.y*getBoneMatrix(skinIndex.y)+skinWeight.z*getBoneMatrix(skinIndex.z)+skinWeight.w*getBoneMatrix(skinIndex.w);
 mat4 wm=modelMatrix*bindMatrixInverse*skin*bindMatrix;
 vec4 point=wm*vec4(position+eyelid*blink,1.);
 st=uv;crevice=baked;
 p=point.xyz;
 n=normalize(mat3(wm)*normal);
 gl_Position=projectionMatrix*viewMatrix*point;
}`
const fragment=`
uniform sampler2D garment, weave;
uniform vec3 sun,accent;
uniform float dark,amber,mask,filament,locks,cloth,dermis,iris,portrait,shade,flash,glitch,fade,groove,overcast;
varying vec2 st;
varying vec3 n,p;
varying float crevice;
#ifndef STUDIO
${indirect}
uniform mat4 sunA;
uniform float mapSize;
uniform highp sampler2D shadowA,lamps,lampGrid;
uniform float island;
uniform vec4 fieldSource;
uniform vec3 fieldTint;
${localLights}
float keyLight(vec3 x, vec3 nor){
 vec3 q=(sunA*vec4(x+nor*.037,1.)).xyz*.5+.5;
 if(max(abs(q.x-.5),abs(q.y-.5))>.481||q.z<.01||q.z>.99)return 1.;
 vec2 unit=vec2(.72/mapSize,0.);
 float z=q.z-.00013;
 return dot(vec4(.25),step(vec4(z),vec4(
  textureLod(shadowA,q.xy+unit,0.).r,textureLod(shadowA,q.xy-unit,0.).r,
  textureLod(shadowA,q.xy+unit.yx,0.).r,textureLod(shadowA,q.xy-unit.yx,0.).r)));
}
#endif
float grain(vec3 v){v=fract(v*.11369);v+=dot(v,v.yzx+19.19);return fract((v.x+v.y)*v.z);}
void main(){
 vec4 tex=texture2D(garment,st);
 float ink=1.;
 if(mask>.5){
  if((filament>.5||locks>.5)&&portrait>.5){
    ink=locks>.5?smoothstep(.147,.685,tex.a):smoothstep(.041,.815,tex.a);
    if(ink<.012)discard;
  }else if(tex.a<(filament>.5?.174:.366))discard;
 }
 float cut=0.;
 if(fade>.0){
   float grit=grain(floor(p*21.));
   if(grit<fade)discard;
   cut=1.-smoothstep(fade,fade+.11,grit);
 }
 vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
 vec3 V=normalize(cameraPosition-p);
 vec3 L=portrait>.5?normalize(vec3(-.86,.91,.63)):sun;
 float cloud=overcast*(1.-dark)*(1.-amber);
 float vis=1.,occ=1.;
 #ifndef STUDIO
 if(dark<.97)vis=keyLight(p,N);
 occ=.61+.39*openSky(p+N*.28+vec3(0.,.25,0.));
 #else
 cloud=0.;
 #endif
 float lam=dot(N,L),fd=clamp(dot(N,V),0.,1.);
 float d=clamp((lam+.108+.21*dermis)/(1.108+.21*dermis),0.,1.);
 float rim=pow(1.-fd,3.28);
 vec3 hemi=mix(vec3(.411,.395,.368),vec3(.73,.78,.839),N.y*.5+.5);
 vec3 key=mix(vec3(.609,.552,.469),vec3(.773,.476,.284),amber);
 vec3 light=hemi*(1.04+.28*cloud)*occ+key*d*vis*(1.-.84*cloud)+vec3(.067,.061,.054)*(1.-vis);
 if(portrait>.5){
  float bounce=max(dot(N,normalize(vec3(.51,.35,.71))),0.);
  light=hemi*.798+vec3(.663,.608,.531)*d+vec3(.151,.138,.126)*bounce+.038*fd;
 }
 light=mix(light,vec3(.325,.4,.531)*occ+d*vec3(.221,.213,.18)+.133*fd,dark);
 #ifndef STUDIO
 if(island<.5&&(dark>.03||amber>.15)){
   vec3 bulbs=artificial(p,N);
   light+=bulbs/(.85+.79*bulbs)*(.58*dark+.208*amber);
 }
 if(fieldSource.w>.01){
   vec3 dl=fieldSource.xyz-p;
   float falloff=fieldSource.w/(1.+1.25*dot(dl,dl));
   light+=fieldTint*min(.745,falloff)*(.26+.51*max(0.,dot(N,normalize(dl))));
 }
 #endif
 vec3 albedo=tex.rgb;
 float fabric=1.;
 if(cloth>.5){
  vec3 w=texture2D(weave,vec2(.13+.464*abs(fract(st.x*6.97)-.5),st.y*2.21)).rgb;
  fabric=clamp(.81+dot(w,vec3(.129,.134,.116)),.822,1.16);
  albedo*=fabric*mix(vec3(1.),accent,shade);
 }
 if(dermis>.5&&glitch<.5){
  albedo=albedo*vec3(1.023,1.,.996);
  albedo+=vec3(.019,.009,.005)*pow(max(dot(N,normalize(V+vec3(-.074,.362,.076))),0.),6.);
  albedo+=vec3(.045,.004,.003)*smoothstep(-.6,-.23,lam)*(1.-smoothstep(-.23,.3,lam));
  float fine=1.-smoothstep(.00056,.0027,max(fwidth(st.x),fwidth(st.y)));
  albedo*=1.+(grain(vec3(floor(st*2391.),.657))-.5)*fine*.046;
 }
 if(iris>.5&&glitch<.5){
  float lum=dot(albedo,vec3(.27,.58,.15));
  albedo=mix(albedo,vec3(lum)*vec3(.80,1.,1.04),.31);
  albedo=mix(albedo,vec3(.814,.843,.841),.61*smoothstep(.29,.69,lum));
 }
 if(filament>.5)albedo=mix(albedo,vec3(.142,.088,.082),.312);
 float ao=mix(.55+.45*crevice,.38+.62*crevice,cloth);
 vec3 H=normalize(V+L);
 float sheen=pow(max(0.,dot(N,H)),31.+24.*mask)*(.046+.018*dermis+.048*mask);
 vec3 col=albedo*light*ao+sheen*vis*ao*(1.-.51*dark);
 if(locks>.5){
  vec3 tangent=normalize(vec3(.013,1.,.021)-N*N.y);
  float sheenBand=pow(1.-abs(dot(tangent,H)),8.);
  col+=vec3(.073,.061,.057)*sheenBand*vis*ao*(1.-.54*dark);
 }
 if(iris>.5&&glitch<.5){
  vec3 bounce=normalize(V+normalize(vec3(-.39,.42,.83)));
  float spark=pow(max(dot(N,bounce),0.),119.);
  vec3 softbox=normalize(V+normalize(vec3(.286,.56,.87)));
  float catchlight=pow(max(dot(N,softbox),0.),412.);
  col+=vec3(.90,.94,.99)*(spark*.535+.035*fd+catchlight*.746);
 }
 vec3 edge=mix(vec3(.697,.778,.878),vec3(.351,.563,.819),dark);
 if(portrait>.5){
   float bounce=pow(max(dot(N,normalize(vec3(.75,.25,-.6))),0.),2.);
   col+=bounce*vec3(.232,.237,.235);
 }
 col+=edge*rim*(.067+.089*dark+.021*portrait)*occ;
 float emission=0.;
 if(glitch>.5){
   float lum=dot(col,vec3(.27,.58,.15));
   vec3 tissue=mix(vec3(.094,.118,.109)+vec3(.558,.534,.459)*lum,col,.36);
   col=mix(col,tissue,.66+.16*dermis);
   float f=sin(p.x*23.)+1.7*sin(p.y*9.+groove);
   float crack=pow(.5+.5*sin((p.y+p.x*.42+p.z*.29)*45.+f),24.);
   col+=accent*(.062+.491*rim+.164*crack)*(.42+d);
   col+=accent*iris*.59;
   emission=.041+.21*rim;
 }
 col+=flash*vec3(1.,.79,.59)+cut*accent;
 gl_FragColor=vec4(col,portrait>.5?ink:emission+cut*.7+flash*.3);
}`
export async function loadActors(raw){
 const buf=await unpack(raw)
 const size=new DataView(buf).getUint32(0,true),base=size+4
 const {actor,clip,pixels}=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,size)))
 function read([start,len],type=Uint8Array){return new type(buf,base+start,len/type.BYTES_PER_ELEMENT)}
 function float(a,type,s){return Float32Array.from(read(a,type),v=>v/s)}
 const maps={}
 await Promise.all(Object.entries(pixels).map(async([k,a])=>{
  const img=await createImageBitmap(new Blob([read(a)],{type:'image/webp'}),{premultiplyAlpha:'none',colorSpaceConversion:'none'})
  const tex=new T.Texture(img)
  tex.flipY=false;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=3;tex.needsUpdate=true;maps[k]=tex
 }))
 for(const data of Object.values(actor)){
  let n=0,count=0
  for(const a of data.parts){n+=a.n;count+=a.i[1]/2}
  const geo=new T.BufferGeometry(),p=new Float32Array(n*3),norm=new Int8Array(3*n),uv=new Float32Array(n*2)
  const j=new Uint8Array(n*4),w=new Uint8Array(n*4),e=new Float32Array(n*3),tri=new Uint16Array(count)
  let start=0,idx=0
  data.parts.forEach((a,part)=>{
   p.set(float(a.p,Int16Array,8192),start*3);norm.set(read(a.norm,Int8Array),start*3)
   uv.set(float(a.uv,Int16Array,16384),start*2)
   if(a.e)e.set(float(a.e,Int8Array,4800),start*3)
   const bw=read(a.s)
   for(let k=0;k<a.n;k++)for(let h=0;h<4;h++){
    j[(start+k)*4+h]=bw[k*8+h];w[(start+k)*4+h]=bw[k*8+h+4]
   }
   const ind=read(a.i,Uint16Array)
   geo.addGroup(idx,ind.length,part)
   for(let k=0;k<ind.length;k++)tri[idx++]=ind[k]+start
   a.texture=maps[a.tex];start+=a.n
  })
  const attr=(key,arr,dim,normalize=false)=>geo.setAttribute(key,new T.BufferAttribute(arr,dim,normalize))
  attr('baked',read(data.ao),1,true);attr('position',p,3);attr('normal',norm,3,true);attr('uv',uv,2)
  attr('skinIndex',j,4);attr('skinWeight',w,4,true);attr('eyelid',e,3)
  geo.setIndex(new T.BufferAttribute(tri,1))
  geo.computeBoundingBox();data.height=geo.boundingBox.max.y;data.geo=geo
 }
 for(const c of Object.values(clip)){
  c.q=float(c.q,Int16Array,32767)
  c.v=new Float32Array(read(c.v,Float32Array))
  c.stride=c.i.length*4
 }
 return {actor,clip}
}
export class Rig {
 constructor(bank,id,world,{portrait=false,glitch=false,accent,height}={}){
  this.id=id;this.clips=bank.clip
  const data=bank.actor[id],tint=new T.Color()
  const u=world.u
  const v=value=>({value})
  const common=this.u={
   lamps:u.lamps,lampGrid:u.lampGrid,island:u.island,fieldSource:u.fieldSource,fieldTint:u.fieldTint,
   sun:u.sun,weave:u.weave,skyField:u.skyField,skyBounds:u.skyBounds,sunA:u.sunA,shadowA:u.shadowA,mapSize:u.mapSize,overcast:u.overcast,
   amber:portrait?v(0):u.amber,dark:portrait?v(0):u.dark,
   portrait:v(+portrait),blink:v(0),flash:v(0),glitch:v(+glitch),accent:v(tint),fade:v(0),groove:v(0),shade:v(0)
  }
  if(accent)tint.setRGB(...accent)
  const fineHair=/ponytail|hair|short\d|long\d|braid|bob/
  const mats=data.parts.map(a=>new T.ShaderMaterial({
   defines:portrait?{STUDIO:1}:{},
   transparent:portrait&&(/^eye(brow|lash)/.test(a.name)||fineHair.test(a.name)),
   depthWrite:!portrait||!/^eye(brow|lash)/.test(a.name),
   uniforms:{...common,garment:v(a.texture),mask:v(a.a),filament:v(+/^eye(brow|lash)/.test(a.name)),locks:v(+fineHair.test(a.name)),dermis:v(+(a.name==='body')),iris:v(+(a.name==='eyes')),cloth:v(+(!a.a&&a.name!=='body'&&!a.name.includes('eye')))},
   vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide
  }))
  const mesh=this.mesh=new T.SkinnedMesh(data.geo,mats)
  this.g=new T.Group();this.g.add(mesh)
  this.nodes={}
  const bones=this.bones=data.b.map(([name,parent,x,y,z])=>{
   const obj=new T.Bone();obj.name=name;obj.position.set(x,y,z);this.nodes[name]=obj;return obj
  })
  data.b.forEach(([,parent],i)=>(parent>=0?bones[parent]:mesh).add(bones[i]))
  mesh.bind(new T.Skeleton(bones));mesh.frustumCulled=false
  mesh.boundingSphere=new T.Sphere(new V(0,.84,0),1.42)
  mesh.boundingBox=data.geo.boundingBox.clone()
  this.height=height??roster.find(r=>r[0]===id)?.[3]??1.74
  this.ratio=this.height/data.height;mesh.scale.setScalar(this.ratio)
  this.center=bones[1].position.clone()
  const heel=this.nodes.foot_l
  let heightAtBind=0
  for(let j=heel;j&&j!==mesh;j=j.parent)heightAtBind+=j.position.y
  this.sole=(heightAtBind-data.geo.boundingBox.min.y)*this.ratio
  this.toes=Math.max(.01,this.sole+this.nodes.ball_l.position.y*this.ratio)
  this.contactY=0
  this.scratch=new V();this.speed=0;this.phase=0;this.air=0;this.aim=0;this.step=0;this.blinkPhase=Math.random()*4
  this.attack=0;this.sway=0
  if(!glitch)this.gait=new Stride(this,data.parts)
  if(roster.some(r=>r[0]===this.id))this.undress=outfit(this,world,portrait)
  this.mix('idle',0)
 }
 mix(key,time,amount=1,upper=false,cycle=true){
  if(amount<.0001)return
  const c=this.clips[key],f=(cycle?time/c.t%1:clamp(time/c.t,0,1))*(c.n-1)
  const a=Math.max(0,Math.floor(f)),b=Math.min(c.n-1,a+1),t=f-a
  const ai=c.stride*a,bi=c.stride*b
  if(!upper){
   tmp.fromArray(c.v,a*3)
   tmp.lerp(this.scratch.fromArray(c.v,b*3),t).multiplyScalar(this.center.y).add(this.center)
   this.bones[1].position.lerp(tmp,amount)
  }
  for(let i=0;i<c.i.length;i++){
   const id=c.i[i]
   if(upper&&id<10)continue
   qA.fromArray(c.q,ai+i*4).slerp(qB.fromArray(c.q,bi+i*4),t)
   this.bones[id].quaternion.slerp(qA,amount)
  }
 }
 base(t){
  for(let i=1;i<=52;i++)this.bones[i].quaternion.identity()
  this.u.blink.value=Math.max(0,1-Math.abs((t+this.blinkPhase)%4.63-.136)/.083)
  this.u.groove.value=t*.9
  this.mix('idle',t)
  if(this.u.portrait.value){
   const turn=.054*Math.sin(t*.69+.47),angle=this.g.rotation.y+turn
   const toward=Math.max(0,Math.cos(angle))
   const yaw=-.296*Math.sin(2.22*angle)*toward+.036*Math.sin(t*1.36)+.019*Math.sin(t*4.1)
   for(const side of ['l','r'])this.nodes['eye_'+side].rotation.set(.019,yaw+(side==='l'?-.012:.012),0)
   this.nodes.head.rotateY(turn)
  }
 }
 motion(dt,t,speed,air=false,swim=false,stepDir=1){
  this.speed=damp(this.speed,speed,13,dt)
  this.air=damp(this.air,air?1:0,16,dt)
  this.phase=(this.phase+dt*(this.gait?this.gait.cadence(this.speed):clamp(this.speed/2.88,.42,1.87))*stepDir+1)%1
  const v=this.speed
  this.base(t)
  if(swim){
   this.mix('float',t);this.mix('swim',t,clamp(v*.65,0,1))
   this.mesh.position.y=.08
  }else{
   this.mesh.position.y=.045
   this.mix('walk',this.phase*this.clips.walk.t,clamp(v/.97,0,1))
   this.mix('jog',this.phase*this.clips.jog.t,clamp((v-1.83)/1.25,0,1))
   this.mix('sprint',this.phase*this.clips.sprint.t,clamp((v-4)/2.05,0,1))
   this.mix('air',t,this.air)
   const settle=(1-this.air)*(1-clamp(v/.94,0,1))
   for(const side of ['l','r']){
    const thigh=this.nodes['thigh_'+side]
    thigh.quaternion.slerp(neutral,.36*settle)
    thigh.rotateZ((side==='l'?-1:1)*.065*settle)
    this.nodes['calf_'+side].quaternion.slerp(neutral,.42*settle)
    this.nodes['foot_'+side].quaternion.slerp(neutral,.28*settle)
   }
   this.gait?.apply(t)
   // Imported clips have several different shoe heights and step lengths.
   // Calibrate each foot from its bind pose, retaining the airborne phase.
   let low=Infinity
   this.mesh.position.y=0
   this.g.updateWorldMatrix(true,false)
   const floor=this.g.matrixWorld.elements[13]
   for(const side of ['l','r']){
    const ankle=this.nodes['foot_'+side],ball=this.nodes['ball_'+side]
    ball.updateWorldMatrix(true,false)
    low=Math.min(low,ankle.matrixWorld.elements[13]-floor-this.sole,ball.matrixWorld.elements[13]-floor-this.toes)
   }
   // The stride solver already places its support foot. Keep both feet
   // above the ground in the unsupported part of a running step.
   const floorLift=clamp(.007-low,-.048,.142)
   const contact=this.gait?T.MathUtils.lerp(floorLift,.005,T.MathUtils.smoothstep(v,.08,.98)):floorLift
   const blend=this.gait ? .975 : settle*.97+.58*(1-settle)
   this.contactY=T.MathUtils.lerp(this.contactY,contact,blend)
   this.mesh.position.y=T.MathUtils.lerp(this.contactY,.046,this.air)
  }
  for(let i=55;i<this.bones.length;i++){
   const b=this.bones[i]
   b.rotation.x=Math.sin(t*2.7+i*.22)*.013+.033*v
   b.rotation.z=Math.cos(t*3.8+i*.17)*(.014+v*.005)
  }
 }
 equip(finish,portrait=false){
  if(finish&&!this.wings)this.wings=new Plumes(this,portrait)
  this.wings?.select(finish)
 }
 pose(g,dt){
  if(this.wings)this.wings.mesh.visible=!!g.cast.finish&&!g.tourMode
  this.wings?.tick(g.sceneTime,this.air+Math.min(.7,this.speed*.1),g.sim.swim?.32:g.gear?.active?.72:1)
  const s=g.sim,t=g.sceneTime,gear=g.gear,armed=!!gear?.active&&!g.walkers?.conversing
  const walkback=armed&&s.vel.x*Math.sin(g.yaw)+s.vel.z*Math.cos(g.yaw)>.7
  this.motion(dt,t,g.speed||0,!s.grounded,s.swim,walkback?-1:1)
  this.aim=damp(this.aim,armed?1:0,18,dt)
  if(this.aim>.01&&!s.swim){
   const staff=gear?.index===2
   this.mix(staff?'carry':'aim',t,this.aim*(staff?.44:1),true)
   if(!staff)this.mix('aim',0,.88*this.aim*(1-clamp(this.speed*.6,0,1)),true)
   const stab=gear?.slashAge??1
   if(staff&&stab<.72)this.mix('slash',stab*this.clips.slash.t/.72,Math.sin(PI*stab/.72)**.45,true,false)
   this.nodes.spine_03.rotateX(-clamp(g.pitch,-.8,.92)*.5*this.aim)
   this.nodes.head.rotateX(-clamp(g.pitch,-.72,.8)*.32*this.aim)
  }else if(!s.swim){
   if(g.walkers?.conversing)this.mix('talk',t,.76,true)
   const since=g.arcana.clock-g.arcana.lastCast
   if(g.arcana.active&&since<.62)this.mix('cast',since*this.clips.cast.t/.62,Math.sin(PI*clamp(since/.62,0,1))**.5,true,false)
   if(g.items.held||g.slot===1||g.slot>=7)this.mix('aim',0,.96,true)
   if(g.throwing)this.mix('hit',(t-g.lastThrow)*1.6,.82,true,false)
  }
  this.g.rotation.y=PI
  if(g.inHand&&!s.swim){
   const ball=g.handBall
   for(const side of [-1,1]){
    const at=new V(side*.153,-.027,.029).applyAxisAngle(unitY,g.yaw).add(ball)
    reach(this,side===1?'r':'l',at)
   }
  }
 }
 dispose(){this.wings?.dispose();this.undress?.();this.mesh.skeleton.dispose();for(const m of this.mesh.material)m.dispose();this.g.removeFromParent()}
}


// Show the very same skinned mesh as the in-world player, including its face
// and movement clips. The portrait viewport is independent of world time.
export class Cast {
 constructor(game,bank){
  this.g=game;this.bank=bank
  this.index=0
  this.finish=0
  try{
   const pick=Number(localStorage.getItem('nanyue.wings'))
   if(unlocked(game.trials.records).includes(pick))this.finish=pick
  }catch{}
  try{const key=localStorage.getItem('nanyue.actor'),k=roster.findIndex(x=>x[0]===key);if(k!==-1)this.index=k}catch{}
  this.anchor=new T.Group();this.anchor.rotation.set(1.61,0,0);this.anchor.position.set(0,0,-.24)
  for(const [device] of game.effect.devices)this.anchor.add(device)
  this.select(this.index)
  this.picks=[0,...collections.slice(1).map((_,j)=>roster.findIndex(r=>family[r[0]]?.group===j+1))]
  for(const [group,label] of collections.entries()){
   const button=document.createElement('button')
   button.dataset.group=group
   button.setAttribute('aria-label',label)
   button.textContent=label
   button.onclick=()=>this.preview(this.picks[group])
   $('actorGroups').append(button)
  }
  const strip=$('roster')
  for(const [i,[key,label,role,height,color]] of roster.entries()){
   const b=document.createElement('button')
   b.dataset.actor=key;b.dataset.section=family[key]?.group||0;b.style.setProperty('--lineup',color)
   b.innerHTML='<i></i><span>'+label+'</span><small>'+(family[key]?.emote||role)+'</small>'
   b.onclick=()=>this.preview(i)
   strip.append(b)
  }
  $('confirmActor').onclick=()=>{
   this.finish=this.tryFinish
   const change=this.index!==this.demoIndex
   this.select(this.demoIndex)
   if(change&&this.actor.pet&&!this.g.sim.fly&&!this.g.trials.kind)this.g.setMode(0)
   this.g.pilot.close()
  }
  $('wingView').onclick=()=>{
   const options=unlocked(game.trials.records)
   this.tryFinish=options[(options.indexOf(this.tryFinish)+1)%options.length]
   this.zoom=false;this.demo.equip(this.tryFinish,true)
   this.refresh()
  }
  $('poseView').onclick=()=>{this.sport=!this.sport;this.refresh()}
  $('laughView').onclick=()=>{
   if(!this.demo.laugh)return
   this.demo.laugh()
   this.zoom=false;this.sport=false;this.refresh()
  }
  $('crawlView').onclick=()=>{
   if(!this.demo.laugh)return
   this.demo.crawl=!this.demo.crawl
   this.zoom=false;this.angle=this.demo.crawl?(this.demo.pet.frog?.965:.57):-.31
   this.refresh()
  }
  $('zoomView').onclick=()=>{this.zoom=!this.zoom;this.refresh()}
  for(const a of document.querySelectorAll('[data-wardrobe]'))a.onclick=()=>game.panel('wardrobe')
  this.view=$('figure')
  this.view.onpointerdown=e=>{this.view.setPointerCapture(e.pointerId);this.grab=e.clientX}
  this.view.onpointermove=e=>{
   if(!this.view.hasPointerCapture(e.pointerId))return
   this.angle+=(e.clientX-this.grab)*.012;this.grab=e.clientX
  }
  this.view.ondblclick=()=>{this.zoom=!this.zoom;this.refresh()}
  this.scene=new T.Scene()
  this.kit=displaySet(this.scene,game.world)
  const change=kind=>{
   if(this.intro===kind)return
   this.intro=kind;game.needsRender=true
  }
  for(const button of document.querySelectorAll('#lobby button')){
   const preset=button.id==='play'?0:button.dataset.rift==='siege'?1:button.dataset.rift==='split'?2:-1
   button.addEventListener('pointerenter',()=>change(preset))
   button.addEventListener('focus',()=>change(preset))
  }
  $('lobby').addEventListener('pointerleave',()=>change(-1))
  this.cam=new T.PerspectiveCamera(31,1,.05,24)
  this.timer=0
 }
 createActor(id,portrait=false){
  const {world}=this.g
  if(!family[id])return new Rig(this.bank,id,world,{portrait})
  return new Kin(world,{id,portrait})
 }
 keyHints(){
  const a=this.actor,d=a.pet
  if(!d)return ''
  const alt=a.crawl?d.alt:d.low
  $('lowHint').textContent=alt
  const emote=d.emote
  $('emoteHint').textContent=emote
  $('moodHint').hidden=!a.temper
  for(const [name,action] of [['KeyI',alt],['KeyO',emote]]){
   const b=document.querySelector('#touch [data-key="'+name+'"]')
   b.ariaLabel=d.name+' · '+action
   b.textContent=action.length<=2?action:name==='KeyO'?d.frog&&emote.endsWith('笑')?'笑':emote.slice(0,2):d.frog?(a.crawl?'站':'趴'):a.crawl?'起身':'伏下'
  }
  return 'I '+alt+'　O '+emote
 }
 select(index){
  const [key,label]=roster[index]
  this.anchor.removeFromParent()
  this.actor?.dispose()
  this.index=index
  const actor=this.actor=this.createActor(key)
  if(actor.pet&&this.demo?.id===key)actor.crawl=this.demo.crawl
  this.g.student.group.add(actor.g)
  actor.equip(this.finish)
  actor.nodes.hand_r.add(this.anchor)
  actor.g.rotation.y=PI
  $('actorName').textContent=label
  document.body.classList.toggle('frogActor',!!actor.pet)
  this.keyHints()
  try{localStorage.setItem('nanyue.actor',key);localStorage.setItem('nanyue.wings',String(this.finish))}catch{}
  this.g.needsRender=true
 }
 act(key){
  const g=this.g,actor=this.actor
  if(!actor.pet)return
  if(g.trials.kind||g.sim.fly||g.sim.swim||g.items.held){
   g.say('回到地面并空出双手后再试',2)
   return
  }
  if(g.mode!==0)g.setMode(0)
  if(g.gear.active||g.arcana.active||g.slot)g.setTool(0)
  if(key==='KeyI'){
   actor.crawl=!actor.crawl
   g.guide(this.keyHints(),3)
  }else{
   actor.laugh();this.keyHints()
  }
 }
 refresh(){
  const d=this.demo.pet
  $('laughView').hidden=$('crawlView').hidden=!d
  if(d){
   $('crawlView').textContent=this.demo.crawl?d.alt:d.low
   $('laughView').textContent=d.emote
  }
  $('wardrobe').classList.toggle('mascot',!!d)
  $('poseView').textContent=this.sport?'站立':'跑动'
  $('zoomView').textContent=this.zoom?'全身':'近看'
  $('wingView').textContent=this.tryFinish?'星翼 · '+finishes[this.tryFinish]:'试穿星翼'
  $('wingView').setAttribute('aria-pressed',String(!!this.tryFinish))
  const label=roster[this.demoIndex][1]
  $('confirmActor').textContent=this.index===this.demoIndex?this.finish===this.tryFinish?'继续使用':'保存装扮':'选用'+label
 }
 preview(i){
  this.demoIndex=i
  const [key,label,role,,color]=roster[i]
  const buttons=$('roster').children,section=family[key]?.group||0
  this.picks[section]=i
  for(const b of $('actorGroups').children)b.setAttribute('aria-pressed',String(+b.dataset.group===section))
  for(let k=0;k<buttons.length;k++){
   buttons[k].hidden=+buttons[k].dataset.section!==section
   buttons[k].setAttribute('aria-pressed',String(i===k))
  }
  $('roster').style.setProperty('--slots',buttons.length?Array.from(buttons).filter(b=>!b.hidden).length:6)
  if(this.demo?.id!==key){
   this.demo?.dispose()
   this.demo=this.createActor(key,true)
   this.zoom=false;this.sport=false
   if(this.actor.id===key&&this.demo.pet)this.demo.crawl=this.actor.crawl
   this.scene.add(this.demo.g)
  }
  $('actorCaption').textContent=label
  $('actorRole').textContent=role
  $('wardrobe').style.setProperty('--pick',color)
  this.demo.equip(this.tryFinish,true)
  this.angle=-.31
  this.refresh()
 }
 show(name){
  this.active=name==='wardrobe'||name==='lobby'
  this.home=name==='lobby';this.intro=-1
  if(!this.active){this.view.hidden=true;return}
  $(this.home?'heroFigure':'dressFigure').append(this.view)
  this.view.hidden=false
  this.tryFinish=this.finish
  this.preview(this.index)
  this.sport=false;this.zoom=false;this.refresh()
  if(!this.renderer){
   this.renderer=new T.WebGLRenderer({canvas:this.view,alpha:true,antialias:true,powerPreference:'low-power'})
   this.renderer.setClearColor(0x000000,0)
   this.renderer.setPixelRatio(Math.min(1.6,devicePixelRatio*1.18))
  }
  this.previewFrame(.015,true)
 }
 previewFrame(dt,force=false){
  if(!this.active)return
  this.budget=(this.budget||0)+dt
  if(!force&&this.budget<1/45)return
  dt=this.budget;this.budget=0
  const w=this.view.clientWidth,h=this.view.clientHeight
  if(!w||!h)return
  const cam=this.cam,rig=this.demo
  if(this.lastW!==w||this.lastH!==h){
   this.lastW=w;this.lastH=h
   cam.aspect=w/h
   this.renderer.setSize(w,h,false);cam.updateProjectionMatrix()
  }
  this.timer+=dt
  rig.motion(dt,this.timer,this.sport?5.73:0)
  if(rig.wings)rig.wings.mesh.visible=!!rig.finish&&!(rig.temper?.weights.angel>.061)
  rig.wings?.tick(this.timer,this.sport?.69:0,this.home?.51:.772)
  rig.g.rotation.y=this.angle+Math.sin(this.timer*.69)*.14
  const H=rig.height,frog=rig.pet?.frog,low=frog?rig.crouch:0
  let center=frog?T.MathUtils.lerp(H*(this.home?.638:this.zoom?.774:.449),.359,low):H*(this.home?.707:this.zoom?.787:this.tryFinish?.516:.479)
  let dist=frog?T.MathUtils.lerp(H*(this.home?1.63:this.zoom?1.18:this.tryFinish?2.39:2.342),this.zoom?2.12:3.05,low):H*(this.home?1.466:this.zoom?.856:this.tryFinish?2.263:2.145)
  let width=this.tryFinish&&!this.home&&!this.zoom?3.22:frog?(2.2+low*.893)*(this.zoom?.54:1):this.zoom?.39:this.home?1.02:.83
  if(rig.pet&&!frog){
   const four=rig.bind.leg_forel!=null
   const eye=rig.focus||H*.64
   const swell=rig.laughing*(rig.pet.shape==='egg'?.175:rig.pet.shape==='bunny'?.122:rig.pet.shape==='whale'?.107:0)
   const depth=four?.616:.317
   center=this.home?H*.596:this.zoom?eye-.055:H*.473+.35*swell
   center-=rig.crouch*(four?.076:.051)
   dist=(this.home?H*1.723:this.zoom?1.339:H*2.317+.16)+depth
   dist+=swell
   // Leave room for the swinging tail when rotating the full-body preview.
   if(!this.home&&!this.zoom&&rig.pet.shape==='pup'){dist+=.34;width+=.36}
   width=this.zoom?1.49:this.tryFinish&&!this.home?3.88:this.home?1.713:2.761
  }
  if(rig.temper&&!this.zoom){
   const lift=rig.temper.weights.angel+rig.temper.weights.aura
   center+=lift*.092
   dist+=lift*.452; width+=lift*.819
  }
  if(frog&&rig.id==='jumpwa'&&!this.zoom)center+=.094*rig.laughing
  cam.position.set(0,center+.06,Math.max(dist,width/cam.aspect))
  cam.lookAt(0,center,0)
  this.kit(rig,this.timer,this.home,this.intro)
  this.renderer.render(this.scene,cam)
 }
}

