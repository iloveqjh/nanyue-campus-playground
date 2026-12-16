import * as T from 'three'
import {incursion} from './resonance.mjs'
import {Rig} from './cast.mjs'
import {Forge,lacquer,graphite,slate,brass} from './alloy.mjs'
import {R} from './physics.mjs'
import {glow} from './flux.mjs'
import {clamp} from './packet.mjs'
const V=T.Vector3,PI=Math.PI,TAU=2*PI,UP=new V(0,1,0)
const sub=new V(),unit=new V(),front=new V()
export const patterns=['wwwwww','wrwwrrww','bwrwrbwwwrr','wrbrwrwwbrwrw','Lwwrbwrrb']
const species={
 w:{name:'雾行者',hp:56,height:1.94,speed:1.57,reach:1.89,windup:.69,harm:10,radius:.39,worth:110,tint:[1,.127,.235],tone:0xff293e},
 r:{name:'疾行者',hp:43,height:1.72,speed:3.56,reach:1.7,windup:.51,harm:8,radius:.34,worth:145,tint:[.39,1,.115],tone:0x95f72e},
 b:{name:'重甲尸',hp:184,height:2.72,speed:1.28,reach:3.23,windup:1.02,harm:19,radius:.56,worth:250,tint:[1,.43,.05],tone:0xff7c28},
 L:{name:'裂隙领主',hp:1280,height:4.18,speed:1.87,reach:5.21,windup:1.14,harm:24,radius:.9,worth:1000,tint:[.93,.25,1],tone:0xe45cff}
}
function plates(rig,spec,material,heavy,chief){
 const color=spec.tone
 const head=new Forge(),chest=new Forge(),n=rig.nodes
 const y=n.eye_l.position.y
 for(const side of [-1,1]){
  head.orb([side*.034,y,.096],[.023,.01,.018],color,1,.12,[0,0,.32*side])
  head.orb([side*.034,y+.001,.111],[.013,.004,.005],0xfff4d8,1)
  head.line([[side*.047,y-.01,.091],[side*.037,y-.022,.096],[side*.046,y-.036,.082]],.0035,color,1)
  chest.line([[0,.215,.147],[side*.086,.15,.147],[side*.133,.176,.133],[side*.112,.09,.129]],.007,color,.95)
  chest.gem([side*.126,.246,-.058],[.035,.147,.041],color,.52,[.03,-.37,-side*.34])
  if(heavy){
   chest.orb([side*.216,.222,.012],[.125,.104,.138],graphite,.06,.31)
   chest.gem([side*.27,.29,-.04],[.079,.193,.05],color,.39,[.1,0,-side*.47])
   head.line([[side*.058,.09,0],[side*.123,.121,-.02],[side*.141,.18,-.042]],.024,slate)
   head.gem([side*.143,.213,-.045],[.021,.086,.028],color,.6)
   for(let i=0;i<(chief?5:3);i++){
    const ox=.234+i*.041,oy=.27-i*.029
    chest.gem([side*ox,oy,-.11],[.051,.162+(chief?.098:0),.061],i%2?brass:color,.39,[.03,0,-side*(.34+i*.222)])
    chest.gem([side*ox,oy+.097,-.103],[.024,.177,.049],i%2?color:graphite,.46,[.01,0,-side*(.31+i*.226)])
   }
   if(chief){
    head.gem([side*.074,.245,-.085],[.028,.124,.027],brass,.43)
    head.line([[side*.074,.01,.073],[side*.06,-.066,.106],[side*.026,-.041,.121]],.012,brass,.26)
    for(let i=0;i<4;i++){
     const a=.17+i*.273
     chest.gem([side*Math.sin(a)*.49,.216+Math.cos(a)*.49,-.187],[.025,i%2?.085:.147,.029],i%2?0xffedac:color,.76,[0,0,-side*a])
    }
   }
  }
 }
 if(heavy){
  chest.orb([0,.163,.084],[.185,.178,.098],slate,.12)
  chest.gem([0,.159,.188],[.076,.132,.031],color,.96)
  chest.ring([0,.162,.183],.133,.009,brass)
 }else chest.gem([0,.177,.143],[.029,.068,.039],color,1)
 if(chief){
  chest.ring([0,.216,-.187],.47,.014,brass,.8)
  chest.ring([0,.216,-.187],.524,.004,color,.85)
  head.ring([0,.305,0],.193,.012,brass,.56,[PI/2,0,.12])
  head.ring([0,.282,0],.234,.007,color,1,[PI/2,0,.12])
 }
 return [head.mesh(material,n.head),chest.mesh(material,n.spine_03)]
}
class Foe {
 constructor(horde,type){
  this.h=horde;this.type=type;this.spec=species[type]
  const spec=this.spec,g=horde.r.g
  this.boss=type==='L';this.big=this.boss||type==='b'
  this.rig=new Rig(g.cast.bank,this.big?'brute':type==='r'?'rush':'walker',g.world,{glitch:true,height:spec.height,accent:spec.tint})
  this.plate=plates(this.rig,spec,horde.mat,this.big,this.boss)
  this.foot=g.student.shadow.clone()
  this.foot.material=g.student.shadow.material
  this.foot.scale.setScalar(spec.height*.71)
  horde.group.add(this.rig.g,this.foot)
  this.p=new V();this.v=new V();this.mid=new V()
  this.active=false;this.valid=false;this.rig.g.visible=this.foot.visible=false
 }
 reset(pos,serial,mod){
  this.p.copy(pos);this.v.setScalar(0);this.pos=serial
  this.rig.u.fade.value=0
  this.frozen=0;this.timer=0;this.wind=0;this.rest=0;this.flash=0;this.fall=0;this.stun=0
  this.phase=serial*1.947;this.cycle=this.boss?4:9
  this.hp=this.max=Math.round(this.spec.hp*mod)
  this.active=true;this.valid=false;this.rig.g.visible=true;this.foot.visible=true
  this.rig.g.position.copy(pos);this.foot.position.copy(pos);this.foot.position.y+=.025
  this.mid.copy(pos);this.mid.y+=this.spec.height*.52
  this.rig.g.scale.setScalar(1)
  this.rig.g.rotation.y=Math.atan2(this.h.r.g.sim.pos.x-pos.x,this.h.r.g.sim.pos.z-pos.z)
 }
 solid(){
  const s=this.spec,sim=this.h.r.g.sim
  this.body=sim.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(this.mid.x,this.mid.y,this.mid.z))
  this.col=sim.world.createCollider(R.ColliderDesc.capsule(s.height*.43-s.radius,s.radius).setCollisionGroups(0x00010002),this.body)
  sim.lookups.set(this.col.handle,{foe:this});this.valid=true
 }
 release(){
  if(this.body){
   const sim=this.h.r.g.sim;sim.lookups.delete(this.col.handle)
   sim.world.removeRigidBody(this.body);this.body=this.col=null
  }
  this.valid=false
 }
 hit(amount,dir,force,breakIce=false){
  if(!this.valid||this.hp<=0)return false
  const r=this.h.r,shatter=this.frozen>0&&breakIce
  if(shatter){
   this.frozen=0;amount*=1.75
   r.reward(6)
   r.g.gear.fx.motes(this.mid,[.34,.91,1],35,.08,7.3,5.2,.91)
   r.g.sound.play(4456,1397,.38,.39,0,'noise')
  }
  amount=Math.round(amount)
  r.resonance.show(this,(shatter?'破冰 ':'')+amount,shatter?'ice':amount>=this.hp?'gold':'hit')
  this.hp=Math.max(0,this.hp-amount);this.flash=.18
  if(!this.big||force>3)this.stun=Math.max(this.stun,.089)
  if(this.wind&&force>4&&!this.big){this.wind=0;this.attacking=false;this.rest=.61}
  if(force>0)this.v.addScaledVector(dir,force*(this.boss?.12:this.big?.44:1)).setY(0)
  if(!this.hp){
   this.release()
   r.g.gear.fx.burst(this.mid.clone(),this.boss?2:this.big?1:this.type==='r'?4:3,this.boss?4.3:1.24)
   this.fall=.64
   r.kill(this)
  }else r.reward(Math.min(5,amount*.05))
  return true
 }
 move(dt){
  if(!this.active||this.fall>0)return
  const s=this.spec,r=this.h.r,g=r.g,hero=g.sim.pos
  this.timer+=dt
  if(this.timer<.68)return
  if(!this.valid)this.solid()
  if(this.frozen>0){
   this.frozen=Math.max(0,this.frozen-dt)
   this.v.setScalar(0)
   return
  }
  this.wind=Math.max(0,this.wind-dt)
  this.rest=Math.max(0,this.rest-dt)
  this.stun=Math.max(0,this.stun-dt)
  this.cycle-=dt
  const dir=unit.subVectors(hero,this.p).setY(0),dist=dir.length()
  dir.normalize()
  const fast=this.boss&&this.hp<this.max*.5
  if(this.attacking&&this.wind<=0){
   this.attacking=false;this.rest=this.boss?.81:1.05
   const range=this.wide?10.65:s.reach
   g.gear.fx.burst(this.p.clone().addScaledVector(UP,.14),this.big?2:3,this.wide?5.93:s.reach*.55)
   if(dist<range+.09&&(!this.wide||hero.y<this.p.y+1.53))r.damage(s.harm,this)
   this.wide=false
  }
  if(!this.stun&&!this.rest&&!this.wind&&(dist<s.reach*.91||this.boss&&this.cycle<=0&&dist<13)){
   this.wide=this.boss&&this.cycle<=0
   if(this.wide)this.cycle=fast?4.3:6.1
   this.cast=this.wind=this.wide?1.38:s.windup*(fast?.81:1)
   this.attacking=true
   if(this.big)g.sound.play(132,396,.69,.2)
  }
  const turn=Math.atan2(dir.x,dir.z)
  const rot=this.rig.g.rotation
  rot.y+=Math.atan2(Math.sin(turn-rot.y),Math.cos(turn-rot.y))*Math.min(1,dt*10)
  const speed=this.wind||this.stun?0:s.speed*(r.survival?1+Math.min(.66,.038*r.wave):1)*(fast?1.62:1)*(this.rest>.53?.12:1)*(dist<s.reach*.68?.08:1)
  const side=this.type==='r'?Math.sin(this.timer*2.91+this.phase)*.48:0
  const aimX=(dir.x+dir.z*side)*speed,aimZ=(dir.z-dir.x*side)*speed
  this.v.x+=(aimX-this.v.x)*Math.min(1,dt*5);this.v.z+=(aimZ-this.v.z)*Math.min(1,dt*5)
  for(const other of this.h.pool){
   if(!other.valid||other===this)continue
   const dx=this.p.x-other.p.x,dz=this.p.z-other.p.z
   const limit=s.radius+other.spec.radius+.41,l2=dx*dx+dz*dz
   if(l2>=limit*limit||l2<.000001)continue
   const q=(limit/Math.sqrt(l2)-1)*dt*(this.big?7:19)
   this.v.x+=dx*q;this.v.z+=dz*q
  }
  if(dist<s.radius+.48)this.v.addScaledVector(dir,-Math.max(0,this.v.dot(dir))-.16)
  this.v.clampLength(0,12);this.p.addScaledVector(this.v,dt)
  const o=r.stage.base
  this.p.x=clamp(this.p.x,o.x-33,o.x+33);this.p.z=clamp(this.p.z,o.z-33,o.z+33)
  this.mid.copy(this.p);this.mid.y+=s.height*.52
  this.body.setNextKinematicTranslation(this.mid)
 }
 draw(dt,t){
  if(!this.active)return
  const r=this.rig,fx=this.h.r.g.gear.fx,s=this.spec
  this.flash=Math.max(0,this.flash-dt)
  r.u.flash.value=this.flash*3.93
  const cold=this.frozen>0&&!this.fall
  const phase=t+this.phase,walk=this.v.length(),blood=cold?[.23,.865,1]:s.tint
  r.u.accent.value.setRGB(...blood)
  if(!cold)r.motion(dt,phase,Math.min(4,walk))
  const b=r.nodes,reach=this.wind>0?1-this.wind/this.cast:0
  r.g.position.copy(this.p);this.foot.position.copy(this.p).y+=.025
  if(this.timer<.68&&!this.fall){
   const a=this.timer/.68
   r.u.fade.value=(1-a)*.7
   r.g.position.y-=s.height*(1-a)
   fx.ring(this.foot.position,s.height*.62,.138,blood,.94,UP,t*3,5.2,25)
   fx.dot(this.foot.position,1.68,blood,.52*(1-a))
   return
  }
  if(this.fall>0){
   this.fall=Math.max(0,this.fall-dt)
   r.u.fade.value=1-this.fall/.64
   r.mix('collapse',r.u.fade.value*.84,Math.min(1,r.u.fade.value*5),false,false)
   if(!this.fall){this.active=false;r.g.visible=this.foot.visible=false}
   return
  }
  r.u.fade.value=0
  if(cold){
   const h=s.height
   r.u.flash.value+=.135
   fx.ring(this.mid,.33*h,.047,blood,.85,UP,t*3,5.45,18)
   for(let j=0;j<6;j++){
    const a=j*Math.PI/3
    const a0=this.foot.position.clone().add(new V(.24*h*Math.sin(a),0,.24*h*Math.cos(a)))
    const a1=this.mid.clone().add(new V(.32*h*Math.sin(a),.12*h*(1+Math.sin(a*11)),.32*h*Math.cos(a)))
    fx.beam(a0,a1,.078,blood,.72)
   }
   return
  }
  b.spine_03.rotateX(this.big?.169:.255+Math.sin(phase*4)*.064)
  b.neck_01.rotateZ(.176+Math.sin(phase*2.9)*.101)
  b.head.rotateX(-.277)
  if(this.flash>.06)r.mix('hurt',(.18-this.flash)*2.3,.46,true,false)
  if(this.type!=='r'||this.wind){
   for(const k of ['l','r']){
    const v=k==='l'?1:-1
    const wob=Math.cos(phase*4.6)*v
    b['upperarm_'+k].rotation.set(-.22,-v*(1.25+.125*wob),-v*(.244+wob*.166))
    b['lowerarm_'+k].rotation.set(-.16,-v*.336,v*.141)
    b['hand_'+k].rotation.set(.21,-.12*v,-v*.46)
   }
  }
  if(this.wind){
   r.mix('hit',reach*.646,.9,true,false)
   const k=this.wide?10.65:s.reach
   fx.ring(this.foot.position,k,.093,blood,.69,UP,0,TAU,26)
   fx.ring(this.foot.position,k*reach,.11,blood,.87,UP,0,TAU,26)
   fx.dot(this.mid,s.height*.64,blood,.49*reach)
  }
  const eye=r.nodes.head.getWorldPosition(sub)
  fx.dot(eye,s.height*.136,blood,.73,.43)
  if(this.hp<this.max&&!this.boss){
   const a=this.p.clone();a.y+=s.height+.27
   const d=fx.right,v=(this.hp/this.max)
   const start=a.clone().addScaledVector(d,-.57)
   fx.beam(start,a.clone().addScaledVector(d,.57),.041,[.28,.23,.25],.71)
   fx.beam(start,start.clone().addScaledVector(d,1.14*v),.065,blood,1)
  }
 }
 dispose(){
  this.release()
  for(const m of this.plate)m.geometry.dispose()
  this.rig.dispose()
 }
}
export class Horde {
 constructor(rift){
  this.r=rift;this.group=new T.Group()
  this.pool=[];this.mat=lacquer(rift.g.world)
  rift.g.scene.add(this.group);rift.g.world.extras.push(this.group)
 }
 start(wave){
  this.wave=wave;this.pattern=this.r.survival?incursion(wave):patterns[wave-1];this.queue=0;this.wait=.07
  this.boss=null
 }
 summon(){
  const idx=this.queue++,type=this.pattern[idx]
  let a=this.pool.find(m=>!m.active&&m.type===type)
  if(!a){a=new Foe(this,type);this.pool.push(a)}
  const g=this.r.g,hero=g.sim.pos,c=this.r.stage.base
  let point=null
  const arc=[0,.42,-.51,.17,-.92,.99,2.69,-1.81,2.09,-2.4,.27,1.53,0]
  for(let i=0;i<9;i++){
   const angle=g.yaw+(arc[idx]??0)+i*PI*.48
   const dist=14+((idx*13+this.wave*3)%8)+Math.min(3,this.wave)
   const p=new V(hero.x-Math.sin(angle)*dist,c.y,hero.z-Math.cos(angle)*dist)
   if(Math.abs(p.x-c.x)<32&&Math.abs(p.z-c.z)<32){point=p;break}
  }
  if(!point)point=c.clone()
  a.attacking=false;a.wide=false
  a.reset(point,this.wave*17+idx,1+.085*(this.wave-1))
  if(a.boss)this.boss=a
 }
 fixed(dt){
  this.wait-=dt
  if(this.wait<=0&&this.queue<this.pattern.length&&this.alive()<11){
   this.summon();this.wait=this.r.survival?Math.max(.34,.638-.016*this.wave):this.wave===1?.81:.653
  }
  for(const a of this.pool)a.move(dt)
 }
 alive(){let n=0;for(const a of this.pool)if(a.active&&a.hp>0)n++;return n}
 // Mild angular assistance only inside this fictional encounter. The nearest
 // solid still occludes a target. Townspeople never enter this collection.
 pick(o,dir,hit){
  if(hit?.foe)return hit
  let best=null,dist=hit?.distance??96,cost=1e5
  for(const a of this.pool)if(a.valid){
   const v=front.subVectors(a.mid,o),t=v.dot(dir)
   if(t<0||t>dist+.3)continue
   const lateral=v.addScaledVector(dir,-t)
   const r=a.spec.radius+.097+Math.min(t,36)*.024,dy=a.spec.height*.41+r*.53
   const d=(lateral.x*lateral.x+lateral.z*lateral.z)/(r*r)+lateral.y*lateral.y/(dy*dy)
   if(d<1.03&&d+t*.005<cost){best=a;cost=d+t*.005}
  }
  return best?{foe:best,p:best.mid.clone(),distance:o.distanceTo(best.mid)}:hit
 }
 draw(dt,t){for(const a of this.pool)a.draw(dt,t)}
 dispose(){
  for(const a of this.pool)a.dispose()
  this.group.removeFromParent();this.mat.dispose()
  const arr=this.r.g.world.extras;arr.splice(arr.indexOf(this.group),1)
 }
}
