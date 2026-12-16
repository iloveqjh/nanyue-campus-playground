import {Vector3 as V} from 'three'
import {R,STEP} from './physics.mjs'
import {clamp} from './packet.mjs'

const gravity='gravity',pulse='pulse',hush='hush',tau=2*Math.PI
export const isPower=slot=>slot>=7&&slot<=9
export const fieldSize={gravity:3.6,pulse:4.35,hush:3.98}
const vec=p=>new V().copy(p)
export class Fields{
 constructor(items){
  this.items=items;this.sim=items.sim
  this.time=0;this.attract=null;this.surge=null;this.spark=null;this.tell=()=>{}
  this.notify=items.feedback;this.count=0
  items.fields=this;this.sim.fields=this
 }
 local(p,dist){
  return [...this.items.records].filter(o=>o.live&&!o.held&&p.distanceToSquared(o.visual.position)<dist*dist)
   .sort((a,b)=>a.visual.position.distanceToSquared(p)-b.visual.position.distanceToSquared(p))
 }
 freeze(o,on,stored=null){
  if(!o?.live||!!o.frozen===on)return
  const b=o.body
  if(on){
   o.frozen=stored||{linear:vec(b.linvel()),angular:vec(b.angvel())}
   b.setLinvel(new V(),true);b.setAngvel(new V(),true)
   b.setBodyType(R.RigidBodyType.Fixed,true)
   o.armed=0
  }else{
   const v=o.frozen
   b.setBodyType(R.RigidBodyType.Dynamic,true)
   b.setLinvel(v.linear,true);b.setAngvel(v.angular,true)
   o.frozen=null
  }
  o.cacheShade=null
 }
 cast(kind,p,hit=null){
  if(!Object.hasOwn(fieldSize,kind))return false
  this.stop()
  const r=fieldSize[kind]
  let group=this.local(p,r)
  if(kind===gravity&&hit?.prop?.grab&&this.items.pick(hit)){
   const o=this.items.held
   this.items.drop();group.unshift(o)
  }
  let cloth=this.sim.lab?.nearCloth(p,r)
  if(kind===hush)cloth=false
  const hasWater=Math.abs(p.y-this.sim.water.height(p.x,p.z))<1.9
  if(!group.length&&!cloth&&!(hasWater&&kind===pulse)){
   this.notify('这里没有可互动的物件。按 M 前往物理练习区')
   return false
  }
  const center=p.clone()
  const before=this.items.nearby(p,null,r+.56,true)
  const snapshot=cloth?this.sim.lab.snapshot():null
  if(kind===gravity){
   group=group.slice(0,32)
   const lift=clamp(1.77-(hit?.rec?.r.y||0),.55,1.81)
   center.y+=lift
   this.attract={p:center,objects:group,cloth,start:this.time,until:Infinity,lift}
   for(const o of group)this.freeze(o,false)
  }else if(kind===pulse){
   this.surge={p:center,objects:group,start:this.time,applied:new Set(),radius:r}
   if(cloth)this.sim.lab.gust(p)
   if(hasWater)this.sim.water.splash(center,1.76,true)
  }else{
   const unfreeze=group.some(o=>o.frozen)
   for(const o of group)this.freeze(o,!unfreeze)
   this.spark={p:center,start:this.time,release:unfreeze}
   this.notify((unfreeze?'恢复运动 · ':'已凝住 · ')+group.length+' 件')
  }
  if(before.length||snapshot)this.items.remember({neighbors:before,fabric:snapshot,field:true})
  this.tell(kind,center);this.items.signal(kind,center)
  this.count++
  return true
 }
 move(point){if(this.attract)this.attract.p.copy(point)}
 release(){
  const f=this.attract
  if(f&&this.time-f.start<.17){f.until=this.time+1.5;return}
  this.stop()
 }
 stop(){this.attract=null}
 reset(){
  this.stop();this.spark=null;this.surge=null
  this.tell('clear',new V())
 }
 step(){
  this.time+=STEP
  const field=this.attract
  if(field){
   const t=this.time-field.start
   const live=field.objects.filter(o=>o.live&&!o.held&&!o.frozen)
   for(const [i,o] of live.entries()){
    const b=o.body,count=live.length
    const n=i%8,layer=Math.floor(i/8)
    const rad=count===1?0:Math.min(1.41,.37+.121*Math.min(8,count))*(1-layer*.066)
    const a=(n/Math.min(count,8))*tau+t*1.98+layer
    const y=count===1?0:Math.sin(t*2.22+a)*.205+(layer-Math.floor((count-1)/8)*.5)*.5
    const goal=field.p.clone().add(new V(Math.cos(a)*rad,y,Math.sin(a)*rad))
    const v=vec(b.linvel()),d=goal.sub(b.translation())
    const gain=o.rig?26:48
    const f=d.multiplyScalar(gain).addScaledVector(v,-11.1)
    f.y+=9.81
    b.applyImpulse(f.clampLength(0,62).multiplyScalar(b.mass()*STEP),true)
    if(!o.rig)b.setAngvel({x:.331*Math.sin(a*1.2),y:.868,z:.408*Math.cos(a)},true)
   }
   if(field.cloth)this.sim.lab?.pull(field.p)
   if(this.time>=field.until)this.stop()
  }
  const pulse=this.surge
  if(pulse){
   const t=this.time-pulse.start
   for(const o of pulse.objects){
    if(!o.live||o.held||o.frozen||pulse.applied.has(o))continue
    const v=o.visual.position.clone().sub(pulse.p),d=v.length()
    if(d>t*12.8+.34)continue
    pulse.applied.add(o)
    const i=o.id
    v.y*=.22;v.x+=Math.sin(i)*.143;v.z+=Math.cos(i)*.143
    const power=1-.79*clamp(d/pulse.radius,0,1)
    v.normalize().multiplyScalar((o.rig?3.55:5.4)*power)
    v.y+=(o.rig?1.4:4.79)*power
    const b=o.body
    b.applyImpulse(v.multiplyScalar(b.mass()),true)
    if(!o.rig)b.setAngvel({x:Math.sin(i)*4,y:Math.cos(i)*2,z:Math.sin(i-3.7)*4},true)
   }
   if(t>.82)this.surge=null
  }
  if(this.spark&&this.time-this.spark.start>1.03)this.spark=null
 }
}
