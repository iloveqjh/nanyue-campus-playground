import * as T from 'three'
import {R,Physics,STEP,FOOT} from './physics.mjs'
import {Residence} from './residence.mjs'
import {loadRoomKit} from './room-kit.mjs'
import {CampusTour} from './tour-mode.mjs'
import {readSkyLight} from './light-field.mjs'
import {readSurfaces} from './natural.mjs'
import {Studio} from './render.mjs'
import {unpack,clamp} from './packet.mjs'
import {Paint} from './models.mjs'
import {Guide} from './guide.mjs'
import {Contacts} from './shadow.mjs'
import {Student} from './actor.mjs'
import {Lab} from './lab.mjs'
import {exhibitName,isTile} from './stack.mjs'
import {Fields,isPower,fieldSize} from './fields.mjs'
import {FieldArt} from './field-art.mjs'
import {Objects} from './items.mjs'
import {icon,toolkit} from './icons.mjs'
import {stops} from './locations.mjs'
import {CampusMap} from './map.mjs'
import {AudioScene} from './sounds.mjs'
import {Arcana} from './arcana.mjs'
import {Cast,loadActors} from './cast.mjs'
import {CourtRound} from './court-round.mjs'
import {Walkers} from './stroll.mjs'
import {SkyCourse} from './skycourse.mjs'
import {Breach} from './breach.mjs'
import {Gear} from './gear.mjs'
import {Waterfront} from './waterfront.mjs'
import {Pilot} from './pilot.mjs'
import {Trials} from './trials.mjs'

