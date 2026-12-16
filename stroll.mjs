import * as T from 'three'
import routes from './cache/strolls.json'
import {Rig} from './cast.mjs'
import {clamp} from './packet.mjs'
const V=T.Vector3,down=new V(0,-1,0),$=id=>document.getElementById(id)
const looks=['reader','ji','studio','guest','yan','guide','lin','snow']
const dye=[[.92,.79,.72],[.66,.87,.82],[.97,.64,.69],[.82,.69,1],[.86,.86,.42],[.75,.79,.94],[.46,.62,.78]]
const names=['阿禾','子谦','小夏','明宇','念安','嘉树','星雨','乐文','梓宁','骁然','清和','岚姐']
const notes={
 0:['在湖边等一会儿，按 N 换到黄昏，能看见窗子的倒影。','图书馆那边也能进去。按 M，找「四层回廊」就能到。'],
 1:['找书架的话，从地图进「图书馆阅览室」。'],
 2:['去楼上的回廊看看吧，下午的光会透进来。'],
 4:['轻一点，大家在看书。按 H 可以暂时收起界面。'],
 6:['想快点到校门口？按住 Shift 跑，或者按 F 飞一段。'],
 7:['从这里往校外，还能去恩平站的站台。'],
 13:['从便利店往回看，夜里能看见宿舍的灯。'],
 14:['A5 的穿廊和内院是两个落点，按 M 都能找到。'],
 15:['地图里有间四人宿舍的样板间，进去看看？'],
 19:['顺着食堂再去溪边吧，那边有座步桥。'],
 26:['想比赛吗？按 J 打开挑战，逐风飞行可以刷纪录。'],
 28:['这里是车站外面。地图里还有个「恩平站台」。'],
 29:['等车时可以按 P 保存一张无界面的照片。']
}
const tourNotes=['这里靠近教学湖，打开地图可以去对岸的图书馆。','想看校园全貌，在地图里选「校园鸟瞰」。','走到 A5 穿廊可以看到生活街的店铺。','按 N 换到夜景，湖边的楼会亮灯。','如果地标挡住视野，按 U 就能隐藏。']
const memo=['想试试魔法？按 C，选 3 聚拢木箱，再选 1 点燃风眼。','按 Tab 切到工具，摆上一排积木，再按 B 推骨牌。','觉得走不够快？带着装备按 E 闪身。','搭档，按 K 随时能换套造型。','星灵藏在八个地方。按 J 参加寻光集章吧。']
class Walker {
 constructor(spec,num,g,group){
  const [stop,a,b,ys]=spec
  this.g=g;this.stop=stop;this.num=num;this.group=group
  this.start=new V(...a);this.end=new V(...b);this.heights=ys
  this.length=Math.hypot(a[0]-b[0],a[2]-b[2])
  this.yaw=Math.atan2(b[0]-a[0],b[2]-a[2])
  this.t0=num===0?.87:num===30?.89:(num*.61717+.28)%1.98
  this.dir=this.t0>1?-1:1;this.s=this.t0>1?2-this.t0:this.t0
  this.speed=1.16+(num*71%29)*.017
  this.id=looks[(num*7+Math.floor(num/7))%looks.length]
  if(num===30)this.id='guest'
  this.name=names[num%names.length]
  this.time=num*1.0523;this.pause=0;this.talk=0;this.validation=0
  this.p=new V().lerpVectors(this.start,this.end,this.s)
  this.checked=true
 }
 locate(){
  this.p.lerpVectors(this.start,this.end,this.s)
  const f=this.s*(this.heights.length-1),i=Math.floor(f)
  this.p.y=T.MathUtils.lerp(this.heights[i],this.heights[Math.min(i+1,this.heights.length-1)],f-i)
 }
 giveWay(p){
  if(this.p.distanceToSquared(p)>4.1**2)return
  const far=this.start.distanceToSquared(p)>this.end.distanceToSquared(p)?0:1
  const ds=(far-this.s)/12
  // Only reposition on an actual map jump, always on the same surveyed lane.
  for(let i=0;i<12&&this.p.distanceToSquared(p)<4.1**2;i++){
   this.s=clamp(this.s+ds,0,1);this.locate()
  }
  this.dir=far?1:-1;this.pause=.61;this.validation=0;this.talk=0
  if(this.rig)this.rig.g.rotation.y=this.yaw+(this.dir<0?Math.PI:0)
 }
 assign(){
  if(this.rig)return
  const g=this.g
  const r=this.rig=new Rig(g.cast.bank,this.id,g.world,{height:1.63+(this.num*41%19)*.012})
  r.u.accent.value.setRGB(...dye[this.num%dye.length]);r.u.shade.value=.66
  r.g.rotation.y=this.yaw+(this.dir<0?Math.PI:0)
  this.foot=g.student.shadow.clone()
  this.foot.material=this.group.userData.shadow
  this.group.add(r.g,this.foot)
 }
 remove(){
  if(!this.rig)return
  this.rig.dispose();this.rig=null;this.foot.removeFromParent();this.foot=null
 }
 step(dt,active,hero){
  const g=this.g
  if(!active){
   if(this.rig){this.rig.g.visible=this.foot.visible=false;if(this.d>76)this.remove()}
   return
  }
  this.assign()
  const r=this.rig
  this.time+=dt;this.pause=Math.max(0,this.pause-dt);this.talk=Math.max(0,this.talk-dt)
  const wait=this.talk>0||this.pause>0||this.d<1.57
  if(!wait){
   this.s+=dt*this.speed*this.dir/this.length
   if(this.s>=1||this.s<=0){this.s=clamp(this.s,0,1);this.dir*=-1;this.pause=1.09+(this.num%4)*.433}
  }
  this.locate()
  if(this.d<15&&this.time>=this.validation){
   this.validation=this.time+.21
   const h=g.sim.ray(this.p.clone().addScaledVector(down,-.44),down,.81,true)
   this.checked=!!h&&Math.abs(h.p.y-this.p.y)<.28
  }else if(this.d>=15)this.checked=true
  const eye=g.camera.position
  const inside=eye.y>this.p.y-.06&&eye.y<this.p.y+1.94&&Math.hypot(eye.x-this.p.x,eye.z-this.p.z)<.45
  r.g.visible=this.foot.visible=this.checked&&!inside
  if(!r.g.visible)return
  const target=this.talk>0||this.d<1.73?Math.atan2(hero.x-this.p.x,hero.z-this.p.z):this.yaw+(this.dir<0?Math.PI:0)
  const turn=target-r.g.rotation.y
  r.g.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*6)
  r.g.position.copy(this.p);this.foot.position.copy(this.p);this.foot.position.y+=.012
  if(this.d>33){this.acc=(this.acc||0)+dt;if(this.acc<1/18)return;dt=this.acc;this.acc=0}
  r.motion(dt,this.time,wait?0:this.speed)
  if(this.talk>0||this.pause>0)r.mix('talk',this.time,.95,true)
  if(this.talk>3.57){
   const k=(4.89-this.talk)/1.32
   r.mix('wave',k*r.clips.wave.t,Math.sin(Math.PI*clamp(k,0,1)),true,false)
  }
 }
}
export class Walkers{
 constructor(g){
  this.g=g;this.enabled=true
  const group=this.group=new T.Group()
  g.scene.add(group);g.world.extras.push(group)
  group.userData.shadow=g.student.shadow.material.clone()
  group.userData.shadow.uniforms.alpha.value=.41
  this.lanes=routes.map((a,i)=>new Walker(a,i,g,group))
  // The former distant decorations are static silhouettes. Hide them so that
  // they never stand in the same spot as one of the new moving characters.
  for(const b of g.world.campus.batches)if(b.name==='步行')b.hidden.fill(1)
  this.active=[];this.closest=null;this.messageTo=0;this.t=0
  $('chatNpc').onclick=()=>this.hello()
  $('footTraffic').onchange=e=>this.enabled=e.target.checked
 }
 arrive(p){
  this.closest=null;this.messageTo=0
  for(const walker of this.lanes)walker.giveWay(p)
 }
 get conversing(){return this.enabled&&this.messageTo>this.t&&!this.g.trials.timed}
 hello(){
  const a=this.closest
  if(!a||this.g.modal||this.g.trials.timed)return
  this.g.gear.release()
  a.talk=4.88
  const replies=notes[a.stop]||(this.g.tourMode?tourNotes:memo)
  const msg=replies[(a.num+(a.visit||0))%replies.length]
  a.visit=(a.visit||0)+1
  $('speechName').textContent=a.name
  $('speechLine').textContent=msg
  $('speech').hidden=false;this.messageTo=this.t+4.91
  this.g.sound.play(523,681,.179,.159);this.g.sound.play(658,738,.188,.092,.126)
 }
 tick(dt){
  const g=this.g,p=g.sim.pos,cam=g.camera.position
  const show=this.enabled&&!g.trials.timed&&g.modal!=='lobby'&&cam.y<88
  this.t+=dt;this.closest=null;this.group.visible=show
  if(g.trials.timed)this.messageTo=0
  document.body.classList.toggle('talking',show&&this.conversing)
  if(!show){$('chatNpc').hidden=$('speech').hidden=true;return}
  const list=this.active;list.length=0
  const ahead=g.cameraDir,render=g.world.quality>0?9:5
  for(const a of this.lanes){
   a.d=a.p.distanceTo(p)
   const v=a.p.clone().sub(cam)
   if(a.d<55&&(v.dot(ahead)>-.2||a.d<8))list.push(a)
  }
  list.sort((a,b)=>a.d-b.d)
  if(list.length>render)list.length=render
  for(const a of this.lanes)a.step(dt,list.includes(a),p)
  this.closest=list.find(a=>a.d<4.65&&a.rig?.g.visible&&Math.abs(a.p.y-p.y)<2.18&&!g.sim.fly)
  if(this.conversing&&!this.closest)this.messageTo=0
  const live=this.conversing
  $('speech').hidden=!live
  $('chatNpc').hidden=!this.closest||live||g.sim.swim
  if(this.closest&&$('chatName').textContent!==this.closest.name)$('chatName').textContent=this.closest.name
 }
}
