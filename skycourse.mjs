import * as T from 'three'
import {R,FOOT} from './physics.mjs'
import {Forge,lacquer,ivory,brass,ice,graphite,amber,violet} from './alloy.mjs'
import {glow} from './flux.mjs'
import {clamp} from './packet.mjs'
const $=id=>document.getElementById(id),PI=Math.PI,TAU=PI*2,V=T.Vector3,up=new V(0,1,0)
// x, z distance, rise, width, depth, kind. The short route has a safe
// double-jump path. Faster routes can skip a pad by dashing in the air.
const route=[
 [0,0,0,8,8,'start'],
 [0,8,0,5.7,5.7],
 [2,15,.55,5,5],
 [6,22,.75,5.4,5,'fall'],
 [5,29,1,7,7,'flag'],
 [2,37,1.55,4.8,5.5,'slide'],
 [-1,44,1.81,5.4,5,'spring'],
 [-4,54,4.34,5.5,6],
 [-10,59,4.11,5,5,'fall'],
 [-13,66,4,7,7,'flag'],
 [-10,74,4.26,5,5,'slide'],
 [-7,81,4.92,4.6,5,'fall'],
 [-2,86,5.13,5.3,5.1,'spring'],
 [2,96,8.46,7,6,'flag'],
 [4,104,8.5,4.9,5.1,'slide'],
 [1,111,8.35,4.9,4.9,'fall'],
 [-2,118,9,4.7,4.8,'fall'],
 [0,125,9,8,8,'end']
]
const checkpoints=[0,4,9,13,17]
const colors={flag:ice,spring:0x9ae955,fall:0xff8960,slide:violet,start:ivory,end:amber}
const names={flag:'存档门',fall:'下沉板',slide:'移动板',spring:'弹跳板',end:'终点'}
const hit=new V()
function makeTile(tile,mat){
 const {w,d,kind}=tile,c=colors[kind]??0x84b4ff
 const s=new Forge()
 s.box([0,-.53,0],[w-.31,.874,d-.31],graphite,.184)
 s.box([0,-.13,0],[w,.231,d],0x305066,.1)
 s.box([0,-.029,0],[w-.33,.057,d-.33],0x395d75,.025)
 for(const side of [-1,1]){
  s.box([0,-.139,side*(d*.5-.011)],[w-.42,.088,.056],c,.016,null,.95)
  s.box([side*(w*.5-.011),-.139,0],[.056,.088,d-.42],c,.016,null,.95)
  s.box([side*(w*.5-.26),.012,0],[.062,.026,d-.55],c,0,null,.78)
  s.box([0,.012,side*(d*.5-.26)],[w-.55,.026,.062],c,0,null,.78)
  for(const z of [-1,1]){
   s.gem([side*(w*.5-.42),-.92,z*(d*.5-.42)],[.245,.641,.245],c,.61)
   s.box([side*(w*.5-.45),-.23,z*(d*.5-.45)],[.5,.527,.5],brass,.063)
  }
 }
 if(kind==='flag'||kind==='end'){
  const r=kind==='end'?3.85:3.23
  s.ring([0,1.36,0],r,.128,graphite)
  s.ring([0,1.36,.003],r-.129,.054,c,.95)
  for(let k=0;k<9;k++){
   const a=PI*k/8
   s.gem([Math.cos(a)*(r+.34),1.36+Math.sin(a)*(r+.34),0],[.268,.128,.111],c,1,[0,0,a])
  }
 }else if(kind==='spring'){
  for(let i=0;i<3;i++)s.ring([0,.039+i*.043,0],.72+i*.44,.049,c,.83,[PI/2,0,0])
 }else if(kind==='fall'){
  for(const a of [-1,1])s.bar([-a*1.72,.024,-1.61],[a*1.72,.024,1.61],.053,c,.76)
 }else if(kind==='slide'){
  for(const x of [-1,1])for(const z of [-1,1])s.bar([x*.78,.041,z*.47],[x*1.46,.041,0],.052,c,.96)
 }
 const m=s.mesh(mat)
 return m
}
export class SkyCourse{
 constructor(game){
  this.g=game;this.base=new V(24,54,42);this.active=false
  $('rewind').onclick=()=>this.respawn(true)
  $('airDash').onclick=()=>this.dash()
 }
 enter(){
  const g=this.g
  this.active=true;this.t=0;this.best=0;this.index=0;this.penalty=0;this.anchor=0
  this.falls=0;this.stars=0;this.ended=false;this.flash=0
  this.group=new T.Group();g.scene.add(this.group)
  this.mat=lacquer(g.world)
  this.cells=route.map(([x,z,h,w,d,kind],i)=>{
   const p=this.base.clone().add(new V(x,h,-z))
   const tile={p,w,d,kind,home:p.clone(),i,taken:false,drop:0,delay:0}
   const m=tile.mesh=makeTile(tile,this.mat)
   m.position.copy(p);this.group.add(m)
   const body=tile.body=g.sim.world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(...p.toArray()))
   const c=tile.col=g.sim.world.createCollider(R.ColliderDesc.cuboid(w/2,.49,d/2).setTranslation(0,-.49,0),body)
   g.sim.lookups.set(c.handle,{sky:i})
   if(i>0){
    const f=new Forge()
    f.gem([0,0,0],[.184,.37,.184],0xffc655,1)
    f.ring([0,0,0],.412,.032,0xffeea6,.92)
    tile.coin=f.mesh(this.mat,this.group)
   }
   return tile
  })
  this.state='ready'
  this.respawn()
  const t=g.trials
  t.time=-1.64;t.beat=-1
  $('statusBoard').hidden=true;$('runnerHud').hidden=false;$('abort').hidden=false
  g.setTime(.345);g.clock=.345;g.world.invalidate()
  g.guide('W 前进 · 空格二段跳 · E 冲刺 · 踩亮青色存档门',6.3)
  g.trials.notice('天际接力')
 }
 respawn(penalty=false){
  if(!this.active)return
  const g=this.g,last=this.cells[this.anchor],p=last.p.clone(),s=g.sim
  if(penalty){this.falls++;this.penalty+=2;g.say('返回存档点　+2 秒',1.35)}
  for(const cell of this.cells)if(cell.kind==='fall'){
   cell.delay=0;cell.drop=0;cell.p.copy(cell.home)
   cell.body.setTranslation(cell.p,true)
  }
  g.mode=g.lastWalk=0;g.arm=4.45;g.actualArm=4.45;g.shoulder=0
  s.dashTime=0;g.gear.reset();g.clearInput();p.y+=FOOT+.047;p.z+=.81
  s.teleport(p,false,false)
  this.index=this.anchor;this.extra=true;this.dashed=false;this.landing=-1
  const next=this.cells[this.index+1].p
  g.yaw=g.student.yaw=g.face=Math.atan2(p.x-next.x,p.z-next.z)
  g.pitch=-.239;g.speed=0;g.snapCamera(.095,0,true);g.chips()
  this.refresh()
 }
 jump(){
  const g=this.g,s=g.sim
  if(!this.active||this.state==='ready')return
  if(s.grounded||s.coyote>0){s.jump();g.sound.playEvent('jump');return}
  if(!this.extra)return
  this.extra=false;s.jumped=0;s.vel.y=6.75
  const o=s.pos.clone();o.y-=.68
  g.gear.fx.effect(k=>g.gear.fx.ring(o,k*1.25,.118,glow[0],1-k),.36)
  g.sound.play(550,1283,.295,.251)
 }
 dash(){
  const g=this.g,s=g.sim
  if(!this.active||this.dashed||this.state==='ready'||this.cool>0)return
  this.cool=.568;this.dashed=true
  s.dashDir=new V(-Math.sin(g.yaw),0,-Math.cos(g.yaw));s.dashTime=.121
  if(!s.grounded)s.vel.y=Math.max(s.vel.y,1.81)
  const o=s.pos.clone()
  g.gear.fx.motes(o,glow[0],23,.065,3,1,.43);g.sound.play(1857,112,.32,.53,0,'noise')
 }
 fixed(dt){
  this.cool=Math.max(0,(this.cool||0)-dt)
  this.t+=dt
  for(const a of this.cells){
   const x=a.p.x
   if(a.kind==='slide')a.p.x=a.home.x+Math.cos(this.t*1.4+a.i)*1.69
   else if(a.kind==='fall'){
    if(a.delay<=0)continue
    a.delay+=dt
    const fall=clamp((a.delay-.89)*1.36,0,1)
    a.p.y=a.home.y-fall*fall*10.7
   }else continue
   // Use fixed supports to avoid the controller repeatedly hitting a
   // position-based platform at t=0 on a nearly tangent sweep.
   a.body.setTranslation(a.p,true)
   const s=this.g.sim
   if(this.landing===a.i&&s.grounded&&a.kind==='slide'){
    s.pos.x+=a.p.x-x;s.body.setTranslation(s.pos,true)
   }
  }
 }
 land(a){
  const g=this.g,s=g.sim
  if(!a||a.p.y<a.home.y-.55)return
  const reach=checkpoints.find(k=>k>this.anchor)
  if(a.i>reach){this.respawn(true);g.say('踩亮青色光环才能存档',1.82);return}
  this.index=a.i
  if(a.i===reach){
   if(a.kind==='end'){this.ended=true}
   else{
    this.anchor=a.i
    g.trials.notice('存档点 '+checkpoints.indexOf(this.anchor)+' / 3')
    g.sound.play(523,1046,.42,.28)
   }
  }
  if(a.kind==='fall'&&!a.delay){a.delay=.01;g.sound.play(395,146,.47,.31)}
  if(a.kind==='spring'){
   s.vel.y=10.84;s.grounded=false;s.coyote=0
   g.gear.fx.burst(a.p.clone().addScaledVector(up,.19),4,1.06)
   g.sound.play(191,1492,.463,.28)
  }
 }
 step(dt){
  const g=this.g,s=g.sim,round=g.trials
  round.time+=dt
  if(this.state==='ready'&&round.time>=0){this.state='running';round.notice('出发')}
  if(this.state==='running')round.music()
  for(const c of this.cells){
   c.mesh.position.copy(c.p)
   if(c.coin&&!c.taken){
    c.coin.rotation.y=this.t*2+c.i*.35
    c.coin.position.copy(c.p).y+=1.225+Math.sin(this.t*3.81+c.i)*.19
    const v=hit.subVectors(c.coin.position,s.pos)
    if(Math.hypot(v.x,v.z)<1.75&&Math.abs(v.y)<1.86){
     c.taken=true;c.coin.visible=false;this.stars++
     g.gear.fx.motes(c.coin.position,glow[5],18,.073,3)
     g.sound.play(633+this.stars*27,1416,.265,.24)
    }
   }
  }
  if(s.pos.y<this.cells[this.index].home.y-4.2){this.respawn(true);return}
  if(s.grounded){
   this.extra=true;this.dashed=false
   const idx=s.ray(s.pos,new V(0,-1,0),1.41)?.sky
   if(idx!=null&&idx!==this.landing){
    this.landing=idx;this.land(this.cells[idx])
   }
  }else this.landing=-1
  if(this.ended){
   const elapsed=this.elapsed()
   const score=Math.max(100,Math.round(5650-elapsed*48+this.stars*122))
   round.score=score
   round.end(elapsed.toFixed(2)+' 秒　光核 '+this.stars+' / 17　回落 '+this.falls+' 次',this.falls===0?'零失误':'抵达终点')
   return
  }
  this.refresh()
 }
 elapsed(){return Math.max(0,this.g.trials.time)+this.penalty}
 refresh(){
  const next=this.cells[Math.min(17,this.index+1)]
  $('runTime').textContent=this.elapsed().toFixed(1)+' s'
  $('runState').textContent=this.index+' / 17　·　光核 '+this.stars
  $('runNext').textContent=names[next.kind]||'跳台'
  $('runFill').style.transform='scaleX('+this.index/17+')'
  $('jumpReady').textContent=this.extra?'二段跳可用':'二段跳已用'
  $('airDash').disabled=this.dashed||this.cool>0
 }
 draw(){
  const g=this.g,p=this.cells[this.index].p
  const next=this.cells[this.index+1]?.p
  if(!next)return
  const fx=g.gear.fx
  for(let i=0;i<12;i++){
   const t=((i+this.t*4)%12)/12
   const mid=p.clone().lerp(next,t)
   mid.y+=.161+Math.sin(t*PI)*.83
   fx.dot(mid,.119,glow[0],.87)
  }
  const d=next.clone().sub(g.sim.pos)
  const a=Math.atan2(-d.x,-d.z)-g.yaw
  $('wayArrow').style.transform='rotate('+(-a)+'rad)'
 }
 dispose(){
  this.active=false
  this.group.removeFromParent()
  for(const c of this.cells){
   this.g.sim.lookups.delete(c.col.handle);this.g.sim.world.removeRigidBody(c.body)
   c.mesh.geometry.dispose();c.coin?.geometry.dispose()
  }
  this.cells=[];this.mat.dispose();this.g.gear.reset();this.g.sim.dashTime=0
  this.g.sim.refresh()
  $('runnerHud').hidden=$('abort').hidden=true
 }
}