const V=T.Vector3,UP=new V(0,1,0),DOWN=new V(0,-1,0)
const by=id=>document.getElementById(id),all=s=>Array.from(document.querySelectorAll(s))
const canvas=by('view'),mini=by('mini')
const screenAim=new T.Vector2(),screenMove=new V()
const number=n=>Math.round(n*100)/100
const eventOf=(e,key)=>e.code===key
const delay=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
const images=__IMAGES__
const credits=__LICENSE__
function loading(text,k){by('loadText').textContent=text;by('progress').style.width=k+'%'}
function error(e){
 console.error(e)
 by('loading').hidden=false
 loading('校园加载失败。请用开启硬件加速的新版 Edge 或 Chrome 重新打开。'+(e?.message||e),100)
}
class Game{
 constructor(packet,bank,maps){
  this.world=new Studio(canvas,packet,maps)
  const stage=this.world,c=stage.campus
  this.scene=stage.scene;this.camera=stage.camera
  this.paint=new Paint(c.metadata.materials)
  this.sim=new Physics(c)
  this.items=new Objects(this.sim,this.paint,stage.shader,text=>this.say(text))
  this.student=new Student(this.paint,stage.shader)
  this.lab=new Lab(this.items)
  this.fields=new Fields(this.items)
  this.effect=new FieldArt(this)
  this.scene.add(this.lab.group,this.effect.group)
  this.world.extras.push(this.effect.group)
  this.rate=1;this.sceneTime=0;this.lastThrow=-10
  this.sound=new AudioScene()
  this.items.signal=(type,p,surface,radius,split=false)=>{
   if(type==='crack')this.gear?.fx.fracture.edit(p,surface,radius||1,split)
   if(this.sim.pos.distanceTo(p)>=28)return
   if(type==='bounce'){
    const d=this.camera.position.distanceTo(p)
    this.sound.playEvent(type,surface,radius/(1+d*d*.009))
    return
   }
   this.sound.playEvent(type,surface)
   if(['splash','grab','crack'].includes(type))this.effect.burst(type,p,surface)
  }
  this.contacts=new Contacts()
  this.cursor=new Guide(this.items);this.scene.add(this.cursor.group)
  this.world.extras.push(this.cursor.group);this.rotation=0
  this.world.u.ripples.value=this.sim.water.waves
  this.sim.water.signal=this.items.signal
  this.scene.add(this.items.group,this.student.group,this.student.shadow,this.contacts.mesh)
  this.scene.add(this.student.firstArms)
  this.world.extras.push(this.student.shadow,this.student.firstArms,this.contacts.mesh)
  this.stops=stops(c.metadata)
  this.pointer=null;this.latch=null;this.locked=false;this.looked=false
  this.modal=null;this.location=0;this.lastWalk=0;this.mode=0;this.slot=0;this.clock=0;this.targetTime=0
  this.paused=false;this.last=0;this.frames=0;this.elapsed=0;this.accum=0;this.lastInput=0;this.lastNotice=0
  this.yaw=0;this.pitch=-.11;this.face=0;this.arm=4.73;this.actualArm=4.73;this.shoulder=0;this.followUntil=-1
  this.keys=new Set();this.joyX=0;this.joyY=0;this.grip=2.31;this.flySpeed=15;this.smashRadius=1.27
  this.mouse={x:innerWidth*.5,y:innerHeight*.5};this.hover=null
  this.guideAge=0;this.hints=true;this.fps=0;this.userHidden=false;this.needsRender=true;this.cameraDir=new V(0,0,-1)
  this.builtUI();this.controls();this.pilot=new Pilot(this,canvas)
  this.map=new CampusMap(this,images)
  this.arcana=new Arcana(this);this.trials=new Trials(this)
  this.cast=new Cast(this,bank)
  this.gear=new Gear(this)
  this.rift=new Breach(this)
  this.course=new SkyCourse(this)
  this.court=new CourtRound(this)
  this.walkers=new Walkers(this)
  this.waterfront=new Waterfront(this)
  this.tourMode=false;this.tour=new CampusTour(this)
  this.clock=this.targetTime=0
  this.residence=new Residence(this,maps.roomKit)
  this.go(0,true)
  this.gear.choose(0,true);this.guide('1 连发枪　2 火箭筒　3 法杖　E 闪身　Tab 工具',6)
 }
 builtUI(){
  for(const el of all('[data-i]'))el.innerHTML=icon(el.dataset.i)
  for(const el of all('[data-mode]'))el.onclick=()=>this.setMode(+el.dataset.mode)
  for(const el of all('[data-sun]'))el.onclick=()=>this.setTime(+el.dataset.sun)
  for(const [i,[key,label,description,img]] of toolkit.entries()){
   const b=document.createElement('button')
   b.dataset.tool=key;b.title=((i+1)%10)+'　'+description
   b.innerHTML='<sup>'+((i+1)%10)+'</sup><svg viewBox="0 0 32 32" aria-hidden="true">'+img+'</svg><small>'+label+'</small>'
   b.onclick=()=>this.setTool(i)
   by('slots').append(b)
  }
  by('snowToggle').onclick=()=>this.toggleSnow()
  by('motion').onclick=()=>this.motion()
  by('lab').onclick=()=>this.go(this.stops.findIndex(s=>s.name==='物理实验台'))
  by('time').onclick=()=>{by('sunPanel').hidden=!by('sunPanel').hidden}
  by('light').oninput=e=>this.setTime(+e.target.value/100)
  by('quality').onchange=e=>{this.world.setQuality(+e.target.value);this.needsRender=true}
  by('speed').onchange=e=>this.flySpeed=+e.target.value
  by('radius').onchange=e=>this.smashRadius=+e.target.value
  this.sound.controls()
  by('performance').onchange=e=>by('meter').hidden=!e.target.checked
  this.shake=!matchMedia('(prefers-reduced-motion: reduce)').matches
  try{const stored=localStorage.getItem('nanyue.shake');if(stored)this.shake=stored==='on'}catch{}
  by('shake').checked=this.shake
  by('shake').onchange=e=>{
   this.shake=e.target.checked
   try{localStorage.setItem('nanyue.shake',this.shake?'on':'off')}catch{}
  }
  by('showHints').onchange=e=>{this.hints=e.target.checked;this.helpAt=this.elapsed;this.chips()}
  by('expand').onclick=async()=>{
   try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
   }catch{this.say('可按 F11 使用浏览器全屏')}
  }
  document.onfullscreenchange=()=>{by('expand').innerHTML=icon(document.fullscreenElement?'contract':'expand');this.resize()}
  by('shot').onclick=()=>this.photo()
  by('lock').onclick=()=>this.capture()
  by('help').onclick=by('showKeys').onclick=()=>this.panel('keys')
  by('more').onclick=()=>this.panel('options')
  by('loc').onclick=()=>this.panel('book')
  by('practice').onclick=()=>this.go(this.stops.findIndex(p=>p.name==='物理练习区'))
  by('respawn').onclick=()=>this.go(this.location)
  by('restore').onclick=()=>this.panel('ask')
  by('undo').onclick=()=>this.undo()
  by('yes').onclick=()=>this.restore()
  by('legal').onclick=()=>{by('notices').textContent=credits;this.panel('licenses')}
  for(const el of all('.close'))el.onclick=()=>this.panel(null)
  by('menu').onclick=e=>{if(e.target===by('menu'))this.panel(null)}
  this.setTime(0);this.setTool(0)
 }
 say(text,duration=2.1){
  const el=by('message')
  clearTimeout(this.sayTimer)
  el.textContent=text;el.hidden=false
  this.sayTimer=setTimeout(()=>{el.hidden=true},duration*1000)
 }
 guide(text,duration=2.5){
  by('guideLabel').textContent=text;this.guideAge=this.elapsed+duration
 }
 chips(){
  for(const el of all('[data-mode]')){
   el.classList.toggle('active',+el.dataset.mode===this.mode)
   el.setAttribute('aria-pressed',String(+el.dataset.mode===this.mode))
  }
  const fly=this.mode===2
  by('hints').hidden=!this.hints
  by('sinkRow').hidden=!fly
  by('jumpLabel').textContent=fly?'上升':'跳跃';by('fastLabel').textContent=fly?'加速':'跑步'
  by('flyLabel').textContent=fly?'就近落地':'切换飞行'
  by('undo').disabled=!this.items.history.length
  this.helpAt=this.elapsed
 }
 motion(){
  this.rate=this.rate===1?.25:1
  by('rate').hidden=this.rate===1
  by('motion').classList.toggle('active',this.rate!==1)
  by('motion').setAttribute('aria-pressed',String(this.rate!==1))
  this.say(this.rate===1?'恢复常速':'慢动作 · X 恢复',1.12)
 }
 toggleSnow(){
  const u=this.world.u
  this.snowOn=!this.snowOn
  u.snowCover.value=this.snowOn?1:0
  this.world.campus.gateSnow.visible=this.snowOn
  this.tour.weather(by('cloudCover').value)
  const b=by('snowToggle')
  b.setAttribute('aria-pressed',String(this.snowOn))
  b.textContent=this.snowOn?'❄ 雪景已开 · Shift+N':'❄ 开启雪景 · Shift+N'
  b.classList.toggle('active',this.snowOn)
  this.world.invalidate();this.needsRender=true
  this.say(this.snowOn?'想象雪景已开启':'已切回无雪天气',2)
 }
 setTime(amount){
  this.targetTime=amount;by('light').value=Math.round(amount*100)
  by('time').innerHTML=icon(amount<.26?'sun':amount<.74?'sunset':'moon')+'<span id="hour">'+(amount<.26?'日景':amount<.74?'黄昏':'夜景')+'</span>'
  for(const e of all('[data-sun]'))e.classList.toggle('active',Math.abs(+e.dataset.sun-amount)<.247)
  this.needsRender=true
 }
 setTool(i){
  this.gear?.exit()
  this.arcana?.exit()
  if(this.items.held)this.items.drop()
  this.fields.stop();this.lab.letGo();this.latch=null
  this.slot=i;this.rotation=0;this.cursor.clear()
  all('#slots button').forEach((el,k)=>{el.classList.toggle('active',i===k);el.setAttribute('aria-pressed',String(i===k))})
  this.guide(toolkit[i][2]+(i>=3&&i<7?' · T 旋转':''),4);this.hover=null;this.world.focus.w=-1
 }
 panel(name){
  this.pilot?.before(name,this.modal)
  document.body.dataset.page=name||''
  this.clearInput()
  by('sunPanel').hidden=true
  this.modal=name;by('menu').hidden=!name
  for(const p of all('#menu .page'))p.hidden=p.id!==name
  this.cast?.show(name)
  if(name){
   for(const id of ['respawn','lab','practice'])by(id).hidden=!!this.trials?.timed||this.tourMode&&id!=='respawn'
   by('swapMode').hidden=!!this.trials?.kind
   by('message').hidden=true
   this.showUI(true)
   if(name==='book')this.map.show()
   if(name==='adventures')this.trials.menu()
   by(name).querySelector('.close')?.focus({preventScroll:true})
  }else{this.last=performance.now();canvas.focus({preventScroll:true})}
  this.needsRender=true
 }
 showUI(show){
  this.userHidden=!show
  by('hud').hidden=!show;by('topShade').hidden=!show
  if(show)this.map?.tick(this.elapsed,true)
  else {by('message').hidden=true;this.cursor.clear();this.world.focus.w=-1;canvas.classList.remove('hold')}
 }
 restore(){
  this.arcana.clear()
  this.gear?.reset()
  this.items.reset();this.panel(null)
  this.sim.stream(this.sim.pos,true);this.sim.refresh()
  if(!this.sim.fly&&this.blocked(this.sim.pos))this.go(this.location,true)
  this.world.invalidate();this.say('已复原全部场景');this.chips()
 }
 undo(){
  this.gear?.fx.clear()
  this.arcana.clear(false)
  this.items.undo();this.arcana.reindexFrost();this.sim.refresh()
  if(!this.sim.fly&&this.blocked(this.sim.pos))this.go(this.location,true)
  this.world.invalidate();this.chips()
 }
 blocked(p){
  const shape=new R.Capsule(FOOT-.31,.257)
  return this.sim.world.intersectionWithShape(p,new T.Quaternion(),shape,R.QueryFilterFlags.ONLY_FIXED,undefined,this.sim.ch)
 }
 flyHere(x,z){
  if(Math.max(Math.abs(x),Math.abs(z))>5950){this.say('选点超出模型范围，请靠近校园');return}
  const target=new V(x,600,z)
  const surface=this.sim.landing(target)
  if(!surface){this.say('没有找到地表，换个位置再试');return}
  this.marker={id:-1,name:'地图选点',zone:'周边',p:[x,surface.y+64,z],yaw:0,pitch:-1.162,mode:2}
  this.go(-1)
 }
 get currentStop(){return this.location===-1?this.marker:this.stops[this.location]}
 go(id,quiet=false){
  const stop=id===-1?this.marker:this.stops[id]
  if(!stop)return
  this.sceneLens=stop.film?stop.fov:null
  this.world.lakeSun=stop.film==='向晚'&&stop.frame===1380
  const clear=this.world.clearSnow
  this.world.clearSnow=stop.sun?stop:null
  if(clear!==this.world.clearSnow&&this.snowOn)this.tour.weather(by('cloudCover').value)
  this.arcana.clear()
  this.gear?.reset()
  this.walkers?.arrive(new V(...stop.p))
  this.panel(null)
  this.items.drop();this.lastThrow=-10
  const companion=this.cast?.actor.pet
  const walk=this.tourMode&&!companion?1:0
  this.location=id;this.mode=stop.mode||walk
  if(this.mode===2)this.lastWalk=walk
  this.residence.reset()
  const dest=stop.room!=null?this.residence.direct(this.world.campus.halls[0],4,stop.room):null
  this.sim.teleport(dest?.pos||new V(...stop.p),this.mode===2)
  if(!this.tourMode&&!this.sim.indoor){this.items.visit();this.lab.visit()}
  this.sim.refresh()
  this.yaw=this.face=this.student.yaw=dest?.yaw??stop.yaw;this.pitch=stop.pitch
  this.actualArm=this.arm=4.73;this.grip=2.31;this.shoulder=0;this.followUntil=-1
  this.world.lastMirror=null;this.world.lastShadow.x=1e4
  this.hover=null;this.cursor.clear();this.world.focus.w=-1
  if(stop.room!=null)this.guide('E 开关门　M 校园地图　N 日夜',3)
  else if(stop.zone==='宿舍')this.guide('走近按 E 开门，进入电梯后按 1 – 6 选层',5)
  else if(this.tourMode)this.guide(this.mode===2?'空格上升 · Q 下降 · F 就近落地':companion?this.cast.keyHints()+'　M 校园地图':'M 校园地图　U 地标　F 飞行　N 日夜',4)
  else if(stop.name===exhibitName){
   this.setTool(0);this.guide('按 B 推第一张骨牌 · 拖动木积木 · Z 撤销',7)
  }else if(stop.name==='物理实验台'||stop.name==='物理练习区'){
   if(!isPower(this.slot))this.setTool(0)
   this.guide(stop.name==='物理实验台'?'按住摆球、弹簧球或布面拖动 · X 慢动作':'E 捧球 · G 抛出 · 8 引力 · 9 共振 · 0 凝时',7)
  }else this.guide(this.gear?.active?'1 连发枪 · 2 火箭筒 · 3 法杖 · Tab 工具':this.mode===2?'空格上升 · Q 下降 · F 落地':toolkit[this.slot][2],3.24)
  if(this.trials.is('quest'))this.trials.placeStamp()
  this.snapCamera(.125,0,true)
  this.map?.tick(this.elapsed,true);this.chips()
  if(!quiet)this.say(stop.name+(this.sim.swim?' · 游泳':this.sim.fly?' · F 就近落地':''),1.7)
  this.last=performance.now();this.accum=0;this.needsRender=true
 }
 setMode(mode){
  if(mode===this.mode||this.sim.indoor&&mode===2)return
  this.sceneLens=null
  const transition=!this.sim.fly&&mode!==2
  if(mode===2){
   this.lastWalk=this.mode
   this.sim.teleport(this.camera.position.clone(),true)
   this.guide('空格上升 · Q 下降 · Shift 加速 · F 落地',5)
  }else if(this.sim.fly){
   let p=null
   for(const [x,z] of [[0,0],[.74,0],[-.74,0],[0,.74],[0,-.74],[1.59,0],[0,1.59]]){
    const probe=this.sim.pos.clone().add(new V(x,.41,z))
    const foot=this.sim.landing(probe)
    if(foot&&!this.blocked(foot)){p=foot;break}
   }
   if(!p){this.say('这里没有足够的落脚空间，移到空地再按 F');return}
   this.sim.teleport(p,false,false);this.face=this.student.yaw=this.yaw
   this.pitch=clamp(this.pitch,-.32,.22)
   this.guide('已落地 · 空格跳跃',2)
  }else{
   this.guide(mode===1?'第一人称 · V 切回人物':'第三人称 · 滚轮调距离')
  }
  if(mode===2&&this.items.held)this.grip=Math.max(this.grip,1.8)
  this.mode=mode;this.chips();if(!transition)this.snapCamera(.09,0,true)
  this.last=performance.now();this.accum=0;this.needsRender=true
 }
 resize(){this.world.resize();this.map?.tick(this.elapsed,true);this.needsRender=true}
 clearInput(){this.gear?.release();this.pilot?.reset();if(this.trials?.flight)this.trials.flight.steer=this.trials.flight.lift=null;this.fields?.stop();this.lab?.letGo();this.keys.clear();this.latch=null;this.joyX=this.joyY=0;by('pad').firstElementChild.style.transform='none'}
 capture(){this.pilot.toggle()}
 look(dx,dy){
  const speed=this.pilot.sense*(1-(this.gear?.focus||0)*.39)*(this.locked?.00238:.00415)
  this.yaw-=dx*speed;this.pitch=clamp(this.pitch-dy*speed*.926,-1.513,1.475)
  this.looked=true;this.lastInput=this.elapsed
 }
 orient(x,y){
  const r=canvas.getBoundingClientRect()
  screenAim.set((x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height)
  return new V(screenAim.x,screenAim.y,.5).unproject(this.camera).sub(this.camera.position).normalize()
 }
 probe(x,y){
  const v=this.orient(x,y),r=this.sim.fly?20:Math.max(0,this.actualArm)+9.15
  const h=this.sim.ray(this.camera.position,v,r,false,c=>c.handle!==this.items.held?.collider?.handle)
  if(h&&!this.sim.fly&&this.sim.pos.distanceTo(h.p)>9.35)return {h:null,v}
  return {h,v}
 }
 fieldHit(x,y){
  const cam=this.camera.position,ray=this.orient(x,y)
  const reach=(this.sim.fly?24:14)+this.actualArm
  const h=this.sim.ray(cam,ray,reach)
  const water=toolkit[this.slot][0]==='pulse'?this.sim.water.surfaceHit(cam,ray,h?.distance??reach):null
  const p=water||h?.p||cam.clone().addScaledVector(ray,this.actualArm+(this.sim.fly?9:5.65))
  return {p,h,range:p.distanceTo(cam)}
 }
 updatePointer(){
  const l=this.latch
  if(!l?.field&&!l?.fabric)return
  const ray=this.orient(l.x,l.y)
  const aim=this.camera.position.clone().addScaledVector(ray,l.range)
  if(l.field&&this.fields.attract)this.fields.move(aim.addScaledVector(UP,this.fields.attract.lift))
  if(l.fabric&&this.lab.pin!=null)this.lab.dest.copy(aim)
 }
 findHand(){
  let best=null,cost=9.6
  const test=(p,a)=>{
   const distance=p.distanceTo(this.sim.pos)
   if(distance>(this.sim.fly?13:5.4))return
   const offset=p.clone().sub(this.camera.position)
   const facing=offset.clone().normalize().dot(this.cameraDir)
   if(facing<.65)return
   const hit=this.sim.ray(this.camera.position,offset.normalize(),this.camera.position.distanceTo(p)+.42)
   if(!hit||a.rec&&a.rec!==hit.rec||a.prop&&a.prop!==hit.prop)return
   const score=distance+(1-facing)*16
   if(score<cost){cost=score;best=hit}
  }
  for(const rec of this.items.records)test(rec.visual.position,{rec})
  for(const prop of this.sim.features)if(prop.grab)test(prop.p,{prop})
  return best
 }
 pickup(hit,byKey=false){
  if(this.items.pick(hit)){
   if(this.slot!==0){
    this.slot=0;all('#slots button').forEach((el,i)=>{el.classList.toggle('active',!i);el.setAttribute('aria-pressed',String(!i))})
   }
   this.grip=byKey&&this.items.held.type==='ball'&&!this.sim.fly?.435:clamp(this.sim.pos.distanceTo(hit.p),1.54,3.1)
   if(this.items.held.rig)this.grip=clamp(this.camera.position.distanceTo(this.items.held.visual.position)-this.actualArm,1.15,10)
   this.guide(this.items.held.rig?this.items.held.visual.name+' · 拖动后松开':this.items.held.visual.name+'　滚轮调距离 · G 抛出 · 单击放下',120)
   this.world.lastMirror=null;this.world.lastShadow.x=1e5;return true
  }
  if(byKey)this.guide('靠近篮球、木箱、单车或黄色座椅，再按 E')
  return false
 }
 launch(){
  const o=this.items.held,p=o.visual.position
  const mouse=this.locked?{x:innerWidth/2,y:innerHeight/2}:this.mouse
  const ray=this.orient(mouse.x,mouse.y)
  const hit=this.sim.ray(this.camera.position,ray,this.sim.fly?24:17+this.actualArm,false,c=>c.handle!==o.collider.handle)
  const speed=o.type==='ball'?15:clamp(14.42-.283*o.body.mass(),9.25,13.3)
  let v=this.cameraDir.clone()
  if(hit&&p.distanceTo(hit.p)>1&&hit.p.clone().sub(p).normalize().dot(this.cameraDir)>.3){
   v=hit.p.clone().sub(p).normalize()
   v.y+=Math.min(.39,p.distanceTo(hit.p)*4.905/(speed*speed))
  }else v.y+=.154
  return v.normalize().multiplyScalar(speed)
 }
 drop(toss=false){
  if(!this.items.held)return
  const impulse=toss?this.launch():null
  if(toss&&this.inHand)this.lastThrow=this.sceneTime
  this.cursor.clear()
  this.followUntil=this.elapsed+(toss?1.73:.37)
  this.items.drop(impulse);this.guide(toss?'已抛出':'已放下',.81)
 }
 tip(tile=null){
  if(this.items.tip(tile)){this.guide('骨牌连锁 · Z 还原',3.58);this.world.invalidate()}
 }
 action(x,y){
  if(this.arcana.active){this.arcana.cast(x,y);return}
  if(this.items.held){this.drop();return}
  const {h,v}=this.probe(x,y)
  if(this.slot===0){
   if(isTile(h?.rec))this.tip(h.rec)
   else this.pickup(h,true)
   return
  }
  if(isPower(this.slot))return
  if(this.slot===1){
   if(this.items.smash(h,v,this.smashRadius)){this.sim.refresh();this.world.invalidate();this.guide('已拆解 · Z 撤销',1.2)}
   return
  }
  if(h&&(h.rec||h.prop?.grab)&&h.rec?.type==='ball'){this.pickup(h);return}
  const type=toolkit[this.slot][0]
  const p=this.sim.pos.clone().addScaledVector(UP,this.sim.fly?0:.46)
  const o=this.items.spawn(type,p,this.cameraDir,h,this.yaw+this.rotation)
  if(o){this.sim.refresh();this.guide('按 1 或 E 拿起 · Z 撤销',3)}
 }
 photo(){
  const r=this.world.r,vis=this.world.focus.w
  this.world.focus.w=-1;this.cursor.clear();this.world.lastMirror=null
  this.world.draw(this.sceneTime,this.items.edits.changed,true)
  this.world.focus.w=vis
  r.domElement.toBlob(blob=>{
   if(!blob){this.say('画面保存失败');return}
   const url=URL.createObjectURL(blob),a=document.createElement('a')
   a.href=url;a.download='南粤学院-'+by('place').textContent+'-'+Date.now()+'.png';a.click()
   setTimeout(()=>URL.revokeObjectURL(url),3200)
  },'image/png')
 }

 controls(){
  window.addEventListener('resize',()=>this.resize())
  window.addEventListener('blur',()=>this.clearInput())
  document.addEventListener('visibilitychange',()=>{
   this.clearInput();this.last=performance.now()
   if(document.hidden){
    if(!this.modal&&(this.locked||this.trials.timed))this.panel('pause')
    this.sound.ac?.suspend()
   }
   else if(this.sound.enabled)this.sound.ac?.resume().catch(()=>{})
  })
  document.addEventListener('pointerdown',e=>{
   this.sound.unlock()
   if(!by('sunPanel').hidden&&!e.target.closest('#time,#sunPanel'))by('sunPanel').hidden=true
  })
  window.addEventListener('keydown',e=>{
   const k=e.code
   if(e.ctrlKey||e.altKey||e.metaKey)return
   if(k==='Escape'){
    if(this.locked){this.panel('pause');return}
    if(this.modal)this.pilot.close()
    else if(this.userHidden)this.showUI(true)
    else if(this.tourMode)this.panel('pause')
    else if(this.trials.kind&&!document.pointerLockElement)this.panel('adventures')
    else if(this.arcana.active&&!document.pointerLockElement)this.setTool(0)
    else if(!by('sunPanel').hidden)by('sunPanel').hidden=true
    else if(this.items.held)this.drop()
    return
   }
   if(this.modal){
    if(this.modal==='levelUp'&&/^Digit[123]$/.test(k)&&!e.repeat){this.rift.upgrade(+k.at(-1)-1);return}
    if(this.modal==='results'&&k==='KeyK'&&!e.repeat){e.preventDefault();this.trials.seePrize();return}
    if(this.modal==='lobby'&&k==='KeyJ'&&!e.repeat){e.preventDefault();this.panel('adventures');return}
    if(this.modal==='lobby'&&k==='KeyK'&&!e.repeat){e.preventDefault();this.panel('wardrobe');return}
    if(this.modal==='lobby'&&k==='Enter'&&location.hash.startsWith('#point=')&&!e.target.closest('button')){e.preventDefault();by('visit').click();return}
    if((this.modal==='lobby'||this.modal==='pause')&&k==='Enter'&&!e.target.closest('button')){e.preventDefault();this.pilot.enter();return}
    if(this.modal==='pause'&&k==='KeyL'){e.preventDefault();this.pilot.enter();return}
    if(this.modal==='pause'&&k==='KeyJ'){e.preventDefault();this.panel('adventures');return}
    if(this.modal==='pause'&&k==='KeyK'){e.preventDefault();this.panel('wardrobe');return}
    if(this.modal==='pause'&&k==='KeyM'&&!this.trials.timed){e.preventDefault();this.panel('book');return}
    if(this.modal==='wardrobe'&&k==='KeyK'&&!e.repeat){this.pilot.close();return}
    if(((this.modal==='book'&&k==='KeyM')||(this.modal==='adventures'&&k==='KeyJ'))&&!e.repeat)this.pilot.close()
    return
   }
   if(!['KeyI','KeyO','KeyU','KeyY','Tab','KeyK','KeyJ','KeyC','KeyH','KeyB','KeyT','KeyX','KeyM','KeyP','KeyG','KeyL','KeyZ','KeyF','KeyV','KeyW','KeyA','KeyS','KeyD','KeyN','KeyQ','KeyE','KeyR','Space','ShiftLeft','ShiftRight','ArrowUp','ArrowLeft','ArrowRight','ArrowDown','Slash'].includes(k)&&!/^Digit[0-9]$/.test(k))return
   if(e.target.matches('select,input')&&k==='Space')return
   e.preventDefault()
   if(e.repeat)return
   this.sound.unlock();this.keys.add(k);this.lastInput=this.elapsed
   if(this.residence.key(k))return
   if(k==='KeyU'){this.tour.toggle();return}
   if(k==='KeyI'||k==='KeyO'){this.cast.act(k);return}
   if((this.tourMode||this.sim.indoor)&&(/^(Tab|Digit[0-9]|Key[CBTXZEG])$/.test(k)))return
   if(k==='KeyY'){this.walkers.hello();return}
   if(k==='KeyK'){this.panel('wardrobe');return}
   if(k==='KeyJ'){this.panel('adventures');return}
   if(this.court.active){
    if(k==='Space'||k==='KeyG'){this.court.release();return}
    if(!['KeyV','KeyH','KeyN','KeyP','KeyL'].includes(k))return
   }
   if(this.trials.rolling){
    if(k==='KeyA'||k==='KeyD'||k==='ArrowLeft'||k==='ArrowRight')this.trials.flight.steer=null
    if(k==='KeyE')this.trials.flight.burst()
    return
   }
   if(this.course.active){
    if(k==='Space'){this.course.jump();return}
    if(k==='KeyE'){this.course.dash();return}
    if(k==='KeyR'){this.course.respawn(true);return}
    if(k==='KeyC')return
   }
   if(this.gear.key(k))return
   if(k==='KeyC'){this.arcana.toggle();return}
   if(this.arcana.active&&/^Digit[1-5]$/.test(k)){this.arcana.choose(Number(k.at(-1))-1);return}
   if(this.arcana.active&&k==='KeyG'){this.arcana.nova();return}
   if(this.trials.timed&&!['KeyV','KeyL','KeyH','KeyN','KeyP','Space','KeyR'].includes(k))return
   if(this.trials.is('hunt')&&k==='KeyR'){const i=this.arcana.id;this.go(26,true);this.pitch=.092;this.arcana.choose(i);return}
   if(this.arcana.active&&k==='KeyE')this.setTool(0)
   if(k==='KeyF')this.setMode(this.sim.fly?this.lastWalk:2)
   if(k==='KeyV')this.setMode(this.mode===0?1:0)
   if(k==='KeyM')this.panel('book')
   if(k==='KeyR')this.go(this.location)
   if(k==='KeyL')this.capture()
   if(k==='KeyH')this.showUI(this.userHidden)
   if(k==='KeyN'){if(e.shiftKey)this.toggleSnow();else this.setTime(this.targetTime<.24?.51:this.targetTime<.74?1:0)}
   if(k==='KeyX')this.motion()
   if(k==='KeyT'&&this.slot>=3&&this.slot<7){
    this.rotation=(this.rotation+(e.shiftKey?Math.PI*.5:Math.PI/12))%(2*Math.PI)
    this.guide('旋转 '+Math.round(this.rotation*180/Math.PI)%360+'° · T 旋转 15° · Shift + T 旋转 90°',2)
   }
   if(k==='KeyP')this.photo()
   if(k==='KeyZ')this.undo()
   if(k==='KeyB')this.tip()
   if(k==='Slash')this.panel('keys')
   if(k==='Space'&&!this.sim.fly){this.sim.jump();if(this.sim.grounded)this.sound.playEvent('jump')}
   if(k==='KeyG')this.arcana.active?this.arcana.nova():this.drop(true)
   if(k==='KeyE'){
    if(this.items.held)this.drop()
    else{
     const center=this.probe(innerWidth/2,innerHeight/2).h
     const underAim=center?.rec||center?.prop?.grab
     const direct=underAim&&(this.locked||center.rec?.rig||center.p.distanceTo(this.sim.pos)<4.5)
     const h=direct?center:this.findHand()||(underAim?center:null)
     this.pickup(h,true)
    }
   }
   if(/^Digit[0-9]$/.test(k))this.setTool((Number(k.at(-1))+9)%10)
  })
  window.addEventListener('keyup',e=>this.keys.delete(e.code))
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onwheel=e=>{
   e.preventDefault()
   if(this.court.active)return
   const scale=Math.sign(e.deltaY)
   if(this.gear.active&&!e.shiftKey){this.gear.choose((this.gear.index+scale+3)%3);return}
   if(this.latch?.field&&this.fields.attract)this.latch.range=clamp(this.latch.range-scale*.71,1.6,18+this.actualArm)
   else if(this.items.held)this.grip=clamp(this.grip-.33*scale,this.items.held.type==='ball'&&!this.sim.fly?.435:1.05,this.sim.fly?12:this.items.held.rig?10:5.25)
   else if(this.mode===0)this.arm=clamp(this.arm+.39*scale,1.71,9.21)
   else{
    const magnitude=this.sim.fly?4:3
    if(this.sceneLens)this.sceneLens=clamp(this.sceneLens+magnitude*scale,24,94)
    else this.fov=clamp((this.fov||64)+magnitude*scale,34,94)
   }
  }
  canvas.onmousedown=e=>{
   if(this.locked&&this.gear.active&&!this.modal)this.gear.press(e.button,innerWidth/2,innerHeight/2)
  }
  window.addEventListener('mouseup',e=>{
   if(e.button===0)this.gear.fire=null
   if(e.button===2)this.gear.focusing=false
  })
  canvas.onpointerdown=e=>{
   if(this.latch||this.modal||e.button===1)return
   if(this.court.active){if(e.button===0)this.court.release();return}
   if(!this.locked&&this.pilot.auto&&e.pointerType==='mouse'){this.pilot.capture();return}
   canvas.focus({preventScroll:true})
   if(this.gear.active&&this.locked)return
   if(!this.locked)canvas.setPointerCapture(e.pointerId)
   const x=this.locked?innerWidth/2:e.clientX,y=this.locked?innerHeight/2:e.clientY
   const k=this.latch={id:e.pointerId,button:e.button,x,y,travel:0,moveObj:false,drag:false}
   if(this.tourMode||this.sim.indoor)return
   if(this.course.active){k.course=true;return}
   if(this.gear.active){
    k.gear=true
    if(e.button===2)this.gear.focusing=true
    return
   }
   if(this.trials.rolling){
    this.trials.flight.steer=clamp((x/innerWidth-.5)*30,-12,12);return
   }
   if(this.arcana.active){
    if(this.locked&&e.button===0){k.magic=true;this.arcana.cast(x,y)}
   }else if(e.button===0&&isPower(this.slot)){
    const field=this.fieldHit(x,y)
    k.field=true;k.range=field.range
    const kind=toolkit[this.slot][0]
    if(this.fields.cast(kind,field.p,field.h)){
     this.guide(toolkit[this.slot][2],2.5)
     this.world.lastShadow.x=1e5
    }
   }else if(e.button===0&&this.slot===0&&!this.items.held){
    const h=this.probe(x,y).h
    if(h?.fabric){this.lab.grip(h.p);k.fabric=true;k.range=h.distance}
    else if(!isTile(h?.rec)&&(h?.rec||h?.prop?.grab))k.moveObj=this.pickup(h)
   }
   this.mouse.x=x;this.mouse.y=y
  }
  canvas.onpointermove=e=>{
   if(this.locked)return
   if(this.trials.rolling){
    if(this.latch?.id===e.pointerId){
     this.trials.flight.steer=clamp((e.clientX/innerWidth-.5)*30,-12,12)
     this.trials.flight.lift=clamp((.5-e.clientY/innerHeight)*15,-6,6)
    }
    return
   }
   {
    const l=this.latch
    if(l?.id===e.pointerId){
     const dx=e.clientX-l.x,dy=e.clientY-l.y
     l.x=e.clientX;l.y=e.clientY;l.travel+=Math.hypot(dx,dy)
     if(l.travel>4){
      l.drag=true
      if(!l.moveObj&&!l.field&&!l.fabric)this.look(dx,dy)
     }
    }
    this.mouse.x=e.clientX;this.mouse.y=e.clientY
   }
  }
  canvas.onpointerup=e=>{
   const l=this.latch
   if(!l||l.id!==e.pointerId)return
   this.latch=null
   if(this.trials.rolling){this.trials.flight.steer=this.trials.flight.lift=null;return}
   if(l.gear){if(!l.drag&&l.button===0)this.gear.shoot(l.x,l.y);this.gear.release();return}
   if(l.magic||l.course||this.tourMode)return
   if(l.field){this.fields.release();return}
   if(l.fabric){this.lab.letGo();return}
   if(l.moveObj){
    if(l.drag)this.drop()
    return
   }
   if(l.button===0&&!l.drag)this.action(l.x,l.y)
  }
  canvas.onpointercancel=()=>{this.gear.release();if(this.trials.flight)this.trials.flight.steer=null;this.fields.stop();this.lab.letGo();this.latch=null}
  const pad=by('pad')
  const padInput=e=>{
   const b=pad.getBoundingClientRect(),dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2
   const g=Math.max(34,Math.hypot(dx,dy))
   this.joyX=dx/g;this.joyY=-dy/g
   pad.firstElementChild.style.transform='translate('+this.joyX*34+'px,'+(-this.joyY*34)+'px)'
  }
  pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);padInput(e)}
  pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))padInput(e)}
  pad.onpointerup=pad.onpointercancel=()=>{this.joyX=this.joyY=0;pad.firstElementChild.style.transform='none'}
  for(const b of all('[data-key]')){
   b.onpointerdown=e=>{
    b.setPointerCapture(e.pointerId)
    const k=b.dataset.key
    if(k==='KeyI'||k==='KeyO'){this.cast.act(k);return}
    this.keys.add(k)
    if(this.course.active&&k==='Space'){this.course.jump();return}
    if(k==='Space'&&!this.sim.fly)this.sim.jump()
    if(k==='KeyG')this.arcana.active?this.arcana.nova():this.drop(true)
   }
   b.onpointerup=b.onpointercancel=()=>this.keys.delete(b.dataset.key)
  }
 }
 wish(dt){
  if(this.court.active)return this.court.walk()
  const key=k=>this.keys.has(k)?1:0
  const fly=this.sim.fly,sprint=key('ShiftLeft')||key('ShiftRight')
  const f=clamp(key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown')+this.joyY,-1,1)
  const side=clamp(key('KeyD')+key('ArrowRight')-key('KeyA')-key('ArrowLeft')+this.joyX,-1,1)
  const lift=fly?key('Space')-key('KeyQ'):0
  const cy=Math.cos(this.yaw),sy=Math.sin(this.yaw),cp=Math.cos(this.pitch)
  this.cameraDir.set(-sy*cp,Math.sin(this.pitch),-cy*cp)
  const move=screenMove.set(cy*side,0,-sy*side)
  if(fly)move.addScaledVector(this.cameraDir,f).y+=lift
  else{
   move.x-=sy*f;move.z-=cy*f
   if(this.items.held||this.gear?.active)this.face=this.yaw
   else if(move.lengthSq()>.02)this.face=Math.atan2(-move.x,-move.z)
  }
  move.clampLength(0,1)
  if(this.course?.active){
   if(this.course.state==='ready')return move.setScalar(0)
   return move.multiplyScalar(sprint?8.64:6.51)
  }
  const gain=this.rift?.active&&this.rift.buff.agility<1?1.22:1
  return move.multiplyScalar(fly?this.flySpeed*(sprint?4.5:1):(sprint?6.62:3.48)*gain)
 }
 get throwing(){return !this.sim.fly&&!this.items.held&&this.slot===0&&this.sceneTime-this.lastThrow<.46}
 get handBall(){return this.court?.carrying?this.court.mesh.position:this.items.held?.visual.position}
 get inHand(){return this.court?.carrying||this.items.held?.type==='ball'&&this.grip<.55&&!this.sim.fly}
 gripGoal(){
  if(!this.items.held)return null
  const p=this.sim.pos.clone().addScaledVector(UP,this.sim.fly?0:.433)
  let wish=this.cameraDir.clone()
  const l=this.latch
  if(l?.moveObj&&(l.drag||this.items.held.rig)){
   wish=this.orient(l.x,l.y)
   const camToPerson=p.clone().sub(this.camera.position)
   const d=Math.max(0,camToPerson.dot(this.cameraDir))
   const offset=Math.max(.2,wish.dot(this.cameraDir))
   return this.camera.position.clone().addScaledVector(wish,(d+this.grip)/offset)
  }
  if(this.inHand){
   if(this.mode===1){
    return new V(.151,-.189,-.485).applyQuaternion(this.camera.quaternion).add(this.sim.pos).addScaledVector(UP,.681)
   }
   const offset=new V(.176,.32+Math.sin(this.pitch)*.135,-.432)
   return offset.applyAxisAngle(UP,this.yaw).add(this.sim.pos)
  }
  const goal=p.addScaledVector(wish,this.grip)
  if(this.mode===0)goal.addScaledVector(new V(Math.cos(this.yaw),0,-Math.sin(this.yaw)),.19)
  if(!this.sim.fly)goal.y=Math.max(goal.y,this.sim.pos.y-FOOT+this.items.held.r.y+.05)
  return goal
 }
 snapCamera(dt,speed,force=false){
  const c=this.camera,s=this.sim
  if(this.court?.active)this.court.orient()
  this.cameraDir.set(-Math.sin(this.yaw)*Math.cos(this.pitch),Math.sin(this.pitch),-Math.cos(this.yaw)*Math.cos(this.pitch))
  const fp=this.mode!==0
  const mix=this.perspective=force||s.fly?+fp:T.MathUtils.damp(this.perspective??+fp,+fp,19,Math.max(dt,.0001))
  const carry=this.items.held||this.court?.active||this.elapsed<this.followUntil
  const side=fp?0:carry?1:this.gear?.active?.89:this.arcana.active?.92:this.slot?.68:0
  this.shoulder+=(side-this.shoulder)*(force?1:1-Math.exp(-dt*(side>this.shoulder?10:5.7)))
  const crouch=this.cast?.actor.crouch||0
  const center=s.view.clone().addScaledVector(UP,s.fly?0:.831-.15*mix-.483*crouch)
  let pivot=0
  if(!s.fly&&mix<.996){
   const right=new V(Math.cos(this.yaw),0,-Math.sin(this.yaw))
   const boom=this.arm*(1-mix)*(1-.255*(this.gear?.focus||0))
   const dir=this.cameraDir.clone().multiplyScalar(-boom)
   // Sweep the whole shoulder boom. A wall between the person and camera always wins.
   const shift=this.shoulder*Math.min(1.48,boom*.38)
   dir.addScaledVector(right,shift);dir.y+=shift*.255
   const span=dir.length()
   dir.divideScalar(span)
   const gap=span<.08?span:s.obstruct(center,dir,span)
   this.actualArm=force?gap:Math.min(gap,T.MathUtils.damp(this.actualArm,gap,16,dt))
   center.addScaledVector(dir,this.actualArm)
   pivot=Math.atan2(shift,this.arm+(this.gear?.active?11.7:2.7))*Math.min(1,this.actualArm/span)
  }else this.actualArm=0
  if(!s.fly&&s.wade>.25){
   const lake=s.water.height(s.pos.x,s.pos.z)
   center.y=Math.max(center.y,lake+.27)
  }
  c.position.copy(center);c.rotation.set(this.pitch-pivot*.246,this.yaw+pivot,0,'YXZ')
  const nearWall=clamp((3.65-this.actualArm)/1.7,0,1)
  const fov=T.MathUtils.lerp(57.5+nearWall*8.2+Math.max(0,speed-3.6)*.71,this.sceneLens||this.fov||65,mix)-(this.gear?.focus||0)*15.3
  c.fov=force?fov:T.MathUtils.damp(c.fov,fov,15,dt)
  c.updateProjectionMatrix();c.updateMatrixWorld()
  this.student.pose(s,dt,this.face,!s.fly&&this.actualArm>1.37&&this.modal!=='lobby'&&this.modal!=='wardrobe')
  if(this.court?.active)this.court.hands()
  this.student.holdBall(this.inHand?this.handBall:null,c,this.mode===1)
  if(this.throwing)this.student.followThrough(c,this.mode===1,this.sceneTime-this.lastThrow)
  if(this.student.group.visible)this.cast.actor.pose(this,dt)
 }
 target(){
  this.cursor.clear()
  if(this.userHidden||this.modal)return
  if(this.elapsed>this.guideAge)by('guideLabel').textContent=this.sim.swim?'游泳中 · 空格跃出水面 · F 飞行':''
  if(this.tourMode||this.sim.indoor)return
  by('undo').disabled=!this.items.history.length
  const x=this.locked?innerWidth/2:this.mouse.x,y=this.locked?innerHeight/2:this.mouse.y
  const over=this.locked||document.elementFromPoint(x,y)===canvas
  let text='',focus=0
  this.world.focus.w=-1
  if(this.gear.active||this.arcana.active||this.trials.rolling||this.course.active||this.court.active){
   by('target').hidden=!this.locked;by('interaction').hidden=true
   canvas.classList.remove('hold');return
  }
  const {h}=over&&!this.latch&&!this.items.held?this.probe(x,y):{h:null}
  if(h){
   const can=!!(h.rec||h.prop?.grab)
   const name=h.rec?.visual.name||h.prop?.b.name
   if(!this.slot&&h.fabric){text='拖动布面';focus=.102}
   if(!this.slot&&can){text=isTile(h.rec)?'推骨牌':'拿起'+name;focus=.138}
   if(this.slot===1&&(h.rec&&!h.rec.rig||h.cell?.type===1||h.prop?.breakable)){text='拆解'+(name||'');focus=h.cell?Math.min(1.85,this.smashRadius):.218}
   if(this.slot>=2&&this.slot<7)focus=.125
   if(focus)this.world.focus.set(h.p.x,h.p.y,h.p.z,focus)
  }
  if(over&&!this.latch&&isPower(this.slot)){
   const point=this.fieldHit(x,y),kind=toolkit[this.slot][0]
   const group=this.fields.local(point.p,fieldSize[kind])
   if(group.length)text=(kind==='hush'&&group.some(o=>o.frozen)?'解冻':toolkit[this.slot][1])+' · '+group.length+' 件'
   else if(point.h?.fabric&&kind!=='hush')text='布面'
   this.world.focus.set(point.p.x,point.p.y,point.p.z,.23)
  }
  if(over&&!this.latch&&!this.items.held&&this.slot>=2&&this.slot<7&&h?.rec?.type!=='ball'){
   const feet=this.sim.pos.clone().addScaledVector(UP,this.sim.fly?0:.46)
   const info=this.items.proposal(toolkit[this.slot][0],feet,this.cameraDir,h,this.yaw+this.rotation)
   this.cursor.place(info)
   if(info.blocking)text='位置被占用'
  }
  this.hover=h
  canvas.classList.toggle('hold',!!text)
  by('target').hidden=!this.locked
  by('target').classList.toggle('hot',!!text)
  const el=by('interaction');el.hidden=!text
  if(text){
   el.textContent=text
   el.style.left=clamp(x+15,8,innerWidth-el.offsetWidth-8)+'px';el.style.top=clamp(y+18,8,innerHeight-45)+'px'
  }
 }
 frame(now){
  const real=clamp((now-this.last)*.001,.0001,.121);this.last=now
  const dt=this.modal?0:real
  if(!document.hidden&&this.cast.active)this.cast.previewFrame(real)
  if(!document.hidden&&(!this.modal||this.needsRender)){
   this.elapsed+=dt
   const motionDt=this.gear.fx.fracture.elapsed(dt)*this.rate
   this.sceneTime+=motionDt;this.accum+=motionDt
   this.pilot.consume(dt)
   this.updatePointer()
   const start=this.sim.pos.clone(),cmd=this.wish(dt)
   let steps=0
   while(this.accum>=STEP){
    this.arcana.fixed()
    if(this.rift.active&&!this.modal)this.rift.fixed(STEP)
    if(this.course.active&&!this.modal)this.course.fixed(STEP)
    if(!this.trials.rolling){
     this.residence.fixed(STEP)
     this.sim.step(cmd,this.gripGoal())
    }
    if(this.court.active)this.court.fixed()
    this.accum-=STEP;steps++
   }
   const dx=this.sim.pos.x-start.x,dz=this.sim.pos.z-start.z
   if(steps)this.speed=Math.min(7,Math.hypot(dx,dz)/(steps*STEP))
   if(!this.trials.rolling)this.snapCamera(motionDt,this.speed||0)
   if(!this.modal)this.trials.step(dt)
   if(!this.trials.kind)this.trials.follow(dt)
   this.arcana.frame(motionDt)
   this.gear.frame(motionDt)
   if(this.rift.active)this.rift.draw(this.modal?0:dt)
   if(this.course.active)this.course.draw()
   this.gear.fx.flush()
   this.walkers.tick(motionDt)
   if(!this.tourMode)this.contacts.update(this.items,this.camera.position)
   else this.contacts.mesh.visible=false
   this.clock+=(this.targetTime-this.clock)*Math.min(1,dt*8.4)
   if(Math.abs(this.targetTime-this.clock)<.002)this.clock=this.targetTime
   this.world.time(this.cast.active?(this.cast.home&&this.cast.intro<0?.328:.847):this.clock)
   this.items.group.visible=!this.sim.indoor&&!this.tourMode&&!this.cast.home
   if(this.cast.home)this.contacts.mesh.visible=false
   this.waterfront.update(this.sceneTime)
   if(!this.modal){
    this.map.tick(this.elapsed);this.tour.tick()
    if(this.frames%3===0||this.slot>=2||this.items.held)this.target()
    if(this.items.held&&!this.userHidden&&!this.latch?.moveObj)this.cursor.path(this.items.held.visual.position,this.launch())
    this.sound.tick(this,dt*this.rate,this.speed||0)
    by('hints').classList.toggle('faded',this.elapsed-this.helpAt>10.8)
   }
   const active=this.sim.vel.lengthSq()>1.1||this.items.held||this.elapsed-this.lastInput<.43||this.frames%6===0
   this.effect.update(this.sceneTime,dt*this.rate)
   this.residence.update()
   this.world.snowfall=!this.sim.indoor&&!!this.snowOn&&!this.cast.active&&this.stops[this.location]?.zone!=="室内"
   this.stats=this.world.draw(this.sceneTime,this.items.edits.changed,active||this.effect.live||this.lab.active&&!this.lab.suspended)
   this.frames++;this.needsRender=false
   if(!this.until||now-this.until>714){
    if(this.until)this.fps=(this.frames-this.batch)*1000/(now-this.until)
    this.until=now;this.batch=this.frames
    by('meter').textContent=Math.round(this.fps)+' FPS　'+this.items.records.size+' 个物件'
   }
  }
  requestAnimationFrame(this.loop)
 }
 run(){
  this.showUI(true);this.map.tick(0,true);this.helpAt=0
  by('loading').hidden=true
  this.loop=t=>{try{this.frame(t)}catch(e){error(e)}}
  this.last=performance.now();requestAnimationFrame(this.loop)
  this.pilot.hint();this.pilot.open()
 }
}
async function init(){
 loading('正在展开校园模型',17);await delay()
 const data=by('data')
 const [buf,bank,maps,irradiance,land,outer,district,roomKit]=await Promise.all([unpack(data.textContent.trim()),loadActors(by('actors').textContent.trim()),readSurfaces(by('natural').textContent.trim()),readSkyLight(by('skyField').textContent.trim()),unpack(by('land').textContent.trim()),unpack(by('outer').textContent.trim()),unpack(by('district').textContent.trim()),loadRoomKit(by('rooms').textContent.trim()),R.init()])
 maps.roomKit=roomKit;by('rooms').remove()
 maps.irradiance=irradiance;maps.land=land;maps.outer=outer;maps.district=district
 by('district').remove()
 by('outer').remove()
 by('land').remove()
 by('skyField').remove()
 by('natural').remove()
 by('actors').remove()
 data.remove();loading('正在建立地面与碰撞',57);await delay()
 const game=new Game(buf,bank,maps)
 if(__QA__)window.__game=game
 loading('正在计算光影',83);await delay()
 // Upload the dynamic effect buffers and compile their shader while the
 // loading cover is up. A degenerate triangle leaves no visible pixels.
 const fx=game.gear.fx
 fx.geo.setDrawRange(0,3);fx.mesh.visible=true
 game.world.draw(0,0,true)
 fx.clear()
 loading('湖心广场',100);await delay()
 game.run()
}
init().catch(error)
