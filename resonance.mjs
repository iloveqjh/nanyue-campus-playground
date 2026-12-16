import * as T from 'three'
import {clamp} from './packet.mjs'
const V=T.Vector3,UP=new V(0,1,0),CYAN=[.26,.865,1],WHITE=[.86,.98,1]
const $=id=>document.getElementById(id)
const screen=new V(),view=new V()

// Floating score labels use a small fixed pool. Coordinates come from the
// real camera so a dodged warning stays attached to its source while turning.
export class Resonance {
 constructor(r){
  this.r=r;this.host=$('feedback')
  this.pool=Array.from({length:22},()=>{
   const el=document.createElement('span');el.hidden=true;this.host.append(el)
   return {el,where:new V(),t:0}
  })
  $('frost').onclick=()=>this.cast()
  this.reset()
 }
 reset(){
  this.index=0;this.cd=0;this.stamp=0;this.flank=0
  this.danger=null
  for(const item of this.pool)item.el.hidden=true
  $('danger').hidden=true
  $('frostTime').textContent='霜环'
 }
 show(foe,label,accent){
  const n=this.pool[this.index++%this.pool.length]
  n.t=.72;n.where.copy(foe.mid)
  n.where.y+=foe.spec.height*.227
  n.side=((this.index%3)-1)*24
  n.el.textContent=label;n.el.dataset.kind=accent;n.el.hidden=false
 }
 warning(foe){this.danger=foe.mid.clone();this.flank=.83}
 cast(){
  const r=this.r,g=r.g
  if(!r.active||!r.siege||r.blocked||g.modal)return
  if(this.cd>0){g.say('霜环还需 '+Math.ceil(this.cd)+' 秒',.63);return}
  const center=g.sim.pos.clone();center.y=r.stage.base.y+.18
  const fx=g.gear.fx
  const radius=12.6*r.buff.radius
  let count=0
  for(const a of r.horde.pool)if(a.valid&&a.p.distanceTo(center)<radius){
   a.frozen=a.boss?1.28:3.48
   a.wind=0;a.wide=false;a.attacking=false;a.stun=0;a.v.setScalar(0)
   a.rest=.32
   fx.motes(a.mid,CYAN,23,.057,2.7,-.47,.91)
   this.show(a,'冻结','ice');count++
  }
  this.cd=11.4*r.buff.haste
  if(!count)this.cd*=.56
  r.invuln=Math.max(r.invuln,.27)
  const s=g.sound
  s.play(224,1422,.48,.44,0,'triangle');s.play(4223,480,.78,.46,.02,'noise')
  for(let i=0;i<6;i++)s.play(535+i*240,562+i*241,.69,.17,i*.054)
  fx.effect(k=>{
   const extent=radius*(1-(1-k)**3)
   fx.ring(center,extent,.185,CYAN,1-k,UP,0,Math.PI*2,55)
   fx.ring(center,extent*.859,.097,WHITE,1-k,UP,0,Math.PI*2,51)
   for(let h=0;h<14;h++){
    const t=h*Math.PI/7+.005*k
    const v=new V(Math.cos(t),0,Math.sin(t)),p=center.clone().addScaledVector(v,extent*.62)
    const q=center.clone().addScaledVector(v,extent)
    fx.beam(p,q,.089,CYAN,.76-k*.76)
    q.y+=Math.sin(k*Math.PI)*1.37
    fx.dot(q,.611,WHITE,1-k)
   }
  },.81)
  g.guide(count?'冻结 '+count+' 只 · 用彗星或裂空斩破冰':'靠近尸群再释放霜环',2.3)
 }
 step(dt){
  const r=this.r,g=r.g
  this.cd=Math.max(0,this.cd-dt)
  $('frostTime').textContent=this.cd>0?this.cd.toFixed(1):'霜环'
  $('frost').classList.toggle('ready',!this.cd)
  if(this.flank>0){
   this.flank=Math.max(0,this.flank-dt)
   const dx=this.danger.x-g.sim.pos.x,dz=this.danger.z-g.sim.pos.z
   const angle=Math.atan2(dx,-dz)+g.yaw
   const warn=$('danger')
   warn.hidden=!this.flank;warn.style.transform='translate(-50%,-50%) rotate('+angle+'rad)'
   warn.style.opacity=Math.min(1,this.flank*2)
  }
  const w=innerWidth,h=innerHeight,cam=g.camera
  for(const a of this.pool){
   if(a.t<=0)continue
   a.t=Math.max(0,a.t-dt)
   const k=1-a.t/.72
   view.copy(a.where).applyMatrix4(cam.matrixWorldInverse)
   if(a.t<=0||view.z>-.42){a.el.hidden=true;continue}
   screen.copy(view).applyMatrix4(cam.projectionMatrix)
   if(Math.abs(screen.x)>1.15||Math.abs(screen.y)>1.13){a.el.hidden=true;continue}
   const x=(screen.x+1)*.5*w+a.side*(.41+k),y=(1-screen.y)*.5*h-9-k*49
   const size=clamp(1.19+Math.cos(13*k)*.198*(1-k)-Math.abs(view.z)*.009,.82,1.3)
   a.el.hidden=false
   a.el.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) translate(-50%,-50%) scale('+size.toFixed(2)+')'
   a.el.style.opacity=Math.min(1,a.t*3)
  }
 }
}

// Endless has a five-wave cadence, with a different escalation after each
// guardian. Simultaneous active enemies remain capped by the actor pool.
export function incursion(wave){
 const index=(wave-1)%5,rank=Math.floor((wave-1)/5)
 const sets=['wwwrwrww','rwrrwwrwwr','bwbwrrwwbrw','rrwbrbrrbwrrw','Lwbrwrrbwr']
 const extra=['wr','rr','bw','rwb','bwr'][index]
 return sets[index]+extra.repeat(Math.min(5,rank))
}
export const tides=['雾潮','疾行群','铁甲阵','合围','领主降临']

