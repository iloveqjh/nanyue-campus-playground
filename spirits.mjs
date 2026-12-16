import * as T from 'three'
import {Vehicle,ArriveBehavior,FleeBehavior,Vector3} from 'yuka'
import {clamp} from './packet.mjs'
const V=T.Vector3,tau=2*Math.PI
const tones=[0xffba41,0x53fff1,0xc695ff,0xff7d98]
function shine(){
 const c=document.createElement('canvas');c.height=c.width=128
 const ctx=c.getContext('2d'),h=ctx.createRadialGradient(64,64,0,64,64,64)
 for(const [r,a] of [[0,1],[.23,.78],[.46,.33],[.83,.063],[1,0]])h.addColorStop(r,'rgba(255,255,255,'+a+')')
 ctx.fillStyle=h;ctx.fillRect(0,0,128,128)
 return new T.CanvasTexture(c)
}
const basic=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide})
function charm(i,map){
 const model=new T.Group(),shade=basic(tones[i%4]),white=basic(0xfff9e9)
 const face=basic(0x232945),band=basic(0xffdc9b)
 const piece=(geom,material,x=0,y=0,z=0)=>{
  const m=new T.Mesh(geom,material);m.position.set(x,y,z);model.add(m);return m
 }
 const glow=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,opacity:.67,color:tones[i%4],blending:T.AdditiveBlending}))
 glow.scale.setScalar(3.7);model.add(glow)
 piece(new T.SphereGeometry(.46,24,18),shade).scale.set(1,1.125,.88)
 piece(new T.SphereGeometry(.345,24,16),face,0,.016,.195).scale.set(1,.83,.916)
 const arms=[]
 for(const side of [-1,1]){
  piece(new T.CapsuleGeometry(.039,.072,4,10),white,.139*side,.054,.48)
  const shape=new T.Shape()
  shape.moveTo(0,0);shape.bezierCurveTo(.08,.36,.53,.41,.86,.66);shape.bezierCurveTo(.8,.32,.72,.12,.38,.02)
  shape.lineTo(.69,.09);shape.bezierCurveTo(.5,-.23,.15,-.29,0,-.18);shape.closePath()
  const wing=piece(new T.ShapeGeometry(shape,13),white,side*.31,.14,0)
  wing.scale.x=side;arms.push(wing)
  piece(new T.OctahedronGeometry(.12),band,.52*side,-.33).scale.y=1.35
 }
 const halo=piece(new T.TorusGeometry(.77,.024,6,48),band,0,-.025,-.24)
 halo.rotation.x=.37
 piece(new T.OctahedronGeometry(.166),shade,0,.788,.11).scale.y=1.34
 piece(new T.OctahedronGeometry(.14),white,0,-.58).scale.y=1.55
 const agent=new Vehicle(),target=new Vector3(),fear=new Vector3(0,-999,0)
 const arrive=new ArriveBehavior(target,.68,.05),flee=new FleeBehavior(fear,3.85)
 agent.maxSpeed=3.35;agent.maxForce=11;agent.updateOrientation=false
 agent.steering.add(flee);agent.steering.add(arrive)
 return {model,agent,target,fear,arms,shade,glow,halo,pos:model.position,i}
}
export class Spirits {
 constructor(g){
  this.g=g;this.group=new T.Group();g.scene.add(this.group)
  const map=shine()
  this.pool=Array.from({length:10},(_,i)=>charm(i,map))
  this.group.add(...this.pool.map(x=>x.model));this.clear()
 }
 clear(){
  this.group.visible=false;this.wind=null
  for(const s of this.pool)s.model.visible=false
 }
 start(){
  this.clear();this.group.visible=true;this.time=0;this.fearAt=0;this.total=0
  this.base=this.g.sim.pos.clone()
  for(const s of this.pool)this.spawn(s,true)
 }
 spawn(s,first){
  const i=s.i
  s.respawn=0;s.frozen=0;s.gold=(i===4||i===9)
  s.phase=(i+1)*1.68+this.total*1.1
  s.agent.velocity.set(0,0,0)
  const aspect=Math.min(1,innerWidth/innerHeight*.96)
  const x=(i%5-2)*4.36*aspect,z=i>=5?-16.3:-9.8
  s.home=this.base.clone().add(new V(x,(i>=5?5.3:2.09)+.74*Math.cos(i*2.15),z))
  s.agent.position.copy(s.home);s.pos.copy(s.home);s.model.visible=true
  s.age=first?.4:0
 }
 pose(s,t,scale=1,frozen=false){
  s.model.quaternion.copy(this.g.camera.quaternion)
  s.model.scale.setScalar(scale)
  s.halo.rotation.y=Math.sin(t*2.31)*.86
  s.halo.rotation.z=t
  s.arms.forEach((m,i)=>m.rotation.z=(i?-1:1)*Math.sin(t*9)*.449)
  const tint=frozen?0x68d9ff:s.gold?0xffc029:tones[1+s.i%3]
  s.shade.color.setHex(tint)
  s.glow.material.color.setHex(tint);s.glow.material.opacity=frozen?1:.76+.15*Math.sin(t*5)
 }
 tick(dt){
  this.time+=dt
  if(this.wind&&this.wind.until<=this.time)this.wind=null
  const t=this.time
  for(const s of this.pool){
   if(!s.model.visible){
    if(t>=s.respawn)this.spawn(s,false)
    else continue
   }
   s.age+=dt
   const {agent,home,phase}=s
   if(s.frozen<=t){
    if(this.wind&&this.wind.targets.includes(s)){
     const a=phase+t*3.65
     s.target.set(this.wind.p.x+1.44*Math.cos(a),this.wind.p.y+Math.sin(a)*1.4+.75,this.wind.p.z+1.44*Math.sin(a))
     s.fear.y=-999;agent.maxSpeed=9.6;agent.maxForce=42
    }else{
     if(this.fearAt<t)s.fear.copy(this.g.sim.pos)
     const a=t*(.793+this.total*.008)+phase
     s.target.set(home.x+2.4*Math.sin(a),home.y+1.14*Math.sin(a*1.3),home.z+2.56*Math.cos(a*.85))
     agent.maxSpeed=3.6+Math.min(2.7,this.total*.055);agent.maxForce=14
    }
    agent.update(dt)
    agent.position.y=clamp(agent.position.y,this.base.y+.3,this.base.y+8)
    s.pos.copy(agent.position)
   }
   this.pose(s,s.frozen>t?s.frozen:t+phase,Math.min(s.age*4,1)*(s.gold?1.17:.97),s.frozen>t)
  }
 }
 living(){return this.pool.filter(s=>s.model.visible)}
 pick(o,d,range){
  let best=null,cost=Infinity
  for(const s of this.living()){
   const v=s.pos.clone().sub(o),dist=v.dot(d)
   if(dist<.1||dist>range+.38)continue
   const off=v.addScaledVector(d,-dist).length()
   if(off<.978+.009*dist&&off+.012*dist<cost){best=s;cost=off+.012*dist}
  }
  return best
 }
 chain(p){
  const pool=this.living(),list=[]
  let at=p
  for(let i=0;i<6;i++){
   pool.sort((a,b)=>a.pos.distanceToSquared(at)-b.pos.distanceToSquared(at))
   if(!pool.length||pool[0].pos.distanceTo(at)>(i===0?2.45:5.3))break
   const s=pool.shift()
   list.push(s);at=s.pos
  }
  return list
 }
 hit(i,p,direct,links,game){
  const t=this.time
  const group=i===1?links.filter(s=>s.model.visible):this.living().filter(s=>s.pos.distanceTo(p)<[2.57,0,9.6,6.7][i]||s===direct&&s.pos.distanceTo(p)<3.68)
  this.fearAt=t+.55
  for(const s of this.living())s.fear.copy(p)
  if(i===2||i===3){
   if(!group.length)return false
   if(i===2)this.wind={p:p.clone(),until:t+3,targets:group}
   else for(const s of group)s.frozen=t+3
   game.notice((i===2?'牵引 ':'冰封 ')+group.length+' 只')
   return false
  }
  if(!group.length){game.miss('落空');return false}
  let combo=false,value=0
  for(const s of group){
   const special=s.frozen>t||this.wind?.targets.includes(s)
   combo=combo||!!special
   s.model.visible=false;s.respawn=t+1.52+Math.random()*.74
   this.total++;value+=(s.gold?165:95)*(special?2:1)
  }
  if(this.wind)this.wind.targets=this.wind.targets.filter(s=>s.model.visible)
  game.award(value,(combo?'元素共鸣':i===1?'雷链':'星陨')+' × '+group.length,3.3)
  return combo
 }
}
