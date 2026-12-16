import * as T from 'three'
import {Arsenal} from './implements.mjs'
import {Flux,glow} from './flux.mjs'
import {clamp} from './packet.mjs'
const V=T.Vector3,$=id=>document.getElementById(id)
const zero=new V(),dummy=new V(),cast=new T.Raycaster()
const readout=[
 ['星脉连发枪','按住左键连发　右键聚焦','#75ffe0','M2 12h7l4-4h10l3 3h9v5h-9l-3 4H13l-2 9H6l2-12-6-1z M12 13h9m7 0h6'],
 ['彗星火箭筒','左键发射彗星　大范围破坏','#ffb96d','M3 8h6v16H3zm6 2h20v12H9m20-14h5v16h-5zM16 22l-1 7h-5l1-7M14 12v8m10-8v8'],
 ['裂空法杖','左键挥杖　J 进入裂楼试验场','#c6a6ff','M5 31 21 15m-3-5-4 4 9 8 4-4M29 3l-8 3-3 7 7 3 6-5zM9 6v7m-3-4h7m15 15v7m-3-4h7']
]
const RATE=[.121,1.21,1.58]
export class Gear {
 constructor(g){
  this.g=g;this.model=new Arsenal(g)
  this.fx=new Flux(g);this.ready=[0,0,0];this.index=0;this.active=false
  this.focus=0;this.recoil=0;this.quick=0;this.shock=0;this.slashAge=1;this.shots=0
  this.buttons=readout.map(([name,tip,color,path],i)=>{
   const b=document.createElement('button')
   b.title=tip;b.style.setProperty('--key',color)
   b.innerHTML='<kbd>'+(i+1)+'</kbd><svg viewBox="0 0 37 34" aria-hidden="true"><path d="'+path+'"/></svg><b>'+name+'</b><i></i>'
   b.dataset.gear=i;b.onclick=()=>this.choose(i)
   $('arms').append(b)
   return b
  })
  $('arsenal').onclick=()=>this.toggle()
  $('dash').onclick=()=>this.dash()
  $('firePad').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);this.press(0,innerWidth*.5,innerHeight*.5)}
  $('firePad').onpointerup=$('firePad').onpointercancel=()=>this.release()
 }
 reset(){
  this.release();this.fx.clear();this.ready.fill(0)
  this.focus=this.recoil=this.quick=this.shock=0;this.slashAge=1
  for(const b of this.buttons)b.style.setProperty('--ready',1)
  $('dashTime').textContent='闪身'
  this.marks=0;$('crossHit').hidden=true
 }
 release(){this.fire=null;this.focusing=false}
 exit(){
  if(!this.active)return
  this.active=false;this.release();this.model.group.visible=false
  document.body.classList.remove('armed');$('arms').hidden=true;$('slots').hidden=false
  $('arsenalText').textContent='武器'
  $('firePad').hidden=true;$('dash').hidden=true
  $('crossHit').hidden=true
 }
 toggle(){
  if(this.g.trials.timed)return
  if(this.active){this.g.setTool(0);this.g.guide('工具栏 · 数字键切换工具 · Tab 返回武器',4)}
  else this.choose(this.index)
 }
 choose(i=0,quiet=false){
  const g=this.g
  if(g.trials.timed&&!g.rift?.active)return
  if(!this.active)g.setTool(0)
  this.release();this.index=i;this.active=true;g.hover=null;g.world.focus.w=-1;g.cursor.clear()
  document.body.classList.add('armed');$('arms').hidden=false;$('slots').hidden=true
  $('firePad').hidden=false;$('dash').hidden=false
  $('arsenalText').textContent='工具'
  this.buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)))
  $('reticle').style.setProperty('--beam',readout[i][2])
  if(!quiet){
   const hint=i!==2?readout[i][1]:!g.rift?.active?'左键裂空斩　J 进裂楼试验场劈开整座钟楼':
    g.rift.siege?'Q 冰封　左键挥杖破冰':'左键挥杖劈开整座钟楼'
   g.guide(hint+(i===2?'':g.rift?.active?'　E 闪身':'　Tab 工具'),3.7)
   g.sound.play([633,215,978][i],419,.14,.16)
  }
 }
 dash(){
  const g=this.g,s=g.sim
  if(!this.active||g.modal||this.quick>0||s.fly||s.swim||g.rift?.blocked)return
  const side=Number(g.keys.has('KeyD'))-Number(g.keys.has('KeyA'))+g.joyX
  const forward=Number(g.keys.has('KeyW'))-Number(g.keys.has('KeyS'))+g.joyY
  const dir=new V(side,0,-(Math.hypot(side,forward)>.3?forward:1)).normalize().applyAxisAngle(new V(0,1,0),g.yaw)
  this.quick=1.94*(g.rift?.buff?.agility??1)
  s.dashTime=.146;s.dashDir=dir
  const p=s.pos.clone()
  this.fx.motes(p,glow[0],31,.048,5,0,.61)
  this.fx.effect(k=>this.fx.ring(p,.61+k*.9,.12,glow[0],1-k,dir),.43)
  g.sound.play(2041,112,.38,.47,0,'noise')
  if(g.rift?.active)g.rift.evade()
 }
 key(k){
  const g=this.g
  if(k==='Tab'){this.toggle();return true}
  if(!this.active)return false
  if(/^Digit[123]$/.test(k)){this.choose(+k.at(-1)-1);return true}
  if(k==='KeyE'&&!g.sim.fly){this.dash();return true}
  if(g.rift?.active&&k==='KeyR'){g.rift.retry();return true}
  if(g.rift?.active&&k==='KeyZ'){g.rift.restore();return true}
  if(g.rift?.active&&k==='KeyQ'){g.rift.resonance.cast();return true}
  if(g.rift?.active&&k==='KeyG'){g.rift.supernova();return true}
  if(g.rift?.active&&(k==='KeyF'||k==='KeyX'||k==='KeyM'||k==='KeyC'))return true
  return false
 }
 press(button,x,y){
  if(this.g.walkers?.conversing||this.g.modal)return
  if(button===2){this.focusing=true;return}
  if(button!==0)return
  this.fire={x,y}
  this.shoot(x,y)
 }
 // The physics broadphase streams nearby objects. Also intersect farther
 // visible campus surfaces without growing the active physics island.
 sceneHit(origin,dir){
  const g=this.g
  let hit=g.sim.ray(origin,dir,108)
  const rg=g.rift
  if(rg?.active)return rg.hitTest(origin,dir,hit)
  if(!hit||hit.distance>15){
   cast.set(origin,dir);cast.near=.12;cast.far=hit?.distance??108
   const bucket=[]
   for(const cell of g.world.campus.cells){
    if(cell.type===2||cell.box.distanceToPoint(origin)>cast.far||!cast.ray.intersectsBox(cell.box))continue
    bucket.length=0;cell.mesh.raycast(cast,bucket)
    for(const h of bucket)if(h.distance<cast.far){
     cast.far=h.distance
     hit={cell,p:h.point,distance:h.distance,n:h.face?.normal}
    }
   }
  }
  const pond=g.sim.water.surfaceHit(origin,dir,hit?.distance??108)
  return pond?{water:true,p:pond,distance:pond.distanceTo(origin)}:hit
 }
 shoot(x,y){
  const g=this.g,i=this.index,fx=this.fx,rg=g.rift
  if(!this.active||g.modal||this.ready[i]>0||rg?.blocked||g.walkers?.conversing)return
  const v=g.orient(x,y),o=g.camera.position,h=this.sceneHit(o,v)
  const p=h?.p?.clone()||o.clone().addScaledVector(v,70)
  const a=this.model.tip?.getWorldPosition(new V())||g.sim.pos.clone().addScaledVector(v,1)
  const first=g.mode!==0||!g.student.group.visible
  if(a.distanceTo(o)>9)a.copy(o).add(v)
  const mult=rg?.buff?.haste??1
  this.ready[i]=RATE[i]*mult;this.shots++
  this.recoil=[.47,1,.3][i];this.shock=[.013,.081,.064][i]
  const strike=()=>{
   if(!h&&i===0)return
   let contact=false
   if(rg?.active){
    contact=rg.impact(i,p,h,v)
   }else if(h){
    const object=h.rec&&!h.rec.rig||h.prop?.breakable
    if(i===2&&h.cell?.type===1){
     contact=g.items.cleave(p,v)
    }else if(object||i!==0&&h.cell?.type===1){
     contact=g.items.smash(h,v,i===0?.55:i===1?5.64:2.7)
    }else if(h.water){
     g.sim.water.splash?.(p,1.2);g.sound.playEvent('splash')
    }else if(i!==0&&!g.sim.fly)g.guide('道路和地形保留 · J 进入裂楼试验场',2.35)
    if(contact){g.world.invalidate();g.sim.refresh();g.chips()}
   }
   if(contact)this.mark()
   if(i===0){fx.motes(p,glow[0],6,.033,2.61);fx.flash(p,glow[0],.39,.136)}
   else if(i===1){
    fx.burst(p,1,rg?.active?4.6:5.87);this.shock=.155
    g.sound.play(117,26,.79,.91)
    g.sound.play(669,83,1.21,.92,.017,'noise')
   }else{
    fx.burst(p,2,2.9);this.shock=.127
    g.sound.play(765,112,.65,.96,0,'noise');g.sound.play(181,41,.57,.56)
   }
  }
  const s=g.sound
  if(i===0){
   fx.tracer(a,p,0,this.focusing)
   s.play(715,129,.13,.29);s.play(2241,134,.15,.32,0,'noise')
   strike()
  }else if(i===1){
   fx.bolt(a,p,glow[1],clamp(a.distanceTo(p)/48,.125,.893),strike)
   s.play(206,49,.39,.63);s.play(108,1006,.47,.79,.012,'noise')
  }else{
   this.slashAge=0
   fx.flash(a,glow[2],.78)
   const axis=v.clone().normalize()
   const mid=o.clone().addScaledVector(axis,first?1.97:5.8)
   fx.effect(k=>fx.ring(mid,(.31+k)*1.59,.091,glow[2],Math.sin(k*Math.PI),axis,-1.02+3.03*k,2.73),.336)
   fx.effect(k=>{if(k===1){
    fx.rend(p,v,rg?.towerHit(h)?9:5.2,rg?.towerHit(h)?24:13)
    strike()
   }},.211)
   s.play(363,1657,.41,.46);s.play(1460,390,.45,.21,.2)
  }
 }
 mark(){
  this.marks=.148
  $('crossHit').hidden=false
 }
 frame(dt){
  const g=this.g
  for(let i=0;i<3;i++){
   if(this.ready[i]>0){
    this.ready[i]=Math.max(0,this.ready[i]-dt)
    this.buttons[i].style.setProperty('--ready',clamp(1-this.ready[i]/RATE[i],0,1))
   }
  }
  if(this.quick>0){this.quick=Math.max(0,this.quick-dt);$('dashTime').textContent=this.quick>0?this.quick.toFixed(1):'闪身'}
  if(this.marks>0){this.marks-=dt;if(this.marks<=0)$('crossHit').hidden=true}
  this.slashAge+=dt
  this.recoil=T.MathUtils.damp(this.recoil,0,14,dt)
  this.focus=T.MathUtils.damp(this.focus,this.active&&this.focusing?1:0,16,dt)
  if(this.active){
   if(this.shock>.001&&g.shake!==false){
    g.camera.rotateX(this.shock*.056*Math.sin(g.sceneTime*113))
    g.camera.rotateZ(this.shock*.032*Math.cos(g.sceneTime*91));g.camera.updateMatrixWorld()
   }
   this.shock*=Math.exp(-dt*15)
   this.model.mount(this.index,dt,g.sceneTime,this.recoil,this.slashAge,this.focus)
   if(this.fire&&!g.modal&&this.index===0)this.shoot(this.fire.x,this.fire.y)
  }
  this.fx.tick(dt)
 }
}

