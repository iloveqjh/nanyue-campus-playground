import * as T from 'three'
import {R,STEP,groundGroups,heldGroups,events} from './physics.mjs'
import {xyz,clamp} from './packet.mjs'
import {createProps,splinter} from './models.mjs'
import {toyModels,tower,isBeam,isTile} from './stack.mjs'
import {Edits} from './carve.mjs'
import {Grip} from './grip.mjs'
const V=T.Vector3,Q=T.Quaternion,UP=new V(0,1,0),DOWN=new V(0,-1,0),zero=new V(),identity=new Q()
const vec=p=>new V().copy(p)
const MAX=122,FRAGS=54
function random(seed){
 return ()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296}
}
export class Objects{
 constructor(sim,paint,shader,feedback=()=>{}){
  this.sim=sim;sim.objects=this
  this.world=sim.world;this.paint=paint;this.shader=shader
  this.edits=new Edits(sim,paint.get('86634b',0,10))
  this.prototypes={...createProps(paint),...toyModels(paint)};this.records=new Set();this.history=[];this.hidden=new Set()
  this.group=new T.Group();this.group.name='物理物件'
  this.held=null;this.feedback=feedback;this.signal=()=>{};this.aim=null;this.lastBreak=-50
  this.lastClink=-100;this.lastBounce=-100;this.count=0;this.created=0;this.restores=0;this.groundSets=this.defaults()
  // Keep room for first visits to the lab, untouched practice sets and one held item.
  this.sourceLimit=MAX-6-1-this.groundSets.reduce((n,s)=>n+s.list.length,0)
 }
 defaults(){
  // Portable kit and a small stack at the practice field. Nothing is written into the source model.
  return [
   [23.1,18.1,2.55,[
    ['ball',-.978,2.46],['crate',1.956,3.81],['crate',1.956,3.81,.619],['crate',2.672,3.47],['cone',3.244,5.476]
   ]],
   [111,234,1.7,[['crate',-1.3,3],['ball',.6,2.4],['cone',3.5,8],['cone',-3.5,8],
    ...Array.from({length:24},(_,i)=>['block',((i%6)-2.5)*.638+(Math.floor(i/6)%2)*.185,6.2,Math.floor(i/6)*.298])]],
   [210.22,61.95,2.1,[['crate',-1.71,1.65],['crate',-2.43,1.24],['ball',.04,1.56]]],
   [306.3,-19.4,2.24,[['crate',-4.45,-.68],['crate',-4.45,-.68,.62],['crate',-3.72,-.45]]],
   [175.1,226,-1.48,[['crate',-1.27,1.71],['cone',.66,1.94]]],
   [181.1,250.7,.24,[['ball',2.22,1.83],['ball',3.8,3.8]]],
   [190.3,221.7,-1.53,[['ball',1.16,-1.1]]],
   [257.4,249.72,-1.6,[['ball',-1.7,2.42]]],
   [18.15,-186,2.4,[['cone',3.32,2.92],['cone',3.38,5.51]]]
  ].map(([x,y,h,list])=>({base:xyz(x,y,h),list,done:false})).concat(tower())
 }
 visit(){
  for(const set of this.groundSets){
   if(set.done||set.base.distanceToSquared(this.sim.pos)>105)continue
   set.done=true
   for(const [type,x,z,height=0,angle=0] of set.list){
    const p=set.base.clone().add(xyz(x,z,.36))
    const h=this.sim.ray(p,DOWN,5,true)
    if(!h||h.n.y<.65)continue
    h.p.y+=this.prototypes[type].half[1]+height+.009
    this.add(type,h.p,{seed:true,sleep:true,q:new Q().setFromAxisAngle(UP,angle)})
   }
  }
 }
 add(type,center,opts={}){
  const source=opts.source,fragment=opts.fragment,desc=this.prototypes[type]
  if(this.records.size>=MAX){
   const spent=[...this.records].find(o=>o.fragment&&!o.held)
   // Never trade an intact placement for a cosmetic shard. Reserve forced
   // recycling for a newly visited built-in set or a restored history record.
   const old=spent||(!fragment&&!opts.voluntary&&[...this.records].find(o=>!o.held&&!o.seed&&!o.source))
   if(old)this.remove(old)
   else return null
  }
  const r=source?source.r.clone():fragment?fragment.r:new V(...desc.half)
  const mass=source?clamp(r.length()*6,1.5,12):fragment?.mass||desc.mass
  const group=new T.Group(),p=vec(center)
  const rotation=opts.q||source?.q||identity
  const mat=source?source.b.forms[0].attributes.matId.array[0]:fragment?fragment.mat:desc.mat
  const geo=source?(source.b.name==='黄色长椅'?source.b.forms.at(-1):source.b.forms[0]):fragment?splinter(this.paint,mat,r,fragment.seed,fragment.kind):desc.g
  const m=new T.Mesh(geo,this.shader)
  if(source){
   m.scale.copy(source.s);m.position.copy(source.c).negate()
   const detail=source.b.deskContents?.part(source.i)
   if(detail)m.add(detail)
  }
  group.add(m);group.position.copy(p);group.quaternion.copy(rotation)
  group.name=source?source.b.name:fragment?'碎块':desc.name
  const body=this.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setRotation(rotation)
   .setLinearDamping(type==='ball'?.08:.16).setAngularDamping(type==='ball'?.44:.75)
   .setCanSleep(true).setCcdEnabled(!fragment||fragment.kind==='wire'||fragment.kind==='glass').setSleeping(!!opts.sleep))
  const hull=fragment&&fragment.kind!=='wire'?R.ColliderDesc.convexHull(geo.attributes.position.array):null
  const shape=hull||(type==='ball'||desc?.round?R.ColliderDesc.ball(r.x):R.ColliderDesc.cuboid(r.x,r.y,r.z))
  shape.setFriction(desc?.friction??.76).setMass(mass).setRestitution(desc?.bounce??.21)
  // Averaging with .09 concrete originally suppressed nearly all ball rebound.
  if(type==='ball')shape.setRestitutionCombineRule(R.CoefficientCombineRule.Max)
  shape.setCollisionGroups(groundGroups).setActiveEvents(events)
  const collider=this.world.createCollider(shape,body)
  const rec={id:++this.created,type,body,collider,r,mat,visual:group,source,fragment:fragment||null,seed:!!opts.seed,age:0,armed:0,live:true,velocity:new V(),held:false}
  if(isBeam(rec)||isTile(rec))body.setAdditionalSolverIterations(3)
  if(opts.sleep)body.sleep()
  rec.resonance=({ball:'ball',crate:'wood',plank:'wood',block:'ceramic',cone:'rubber'})[type]
  rec.lastHit=-60
  this.records.add(rec);this.group.add(group);this.sim.lookups.set(collider.handle,{rec})
  return rec
 }
 remove(o){
  if(!o?.live)return
  if(this.held===o){this.held=null;this.handle=null}
  o.live=false
  this.group.remove(o.visual)
  if(o.fragment)o.visual.children[0].geometry.dispose()
  if(o.source?.b.deskContents)for(const child of o.visual.children[0].children)child.geometry.dispose()
  this.sim.lookups.delete(o.collider.handle)
  this.world.removeRigidBody(o.body)
  this.records.delete(o)
 }
 activeSites(center){
  const result=[]
  for(const o of this.records){
   // A removed support can wake a sleeping body. Keep a small floor below every placed object.
   const pos=vec(o.body.translation())
   if(pos.distanceToSquared(center)<55||result.some(p=>p.distanceToSquared(pos)<49))continue
   result.push(pos)
  }
  return result
 }
 proposal(type,feet,forward,hit,rot=0,hold=false){
  const def=this.prototypes[type],r=new V(...def.half)
  const q=new Q().setFromAxisAngle(UP,rot)
  let p=feet.clone().addScaledVector(forward,2.46)
  if(hit&&hit.distance<15&&!hold){
   const n=hit.n
   const a=n.clone().applyQuaternion(q.clone().invert())
   p=hit.p.clone().addScaledVector(n,.041+Math.abs(a.x)*r.x+Math.abs(a.y)*r.y+Math.abs(a.z)*r.z)
  }
  if(!this.sim.fly&&p.distanceToSquared(this.sim.pos)<1.05)p=feet.clone().addScaledVector(forward,1.84)
  const blocking=this.world.intersectionWithShape(p,q,new R.Cuboid(r.x*.96,r.y*.96,r.z*.96),undefined,undefined,this.sim.ch)
  return {p,q,blocking,def}
 }
 spawn(type,feet,forward,hit,rot=0,hold=false){
  const {p,q,blocking}=this.proposal(type,feet,forward,hit,rot,hold)
  if(blocking){this.feedback('这里空间不够，换个位置');return null}
  const o=this.add(type,p,{q,voluntary:true})
  if(!o){this.feedback('物件已满，先撤销或复原');return null}
  this.remember({made:[o],neighbors:this.nearby(p,o)})
  this.signal('add',p)
  if(hold)this.pick({rec:o})
  return o
 }
 nearby(point,except=null,radius=5.38,fragments=false){
  const list=[]
  for(const o of this.records){
   if(!o.live||o===except||!fragments&&o.fragment||o.held||o.visual.position.distanceToSquared(point)>radius*radius)continue
   list.push({o,p:vec(o.body.translation()),q:new Q().copy(o.body.rotation()),frozen:o.frozen,velocity:vec(o.body.linvel()),spin:vec(o.body.angvel())})
  }
  return list
 }
 remember(action){
  this.history.push(action)
  if(this.history.length>24)this.history.shift()
 }
 detach(a){
  this.sim.setHidden(a,true);this.hidden.add(a)
 }
 restore(a){this.sim.setHidden(a,false);this.hidden.delete(a)}
 pick(hit){
  if(!hit||this.held)return false
  let o=hit.rec
  if(!o&&hit.prop?.grab){
   const a=hit.prop
   if([...this.records].filter(rec=>rec.source).length>=this.sourceLimit){
    this.feedback('搬动的固定物件已达上限，可撤销或复原场景');return false
   }
   this.detach(a);o=this.add('model',a.p,{source:a,voluntary:true})
   if(o)this.remember({made:[o],restore:a,neighbors:this.nearby(a.p,o)})
   else{this.restore(a);this.feedback('物件已满，先撤销或复原')}
  }else if(o?.live){
   this.remember({move:o,p:vec(o.body.translation()),q:new Q().copy(o.body.rotation()),frozen:o.frozen,neighbors:this.nearby(o.visual.position,o)})
  }
  if(!o?.live)return false
  if(o.frozen)this.fields.freeze(o,false)
  this.held=o;o.held=true;o.armed=0;this.handle=new Grip(o,hit.p)
  o.collider.setCollisionGroups(heldGroups)
  o.body.setGravityScale(0,true)
  o.body.setLinearDamping(.54)
  o.body.setAngularDamping(o.rig?5:7.35)
  o.body.setAngvel(zero,true)
  this.signal('grab',o.visual.position)
  return true
 }
 tip(tile=null){
  const tiles=[...this.records].filter(o=>isTile(o)&&!o.held&&o.visual.position.distanceTo(this.sim.pos)<11)
  const first=tile||tiles.find(o=>o.type==='pip0')||tiles[0]
  if(!first?.live||!isTile(first)){this.feedback('请到积木塔与骨牌旁再试');return false}
  const p=first.visual.position
  const top=new V(0,.338,0).applyQuaternion(first.visual.quaternion).add(p)
  this.remember({neighbors:this.nearby(p,null,6.88,true)})
  if(first.frozen)this.fields.freeze(first,false)
  first.body.applyImpulseAtPoint(new V(.504,0,0),top,true)
  this.signal('add',p)
  return true
 }
 drop(velocity=null){
  const o=this.held
  if(!o)return
  o.held=false;this.held=null
  o.collider.setCollisionGroups(groundGroups)
  o.body.setGravityScale(1,true);o.body.setLinearDamping(o.type==='ball'?.08:.16)
  o.body.setAngularDamping(o.rig?.037:o.type==='ball'?.44:.82)
  if(o.rig)o.body.setLinearDamping(.026)
  if(velocity){
   this.handle.release(o,velocity)
   o.armed=o.rig?0:1.86
   this.signal('toss',o.visual.position)
  }else{
   o.body.setLinvel(vec(o.body.linvel()).clampLength(0,4.4),true)
  }
  this.handle=null
 }
 before(holdPoint){
  if(this.sim.frames%18===0)this.visit()
  if(this.held&&holdPoint&&!this.handle.pull(this.held,holdPoint,this.sim)){
   this.drop();this.feedback('物件受阻或离得太远，已松手')
  }
  for(const o of this.records){
   if(!o.frozen)this.sim.water.apply(o,STEP)
   if(o.armed>0||o.resonance){
    if(o.armed>0)o.armed-=STEP
    o.velocity.copy(o.body.linvel())
   }
  }
 }
 after(queue){
  const hits=[]
  let loudest=null
  queue.drainCollisionEvents((a,b,on)=>{if(on)hits.push([this.sim.lookups.get(a),this.sim.lookups.get(b)])})
  for(const [a,b] of hits){
   if(!a||!b)continue
   // One collision can start several mesh pairs. Use the strongest change
   // in velocity, not a sound for each pair or for every frame of contact.
   if(this.sim.frames-this.lastBounce>=3)for(const r of [a.rec,b.rec]){
    if(!r?.live||!r.resonance||r.held||r.frozen||r.wet||this.sim.frames-r.lastHit<6)continue
    const speed=r.velocity.distanceTo(r.body.linvel())
    if(speed<.84||r.visual.position.distanceToSquared(this.sim.pos)>28**2)continue
    const amount=clamp((speed-.68)/(r.type==='ball'?9.32:6.51),.059,1)
    if(!loudest||amount>loudest.amount)loudest={r,amount}
   }
   const tile=isTile(a.rec)||isBeam(a.rec)?a.rec:isTile(b.rec)||isBeam(b.rec)?b.rec:null
   if(tile?.live&&this.sim.frames-this.lastClink>3&&
     (vec(tile.body.angvel()).lengthSq()>.36||vec(tile.body.linvel()).lengthSq()>.18)){
    this.signal(isTile(tile)?'domino':'timber',tile.visual.position);this.lastClink=this.sim.frames
   }
   const o=a.rec?.armed>0?a.rec:b.rec?.armed>0?b.rec:null
   if(!o?.live||o.velocity.length()<5.3)continue
   const target=o===a.rec?b:a
   if(target.rec&&!target.rec.live)continue
   const other=target.cell?.collider||target.prop?.col||target.rec?.collider
   if(!other)continue
   let contact
   this.world.contactPair(o.collider,other,manifold=>{
    if(!contact&&manifold.numSolverContacts())contact=manifold.solverContactPoint(0)
   })
   const dir=o.velocity.clone().normalize()
   const p=contact?vec(contact):vec(o.body.translation()).addScaledVector(dir,Math.min(.29,o.r.length()*.6))
   if(target.cell?.type===1||target.prop?.breakable||target.rec&&!target.rec.fragment){
    this.smash({...target,p},dir,o.type==='ball'?.69:1.18)
    o.armed=0
   }else if(!o.fragment&&!o.resonance)this.signal('tap',p)
  }
  if(loudest?.r.live){
   const {r,amount}=loudest
   this.lastBounce=r.lastHit=this.sim.frames
   this.signal('bounce',vec(r.body.translation()),r.resonance,amount)
  }
  for(const o of this.records){
   if(o.hydro){
    // The fluid uses one-step continuous forces. Fields use independent impulses.
    o.body.resetForces(false);o.body.resetTorques(false);o.hydro=false
   }
   if(!o.frozen)o.age+=STEP
   const p=o.body.translation()
   if(p.y< -24||o.fragment&&!o.held&&o.age>27){this.remove(o);continue}
   if(!o.held&&o.age>6&&!o.body.isSleeping()&&vec(p).distanceToSquared(this.sim.pos)>115*115&&vec(o.body.linvel()).lengthSq()<.09)o.body.sleep()
   o.visual.position.copy(p);o.visual.quaternion.copy(o.body.rotation())
  }
 }
 shards(p,dir,r,samples,flavor){
  const existing=[...this.records].filter(o=>o.fragment&&!o.held)
  const protectedPieces=[...this.records].filter(o=>o.fragment&&o.held).length
  const count=Math.min(17,Math.floor(8+r*6),MAX-this.records.size+existing.length,FRAGS-protectedPieces)
  while(existing.length+count>FRAGS-protectedPieces||this.records.size+count>MAX)this.remove(existing.shift())
  const rand=random(this.created*371+77),out=[]
  const selected=samples.sort((a,b)=>b.area-a.area).slice(0,60)
  for(let i=0;i<count;i++){
   const item=selected[Math.floor(rand()*selected.length)]
   const base=item.mid.clone().sub(p).clampLength(0,r*.68).add(p)
   const z=.055+.088*rand()
   const mode=this.paint.table[item.material]?.[2]
   const kind=flavor||(mode===2?'glass':mode===8?'wood':mode===3?'tile':'stone')
   const half=new V(z*(.55+rand()),z*(.41+rand()*.75),z*(.37+rand()*.69))
   if(kind==='wire')half.set(z*1.81,z*1.68,.026)
   if(kind==='glass')half.set(z*1.55,z*1.24,.012)
   if(kind==='wood')half.set(z*1.59,z*.436,.019)
   if(kind==='tile')half.z*=.68
   const pos=base.addScaledVector(dir,-.19-rand()*.21).add(new V(rand()-.5,rand()*.73,rand()-.5).multiplyScalar(r*.655))
   const q=new Q().setFromEuler(new T.Euler(rand()*3,rand()*3,rand()*3))
   const thin=kind==='wire'||kind==='glass'
   const rec=this.add('fragment',pos,{q,fragment:{kind,seed:this.created+.38,r:half,mat:item.material,mass:thin?.065+z*.73:.04+z*1.76}})
   if(!rec)break
   rec.body.setLinvel(new V(rand()*4-2,rand()*3+.66,rand()*4-2).addScaledVector(dir,-1.2*rand()),true)
   rec.body.setAngvel({x:rand()*10-5,y:rand()*10-5,z:rand()*10-5},true)
   out.push(rec)
  }
  return out
 }
 cleave(p,dir){
  const {samples,changes}=this.edits.slice(p,dir)
  if(!changes.length)return false
  const made=this.shards(p,dir,3.5,samples)
  this.remember({changes,made})
  this.signal('crack',p,'rift',3.5,true)
  this.count++;this.lastBreak=this.sim.frames
  return true
 }
 smash(hit,dir,r=1.22){
  if(!hit){this.feedback('靠近可拆的物件或墙面');return false}
  const p=hit.p.clone()
  let samples=[],change={neighbors:this.nearby(p,hit.rec)}
  if(hit.rec?.live){
   const o=hit.rec
   if(o.rig){this.feedback('实验器材可拖动，支架和摆球保留');return false}
   change.removed={frozen:o.frozen,type:o.type,p:vec(o.body.translation()),q:new Q().copy(o.body.rotation()),source:o.source,seed:o.seed,fragment:o.fragment,old:o}
   samples=[{mid:p,area:1,material:o.mat}]
   r=clamp(o.r.length(),.32,.71)
   this.remove(o)
  }else if(hit.prop?.breakable&&!hit.prop.b.hidden[hit.prop.i]){
   this.detach(hit.prop);change.restore=hit.prop
   samples=[{mid:p,area:1,material:hit.prop.b.forms[0].attributes.matId.array[0]}]
  }else if(hit.cell?.type===1){
   const result=this.edits.cut(p.clone().addScaledVector(dir,r*.233),r,dir)
   if(!result.changes.length)return false
   change.changes=result.changes;samples=result.samples
   // A rail, wire panel and upright can overlap. Remove intersected wire panels with the cut.
   const layers=[]
   for(const feature of this.sim.features){
    if(!/围网$/.test(feature.b.name))continue
    const local=p.clone().sub(feature.p).applyQuaternion(feature.q.clone().invert())
    if(Math.abs(local.z)<.23&&Math.abs(local.x)<feature.r.x+.19&&Math.abs(local.y)<feature.r.y+.07)layers.push(feature)
   }
   if(layers.length){change.layers=layers;for(const panel of layers)this.detach(panel)}
  }else{this.feedback('此处保留地面和景观，试试墙面、围网或木箱');return false}
  const wire=hit.prop?.b.name.endsWith('围网')||change.layers?.length
  const type=change.removed?.type
  const flavor=wire?'wire':type==='plank'||type==='crate'||isBeam(change.removed)?'wood':type==='block'?'tile':null
  if(wire){
   const panel=hit.prop||change.layers[0]
   samples=[{mid:p,material:panel.b.forms[0].attributes.matId.array[0],area:1}]
  }
  change.made=change.removed?.fragment?[]:this.shards(p,dir,r,samples,flavor)
  this.remember(change);this.count++;this.lastBreak=this.sim.frames
  this.signal('crack',p,flavor||change.made[0]?.fragment?.kind||'stone',r)
  return true
 }
 undo(){
  this.fields?.reset();this.drop()
  const step=this.history.pop()
  if(!step){this.feedback('暂无可撤销操作');return}
  if(step.changes)this.edits.revert(step.changes)
  if(step.made)for(const o of step.made)this.remove(o)
  if(step.restore)this.restore(step.restore)
  if(step.layers)for(const layer of step.layers)this.restore(layer)
  if(step.removed){
   const b=step.removed,rec=this.add(b.type,b.p,{q:b.q,source:b.source,fragment:b.fragment,seed:b.seed})
   if(b.frozen&&rec)this.fields.freeze(rec,true,b.frozen)
   for(const a of this.history){
    if(a.move===b.old)a.move=rec
    for(const member of a.neighbors||[])if(member.o===b.old)member.o=rec
    if(a.made)a.made=a.made.map(o=>o===b.old?rec:o)
   }
  }
  // Restore supported objects too. A box should not reappear inside a stack that has fallen.
  const moveBack=({o,p,q,frozen,velocity,spin})=>{
   if(!o?.live)return
   const body=o.body
   o.armed=0;o.cacheShade=null;o.wet=false
   if(o.frozen)this.fields.freeze(o,false)
   body.setTranslation(p,true);body.setRotation(q,true);body.setLinvel(velocity||zero,true);body.setAngvel(spin||zero,true)
   if(frozen)this.fields.freeze(o,true,frozen)
   o.visual.position.copy(p);o.visual.quaternion.copy(q)
  }
  if(step.move)moveBack({o:step.move,p:step.p,q:step.q,frozen:step.frozen})
  for(const x of step.neighbors||[])moveBack(x)
  if(step.fabric)this.sim.lab?.revert(step.fabric)
  this.feedback('已撤销上一步')
 }
 reset(){
  this.fields?.reset();this.sim.lab?.destroy();this.drop()
  for(const o of this.records)this.remove(o)
  this.edits.reset()
  for(const a of this.hidden)this.restore(a)
  this.history=[];this.count=0;this.restores++
  for(const w of this.sim.water.waves)w.z=1e3
  this.groundSets=this.defaults()
  this.sim.stream(this.sim.pos,true);this.sim.refresh();this.visit();this.sim.lab?.visit();this.sim.refresh()
 }
}

