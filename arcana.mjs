import * as T from 'three'
import {SpellArt} from './spell-art.mjs'
import {STEP} from './physics.mjs'
import {clamp} from './packet.mjs'
const V=T.Vector3,$=id=>document.getElementById(id)
export const sigils=[
 ['星陨',.56,'瞄准地面或可拆物件，落星会震开周围物件','#ffad65','<path d="M24 3 10 12m20-1L18 23M30 3 17 15"/><circle cx="11" cy="21" r="8"/><path d="m11 15 1.7 4.3 4.3 1.7-4.3 1.7L11 27l-1.7-4.3L5 21l4.3-1.7Z" fill="currentColor"/>'],
 ['雷链',1.35,'闪电最多传导 6 次，优先击碎冰封目标','#c1a9ff','<path d="M19 2 6 18h8l-2 12 14-18h-9Z" fill="currentColor"/><path d="m6 8 5-5m10 25 6-7"/>'],
 ['风眼',4.4,'卷起附近物件和星灵，接星陨触发风爆','#6dffca','<path d="M4 9C-1 4 29 0 29 6S9 14 7 9s18-7 16-4M5 15c6 5 23-3 22-4M8 20q5 3 15-2m-11 7 7-2-4 6"/>'],
 ['霜华',3.6,'冰封 3 秒，接雷链或星陨触发碎冰','#81dcff','<path d="M16 2v28M4 9l24 14M4 23 28 9M12 5l4 4 4-4m0 22-4-4-4 4M5 14l5-2-1-5m14 0-1 5 5 2M5 18l5 2-1 5m14 0-1-5 5-2"/><circle cx="16" cy="16" r="3" fill="currentColor"/>'],
 ['星跃',1.42,'沿视线方向冲刺，步行时可越过矮坎','#ff9ed1','<path d="m3 17 10-7-2 5 17-9-9 12 3-1-11 10 4-8Z" fill="currentColor"/><path d="M3 23 8 21M19 5l-4 2"/>']
]
export class Arcana {
 constructor(g){
  this.g=g;this.active=false;this.id=0;this.art=new SpellArt(g.scene,g.camera)
  if(this.art.group)g.world.extras.push(this.art.group)
  this.frost=new Map();this.wind=null;this.clock=0;this.queue=[];this.ready=[0,0,0,0,0];this.shake=0
  this.buttons=sigils.map(([name,d,help,color,path],i)=>{
   const b=document.createElement('button')
   b.title=(i+1)+' · '+help;b.style.setProperty('--tint',color);b.ariaLabel=name
   b.innerHTML='<sup>'+(i+1)+'</sup><svg viewBox="0 0 32 32">'+path+'</svg><span>'+name+'</span><b></b><small></small>'
   b.onclick=()=>this.choose(i)
   $('spells').insertBefore(b,$('nova'));return b
  })
  $('switchBelt').onclick=()=>this.toggle()
  this.art.equip(-1)
  this.energy=65;this.rain=[]
  $('nova').onclick=()=>this.nova()
  this.charge(0)
 }
 toggle(){
  if(this.g.trials?.is('hunt'))return
  if(this.active){this.g.setTool(0);return}
  this.choose(this.id)
 }
 exit(){
  if(!this.active)return
  this.active=false;this.art.equip(-1)
  $('slots').hidden=false;$('spells').hidden=true
  $('switchLabel').textContent='星术';$('switchBelt').classList.remove('lit')
  $('view').classList.remove('enchant')
 }
 choose(i){
  const g=this.g
  if(!this.active){
   g.setTool(0)
   this.active=true
   $('slots').hidden=true;$('spells').hidden=false
   $('switchBelt').classList.add('lit');$('switchLabel').textContent='工具'
   $('view').classList.add('enchant')
  }
  this.id=i
  this.art.equip(i)
  this.buttons.forEach((el,k)=>el.setAttribute('aria-pressed',String(i===k)))
  g.guide(sigils[i][2],4.8);g.world.focus.w=-1;g.cursor.clear();$('interaction').hidden=true
 }
 reindexFrost(){
  for(const o of this.g.items.records){
   const end=o.frozen?.thawAt
   if(end==null)continue
   if(end<=this.clock)this.g.fields.freeze(o,false)
   else this.frost.set(o,{until:end,ref:o.frozen})
  }
 }
 charge(amount){
  const before=this.energy
  this.energy=clamp(before+amount,0,100)
  $('nova').classList.toggle('charged',this.energy===100)
  $('nova').style.setProperty('--energy',this.energy+'%')
  $('novaLevel').textContent=this.energy<100?this.energy+'%':'就绪'
  if(before<100&&this.energy===100){
   ;[659,988,1318].forEach((f,i)=>this.g.sound.play(f,f,.57,.21,i*.085))
   this.g.guide('星雨就绪 · G 释放，或点右侧星雨',3.2)
  }
 }
 nova(){
  const g=this.g
  if(!this.active||g.modal||!g.trials.canCast())return
  if(this.energy<100){g.guide('施法蓄能，满 100% 可释放星雨',2.3);return}
  this.charge(-100);this.lastCast=this.clock
  const targets=g.trials.is('hunt')?g.trials.wisps.living().sort((a,b)=>Number(b.gold)-Number(a.gold)).slice(0,6):[]
  const v=g.cameraDir.clone(),o=g.camera.position
  const mid=g.sim.ray(o,v,31)?.p||g.sim.pos.clone().addScaledVector(v,9)
  const pieces=g.fields.local(mid,9.2)
  for(let i=0;i<6;i++){
   const a=i*2.4
   const spirit=targets[i]
   const pt=pieces.length?pieces[Math.floor(i*pieces.length/6)].visual.position.clone():mid.clone().add(new V(Math.cos(a)*3.2,0,Math.sin(a)*3.2))
   const p=spirit?spirit.pos.clone().addScaledVector(spirit.agent.velocity,.34+i*.11):pt
   if(!spirit&&!pieces.length){
    const floor=g.sim.ray(pt.clone().add(new V(0,4,0)),new V(0,-1,0),26)
    if(floor)p.copy(floor.p)
   }
   this.rain.push({t:this.clock+i*.126,p,spirit})
  }
  g.sound.play(123,988,.9,.45)
  g.sound.play(206,2123,1.34,.58,0,'noise')
 }
 clear(thaw=true){
  this.rain.length=0
  this.queue.length=0;this.wind=null;this.g.sim.dashTime=0
  if(thaw)for(const [o,s] of this.frost)if(s.ref===o.frozen)this.g.fields.freeze(o,false)
  this.frost.clear();this.art.clear();this.lastCast=-1;this.shake=0
 }
 aim(x,y){
  const g=this.g,cam=g.camera.position,v=g.orient(x,y)
  const h=g.sim.ray(cam,v,48),water=g.sim.water.surfaceHit(cam,v,h?.distance??48)
  const spirit=g.trials?.pick(cam,v,water?.distanceTo(cam)??h?.distance??48)
  const p=spirit?.pos.clone()||water||h?.p||cam.clone().addScaledVector(v,18)
  return {p,h:water||spirit?null:h,v,spirit}
 }
 cast(x,y){
  const i=this.id,g=this.g
  if(!this.active||g.modal||!g.trials.canCast())return
  if(this.clock<this.ready[i]){this.buttons[i].animate([{opacity:.4},{opacity:1}],{duration:160});return}
  this.charge([9,14,20,17,8][i])
  const aim=this.aim(x,y),p=aim.p
  let from=g.sim.pos.clone().add(new V(.4, .39, -.51).applyAxisAngle(new V(0,1,0),g.yaw))
  if(g.mode!==0)from=this.art.origin()
  this.ready[i]=this.clock+sigils[i][1];this.lastCast=this.clock
  const dt=i===0?clamp(p.distanceTo(from)*.022,.165,.54):0
  const play=(...a)=>g.sound.play(...a)
  if(i===4){
   const sim=g.sim
   sim.dashDir=sim.fly?g.cameraDir.clone():new V(-Math.sin(g.yaw),0,-Math.cos(g.yaw))
   sim.dashTime=.216
   if(!sim.fly&&sim.grounded){sim.vel.y=3.48;sim.grounded=false;sim.coyote=0}
   this.art.cast(i,from,from.clone().addScaledVector(sim.dashDir,6))
   play(160,1400,.39,.67,0,'noise');play(295,1290,.24,.22,.02);return
  }
  const others=i===1?g.trials.chain(p):[]
  const links=i===1?others.map(s=>s.pos.clone()):[]
  if(i===1&&!links.length)for(const rec of g.fields.local(p,6.6).slice(0,6))links.push(rec.visual.position.clone())
  this.art.cast(i,from,p,links,dt)
  if(i===0){play(438,74,.37,.76);play(310,2200,.33,.44,0,'noise');this.queue.push({at:this.clock+dt,aim});this.queue.sort((a,b)=>a.at-b.at)}
  else this.impact(i,aim,others)
 }
 impact(i,{p,h,v,spirit},links=[]){
  const {g}=this,sim=g.sim,items=g.items
  const s=g.sound,play=(...a)=>s.play(...a)
  const range=[4.45,6.6,6.5,5.65][i]
  let combo=false
  if(g.trials.is('hunt')){
   combo=g.trials.hit(i,p,spirit,links)
  }else{
   const near=items.nearby(p,null,range,true)
   const cloth=sim.lab?.nearCloth(p,range)
   const snapshot=cloth?sim.lab.snapshot():null
   const cut=i===0&&(h?.cell?.type===1||h?.prop?.breakable&&!h.prop.b.hidden[h.prop.i]||h?.rec?.live&&!h.rec.rig)&&items.smash(h,v,1.58)
   if(cut){
    const step=items.history.at(-1)
    step.neighbors=near.filter(x=>x.o!==h.rec)
    if(snapshot)step.fabric=snapshot
    sim.refresh()
   }else if(near.length||cloth)items.remember({neighbors:near,fabric:snapshot,field:true})
   const group=g.fields.local(p,range).slice(0,i===1?6:48)
   if(i===2){
    this.wind={p:p.clone(),until:this.clock+3,group}
    for(const o of group)g.fields.freeze(o,false)
   }else if(i===3){
    for(const o of group){
     if(o.frozen&&!this.frost.has(o))continue
     g.fields.freeze(o,true);o.frozen={...o.frozen,thawAt:this.clock+3};this.frost.set(o,{until:o.frozen.thawAt,ref:o.frozen})
    }
   }else{
    const twister=this.wind&&this.wind.p.distanceTo(p)<6.5
    combo=group.some(o=>o.frozen)||!!twister
    if(twister)this.wind=null
    for(const o of group){
     const b=o.body,iced=o.frozen
     g.fields.freeze(o,false);this.frost.delete(o)
     const d=o.visual.position.clone().sub(p),r=clamp(d.length()/range,0,1)
     d.y*=.34;d.x+=Math.sin(o.id)*.16;d.z+=Math.cos(o.id)*.16
     d.normalize().multiplyScalar(i===0?6.2:2.75);d.y+=i===0?5.86:4.52
     const k=(1-r*.64)*(iced||twister?1.49:1)*(o.rig?.28:1)
     b.applyImpulse(d.multiplyScalar(k*b.mass()),true)
     if(!o.rig)b.setAngvel({x:Math.sin(o.id)*7,y:2.6,z:Math.cos(o.id)*8},true)
    }
    if(combo)g.say(twister?'风暴共鸣':'碎冰共鸣',.84)
   }
   if(cloth&&i!==3)sim.lab.gust(p)
   if(Math.abs(p.y-sim.water.height(p.x,p.z))<2)sim.water.splash(p,i===0?2:1.32,true)
   g.world.invalidate()
  }
  this.art.impact(i,p,combo)
  if(i===0){
   this.shake=Math.max(this.shake,combo?.24:.129)
   play(119,33,.74,.94);play(840,56,.73,.84,0,'noise');play(2500,285,.25,.48,.04,'noise')
  }else if(i===1){
   for(let j=0;j<4;j++){play(4800,312,.155,.83,j*.054,'noise');play(670,57,.106,.24,j*.054,'triangle')}
  }else if(i===2){play(120,1060,1.78,.87,0,'noise');play(310,90,1.56,.47,.4,'noise');play(82,224,.86,.38)}
  else {for(let j=0;j<6;j++)play(740*1.1487**j,752*1.1487**j,.71,.28,.046*j);play(2600,6100,.53,.43,0,'noise')}
  if(combo)play(164,46,.79,.91,.036)
 }
 fixed(){
  this.clock+=STEP
  while(this.rain[0]?.t<=this.clock){
   const {p,spirit}=this.rain.shift()
   const v=new V(.32,-1,-.14).normalize()
   this.art.cast(0,p.clone().addScaledVector(v,-18),p,[],.337)
   this.queue.push({at:this.clock+.337,aim:{p,h:null,v,spirit}})
   this.queue.sort((a,b)=>a.at-b.at)
  }
  while(this.queue[0]?.at<=this.clock)this.impact(0,this.queue.shift().aim)
  for(const [o,f] of this.frost){
   if(o.live&&o.frozen===f.ref&&this.clock<f.until)continue
   if(o.live&&o.frozen===f.ref)this.g.fields.freeze(o,false)
   this.frost.delete(o)
  }
  const w=this.wind
  if(!w)return
  if(this.clock>=w.until){this.wind=null;return}
  for(const o of w.group){
   if(!o.live||o.held||o.frozen||o.rig)continue
   const b=o.body,phase=(this.clock-w.until+3)*4.32+o.id*2.39
   const r=.72+(o.id%7)*.224
   const d=w.p.clone().sub(b.translation())
   d.x+=Math.sin(phase)*r;d.z+=Math.cos(phase)*r;d.y+=1.6+(o.id%11)*.36
   d.multiplyScalar(29).addScaledVector(b.linvel(),-6.9);d.y+=9.81
   b.applyImpulse(d.clampLength(0,72).multiplyScalar(b.mass()*STEP),true)
  }
 }
 frame(dt){
  if(this.active)for(let i=0;i<5;i++){
   const b=this.buttons[i],left=Math.max(0,this.ready[i]-this.clock)
   if(!left&&!b.cooling)continue
   b.cooling=left>0
   b.querySelector('small').textContent=left?left.toFixed(1):''
   b.querySelector('b').style.transform='scaleY('+left/sigils[i][1]+')'
  }
  if(this.g.shake===false)this.shake=0
  if(this.shake>0){
   const c=this.g.camera
   c.rotateX(Math.cos(this.clock*92)*this.shake*.034)
   c.rotateZ(Math.sin(this.clock*82)*this.shake*.022)
   c.updateMatrixWorld()
   this.shake=Math.max(0,this.shake-dt)
  }
  this.art.update(dt)
 }
}
