import * as T from 'three'
import {Shape} from './models.mjs'
import {clamp} from './packet.mjs'
const V=T.Vector3,PI=Math.PI,TAU=2*PI
const tones={carve:'ffb46b',gravity:'36ebdc',pulse:'ff943b',hush:'bc92ff',crack:'e2b48a',splash:'91e9f9',grab:'e4f6c5'}
const keys=['gravity','pulse','hush']
const unit=c=>new T.Color('#'+c)
const sat=x=>clamp(x,0,1)
function artifact(game,key){
 const group=new T.Group(),parts=new T.Group()
 const paint=game.paint,shader=game.world.shader
 const metal=paint.get('224357',0,14),gold=paint.get('eea54e',0,14)
 const col=paint.get(tones[key],1.2),light=paint.get('ffefcf',1.46)
 const gloss=paint.get(key==='gravity'?'269295':key==='pulse'?'d45421':'7954da',.05,14)
 const draw=(parent,shape)=>{const m=new T.Mesh(shape.mesh(),shader);parent.add(m);return m}
 const sleeve=new Shape(paint)
 sleeve.cylinder(metal,[0,-.206,0],.074,.069,.147)
 for(const y of [-.144,-.216,-.269])sleeve.cylinder(gold,[0,y,0],.076,.076,.012)
 for(let j=0;j<8;j++){
  const a=TAU*j/8,rot=[0,a,0]
  sleeve.box(col,[.071*Math.sin(a),-.179,.071*Math.cos(a)],.018,.052,.009,.002,rot)
  sleeve.box(gloss,[.073*Math.sin(a),-.245,.073*Math.cos(a)],.037,.043,.014,.004,rot)
 }
 sleeve.oval(metal,[0,-.295,.006],[.056,.081,.059])
 for(let j=0;j<4;j++){
  const x=(j-1.5)*.021
  sleeve.rod(gloss,[x,-.324,.018],[x,-.379,.028-Math.abs(j-1.5)*.011],.013)
  sleeve.oval(gold,[x,-.378,.028-Math.abs(j-1.5)*.011],[.012,.01,.013])
 }
 sleeve.rod(gloss,[-.03,-.28,-.032],[-.057,-.35,-.033],.023)
 draw(group,sleeve)
 parts.position.set(0,-.513,-.003);group.add(parts)
 const core=new Shape(paint)
 if(key==='carve'){
  core.add(new T.OctahedronGeometry(.034),light)
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
   const piece=new Shape(paint),caseMat=paint.get(x*y*z>0?'226166':'429693',.036,14)
   piece.box(caseMat,[0,0,0],.068,.068,.068,.006)
   for(const [point,w,h,d] of [[[x*.034,0,0],.003,.049,.049],[[0,y*.034,0],.049,.003,.049],[[0,0,z*.034],.049,.049,.003]]){
    piece.box(col,point,w,h,d)
    piece.box(metal,point,...[w,h,d].map(n=>n<.01?.004:n*.78))
   }
   piece.box(gold,[x*.029,y*.029,z*.029],.017,.017,.017,.003)
   const shard=draw(parts,piece)
   shard.userData.corner=[x,y,z]
  }
  for(const axis of [[1,0,0],[0,1,0],[0,0,1]]){
   core.rod(col,axis.map(x=>-x*.066),axis.map(x=>x*.066),.004)
  }
 }else if(key==='gravity'){
  core.oval(gloss,[0,0,0],[.063,.063,.063])
  for(let j=0;j<4;j++){
   const a=TAU*j/4
   core.add(new T.TorusGeometry(.087,.009,9,30,1.08),gold,0,0,0,[0,.12,a])
   core.add(new T.TorusGeometry(.089,.004,8,32,1.52),col,0,0,0,[1.44,0,a])
   core.oval(light,[.103*Math.sin(a),.103*Math.cos(a),0],[.009,.009,.009])
  }
  core.add(new T.TorusGeometry(.066,.006,8,54),light,0,0,0,[.56,.43,0])
  core.add(new T.TorusGeometry(.108,.003,8,62),col,0,0,0,[.17,.84,.16])
 }else if(key==='pulse'){
  core.add(new T.IcosahedronGeometry(.047,0),light)
  for(let j=0;j<3;j++)core.add(new T.TorusGeometry(.059+j*.021,.006,8,43),j%2?gold:col,0,0,0,[j*.39,j*.4,0])
  for(let j=0;j<12;j++){
   const a=j*TAU/12
   core.box(j%3===0?light:gold,[.119*Math.sin(a),.119*Math.cos(a),0],.013,.019+.013*(j%3),.024,.002,[0,0,-a])
  }
 }else{
  core.add(new T.OctahedronGeometry(.075),gloss,0,0,0,null,[.88,1.48,.88],false)
  for(let j=0;j<6;j++){
   const a=j*TAU/6,x=.087*Math.cos(a),z=.087*Math.sin(a)
   core.add(new T.OctahedronGeometry(.019),j%2?light:col,x,0,z,null,[.69,1.53,.69],false)
   core.rod(gold,[x,0,z],[0,.129,0],.0023)
   core.rod(col,[x,0,z],[0,-.129,0],.0023)
  }
  core.add(new T.TorusGeometry(.094,.005,7,42),col,0,0,0,[1.57,0,0])
 }
 draw(parts,core)
 return {group,parts}
}
function motes(){
 const count=840,geo=new T.BufferGeometry()
 for(const [name,n] of [['position',3],['tint',3],['scale',1],['power',1]])geo.setAttribute(name,new T.BufferAttribute(new Float32Array(n*count),n).setUsage(T.DynamicDrawUsage))
 const shader=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{size:{value:920}},
  vertexShader:`uniform float size;attribute vec3 tint;attribute float scale,power;varying vec4 light;varying float dust;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    dust=scale<0.?1.:0.;
    gl_PointSize=clamp(size*abs(scale)/max(.075,-p.z),1.,dust>.5?268.:124.);
    light=vec4(tint,power);
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`varying vec4 light;varying float dust;
   void main(){vec2 q=abs(gl_PointCoord*2.-1.);float r=length(q);
    if(dust>.5){
     vec2 u=gl_PointCoord;
     float curl=.83+.11*sin(u.x*11.2+cos(u.y*19.))+.059*cos(u.y*17.-u.x*19.21);
     gl_FragColor=vec4(light.rgb,light.a*(1.-smoothstep(.035,curl,r)));
     return;
    }
    float d=min(q.x,q.y),core=1.-smoothstep(.06,.43,r);
    float flare=exp(-d*49.)*(1.-smoothstep(.15,1.,r));
    float a=(exp(-r*r*5.)*.43+.81*core+.43*flare)*light.a;
    gl_FragColor=vec4(mix(light.rgb,vec3(1.),core*.91),a);}`
 })
 const mesh=new T.Points(geo,shader);mesh.frustumCulled=false;mesh.renderOrder=201
 let i=0
 return {
  mesh,put(x,y,z,s,c,a){
   if(i>=count||a<.001)return
   geo.attributes.position.setXYZ(i,x,y,z);geo.attributes.scale.setX(i,s)
   geo.attributes.tint.setXYZ(i,c.r,c.g,c.b);geo.attributes.power.setX(i,a);i++
  },
  commit(height){
   shader.uniforms.size.value=height
   geo.setDrawRange(0,i);mesh.visible=i>0
   for(const item of Object.values(geo.attributes)){
    item.clearUpdateRanges();item.addUpdateRange(0,i*item.itemSize);item.needsUpdate=true
   }
   i=0
  }
 }
}
function halo(){
 const mesh=new T.Mesh(new T.RingGeometry(.78,1,108,1),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{intensity:{value:1},tint:{value:new T.Color()},phase:{value:0}},
  vertexShader:`varying vec2 coord;
   void main(){coord=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float intensity,phase;uniform vec3 tint;varying vec2 coord;
   void main(){
    float r=length(coord);float t=atan(coord.y,coord.x);
    float marks=step(.78,fract(t*5.72958+phase));
    float bands=smoothstep(.965,.982,r)+marks*(1.-smoothstep(.015,.025,abs(r-.873)));
    float edge=1.-smoothstep(.003,.009,abs(r-.915));
    float a=(.37*smoothstep(.78,1.,r)+bands*.65+edge*.64)*intensity;
    gl_FragColor=vec4(mix(tint,vec3(1.),bands*.63+edge*.4),a);
   }`
 }))
 mesh.visible=false;mesh.renderOrder=198;mesh.material.forceSinglePass=true;return mesh
}
function lenses(){
 const g=new T.IcosahedronGeometry(1,0)
 const attr=new Float32Array(g.attributes.position.count*3)
 for(let i=0;i<attr.length/3;i++)attr[3*i+i%3]=1
 g.setAttribute('barycentric',new T.BufferAttribute(attr,3))
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`attribute vec3 barycentric; varying vec3 edge;varying float face;
   void main(){
    edge=barycentric;
    face=dot(normal,vec3(.36,.74,-.53));
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec3 edge; varying float face;
   void main(){
    float v=min(edge.x,min(edge.y,edge.z));
    float line=1.-smoothstep(.004,fwidth(v)*1.3+.012,v);
    gl_FragColor=vec4(mix(vec3(.54,.39,.98),vec3(.93,.84,1.),line),.18+.112*face+.45*line);
   }`
 })
 const mesh=new T.InstancedMesh(g,mat,128);mesh.frustumCulled=false;mesh.count=0;mesh.renderOrder=199
 return mesh
}
export class FieldArt{
 constructor(game){
  this.game=game
  this.group=new T.Group();this.group.name='引力 · 共振 · 凝时'
  this.devices=[...keys,'carve'].map(key=>{
   const third=artifact(game,key),first=third.group.clone(true)
   game.student.sleeves[1].fore.add(first)
   first.visible=third.group.visible=false
   return [third.group,first]
  })
  this.rings=Array.from({length:7},halo)
  this.ice=lenses();this.points=motes();this.transform=new T.Object3D()
  this.colors=Object.fromEntries(Object.entries(tones).map(([k,c])=>[k,unit(c)]))
  this.bursts=[];this.group.add(...this.rings,this.ice,this.points.mesh)
  game.fields.tell=(type,p)=>this.burst(type,p)
  this.live=false;this.anim=-50
 }
 burst(type,p,surface){
  if(type==='clear'){this.bursts.length=0;return}
  if(!this.colors[type])return
  const seed=this.game.sceneTime*81.52+this.game.items.count*.11
  if(keys.includes(type)||(type==='crack'&&this.game.slot===1))this.anim=this.game.sceneTime
  const grit={stone:'dac6b9',tile:'dd9e7a',wood:'e1b989'}[surface]
  const dust=type==='crack'&&grit?unit(grit).multiplyScalar(1-this.game.world.u.dark.value*.55):null
  this.bursts.push({type,p:p.clone(),seed,t:this.game.sceneTime,dust,surface})
  if(this.bursts.length>10)this.bursts.shift()
 }
 device(time){
  const {game}=this,{student,mode,slot}=game
  const i=slot===1?3:slot-7,fp=mode===1||mode===0&&!student.group.visible
  const enabled=i>=0&&i<this.devices.length,pose=enabled&&mode!==2
  if(!game.inHand&&!game.throwing){
   student.firstArms.visible=pose&&fp
   student.sleeves[0].arm.visible=false
  }else student.sleeves[0].arm.visible=true
  for(let k=0;k<this.devices.length;k++){
   this.devices[k][0].visible=pose&&i===k&&!fp
   this.devices[k][1].visible=pose&&i===k&&fp
  }
  if(!pose)return
  const u=time-this.anim
  const reach=u<.55?Math.sin(Math.PI*u/.55):0
  if(fp){
   const {arm,fore}=student.sleeves[1]
   const base=student.firstArms
   base.quaternion.copy(game.camera.quaternion)
   base.position.set(.009,-.188+.021*reach,.017-.067*reach).applyQuaternion(game.camera.quaternion).add(game.camera.position)
   arm.rotation.set(1.09+.045*Math.sin(time*2.6)+reach*.41,-.04, .08)
   fore.rotation.set(.894+.034*Math.cos(time*2.2)-reach*.59,0, .03)
  }
  const obj=this.devices[i][fp?1:0].children[1]
  obj.rotation.set(.52+Math.sin(time*1.2)*.24,time*1.42+reach*1.18,.103+time*.361)
  if(i===3){
   for(const piece of obj.children){
    const v=piece.userData.corner
    if(!v)continue
    piece.position.fromArray(v).multiplyScalar(.041+.024*reach+.003*Math.cos(3*time))
    piece.rotation.set(v[2]*reach*.22,v[0]*reach*.18,v[1]*reach*.21)
   }
  }
  obj.position.y=-.528+.012*Math.sin(time*3.45)-reach*.119
  obj.scale.setScalar((fp?.79:1.14)*(1+.11*reach))
 }
 ring(p,size,rot,col,opacity,t){
  if(opacity<=.002||this.ringCount>=this.rings.length)return
  const m=this.rings[this.ringCount++]
  m.position.copy(p);m.scale.setScalar(size)
  m.rotation.set(...rot)
  m.visible=true
  const u=m.material.uniforms
  u.intensity.value=opacity;u.tint.value.copy(col);u.phase.value=t
 }
 update(time,dt){
  const game=this.game,f=game.fields
  const u=game.world.u,source=u.fieldSource.value,tint=u.fieldTint.value,band=u.fieldBand.value
  this.device(time)
  this.ringCount=0;this.live=false
  for(const m of this.rings)m.visible=false
  source.w=0;band.set(0,0)
  const show=(p,key,w,rad,weight)=>{
   source.set(p.x,p.y,p.z,w);tint.copy(this.colors[key]);band.set(rad,weight)
   this.live=true
  }
  if(f.attract){
   const p=f.attract.p,t=f.time-f.attract.start,c=this.colors.gravity
   const rise=sat(t*4)
   show(p,'gravity',.646+Math.sin(time*8)*.21,1.61,.11)
   for(let j=0;j<3;j++)this.ring(p,(1.35+j*.25)*(.77+rise*.23),[1.55+.38*Math.sin(t*2+j*2),.31*Math.cos(t*2+j),t*1.41+j],c,.7,t*.77)
   for(let j=0;j<101;j++){
    const a=j*2.4+t*3.2,b=1-(j*.017+t*.67)%1
    const r=.18+b*1.94
    this.points.put(p.x+r*Math.cos(a),p.y+(.31+.77*b)*Math.sin(a*2.147-j),p.z+r*Math.sin(a),.085+.075*(1-b),c,.76)
   }
  }
  if(f.surge){
   const p=f.surge.p,t=f.time-f.surge.start,c=this.colors.pulse
   const r=Math.max(.02,t*12.8)
   const alpha=1-sat((t-.156)/.455)
   show(p,'pulse',alpha*2.78,r,.74*alpha)
   for(let j=0;j<4;j++)this.ring(p,r*(1-j*.097),[1.57+j*.084,Math.sin(j)*.135,j*.77+t],c,alpha*(1-j*.157),t+j)
   this.ring(p,r*.53,[.14,.3,t],c,alpha*.69,t+.63)
  }
  if(f.spark){
   const p=f.spark.p,t=f.time-f.spark.start,c=this.colors.hush
   const a=1-sat(t),k=f.spark.release?a*t**.31*1.9:1-a**3
   show(p,'hush',a*2.7,4*k,.51*a)
   for(let i=0;i<4;i++)this.ring(p,k*(2.15+i*.44),[PI*.5,i*.693,i*.73+t*.31],c,a*.71,t)
  }
  let n=0
  for(const o of game.items.records){
   if(!o.frozen)continue
   const dummy=this.transform,p=o.visual.position
   dummy.position.copy(p);dummy.quaternion.copy(o.visual.quaternion)
   dummy.scale.copy(o.r).multiplyScalar(1.52+Math.sin(o.id+time*2.5)*.039)
   dummy.updateMatrix();this.ice.setMatrixAt(n++,dummy.matrix)
   for(let i=0;i<4;i++){
    const a=TAU*i/4+o.id+time*.41
    this.points.put(p.x+1.33*o.r.x*Math.cos(a),p.y+o.r.y*.84*Math.sin(a*3),p.z+1.37*o.r.z*Math.sin(a),.083,this.colors.hush,.82)
   }
  }
  this.ice.count=n;this.ice.visible=n>0
  if(n)this.ice.instanceMatrix.needsUpdate=true
  for(const e of this.bursts){
   const t=time-e.t,c=this.colors[e.type],p=e.p
   const water=e.type==='splash',strong=keys.includes(e.type),crack=e.type==='crack'
   if(e.dust&&t<.94){
    const fade=(1-t/.94)*sat(23*t)
    for(let j=0;j<14;j++){
     const a=j*2.4+e.seed,r=(.54+t*.78)*(.55+Math.sin(j*.77)*.45)
     this.points.put(p.x+Math.cos(a)*r,p.y+.52*Math.sin(a*3.3)+t*.54,p.z+Math.sin(a)*r,-(.44+t*1.14+Math.sin(a)*.157),e.dust,.206*fade)
    }
   }
   const duration=strong?.921:water?.71:crack?.575:.33
   if(t>=duration)continue
   const a=1-t/duration
   this.live=true
   for(let i=0;i<(strong?108:crack?e.surface==='wire'?21:41:water?38:16);i++){
    const angle=i*2.337+e.seed
    const speed=(1+Math.sin(i*73.56)*.7)*(strong?3.73:water?.86:2.23)
    const r=speed*t
    const y=p.y+t*(strong?3.18:2.33)*(1+Math.cos(angle*53)*.6)-t*t*5.37
    const size=(.047+Math.abs(Math.sin(angle*5))*.085)*(a+.33)
    this.points.put(p.x+r*Math.cos(angle),y,p.z+r*Math.sin(angle),size,c,.97*a)
   }
  }
  this.bursts=this.bursts.filter(e=>time-e.t<1)
  this.points.commit(game.world.frame.height)
 }
}
