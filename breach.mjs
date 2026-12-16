import * as T from 'three'
import {RiftStage,floorY} from './rift-stage.mjs'
import {Horde,patterns} from './horde.mjs'
import {Resonance,incursion,tides} from './resonance.mjs'
import {glow} from './flux.mjs'
import {clamp} from './packet.mjs'
const V=T.Vector3,$=id=>document.getElementById(id),UP=new V(0,1,0)
const perks=[
 ['余烬','威力提升 35%','power',1.35,'M15 3C4 11 20 11 8 20c1-7-6-6-4-12C-3 28 29 26 19 8c-1 5-4 4-4-5Z'],
 ['涌流','全部装备冷却缩短 24%','haste',.76,'M13 2 4 14h7l-1 8 10-13h-8z'],
 ['汲取','每消灭一只，回复 4 点生命','drain',4,'M12 2Q3 13 5 17a8 8 0 0 0 14 0Q21 13 12 2z'],
 ['轻羽','闪身冷却减半，移动更快','agility',.5,'M3 13Q12 1 22 4q-4 15-16 12m-3 5 12-12'],
 ['回响','连发枪会跳向附近另一只','chain',1,'M4 4 20 12 4 20M4 4v16m16-5v-6'],
 ['潮汐','扩大彗星和裂空斩的范围','radius',1.32,'M12 2v20M2 12h20M5 5l14 14M5 19 19 5'],
 ['护心','生命上限 +40，立即补满','life',40,'M12 2 3 6q0 12 9 16 9-4 9-16zM7 12h10m-5-5v10'],
 ['鸣雷','绝技蓄能加速 55%','charge',1.55,'M12 2 4 12l8 10 8-10zM2 4l3 2m17-2-3 2']
]
export class Breach {
 constructor(g){
  this.g=g;this.active=false;this.stage=null;this.pool=[];this.choices=[]
  this.resonance=new Resonance(this)
  this.canvas=$('sonar');this.ctx=this.canvas.getContext('2d')
  $('ultimate').onclick=()=>this.supernova()
  $('retryStage').onclick=()=>this.retry()
  $('resetCut').onclick=()=>this.restore()
  $('abort').onclick=()=>g.trials.leave()
  $('stopWaves').onclick=()=>g.trials.end('守住 '+this.wave+' 波　消灭 '+this.kills+' 只','提前结束')
  for(const b of document.querySelectorAll('[data-rift]'))b.onclick=e=>{
   const run=()=>g.trials.start(b.dataset.rift)
   if(g.modal==='lobby'||g.pilot.origin==='lobby')g.pilot.enter(e,run)
   else run()
  }
 }
 enter(kind){
  const g=this.g
  this.active=true;this.survival=kind==='survival';this.siege=this.survival||kind==='siege';this.blocked=false;this.pending=''
  this.stage=new RiftStage(g,this.siege)
  this.resonance.reset()
  $('frost').hidden=!this.siege
  this.items=[];this.skills=new Set()
  this.buff={power:1,haste:1,drain:0,agility:1,chain:0,radius:1,charge:1,life:0}
  this.invuln=this.energy=this.hurt=this.superTime=this.superLeft=this.since=0
  this.hp=this.max=100;this.kills=this.wave=this.waveKills=this.combo=this.maxChain=0
  this.t=0
  $('siegeHud').hidden=!this.siege;$('studioHud').hidden=this.siege
  $('statusBoard').hidden=true;$('hurt').hidden=!this.siege;$('boss').hidden=true
  $('abort').hidden=false;$('ultimate').hidden=!this.siege
  $('arsenal').disabled=true
  g.gear.reset();g.items.drop()
  g.gear.choose(this.siege?0:2,true)
  if(this.siege){
   this.horde=new Horde(this);this.newWave()
  }else{
   g.trials.time=0
   g.guide('左键挥杖劈开整座钟楼 · 2 换彗星火箭筒',6.6)
  }
  this.spawn()
  g.setTime(this.siege?.875:.445);g.clock=g.targetTime
  g.trials.beat=-1;g.world.invalidate()
  this.refresh()
 }
 spawn(){
  const g=this.g,mark=this.stage.base.clone()
  mark.z+=this.siege?7:20;mark.y+=1.24
  g.mode=this.siege?1:0;g.lastWalk=0;g.sim.dashTime=0
  g.sim.teleport(mark,false);g.yaw=g.face=g.student.yaw=0;g.pitch=this.siege?-.028:.227
  g.arm=g.actualArm=4.82;g.fov=67;g.speed=0;g.shoulder=0
  g.clearInput();g.snapCamera(.08,0,true);g.chips();g.needsRender=true
  g.last=performance.now();g.accum=0
 }
 newWave(){
  const g=this.g
  this.waveKills=0;this.wave++;this.invuln=1.15
  this.horde.start(this.wave)
  this.blocked=false
  g.trials.time=0;g.trials.beat=-1;g.gear.ready.fill(0)
  g.trials.notice(this.survival?'第 '+this.wave+' 波 · '+tides[(this.wave-1)%5]:this.wave===5?'领主降临':'第 '+this.wave+' 波')
  this.resonance.cd=0
  g.guide(this.wave===1?'按住左键连发 · 2 火箭筒 · 3 裂空斩 · Q 霜环':this.wave%5===0?'领主的紫色冲击圈可以跳过':'消灭丧尸，靠近吸收光核',4.7)
 }
 retry(){
  if(!this.active)return
  if(this.siege)return
  this.stage.rebuild();this.g.gear.reset();this.spawn()
  this.g.gear.choose(2,true);this.g.guide('左键挥杖劈开整座钟楼 · 2 换彗星火箭筒',4)
  this.g.say('钟楼已重建',1.15)
 }
 restore(){
  if(!this.active||this.siege)return
  const s=this.stage,g=this.g
  if(!s.history.length){g.say('暂无可撤销的变化',1.15);return}
  g.gear.reset()
  if(Math.abs(g.sim.pos.z-s.tower.z)<8)this.spawn()
  if(s.undo())g.say('已撤销上一步',1.13)
 }
 towerHit(hit){return !!hit?.bay}
 hitTest(o,v,h){
  if(!this.siege)return h
  return this.horde.pick(o,v,h)
 }
 reward(x){this.energy=Math.min(100,this.energy+x*this.buff.charge)}
 kill(foe){
  const {g}=this
  if(this.t-this.since>3.75)this.combo=0
  this.combo++;this.since=this.t;this.maxChain=Math.max(this.combo,this.maxChain)
  this.kills++;this.waveKills++
  const points=Math.round(foe.spec.worth*(1+.13*Math.min(10,this.combo-1)))
  g.trials.score+=points
  this.hp=Math.min(this.max,this.hp+this.buff.drain);this.reward(11)
  const heal=this.kills%4===0
  this.items.push({p:foe.p.clone().addScaledVector(UP,.72),life:13,heal})
  g.sound.play(539+Math.min(8,this.combo)*87,1148,.212,.22,.048,'triangle')
  $('streak').textContent=(this.combo>1?this.combo+' 连消　':'')+'+'+points
  $('streak').hidden=false
  this.streakFx?.cancel()
  this.streakFx=$('streak').animate([{opacity:1,transform:'translate(-50%,8px) scale(1.3)'},{opacity:1,transform:'translate(-50%,0px)',offset:.18},{opacity:1,offset:.69},{opacity:0,transform:'translate(-50%,-18px)'}],{duration:1290,fill:'forwards'})
 }
 impact(i,p,h,dir){
  if(!this.siege)return this.stage.impact(i,p,h)
  const {g,buff}=this,me=g.sim.pos,fx=g.gear.fx
  if(i===0){
   const foe=h?.foe
   if(!foe?.valid)return false
   foe.hit((g.gear.focusing?35:29)*buff.power,dir,1.08)
   if(buff.chain){
    let buddy=null,d=9
    for(const a of this.horde.pool)if(a.valid&&a!==foe&&a.mid.distanceTo(p)<d){buddy=a;d=a.mid.distanceTo(p)}
    if(buddy){
     fx.tracer(p,buddy.mid.clone(),0,true)
     buddy.hit(28*buff.power,dir,1.02)
    }
   }
   return true
  }
  const forward=dir.clone().setY(0).normalize()
  let n=0
  for(const a of this.horde.pool)if(a.valid){
   const away=a.mid.clone().sub(i===2?me:p),d=away.length(),push=away.normalize()
   if(i===1){
    const radius=7.6*buff.radius
    if(d<radius){a.hit((148-80*d/radius)*buff.power,push,8.4,true);n++}
   }else if((d<17*buff.radius&&push.dot(forward)>.31)||a===h?.foe||d<3.25){
    a.hit(138*buff.power,push,6.31,true);n++
    fx.rend(a.mid.clone(),forward,.84,a.spec.height*.83)
   }
  }
  if(i===2){
   const mid=me.clone().addScaledVector(forward,1.84)
   fx.effect(k=>{
    const radius=(2+12*k)*buff.radius
    const a=Math.atan2(-forward.z,forward.x)
    fx.ring(mid,radius,.21,glow[2],1-k,UP,a-1.24,2.48)
    fx.ring(mid,radius-.42,.058,glow[5],1-k,UP,a-1.24,2.48)
   },.412)
  }
  return !!n
 }
 evade(){
  if(!this.siege)return
  this.invuln=Math.max(.39,this.invuln)
 }
 damage(amount,foe){
  if(this.invuln>0||this.blocked||this.hp<=0)return
  this.resonance.warning(foe)
  this.hp=Math.max(0,this.hp-amount);this.hurt=.71
  this.invuln=.52;this.g.gear.shock=.172
  this.g.sound.play(120,27,.54,.84,0,'triangle')
  this.g.sound.play(933,116,.32,.43,0,'noise')
  if(this.hp<=0){this.blocked=true;this.pending='lost'}
 }
 supernova(){
  const g=this.g
  if(!this.siege||!this.active||this.blocked||g.modal)return
  if(this.energy<99.99){g.say('超新星还在蓄能',.94);return}
  this.energy=0;this.invuln=1.2;this.superTime=.85
  const p=g.sim.pos.clone(),fx=g.gear.fx
  g.sound.play(122,860,1.13,.47);g.sound.play(1420,25,1.36,.71,.26,'noise')
  fx.effect(k=>{
   const f=1-(1-k)**2
   fx.ring(p,40*f,.57*(1-k),glow[5],1-k)
   fx.ring(p,34*f,.252,glow[0],1-k,new V(.113,.98,-.13).normalize())
  },.97)
  g.trials.notice('超新星')
  for(const a of this.horde.pool)if(a.valid){
   fx.tracer(p.clone(),a.mid.clone(),2,true)
   a.hit(260,a.mid.clone().sub(p).normalize(),8)
  }
 }
 offer(){
  this.blocked=true
  const g=this.g
  this.choices=perks.filter(p=>!this.skills.has(p[2]))
  const order=[0,1,4,2,5,6,3,7]
  this.choices.sort((a,b)=>((order.indexOf(perks.indexOf(a))+8-this.wave*2+2)%8)-((order.indexOf(perks.indexOf(b))+8-this.wave*2+2)%8))
  if(this.survival&&this.choices.length<3){
   this.choices.push(
    ['星火','本局威力再提升 12%','more',1.12,perks[0][4]],
    ['长生','生命上限 +20，立即补满','restore',20,perks[6][4]],
    ['同调','能量充满，本局蓄能再加快 10%','full',1.1,perks[7][4]]
   )
  }
  this.choices=this.choices.slice(0,3)
  $('upWave').textContent='第 '+this.wave+' 波守住了'
  $('upTotal').textContent='生命 '+Math.ceil(this.hp)+' / '+this.max+'　·　下一波 '+(this.survival?incursion(this.wave+1):patterns[this.wave]).length+' 只'
  $('upgrades').replaceChildren(...this.choices.map(([name,hint,key,val,path],i)=>{
   const b=document.createElement('button')
   b.dataset.buff=key
   b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg><strong>'+name+'</strong><span>'+hint+'</span>'
   b.onclick=()=>this.upgrade(i)
   return b
  }))
  g.panel('levelUp')
  ;[466,587,698].forEach((f,i)=>g.sound.play(f,f,.55,.21,i*.108))
 }
 upgrade(i){
  if(this.g.modal!=='levelUp'||!this.choices[i])return
  const [name,,key,value]=this.choices[i]
  this.skills.add(key)
  if(key==='life'||key==='restore'){this.max+=value;this.hp=this.max}
  else if(key==='more')this.buff.power*=value
  else if(key==='full'){this.energy=100;this.buff.charge*=value}
  else if(key==='power'||key==='charge')this.buff[key]*=value
  else this.buff[key]=value
  this.hp=Math.min(this.max,this.hp+14)
  this.g.gear.reset();this.g.panel(null)
  this.newWave()
  this.g.say(name+' · 本局生效',1.3)
 }
 fixed(dt){
  this.stage.fixed(dt)
  if(!this.siege||this.blocked)return
  this.invuln=Math.max(0,this.invuln-dt);this.horde.fixed(dt)
 }
 tick(dt){
  this.stage.tick(dt);this.t+=dt
  const g=this.g
  g.trials.time+=dt
  if(!this.siege){this.refresh();return}
  if(this.pending==='lost'){
   g.trials.end('守到第 '+this.wave+' 波　消灭 '+this.kills+' 只　最高 '+this.maxChain+' 连消','防线失守');return
  }
  this.resonance.step(dt)
  this.hurt=Math.max(0,this.hurt-dt*1.73)
  this.superTime=Math.max(0,this.superTime-dt)
  $('hurt').style.opacity=Math.max(this.hurt,this.hp<=26?.17+.095*Math.sin(this.t*5):0)
  const actor=g.sim.pos
  for(let i=this.items.length-1;i>=0;i--){
   const a=this.items[i]
   a.life-=dt
   const d=actor.distanceTo(a.p)
   if(d<6.7)a.p.lerp(actor,1-Math.exp(-dt*5))
   if(d<1.24||a.life<=0){
    if(d<1.24){
     if(a.heal)this.hp=Math.min(this.max,this.hp+21)
     else this.reward(12)
     g.sound.play(a.heal?392:680,1389,.19,.18)
     g.gear.fx.motes(a.p,a.heal?glow[4]:glow[5],12,.038,2.53,0,.37)
    }
    this.items.splice(i,1)
   }
  }
  if(g.trials.time>.12)g.trials.music()
  if(this.waveKills===this.horde.pattern.length&&!this.blocked){
   if(!this.cleared)this.cleared=this.t+.95
   if(this.t>this.cleared){
    this.cleared=0
    if(!this.survival&&this.wave===patterns.length){g.trials.score+=500+this.hp*10;g.trials.end('守住 5 波　消灭 '+this.kills+' 只　最高 '+this.maxChain+' 连消','入侵平息');return}
    this.offer()
   }
  }
  this.refresh()
 }
 refresh(){
  if(!this.siege){
   const n=this.stage.bays.filter(a=>!a.col).length
   $('towerText').textContent=(this.stage.target?'钟楼已劈开':'瞄准钟楼挥杖')+(n?'　·　移除 '+n+' 个单元':'')
   $('resetCut').disabled=!this.stage.history.length
   return
  }
  const {g}=this,b=this.horde.boss
  $('life').textContent=Math.round(this.hp)+' / '+this.max
  $('vital').style.transform='scaleX('+this.hp/this.max+')'
  $('wave').textContent=this.survival?'无尽 · 第 '+this.wave+' 波':'第 '+this.wave+' / '+patterns.length+' 波'
  $('remaining').textContent='剩 '+(this.horde.pattern.length-this.waveKills)+' 只'
  $('killTotal').textContent=g.trials.score+' 分'
  $('chargeNum').textContent=Math.floor(this.energy)+'%'
  $('ultimate').classList.toggle('ready',this.energy>=99.99)
  $('ultimate').style.setProperty('--charge',this.energy+'%')
  $('boss').hidden=!b?.valid
  if(b?.valid){
   $('bossBar').style.transform='scaleX('+b.hp/b.max+')'
   $('bossName').textContent=b.wide?'冲击圈 · 跳跃躲避':b.hp<b.max*.5?'裂隙领主 · 狂暴':'裂隙领主'
  }
  const ctx=this.ctx
  ctx.clearRect(0,0,256,256)
  ctx.save();ctx.translate(128,128);ctx.rotate(g.yaw)
  ctx.fillStyle='#091a28ce';ctx.beginPath();ctx.arc(0,0,126,0,Math.PI*2);ctx.fill()
  ctx.lineWidth=1.4;ctx.strokeStyle='#e8fff151'
  for(const d of [42,82,123]){ctx.beginPath();ctx.arc(0,0,d,0,Math.PI*2);ctx.stroke()}
  const dot=(pos,c,r)=>{
   let x=(pos.x-g.sim.pos.x)*4.6,y=(pos.z-g.sim.pos.z)*4.6
   const k=Math.min(1,113/(Math.hypot(x,y)||1));x*=k;y*=k
   ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
  }
  for(const a of this.horde.pool)if(a.active&&a.hp>0)dot(a.p,a.boss?'#e595ff':a.type==='r'?'#ecff8b':'#ff885b',a.boss?10:a.big?8:6)
  for(const item of this.items)dot(item.p,item.heal?'#9dff88':'#ffe5a4',3)
  ctx.restore()
  ctx.beginPath();ctx.moveTo(128,112);ctx.lineTo(138,139);ctx.lineTo(128,134);ctx.lineTo(118,139);ctx.closePath();ctx.fillStyle='#b9fff3';ctx.fill()
 }
 draw(dt){
  if(!this.siege)return
  const fx=this.g.gear.fx
  this.horde.draw(dt,this.t)
  for(const a of this.items){
   const p=a.p.clone();p.y+=Math.sin(this.t*3.83+a.life)*.151
   const c=a.heal?glow[4]:glow[5],r=a.heal?.37:.246
   fx.dot(p,r*1.4,c,.89)
   fx.dot(p,r*.48,[1,1,1],.89)
   fx.ring(p,r,.04,c,.78,fx.right,this.t*2,5.48,12)
   fx.ring(p,r*.81,.029,c,.79,UP,this.t,5.66,12)
  }
 }
 dispose(){
  this.g.gear.reset();this.active=false;this.buff=null;this.blocked=false;this.cleared=0
  this.horde?.dispose();this.horde=null;this.stage.dispose();this.stage=null
  for(const id of ['siegeHud','frost','hurt','studioHud','abort','streak','boss','ultimate'])$(id).hidden=true
  $('arsenal').disabled=false
  this.g.world.invalidate()
 }
}
