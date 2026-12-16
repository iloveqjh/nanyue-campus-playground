import * as T from 'three'
import {arc,toss,baskets,track} from './basket.mjs'
const V=T.Vector3,Y=new V(0,1,0),$=v=>document.getElementById(v)
const {clamp}=T.MathUtils
const stations=[[0,4.45],[-2.54,4.54],[-4.918,4.99],[-3.19,6.51],[0,7.234],[3.21,6.51],[4.982,4.99],[2.54,4.54]]
const duration=45
export class CourtRound{
 constructor(g){
  this.g=g;this.active=false;this.hoops=baskets(g.world.campus)
  this.wait=0;this.destination=new V()
  this.ball=g.items.prototypes.ball
  this.mesh=new T.Mesh(this.ball.g,g.world.shader)
  this.mesh.name='投篮接力 · 比赛用球'
  this.mesh.visible=false;g.scene.add(this.mesh);g.world.extras.push(this.mesh)
  this.meter=$('shotMeter');this.track=$('shotTick');this.band=$('shotGreen')
  this.prompt=$('shotTip');this.mark=$('shotRange')
  this.meter.onpointerdown=e=>{e.preventDefault();this.release()}
  this.meter.onclick=e=>{if(!e.detail)this.release()}
 }
 enter(){
  const g=this.g
  const available=this.hoops.filter(h=>!h.batch.hidden[h.i])
  if(!available.length){
   g.trials.leave();g.say('球架已全部移除，请先复原校园',4);return
  }
  this.rim=available.find(h=>h.i===3)||available[0]
  this.stage=this.made=this.clean=this.attempts=this.travel=0
  this.wait=0;this.active=true;this.shot=null
  g.go(23,true);g.setTime(.315)
  this.spot()
  g.sim.teleport(this.destination.clone().addScaledVector(Y,-1.12),false)
  g.mode=g.lastWalk=0;g.arm=3.57;g.perspective=0
  g.lastThrow=-5;g.followUntil=-10;g.shoulder=0
  this.meter.hidden=false
  this.ready()
  this.orient()
  g.snapCamera(.01,0,true)
  this.hands()
  g.guide('',0)
  this.update()
 }
 spot(){
  const {center,normal,side}=this.rim
  const [x,d]=stations[this.stage%stations.length]
  this.destination.copy(center).addScaledVector(normal,d).addScaledVector(side,x)
  this.range=Math.hypot(x,d)
 }
 orient(){
  const g=this.g,p=g.sim.pos,h=this.rim.center
  const yaw=Math.atan2(p.x-h.x,p.z-h.z)
  g.yaw=g.face=yaw
  g.pitch=g.mode===1?.433:.194
 }
 get carrying(){return this.active&&!this.shot}
 hands(){
  if(!this.carrying)return
  const g=this.g
  const p=this.mesh.position
  if(g.mode===1)p.set(.151,-.189,-.485).applyQuaternion(g.camera.quaternion).add(g.sim.pos).addScaledVector(Y,.681)
  else p.set(.153,.376+Math.sin(g.sceneTime*3.073)*.012,-.431).applyAxisAngle(Y,g.yaw).add(g.sim.pos)
 }
 ready(){
  this.wait=0;this.mesh.visible=true;this.mesh.quaternion.identity()
  this.phase=0;this.value=0
  this.goal=.499+Math.sin(this.attempts*2.37)*.097
  this.width=this.range>=6.72?.093:.128
  this.band.style.left=((this.goal-this.width)*100)+'%'
  this.band.style.width=(this.width*200)+'%'
  this.track.style.left='0%'
  this.meter.disabled=false
  this.meter.classList.remove('airborne')
 }
 walk(){
  const p=this.destination.clone().sub(this.g.sim.pos).setY(0)
  this.remaining=p.length()
  if(!this.travel||this.remaining<.066){this.travel=0;return p.setScalar(0)}
  return p.multiplyScalar(10).clampLength(0,5.74)
 }
 release(){
  const g=this.g,t=g.trials
  if(!this.active||g.modal||this.shot||this.travel||t.time<0||t.time>=duration)return
  const start=this.mesh.position,delta=this.value-this.goal
  // A single timing input selects the initial direction. The solver handles
  // rim, backboard and gravity. No retargeting or success flag during flight.
  const bias=delta/this.width
  const to=this.rim.center.clone().addScaledVector(this.rim.side,bias*.068)
  to.addScaledVector(this.rim.normal,bias*.028)
  this.shot=toss(g.sim,this.ball,start,arc(start,to))
  this.shot.triple=this.range>=6.72;this.attempts++
  g.lastThrow=g.sceneTime;this.wait=0
  this.meter.disabled=true;this.meter.classList.add('airborne')
  this.prompt.textContent='出手'
  g.sound.playEvent('toss')
 }
 fixed(){
  if(!this.shot)return
  const shot=this.shot,g=this.g,t=g.trials
  const wasHit=shot.hit,prevVy=shot.velocity.y
  const offset=track(shot,this.rim.center)
  this.mesh.position.copy(shot.prev)
  this.mesh.quaternion.copy(shot.body.rotation())
  if(!wasHit&&shot.hit){
   g.sound.play(571,338,.245,.233,0,'triangle')
   g.sound.play(1012,491,.134,.211,0,'noise')
  }
  if(prevVy< -2&&shot.velocity.y>1)g.sound.playEvent('bounce','ball',.56)
  if(offset!=null){
   this.made++
   if(!shot.hit)this.clean++
   g.world.u.netHit.value.set(...this.rim.center.toArray(),g.sceneTime)
   const words=shot.hit?'弹框入网':shot.triple?'远投空心':'空心入网'
   t.award((shot.triple?348:244)+(shot.hit?0:56),words,7)
   g.sound.play(2812,418,.289,.452,0,'noise')
   g.sound.play(1578,737,.283,.183,.082,'noise')
   this.wait=.502
   this.prompt.textContent='命中'
  }
  if(!this.wait&&shot.age>1.54&&(shot.prev.y<this.rim.center.y-.44||shot.age>2.88)){
   t.miss(shot.hit?'差一点':'投偏了')
   this.prompt.textContent='再试一次';this.wait=.295
  }
 }
 update(){
  const t=this.g.trials
  const secs=Math.max(0,Math.min(duration,duration-t.time))
  $('roundState').textContent=secs>0?Math.ceil(secs)+' 秒':'压哨球'
  $('roundChain').textContent=t.combo>1?t.combo+' 连中':this.made+' / '+this.attempts
  $('roundScore').textContent=t.score+' 分'
  $('roundBar').style.transform='scaleX('+secs/duration+')'
  this.mark.textContent=this.range.toFixed(1)+' 米'
  if(this.shot)return
  this.meter.disabled=this.travel>0||t.time<0
  this.prompt.textContent=this.travel>0?'换位中':t.time<0?'看准绿色区':matchMedia('(pointer:coarse)').matches?'到绿区时点按投篮':'到绿区时按空格或单击'
  this.track.style.left=this.value*100+'%'
  this.meter.classList.toggle('inside',Math.abs(this.value-this.goal)<this.width)
 }
 tick(dt){
  const t=this.g.trials
  if(this.wait){
   this.wait=Math.max(0,this.wait-dt)
   if(!this.wait){
    const scored=this.shot.scored
    this.removeShot()
    if(scored){
     this.stage++;this.spot()
     this.travel=.94
    }
    this.ready()
   }
  }
  if(!this.shot&&t.time>=duration){
   t.end('投中 '+this.made+' / '+this.attempts+'　空心 '+this.clean+'　最高 '+t.high+' 连中')
   return
  }
  if(this.travel)this.travel=Math.max(0,this.travel-dt)
  else if(!this.shot&&t.time>=0){
   this.phase=(this.phase+dt*(.927+Math.min(.36,this.stage*.036)))%2
   this.value=1-Math.abs(this.phase-1)
  }
  this.update()
 }
 removeShot(){
  if(this.shot)this.g.sim.world.removeRigidBody(this.shot.body)
  this.shot=null
 }
 dispose(){
  this.removeShot()
  this.active=this.mesh.visible=false
  this.g.world.u.netHit.value.w=-1e3
  this.meter.hidden=true
 }
}