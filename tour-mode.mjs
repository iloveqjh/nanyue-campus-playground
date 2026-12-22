import {Vector3} from 'three'
import {views,enterView} from './film-views.mjs'
const $=id=>document.getElementById(id)
const V=Vector3
// Local model coordinates, in metres. Pins indicate a campus zone, never an
// address, a measured position, an entrance or a navigable route.
const places=[
 ['图书馆',65,17,-122],['南教学楼',-66,21,-38],['北教学楼',-41,23,-173],
 ['一号门',18,14.4,254],['学生活动中心',112,19,128],['行政服务中心',-59,15,107],
 ['A 区宿舍',237,25,-48],['A1 便利店',158,7.9,-43],['A 区食堂',176,10,-101],
 ['篮球场',209,5.8,-230],['田径场',122,7,-261],['B 区宿舍',-204,25,-54],
 ['B 区食堂',-167,16,-137],['恩平站',-144,24,741],['教学湖',27,2,-74],
 ['自度桥',-15.67,5.6,105.6],['网球场',254,6,-275],['C 区宿舍',-212,25,-416],['实验楼',-7,19,-150]
]
export const gameStop=s=>s.name.startsWith('物理')||s.name==='积木塔与骨牌'
export class CampusTour{
 constructor(g){
  this.g=g
  this.on=true
  this.layer=$('landmarks')
  this.list=places.map(([name,x,y,z])=>{
   const el=document.createElement('span')
   el.textContent=name;el.hidden=true;this.layer.append(el)
   return {p:new V(x,y,z),clip:new V(),ray:new V(),check:-1,el}
  })
  // A local map link can nominate a public stop. The visit button still supplies the user gesture for mouse capture.
  const id=Number(location.hash.match(/^#point=(\d+)$/)?.[1])
  const target=views.find(s=>s.id===id)||g.stops.find(s=>s.id===id&&!gameStop(s))
  if(target)$('visit').firstChild.textContent='进入'+target.name+' '
  $('visit').onclick=e=>g.pilot.enter(e,()=>{
   this.begin()
   if(target?.film)enterView(g,target)
   else if(target)g.go(id)
  })
  $('swapMode').onclick=e=>g.pilot.enter(e,()=>g.tourMode?this.end():this.begin(true))
  $('pinsOn').onclick=()=>this.toggle()
  $('cloudCover').onchange=e=>this.weather(e.target.value)
 }
 weather(value){
  const {world}=this.g,wet=value==='wet'
  world.u.overcast.value=this.g.snowOn ? (world.clearSnow ? .04 : .67) : wet ? .816 : Number(value)
  world.u.wetGround.value=wet&&!this.g.snowOn?1:0
  world.invalidate()
  world.probeLight=-2;world.probeFace=-1;this.g.needsRender=true
 }
 toggle(){
  if(!this.g.tourMode)return
  this.on=!this.on
  $('pinsOn').setAttribute('aria-pressed',String(this.on))
  $('pinsLabel').textContent=this.on?'隐藏地标':'显示地标'
  this.layer.hidden=!this.on
 }
 begin(inPlace=false){
  const g=this.g
  if(g.tourMode)return
  this.home={indoor:!!g.sim.indoor,id:g.location,spot:g.marker,mode:g.mode,last:g.lastWalk,arm:g.arm,yaw:g.yaw,pitch:g.pitch,
   pos:g.sim.pos.clone(),gear:g.gear.active?g.gear.index:-1,tool:g.slot,magic:g.arcana.active?g.arcana.id:-1,rate:g.rate}
  const dest=g.currentStop
  this.suspend(true)
  const stay=inPlace&&!gameStop(dest)
  g.go(gameStop(dest)?0:g.location,true)
  if(stay&&!this.home.indoor)this.returnTo(this.home)
  g.guide('M 校园地图　U 地标　F 飞行　N 日夜',5)
 }
 returnTo(r){
  const g=this.g
  // Refresh the stream before testing a point far from its saved map stop.
  // An edited opening in the game may be a solid wall on the real tour.
  if(r.mode!==2){
   g.sim.stream(r.pos,true);g.sim.refresh()
   if(g.blocked(r.pos)){g.sim.stream(g.sim.pos,true);g.sim.refresh();return}
  }
  g.sim.teleport(r.pos,r.mode===2,false)
  g.mode=r.mode;g.lastWalk=r.last;g.arm=r.arm;g.pitch=r.pitch;g.face=g.student.yaw=g.yaw=r.yaw
  g.sim.refresh();g.chips()
  g.snapCamera(.1,0,true);g.map.tick(g.elapsed,true)
 }
 end(){
  const g=this.g,r=this.home
  if(!g.tourMode)return
  this.suspend(false)
  g.marker=r.spot;g.go(r.id,true)
  if(!r.indoor)this.returnTo(r)
  if(g.rate!==r.rate)g.motion()
  if(r.gear>=0)g.gear.choose(r.gear)
  else if(r.magic>=0)g.arcana.choose(r.magic)
  else g.setTool(r.tool)
  g.snapCamera(.1,0,true);g.map.tick(g.elapsed,true)
  this.home=null
 }
 // Park the existing physics scene, including edits. The view remains
 // navigable on the original mesh and closing it restores the same session.
 suspend(on){
  const g=this.g
  if(!!g.tourMode===on)return
  const {items,lab,sim,fields}=g,edits=items.edits
  g.setTool(0);g.arcana.clear();g.gear.reset();fields.reset()
  if(g.rate!==1)g.motion()
  g.tourMode=on;document.body.classList.toggle('tour',on)
  $('swapMode').textContent=on?'回到创造漫游':'进入实景校园'
  $('resume').textContent=on?'继续参观':'继续游戏'
  this.layer.hidden=!on||!this.on
  items.group.visible=lab.group.visible=g.effect.group.visible=!on
  sim.objects=on?null:items;sim.lab=on?null:lab;sim.fields=on?null:fields
  if(on){
   this.parked=[...items.records].map(o=>o.body)
   if(lab.active)this.parked.push(...lab.stand,lab.anchor,lab.fabric)
   this.parked=this.parked.filter(v=>v.isEnabled())
   for(const o of this.parked)o.setEnabled(false)
   this.changed=[]
   for(const [cell,data] of edits.base){
    if(data.geo===cell.geo)continue
    this.changed.push({cell,geo:cell.geo,runs:cell.runs})
    edits.apply({cell},data)
   }
   g.trials.wisps.clear()
  }else{
   for(const v of this.changed)edits.apply(v,v)
   for(const o of this.parked)o.setEnabled(true)
   this.parked=this.changed=null
  }
  for(const obj of items.hidden)sim.setHidden(obj,!on)
  $('interaction').hidden=true;g.world.focus.w=-1
  for(const q of this.list)q.check=-1
  sim.stream(sim.pos,true);sim.refresh();g.world.invalidate()
  g.world.probeLight=-2;g.needsRender=true
 }
 tick(){
  const g=this.g
  this.layer.hidden=!g.tourMode||!this.on||g.sim.indoor||g.userHidden
  if(this.layer.hidden||g.modal)return
  const cam=g.camera,w=innerWidth,h=innerHeight,aerial=cam.position.y>60
  cam.updateMatrixWorld()
  const candidates=[]
  for(const q of this.list){
   const point=q.clip.copy(q.p).project(cam)
   const x=(point.x+1)*w*.5,y=(1-point.y)*h*.5
   const len=q.p.distanceTo(cam.position)
   q.dist=len
   const far=aerial?Math.max(510,cam.position.y*2.55):247
   if(point.z>0&&point.z<=1&&len>8&&len<far&&x>64&&w-x>64&&y>88&&y<h-74&&
      !(x<192&&y<234)&&!(x<222&&y>h-194&&g.hints&&g.elapsed-g.helpAt<11)){
    if(g.elapsed>q.check){
     q.check=g.elapsed+.18
     const dir=q.ray.subVectors(q.p,cam.position).normalize()
     // Skip pins hidden behind a nearby wall or ceiling; the mesh is
     // streamed, so long-distance landmarks remain approximate.
     const hit=!aerial&&g.sim.ray(cam.position,dir,Math.min(len*.70,48),true)
     q.blocked=hit&&hit.distance<len*.66
    }
    if(!q.blocked){q.x=Math.round(x);q.y=Math.round(y);candidates.push(q)}
   }
  }
  candidates.sort((a,b)=>a.dist-b.dist)
  const keep=[]
  for(const q of candidates){
   if(keep.some(p=>Math.abs(q.x-p.x)<120&&Math.abs(q.y-p.y)<65))continue
   q.el.style.transform='translate3d('+q.x+'px,'+q.y+'px,0) translate(-50%,-100%)'
   keep.push(q)
   if(keep.length>=(w<600?2:aerial?6:3))break
  }
  for(const q of this.list)q.el.hidden=!keep.includes(q)
 }
}
