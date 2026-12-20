import * as T from 'three'
import {R} from './physics.mjs'
import {hallZ as Z,floorY,levelRooms} from './residence-plan.mjs'
import {lighting,board,leaf,cabin,roomFront,plate,floorArt,mount,release} from './residence-art.mjs'
const V=T.Vector3,up=new V(0,1,0),pi=Math.PI
const frame=(x,y,z,yaw=0)=>new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z)
const approach=(t,target,step)=>t+Math.sign(target-t)*Math.min(Math.abs(target-t),step)
const smooth=x=>x*x*(3-2*x)
function pivot(mat){
 const g=new T.Group()
 g.applyMatrix4(mat)
 return g
}
class Zone{
 constructor(sim,mat){
  this.sim=sim;this.mat=mat
  this.inv=mat.clone().invert()
  this.g=pivot(mat);this.cols=[]
  this.yaw=Math.atan2(mat.elements[8],mat.elements[10])
  this.flip=Math.sign(mat.determinant())
 }
 world([x,y,z]){return new V(x,y,z).applyMatrix4(this.mat)}
 collider(box,col){
  const [x,y,z,w,h,d,rot=0]=box
  const p=this.world([x,y,z]),q=new T.Quaternion().setFromAxisAngle(up,this.yaw+rot*this.flip)
  if(col){col.setTranslation(p);col.setRotation(q);return col}
  const c=this.sim.link(R.ColliderDesc.cuboid(w*.5,h*.5,d*.5).setTranslation(...p).setRotation(q),{indoor:true})
  this.cols.push(c);return c
 }
 clear(){
  for(const c of this.cols){
   this.sim.lookups.delete(c.handle);this.sim.world.removeCollider(c,false)
  }
  this.cols=[];release(this.g)
 }
}
class Door{
 constructor(zone,label,center,pose){
  this.zone=zone;this.center=zone.world(center);this.label=label;this.pose=pose
  this.t=0;this.target=0;this.blocked=false
  this.cols=pose(0).map(box=>zone.collider(box))
 }
 toggle(){this.target=1-this.target}
 step(dt){
  this.blocked=false
  if(this.t===this.target)return
  const t=approach(this.t,this.target,dt*1.95)
  const boxes=this.pose(smooth(t))
  const pos=this.zone.sim.pos.clone().applyMatrix4(this.zone.inv)
  // Do not sweep a swinging panel through the character, even on reversal.
  for(const [x,y,z,w,h,d,a=0] of boxes){
   const c=Math.cos(a),s=Math.sin(a),u=(pos.x-x)*c-(pos.z-z)*s,v=(pos.x-x)*s+(pos.z-z)*c
   const sep=Math.hypot(Math.max(0,Math.abs(u)-w*.5),Math.max(0,Math.abs(v)-d*.5))
   if(Math.abs(pos.y-y)<h*.5+.81&&sep<.294){
    this.pose(smooth(this.t))
    this.blocked=true
    if(!this.target)this.target=1
    return
   }
  }
  this.t=t
  boxes.forEach((box,i)=>this.zone.collider(box,this.cols[i]))
 }
}
function slide(zone,z,y,w,h,type,label){
 const pair=[-1,1].map(k=>{
  const g=mount(zone.g,0,y,z)
  leaf(g,w/2,h,type)
  if(k>0&&type==='entry')g.rotation.y=pi
  return {g,k}
 })
 return new Door(zone,label,[0,y+h/2,z],t=>pair.map(({k,g})=>{
  const x=k*(.25+t*.489)*w;g.position.x=x
  return [x,y+h/2,z,w/2,h,.067]
 }))
}
function classDoor(sim,scene,spec){
 const {center:[x,y,z],label,width:w,height:h,yaw,swing=1}=spec
 const zone=new Zone(sim,frame(x,y-h*.5,z,yaw))
 scene.add(zone.g)
 const hinge=mount(zone.g,-w/2)
 leaf(mount(hinge,w/2),w,h,'class')
 return new Door(zone,label,[0,h*.5,0],t=>{
  const a=hinge.rotation.y=t*swing*1.57
  return [[w*(Math.cos(a)-1)/2,h*.5,-Math.sin(a)*w/2,w,h,.073,a]]
 })
}
export class Residence{
 constructor(game,kit){
  this.game=game;this.s=game.sim;this.kit=kit
  const {campus,u}=game.world
  kit.setLighting(u);lighting(u)
  this.root=new T.Group();game.scene.add(this.root);game.world.extras.push(this.root)
  this.hint=globalThis.document?.getElementById('residenceHint')||{}
  this.doors=[];this.halls=campus.halls
  this.classes=campus.classDoors.map(d=>classDoor(this.s,this.root,d))
  for(const b of this.halls){
   const zone=new Zone(this.s,b.mat);this.root.add(zone.g);b.zone=zone
   board(zone.g,b.id+'   学生公寓',0,3.318,.341,2.241,.341)
   board(zone.g,'1F',0,3.285,Z+.097,.414,.162)
   b.entry=slide(zone,.193,.78,1.87,2.363,'entry',b.id+' 大门')
   b.lift=slide(zone,Z,.78,1.73,2.295,'lift','电梯')
   this.doors.push(b.entry,b.lift)
   const cab=mount(zone.g,0,.78,Z)
   cabin(cab,b);b.cab=cab
   this.cabinWalls(zone,.78)
  }
  this.doors.push(...this.classes)
  this.floor=1
 }
 cabinWalls(zone,h){
  for(const box of [[0,-.061,-1.107,2.14,.123,2.23],[0,2.48,-1.1,2.18,.11,2.2],
    [0,1.23,-2.17,2.23,2.5,.12],[-1.05,1.23,-1.1,.11,2.5,2.2],[1.05,1.23,-1.1,.11,2.5,2.2]]){
   box[1]+=h;box[2]+=Z;zone.collider(box)
  }
 }
 park(value){
  if(!value){
   for(const o of this.parked||[])if(o.live&&o.body.isValid())o.body.setEnabled(true)
   this.parked=null
  }else if(!this.parked&&this.s.objects){
   this.parked=[...this.s.objects.records].filter(o=>o.body.isEnabled())
   for(const o of this.parked)o.body.setEnabled(false)
  }
  globalThis.document?.body.classList.toggle('onFloor',value)
 }
 reset(){
  this.park(false)
  if(this.b)this.b.lift.target=0
  if(this.ride?.car)release(this.ride.car)
  this.s.liftRide=null;this.ride=null;this.b=null;this.floor=1
  this.clearLevel()
  this.hint.hidden=true
  this.game.world.invalidate()
 }
 clearLevel(){
  if(!this.s.indoor)return
  for(const r of this.rooms||[]){r.real?.clear();r.front?.clear()}
  this.rooms=[]
  this.level?.clear();this.level=null;this.lift=null;this.fridge=null
  this.s.indoor=this.game.world.indoor=false
  this.s.cache.set(1e6,0,0)
  this.root.visible=true
 }
 upstairs(b,n,open=true){
  const y=floorY(n)
  this.floor=n;this.b=b;this.root.visible=false
  this.s.indoor=this.game.world.indoor=true
  const mat=b.mat.clone().multiply(frame(0,y,0))
  const zone=this.level=new Zone(this.s,mat),bounds=[]
  this.game.scene.add(zone.g)
  const hinge=floorArt(zone.g,b,n,bounds)
  this.fridge=new Door(zone,'冰箱',[-5.13,1.08,-.68],t=>{
   const a=hinge.rotation.y=t*1.55
   return [[-5.151+Math.sin(a)*.451,.983,-1.139+Math.cos(a)*.451,.087,1.94,.902,a]]
  })
  for(const a of bounds)zone.collider(a)
  this.cabinWalls(zone,0);cabin(mount(zone.g,0,0,Z),b)
  this.lift=slide(zone,Z,0,1.73,2.295,'lift','电梯')
  this.lift.target=+open
  this.rooms=levelRooms(b,n).map(r=>{
   const local=frame(r.x,0,r.z,r.yaw).scale(new V(r.mirror,1,1))
   r.mat=mat.clone().multiply(local)
   r.center=new V(-.19,1.041,.015).applyMatrix4(r.mat)
   const tag=mount(zone.g,r.x,0,r.z,r.yaw)
   plate(tag,r)
   this.facade(r)
   return r
  })
 }
 facade(r){
  const f=r.front=new Zone(this.s,r.mat)
  this.level.g.parent.add(f.g)
  roomFront(f.g,r)
  f.collider([0,1.51,0,3.84,3.02,.24])
 }
 loadRoom(r){
  if(r.real)return
  r.front.clear();r.front=null
  const real=r.real=new Zone(this.s,r.mat)
  const kit=this.kit(r)
  real.g.add(kit.group);this.game.scene.add(real.g)
  for(const box of kit.boxes)real.collider(box)
  r.doors=kit.doors.map((d,i)=>new Door(real,i===0?r.number+' 宿舍门':d.label,d.center,t=>[d.pose(t)]))
 }
 direct(b,floor,index){
  this.game.setTool?.(0)
  this.park(true)
  this.upstairs(b,floor,false)
  const r=this.rooms[index]
  this.loadRoom(r)
  return {pos:r.real.world([-.19,1.46,-.55]),yaw:b.yaw+r.yaw}
 }
 travel(n){
  if(this.ride||n===this.floor||this.s.fly)return
  const p=this.s.pos.clone().applyMatrix4(this.b.inv)
  if(p.z>Z-.435||Math.abs(p.x)>.737||p.z<Z-2.09||!this.s.grounded)return
  const door=this.lift||this.b.lift
  door.target=0
  this.ride={to:n,elapsed:0,door,from:floorY(this.floor),duration:1.065+.543*Math.abs(n-this.floor)}
  this.s.liftRide={y:floorY(this.floor)}
  this.game.setTool?.(0)
  this.game.guide?.('',0)
 }
 advance(dt){
  const a=this.ride,b=this.b
  if(a.door.t>0)return
  if(!a.car){
   this.clearLevel()
   this.park(true)
   this.s.indoor=this.game.world.indoor=true
   this.s.stream(this.s.pos,true)
   this.root.visible=false
   a.car=pivot(b.mat);this.game.scene.add(a.car)
   a.cab=mount(a.car,0,a.from,Z);cabin(a.cab,b)
   for(const k of [-1,1])leaf(mount(a.cab,k*.4325,0,0),.865,2.36,'lift')
  }
  a.elapsed+=dt
  const y=a.from+(floorY(a.to)-a.from)*smooth(Math.min(1,a.elapsed/a.duration))
  this.s.liftRide.y=a.cab.position.y=y
  if(a.elapsed<a.duration)return
  release(a.car);this.clearLevel()
  this.floor=a.to;this.ride=null
  this.s.pos.y=y+.881;this.s.body.setTranslation(this.s.pos,true)
  this.s.liftRide=null
  if(a.to===1){this.park(false);b.lift.target=1;this.game.world.invalidate()}
  else this.upstairs(b,a.to)
  this.s.stream(this.s.pos,true);this.s.refresh()

 }
 fixed(dt){
  for(const d of this.doors)d.step(dt)
  this.lift?.step(dt);this.fridge?.step(dt)
  if(this.ride){this.advance(dt);return}
  if(!this.level)return
  for(const r of this.rooms)if(r.real){
   for(const d of r.doors)d.step(dt)
   if(this.s.pos.distanceToSquared(r.center)>32&&this.s.pos.clone().applyMatrix4(r.real.inv).z>0){
    r.doors[0].target=0
    if(r.doors[0].t===0){r.real.clear();r.real=null;r.doors=null;this.facade(r)}
   }
  }
 }
 near(){
  const p=this.s.pos
  if(this.ride||this.s.fly||this.game.rift.active||this.game.course.active||this.game.trials.timed)return
  if(!this.level){
   this.b=this.halls.find(b=>b.entry.center.distanceToSquared(p)<77&&Math.abs(p.y-1.75)<1.37)
   if(!this.b){
    const door=this.classes.find(d=>d.center.distanceTo(p)<1.96)
    return door&&{door}
   }
  }
  const b=this.b,q=p.clone().applyMatrix4(b.inv)
  if(Math.abs(q.x)<1.16&&q.z<Z-.435&&q.z>Z-2.1)return {inside:true}
  if(Math.abs(q.x)<1.75&&q.z<Z+2.1&&q.z>Z-.44)return {door:this.lift||b.lift}
  if(!this.level)return b.entry.center.distanceTo(p)<2.29?{door:b.entry}:null
  let best,dist=1.695
  const test=(center,d)=>{
   const v=center.clone().sub(p),len=v.length()
   if(len>1.86)return
   const dot=v.normalize().dot(this.game.cameraDir)
   const score=len-.46*dot
   if(score<dist){dist=score;best=d}
  }
  test(this.fridge.center,{door:this.fridge})
  for(const r of this.rooms){
   if(r.real)for(const door of r.doors)test(door.center,{door})
   else test(r.center,{r})
  }
  return best
 }
 key(k){
  if(this.ride)return true
  if(this.s.indoor&&k==='KeyF'){this.game.say('请先乘电梯到一楼，或按 M 返回室外');return true}
  if(k!=='KeyE'&&!/^Digit[1-6]$/.test(k))return false
  const a=this.near()
  if(a?.inside){
   if(k==='KeyE')(this.lift||this.b.lift).target=1
   else this.travel(+k.slice(-1))
   return true
  }
  if(k!=='KeyE')return false
  if(a?.r){this.loadRoom(a.r);a.r.doors[0].target=1;return true}
  if(a?.door){a.door.toggle();return true}
  return false
 }
 update(){
  const g=this.game,h=this.hint
  this.root.visible=!this.s.indoor&&!g.rift.active
  if(this.s.indoor)g.walkers.group.visible=false
  g.world.windowHall=this.level&&this.rooms.some(r=>r.real)?this.b:null
  const a=this.near(),b=this.b
  let str=''
  if(this.ride){
   const current=Math.max(1,Math.round((this.s.liftRide.y-1.137)/3.399+1))
   str=b.id+'   '+current+' F    →    '+this.ride.to+' F'
  }else if(a?.inside)str=b.id+'  ·  '+this.floor+' F    1 – 6 选层　'+((this.lift||b.lift).target?'转身出梯':'E 开门')
  else if(a?.r)str='E   打开 '+a.r.number+' · '+a.r.beds+' 人间'
  else if(a?.door)str=a.door.blocked?'请退半步，给门留出空间':'E   '+(a.door.target?'关闭':'打开')+a.door.label
  else if(this.level&&Math.abs(this.s.pos.clone().applyMatrix4(b.inv).x)<1.31)str=b.id+'  ·  '+this.floor+' F     01 四人间　02 双人间　03 单人间'
  else if(b&&!this.level&&!this.s.fly){
   const q=this.s.pos.clone().applyMatrix4(b.inv)
   if(Math.abs(q.x)<2&&q.z<0&&q.z>Z)str=b.id+'  ·  1 F　前方电梯'
  }
  if(h.textContent!==str)h.textContent=str
  h.hidden=!str||g.userHidden||!!g.modal
 }
}