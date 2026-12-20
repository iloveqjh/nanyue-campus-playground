import * as T from 'three'
import {Spirits} from './spirits.mjs'
import {Flight} from './flight.mjs'
const V=T.Vector3,$=id=>document.getElementById(id),clamp=T.MathUtils.clamp
const book=[
 ['湖心广场','四个红字，立在水中央。'],
 ['A5 穿廊','五号楼的光，从红砖长廊的尽头照进来。'],
 ['图书馆阅览室','第四层，书架之间藏着一束光。'],
 ['田径场','蓝色跑道，绿色草坪。'],
 ['报告厅','下课后，红座椅依然排得整整齐齐。'],
 ['恩平站台','校园外的一站，列车从这里经过。'],
 ['自度桥','湖边的木桥，名字里有一个「度」字。'],
 ['主入口','最后一枚印记，留在进校的第一道拱门。']
]
const key='nanyue.arcade.1'
const titles={court:'投篮接力',survival:'无尽入侵',parkour:'天际接力',siege:'丧尸入侵',split:'裂楼试验场',hunt:'星灵追逐',race:'逐风飞行',quest:'寻光集章'}
import {modes, register} from './mods/index.mjs'
const club = register(modes, titles)
for(const [id,mode] of club) titles[id]=mode.title

function readRecord(){
 try{
  const v=JSON.parse(localStorage.getItem(key)||'{}')
  const out={}
  for(const name of ['court','survival','survived','parkour','siege','hunt','race','quest','chapters','stampScore','incursionWin',...club.keys()])out[name]=Number.isSafeInteger(v[name])?Math.max(0,v[name]):0
  out.chapters%=book.length
  if(out.stampScore>225*out.chapters)out.stampScore=0
  return out
 }catch{return {court:0,survival:0,survived:0,parkour:0,siege:0,hunt:0,race:0,quest:0,chapters:0,stampScore:0}}
}
export class Trials {
 constructor(g){
  this.g=g;this.wisps=new Spirits(g);this.kind='';this.records=readRecord();this.local=true
  this.timed=false;this.rolling=false;this.beat=0
  for(const [id,mode] of club){
   this.records[id]??=0
   const button=document.createElement('button')
   button.dataset.run=id
   button.append(mode.title+' ',document.createElement('small'))
   $('freeSpell').before(button)
  }
  $('companionRow').hidden=!this.records.quest
  $('companion').onchange=()=>this.wisps.clear()
  $('quests').onclick=()=>g.panel('adventures')
  $('leaveTrial').onclick=()=>this.leave()
  $('otherTrial').onclick=()=>g.panel('adventures')
  $('againTrial').onclick=()=>this.start(this.previous)
  $('claimWings').onclick=()=>this.seePrize()
  $('freeSpell').onclick=e=>{
   if(g.pilot.origin==='lobby')g.pilot.enter(e)
   this.leave(false);if(g.tourMode)g.tour.end();g.go(g.stops.findIndex(p=>p.name==='积木塔与骨牌'),true)
   g.setTime(.69);g.arcana.choose(2)
   g.say('点击积木塔卷起积木，再按 1 点旋风',3.3)
  }
  $('openMap').onclick=()=>g.panel('book')
  $('reveal').onclick=()=>{
   const s=this.destination()
   if(!this.revealed){
    this.revealed=true;$('clue').textContent=s.zone+' · '+s.name
    $('reveal').textContent='带我去';this.usedHelp=true
   }else g.go(s.id)
  }
  for(const b of document.querySelectorAll('[data-run]'))b.onclick=e=>{
   if(g.pilot.origin==='lobby')g.pilot.enter(e,()=>this.start(b.dataset.run))
   else this.start(b.dataset.run)
  }
  $('allTrials').onclick=()=>g.panel('adventures')
 }
 save(){
  try{localStorage.setItem(key,JSON.stringify(this.records))}catch{this.local=false}
 }
 menu(){
  for(const b of document.querySelectorAll('[data-run]')){
   const k=b.dataset.run,r=this.records[k]
   b.querySelector('small').textContent=k==='quest'&&this.records.chapters?'继续 · '+this.records.chapters+' / '+book.length:r?'最高 '+r+' 分':'开始挑战'
  }
  const origin=this.g.pilot.origin
  $('resumeTrial').textContent=origin==='lobby'?'返回主菜单':origin==='pause'?'返回暂停菜单':this.kind?'继续本局':'返回校园'
  $('leaveTrial').hidden=!this.kind
  $('longRecord').textContent=this.records.survived?'最高 '+this.records.survived+' 波':''
  $('siegeRecord').textContent=this.records.siege?'最高 '+this.records.siege+' 分':'开始挑战'
 }
 is(k){return this.kind===k}
 canCast(){return !this.timed||this.is('hunt')&&this.time>=0}
 pick(...args){return this.is('hunt')?this.wisps.pick(...args):null}
 chain(p){return this.is('hunt')?this.wisps.chain(p):[]}
 hit(...args){return this.wisps.hit(...args,this)}
 start(kind){
  const g=this.g
  const saved=this.returnTo||{tour:g.tourMode,indoor:g.sim.indoor,id:g.location,light:g.targetTime,speed:g.rate,mode:g.mode,tool:g.slot,gear:g.gear.active?g.gear.index:-1,magic:g.arcana.active,spell:g.arcana.id,marker:g.marker,position:g.sim.pos.clone(),yaw:g.yaw,pitch:g.pitch,lastWalk:g.lastWalk,arm:g.arm,face:g.face,energy:g.arcana.energy}
  this.leave(false)
  if(g.sim.indoor)g.residence.reset()
  if(g.tourMode)g.tour.suspend(false)
  this.returnTo=saved
  g.arcana.clear();g.setTool(0);g.panel(null)
  this.score=this.combo=this.high=this.until=0
  this.time=kind==='quest'?0:-2.1
  this.previous=this.kind=kind;this.beat=-1
  this.timed=kind!=='quest';this.rolling=kind==='race'
  if(g.rate!==1)g.motion()
  document.body.dataset.trial=kind==='survival'?'siege':kind
  $('statusBoard').hidden=!this.timed;$('racingHint').hidden=!this.rolling
  $('seek').hidden=kind!=='quest';$('message').hidden=true
  this.label=''
  if(club.has(kind)){
   const mode=club.get(kind)
   const id=g.stops.findIndex(s=>s.name===mode.stop)
   if(id<0)throw Error('未知地标 '+mode.stop)
   g.go(id,true)
   this.clubGroup=new T.Group()
   g.scene.add(this.clubGroup)
   this.extension=mode.create({game:g,three:T,group:this.clubGroup,notice:text=>this.notice(text)})
  }else if(kind==='court'){
   g.court.enter()
  }else if(kind==='parkour'){
   g.course.enter()
  }else if(kind==='siege'||kind==='survival'||kind==='split'){
   g.rift.enter(kind)
  }else if(kind==='hunt'){
   g.go(26,true);g.setTime(.78);g.pitch=.092
   if(innerHeight>innerWidth)g.arm=7.1
   g.snapCamera(.08,0,true)
   this.wisps.start();g.arcana.charge(50-g.arcana.energy);g.arcana.ready.fill(0);g.arcana.choose(0)
   g.guide('点击星灵施法 · 3 聚拢再接 1 · 4 冰封再接 2',7)
  }else if(kind==='race'){
   g.go(30,true);g.setTime(.41)
   this.flight??=new Flight(g.scene);this.flight.reset(g)
   g.world.extras.includes(this.flight.group)||g.world.extras.push(this.flight.group)
   g.guide('',0)
   $('racingHint').textContent=matchMedia('(pointer:coarse)').matches?'滑动调整方向 · 点这里冲刺':'移动鼠标或 A / D 转向　空格上升 · Q 下降　W 加速　E 冲刺'
   $('racingHint').onclick=()=>this.flight.burst()
  }else{
   this.index=this.records.chapters;this.score=this.records.stampScore
   g.go(0,true);this.clue()
  }
  g.chips()
 }
 leave(back=true){
  const g=this.g
  if(this.kind){
   if(this.clubGroup){
    this.clubGroup.removeFromParent()
    this.extension?.dispose?.()
    this.clubGroup=this.extension=null
   }
   if(g.rift.active)g.rift.dispose()
   if(g.course.active)g.course.dispose()
   if(g.court.active)g.court.dispose()
   this.wisps.clear();if(this.flight)this.flight.group.visible=false
   this.timed=this.rolling=false;this.kind='';delete document.body.dataset.trial
   for(const id of ['statusBoard','roundPop','seek','racingHint'])$(id).hidden=true
   g.arcana.clear();g.setTool(0)
  }
  const r=this.returnTo;this.returnTo=null
  if(!r)return
  g.arcana.charge(r.energy-g.arcana.energy)
  if(r.speed!==g.rate)g.motion()
  g.setTime(r.light)
  if(back){
   if(r.tour)g.tour.suspend(true)
   g.marker=r.marker;g.go(r.id,true)
   if(!r.indoor&&(r.mode===2||!g.blocked(r.position))){
    g.sim.teleport(r.position,r.mode===2,false)
    g.mode=r.mode;g.lastWalk=r.lastWalk
    g.yaw=r.yaw;g.face=g.student.yaw=r.face;g.pitch=r.pitch;g.arm=r.arm
    if(!g.tourMode){g.items.visit();g.lab.visit()}
    g.sim.refresh();g.chips()
   }
   g.setTool(r.tool)
   if(r.tour)g.guide('M 校园地图　U 地标　F 飞行　N 日夜',4)
   else if(r.magic)g.arcana.choose(r.spell)
   else if(r.gear>=0){g.gear.choose(r.gear,true);g.guide('1 连发枪 · 2 火箭筒 · 3 法杖 · Tab 工具',3.4)}
   g.snapCamera(.08,0,true);g.map.tick(g.elapsed,true)
  }else g.panel(null)
 }
 notice(str){
  const el=$('roundPop')
  el.textContent=str;el.hidden=false
  this.label=str;this.expire=this.g.elapsed+1.08
  this.effect?.cancel()
  this.effect=el.animate([{transform:'translate(-50%,5px) scale(.91)',opacity:0},{transform:'translate(-50%,0) scale(1.045)',opacity:1,offset:.13},{transform:'translate(-50%,-3px)',opacity:1,offset:.72},{transform:'translate(-50%,-12px)',opacity:0}],{duration:1080,fill:'forwards'})
 }
 award(base,name,limit=4){
  if(this.time>this.until)this.combo=0
  this.combo++;this.high=Math.max(this.high,this.combo)
  this.until=this.time+limit
  const gain=Math.round(base*(1+.1*Math.min(this.combo-1,10)))
  this.score+=gain
  this.notice(name+'　+'+gain)
  const note=440*2**([0,2,4,7,9,12,14,16][Math.min(7,this.combo-1)]/12)
  this.g.sound.play(note,note,.35,.33);this.g.sound.play(note*1.5,note*1.5,.327,.156,.067)
 }
 miss(label){
  this.combo=0;this.notice(label)
  this.g.sound.play(290,143,.22,.24)
 }
 seePrize(){
  const g=this.g
  if(g.modal!=='results')return
  g.panel('wardrobe')
  g.pilot.origin='results'
  if(this.prize){
   g.cast.tryFinish=this.prize
   g.cast.demo.equip(this.prize,true)
   g.cast.refresh()
  }
 }
 end(info,subtitle){
  const g=this.g,kind=this.kind,earned=this.score,best=this.records[kind],record=earned>best
  const cleared=kind==='siege'&&g.rift.wave===5&&g.rift.waveKills===g.rift.horde.pattern.length&&g.rift.hp>0
  const priorWin=this.records.incursionWin||this.records.survived>=5
  if(cleared)this.records.incursionWin=1
  if(kind==='survival')this.records.survived=Math.max(this.records.survived,g.rift.wave-(g.rift.waveKills===g.rift.horde.pattern.length?0:1))
  const earnedFinish=kind==='parkour'&&!best?'流金':!priorWin&&(cleared||this.records.survived>=5)?'紫电':''
  $('continueHorde').hidden=kind!=='siege'
  if(record)this.records[kind]=earned
  this.save();this.leave()
  $('companionRow').hidden=!this.records.quest
  $('endName').textContent=titles[kind]+' · '+(subtitle||(record?'新纪录':'本局结束'))
  $('finalScore').textContent=earned+' 分'
  $('finalInfo').textContent=info
  this.prize=earnedFinish?(kind==='parkour'?2:3):0
  $('claimWings').hidden=!this.prize
  if(this.prize)$('claimWings').textContent='已获得'+earnedFinish+'星翼　试穿  K'
  $('rankRecord').textContent=(this.local?'本机最佳 ':'本次最佳 ')+this.records[kind]+' 分'
  const three=kind==='siege'?cleared:earned>=(kind==='quest'?1200:kind==='hunt'?12000:3400)
  $('rewardIcon').textContent=three?'✦ ✦ ✦':earned>=700?'✦ ✦':'✦'
  g.panel('results')
  const tune=subtitle==='防线失守'?[392,349,293,196]:cleared?[294,440,587,739,880,1175]:[523,659,784,1046]
  tune.forEach((f,i)=>g.sound.play(f,f,.66,.31,i*.114))
 }
 destination(){return this.g.stops.find(s=>s.name===book[this.index][0])}
 clue(){
  this.revealed=false;this.usedHelp=false
  $('collectCount').textContent='寻光集章　'+this.index+' / '+book.length
  $('riddle').textContent=book[this.index][1];$('reveal').textContent='显示地点'
  $('clue').textContent='打开地图，寻找线索指向的地点'
  this.placeStamp()
 }
 placeStamp(){
  const dest=this.destination(),g=this.g
  const dir=new V(-Math.sin(dest.yaw),0,-Math.cos(dest.yaw))
  const p=new V(...dest.p)
  const ray=g.sim.ray(p,dir,7.3,true)
  this.stamp=p.clone().addScaledVector(dir,clamp((ray?.distance??6.6)-1,1.5,5.6))
  const floor=g.sim.ray(this.stamp,new V(0,-1,0),6,true)
  if(floor)this.stamp.y=floor.p.y+1.61
  if(dest.id===0)this.stamp.x-=1.53
  this.wisps.clear();this.wisps.group.visible=true
  const s=this.wisps.pool[0];s.gold=true;s.model.visible=true
  s.pos.copy(this.stamp)
  this.g.guide('',0)
 }
 stampTick(){
  const g=this.g,p=this.stamp,dist=p.distanceTo(g.sim.pos)
  const s=this.wisps.pool[0]
  s.pos.y=p.y+.184*Math.sin(g.elapsed*3)
  this.wisps.pose(s,g.elapsed,.68)
  const at=dist<26
  if(at){
   $('clue').textContent='靠近金色星灵　'+Math.ceil(dist)+' 米'
  }else $('clue').textContent=this.revealed?this.destination().zone+' · '+this.destination().name:'打开地图，寻找线索指向的地点'
  if(dist>1.95)return
  g.arcana.art.impact(3,p)
  this.index++;this.score+=this.usedHelp?150:225
  this.records.chapters=this.index%book.length;this.records.stampScore=this.records.chapters?this.score:0;this.save()
  if(this.index===book.length){this.end('集齐八枚印记，已解锁随行星灵');return}
  this.notice('已收集 · '+book[this.index-1][0])
  g.sound.play(784,1046,.38,.4);g.sound.play(1318,1567,.56,.31,.1)
  this.clue()
 }
 follow(dt){
  if(this.g.tourMode||!this.records.quest||!$('companion').checked)return
  const g=this.g,s=this.wisps.pool[0],group=this.wisps.group
  if(g.mode!==0||g.actualArm<2.16){group.visible=false;return}
  const wanted=new V(-.81,.995+.101*Math.sin(g.elapsed*3.16),.18).applyAxisAngle(new V(0,1,0),g.yaw).add(g.sim.view)
  if(!group.visible||wanted.distanceTo(s.pos)>7)s.pos.copy(wanted)
  s.gold=true;group.visible=s.model.visible=true
  s.pos.lerp(wanted,1-Math.exp(-6*dt))
  this.wisps.pose(s,g.elapsed,.33)
 }
 music(){
  if(!this.timed||this.time<0||!$('music').checked)return
  const r=this.g.rift
  if(r?.active&&r.siege){
   const n=Math.floor(this.time*(r.wave%5===0?4.68:4.06))
   if(n!==this.beat){this.beat=n;this.g.sound.incursion(n,r.wave,r.horde.alive(),r.combo)}
   return
  }
  const n=Math.floor(this.time*(this.rolling?3.75:4.2))
  if(n===this.beat)return
  this.beat=n
  const s=this.g.sound,k=n%8
  const root=[47,43,50,45][Math.floor(n/8)%4]
  const notes=this.rolling?[12,19,24,28,31,28,24,19]:[12,19,24,27,19,31,19,24]
  const hz=m=>440*2**((m-69)/12)
  const f=hz(root+notes[k]+(this.combo>5?12:0))
  if(k%2===0){
   s.play(142,54,.32,.27)
   s.play(hz(root),hz(root),.64,.22,0,'triangle')
  }else s.play(5200,1900,.12,.117,0,'noise')
  if(k===2||k===6)s.play(1320,180,.187,.22,.008,'noise')
  s.play(f,f*1.002,.425,k%2?.067:.123,.01,'triangle')
  if(this.combo>2||n%16===7)s.play(f*2,f*2,.43,.05,.106)
 }
 step(dt){
  if(!this.kind)return
  if(this.g.elapsed>=this.expire)$('roundPop').hidden=true
  if(this.g.rift.active){this.g.rift.tick(dt);return}
  if(this.g.course.active){this.g.course.step(dt);return}
  if(this.is('quest')){this.stampTick();return}
  const before=this.time
  this.time+=dt
  this.music()
  if(this.time<0){
   const text=this.time< -1?'2':'1'
   if(this.label!==text){this.notice(text);this.g.sound.play(440,440,.2,.3)}
  }else if(before<0){this.notice('开始');this.g.sound.play(880,880,.32,.32)}
  if(this.time>this.until)this.combo=0
  if(this.extension){
   const ui=this.extension.step({dt,elapsed:this.time})
   this.score=ui.score
   $('roundState').textContent=ui.state
   $('roundChain').textContent=ui.hint
   $('roundScore').textContent=ui.score+' 分'
   $('roundBar').style.transform='scaleX('+clamp(ui.progress,0,1)+')'
   if(ui.result)this.end(ui.result)
   return
  }
  if(this.is('court')){this.g.court.tick(dt);return}
  let progress
  if(this.is('race')){
   if(this.time<0)this.flight.place(0)
   else if(this.flight.step(dt,this)){
    this.end('穿环 '+this.flight.count+' / 20　正中 '+this.flight.perfect+' 环　'+this.time.toFixed(1)+' 秒');return
   }
   const [result,next,fraction]=this.flight.status()
   $('roundState').textContent=result
   $('roundChain').textContent=next
   progress=clamp(fraction,0,1)
   if(this.time>4.4)$('racingHint').textContent=Math.round(this.flight.speed)+' m/s　 · 　'+(this.flight.turbo>0?'冲刺中':'E 冲刺 × '+this.flight.feathers)
  }else{
   if(this.time>=60){this.end('捕获 '+this.wisps.total+' 只星灵　最高 '+this.high+' 连击');return}
   this.wisps.tick(dt)
   $('roundState').textContent=Math.min(60,Math.ceil(60-this.time))+' 秒'
   $('roundChain').textContent=this.combo?this.combo+' 连击':'捕获 '+this.wisps.total
   progress=Math.min(1,1-this.time/60)
   if(this.g.sim.pos.distanceTo(this.wisps.base)>25){this.g.go(26,true);this.g.pitch=.1;this.g.arcana.choose(0)}
  }
  $('roundScore').textContent=this.score+' 分'
  $('roundBar').style.transform='scaleX('+progress+')'
 }
}
