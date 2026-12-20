import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import {Water} from './water.mjs'
import {colliderIndices,clamp} from './packet.mjs'

const V=T.Vector3, Q=T.Quaternion, UP=new V(0,1,0),DOWN=new V(0,-1,0),ID=new Q()
export const STEP=1/60, HEIGHT=1.72, RADIUS=.293, FOOT=HEIGHT/2
const coord=(x,z)=>Math.floor(x/16)*65536+Math.floor(z/16)
const playerGroups=0x00020003, groundGroups=0x00010007, heldGroups=0x00040005
const events=R.ActiveEvents.COLLISION_EVENTS
const terrainFlags=R.TriMeshFlags.DELETE_DEGENERATE_TRIANGLES|R.TriMeshFlags.DELETE_DUPLICATE_TRIANGLES|R.TriMeshFlags.FIX_INTERNAL_EDGES_TWO_SIDED
const props=/^(黄色长椅|黄色茶几|单车|阅览椅|阅览桌|学生桌椅)$/
const ignore=/^(远坡林冠|林冠|花篱|花丛|衣物|步行)$/
const trees=/^(庭树|细叶|广场棕榈|山树|山林)$/
const barriers=/^(菱形围网|拱形围网)$/
function proxyFor(b,i) {
 const at=i*7,q=new Q().setFromAxisAngle(UP,b.poses[at+3]),p=new V().fromArray(b.poses,at),s=new V().fromArray(b.poses,at+4)
 const bounds=b.forms.at(-1).boundingBox
 const c=bounds.getCenter(new V()),r=bounds.getSize(new V()).multiplyScalar(.5)
 let kind='box'
 if(trees.test(b.name)){
  kind='trunk'
  const tr=b.name==='广场棕榈'?.18:.052
  c.set(0,Math.max(.9,bounds.max.y*.33),0);r.set(tr,c.y+.13,tr)
 }else if(b.name==='路灯'){
  kind='trunk';r.set(.092,2.65,.092);c.set(0,2.65,0)
 }else if(barriers.test(b.name))r.z=.021
 else if(b.name==='球架'||b.name==='拱棚单元')kind='tri'
 else if(b.name==='书柜'){r.x=Math.min(.49,r.x);r.z*=.9}
 c.multiply(s);r.multiply(s);p.add(c.clone().applyQuaternion(q))
 return {b,i,p,q,r,kind,c,s,grab:props.test(b.name),breakable:!trees.test(b.name)&&!['公交车','通勤车','拱棚单元'].includes(b.name),col:null}
}
export class Physics{
 constructor(campus){
  this.R=R
  this.campus=campus
  this.water=new Water(campus);this.swim=false;this.wade=0;this.swimKick=0
  this.world=new R.World({x:0,y:-9.81,z:0})
  this.world.timestep=STEP;this.world.maxCcdSubsteps=3
  this.world.numSolverIterations=5
  this.events=new R.EventQueue(true)
  this.lookups=new Map();this.fixed=new Set();this.parked=new Map();this.warmTris=0;this.features=new Set();this.bins=new Map();this.cacheCounter=0
  this.cells=campus.cells.filter(c=>c.type!==2&&c.runs.some((n,i)=>i%2===0&&n))
  this.proxies=0
  for(const b of campus.batches){
   if(ignore.test(b.name))continue
   for(let i=0;i<b.count;i++){
    const x=b.points[3*i],z=b.points[3*i+2]
    if(b.name==='山林'&&(Math.abs(x)>1250||Math.abs(z)>1250))continue
    const k=coord(x,z)
    if(!this.bins.has(k))this.bins.set(k,[])
    this.bins.get(k).push(proxyFor(b,i));this.proxies++
   }
  }
  this.cache=new V(1e6,0,0)
  this.body=this.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,1800,0))
  this.ch=this.world.createCollider(R.ColliderDesc.capsule(FOOT-RADIUS,RADIUS).setFriction(0).setCollisionGroups(playerGroups),this.body)
  this.motor=this.world.createCharacterController(.019)
  this.motor.setUp(UP);this.motor.enableAutostep(.39,.16,false);this.motor.enableSnapToGround(.35)
  this.motor.setMaxSlopeClimbAngle(52*Math.PI/180);this.motor.setMinSlopeSlideAngle(58*Math.PI/180)
  this.motor.setApplyImpulsesToDynamicBodies(true);this.motor.setCharacterMass(69)
  this.aimBall=new R.Ball(.155)
  this.pos=new V();this.view=new V();this.vel=new V()
  this.grounded=false;this.jumped=0;this.safe=new V();this.fly=false;this.coyote=0;this.frames=0
  this.objects=null;this.ready=false
 }
 link(desc,obj){
  const col=this.world.createCollider(desc.setFriction(.74).setRestitution(.09).setCollisionGroups(groundGroups|8))
  this.lookups.set(col.handle,obj);return col
 }
 openCell(c){
  if(this.fixed.has(c))return
  const entry=this.parked.get(c)
  if(entry){
   this.warmTris-=entry.tris;this.parked.delete(c)
   if(entry.geometry===c.geo){
    c.collider=entry.collider;c.collider.setEnabled(true)
    this.lookups.set(c.collider.handle,{cell:c});this.fixed.add(c)
    return
   }
   this.world.removeCollider(entry.collider,false)
  }
  const indices=colliderIndices(c.geo,c.runs)
  if(indices?.length){
   const p=c.geo.attributes.position.array
   const desc=R.ColliderDesc.trimesh(p,indices,terrainFlags)
   c.collider=this.link(desc,{cell:c})
  }
  this.fixed.add(c)
 }
 closeCell(c,wake=false){
  if(c.collider){
   this.lookups.delete(c.collider.handle)
   // Keep a bounded pool of expensive Rapier meshes for return visits and quick changes of view.
   if(!wake&&c.geo.index.count>3200){
    const tris=c.geo.index.count/3
    c.collider.setEnabled(false)
    this.parked.set(c,{collider:c.collider,geometry:c.geo,tris})
    this.warmTris+=tris
    while(this.warmTris>342000){
     const oldest=this.parked.keys().next().value,entry=this.parked.get(oldest)
     this.world.removeCollider(entry.collider,false)
     this.parked.delete(oldest);this.warmTris-=entry.tris
    }
   }else this.world.removeCollider(c.collider,wake)
   c.collider=null
  }
  this.fixed.delete(c)
 }
 rebuild(c){
  if(this.fixed.has(c)){this.closeCell(c,true);this.openCell(c)}
  else if(this.parked.has(c)){
   const saved=this.parked.get(c)
   this.world.removeCollider(saved.collider,false);this.warmTris-=saved.tris;this.parked.delete(c)
  }
 }
 openProp(a){
  if(a.col||a.b.hidden[a.i])return
  const {r,q,p}=a
  let desc
  if(a.kind==='trunk')desc=R.ColliderDesc.cylinder(r.y,Math.max(.06,r.x))
  else if(a.kind==='tri'){
   const g=a.b.forms.at(-1),v=g.attributes.position.array.slice()
   for(let i=0;i<v.length;i+=3){v[i]=v[i]*a.s.x-a.c.x;v[i+1]=v[i+1]*a.s.y-a.c.y;v[i+2]=v[i+2]*a.s.z-a.c.z}
   const n=g.userData.hardSurface??g.index.count
   desc=R.ColliderDesc.trimesh(v,g.index.array.subarray(0,n),terrainFlags)
  }else desc=R.ColliderDesc.cuboid(r.x,r.y,r.z)
  a.col=this.link(desc.setTranslation(p.x,p.y,p.z).setRotation(q),{prop:a})
  this.features.add(a)
 }
 closeProp(a){
  if(!a.col)return
  this.lookups.delete(a.col.handle)
  this.world.removeCollider(a.col,false);a.col=null;this.features.delete(a)
 }
 setHidden(a,v){
  a.b.hidden[a.i]=v?1:0
  if(v)this.closeProp(a);else if(a.p.distanceToSquared(this.pos)<650)this.openProp(a)
  this.cache.set(1e6,0,0)
 }
 stream(p,force=false,others=this.objects?.activeSites(p)||[]){
  if(!force&&p.distanceToSquared(this.cache)<12.25&&(!others.length||this.frames%12!==0))return
  this.cache.copy(p)
  const tag=++this.cacheCounter
  const load=(pt,d)=>{
   for(const c of this.cells){
    if(c.box.distanceToPoint(pt)>(this.fixed.has(c)?d+11:d))continue
    c.tag=tag;this.openCell(c)
   }
   const r=d+7,lowx=Math.floor((pt.x-r)/16),topx=Math.floor((pt.x+r)/16)
   const lowz=Math.floor((pt.z-r)/16),topz=Math.floor((pt.z+r)/16)
   for(let x=lowx;x<=topx;x++)for(let z=lowz;z<=topz;z++){
    const list=this.bins.get(x*65536+z)
    if(!list)continue
    for(const a of list){
     if(a.p.distanceToSquared(pt)>(d+Math.min(9,a.r.length())+(a.col?5:0))**2)continue
     a.tag=tag;this.openProp(a)
    }
   }
  }
  // Upper levels stream their own walls and furniture. Keep the exterior
  // in the view from balconies without duplicating its old solid mass.
  if(!this.indoor){
   load(p,this.fly?26:17)
   for(const pt of others)load(pt,10)
  }
  for(const c of this.fixed)if(c.tag!==tag)this.closeCell(c)
  for(const a of this.features)if(a.tag!==tag)this.closeProp(a)
 }
 refresh(){this.world.step(this.events)}
 ray(origin,dir,range=20,onlyStatic=false,skip=null){
  const filter=onlyStatic?R.QueryFilterFlags.ONLY_FIXED:undefined
  const hit=this.world.castRayAndGetNormal(new R.Ray(origin,dir),range,true,filter,undefined,this.ch,undefined,skip)
  if(!hit)return null
  const o=this.lookups.get(hit.collider.handle)
  return {p:new V().copy(origin).addScaledVector(dir,hit.timeOfImpact),distance:hit.timeOfImpact,n:new V().copy(hit.normal),col:hit.collider,part:hit.featureId,...o}
 }
 obstruct(origin,dir,dist){
  const hit=this.world.castShape(origin,ID,dir,this.aimBall,.025,dist,false,R.QueryFilterFlags.ONLY_FIXED,undefined,this.ch)
  return hit?Math.max(.08,hit.time_of_impact-.055):dist
 }
 centre(p,ground=true){
  const pt=p.clone()
  if(ground){
   const h=this.ray(p,DOWN,80,true)
   if(h)pt.y=h.p.y+FOOT+.044
  }
  this.body.setTranslation(pt,true);this.body.setNextKinematicTranslation(pt)
  this.pos.copy(pt);this.safe.copy(pt);this.view.copy(pt)
  this.vel.set(0,0,0);this.coyote=0;this.grounded=false
 }
 teleport(where,fly=false,snap=true){
  this.fly=fly
  this.body.setEnabled(!fly)
  this.stream(where,true)
  this.refresh();this.centre(where,!fly&&snap);this.refresh()
  this.ready=true
  this.swim=false;this.wade=0;this.swimKick=0;this.jumped=0
  const surface=this.water.height(this.pos.x,this.pos.z)
  if(!fly&&this.pos.y<surface-.06&&this.pos.y>surface-4){
   const swim=this.pos.clone();swim.y=surface-.06
   this.centre(swim,false)
  }
  if(!fly)for(let i=0;i<7;i++)this.step(new V())
 }
 landing(p){
  this.stream(p,true)
  // Include the ground under an aerial observer before looking for a roof or a walkway.
  const dir=new V(0,-1,0),ray=new T.Ray(p,dir),r=new V()
  for(const c of this.cells)if(ray.intersectBox(c.box,r)&&r.y> -85)this.openCell(c)
  this.refresh()
  const hit=this.ray(p,dir,3200,true)
  if(!hit)return null
  return hit.p.clone().addScaledVector(UP,FOOT+.05)
 }
 jump(){this.jumped=.14}
 step(wish,holdPoint=null){
  const dt=STEP
  this.frames++
  this.water.update(dt)
  const dash=this.dashTime>0?Math.min(dt,this.dashTime)*31:0
  if(dash)this.dashTime-=dt
  const active=this.objects?.activeSites(this.pos)||[]
  this.stream(this.pos,false,active)
  if(this.liftRide){
   this.vel.set(0,0,0);this.jumped=0;this.grounded=true
   this.pos.y=this.liftRide.y+FOOT+.021
   this.body.setNextKinematicTranslation(this.pos)
   this.view.y=this.pos.y
  }else if(!this.fly){
   const lake=this.water.height(this.pos.x,this.pos.z)
   const depth=lake-this.pos.y+FOOT
   const wet=depth>.124
   this.swimKick=Math.max(0,this.swimKick-dt)
   this.swim=depth>.73&&this.swimKick===0
   const former=this.wade
   this.wade=clamp(depth/.78,0,1)
   if(wet&&this.wade>.17&&former<=.17)this.water.splash(this.pos,1,true)
   if(wet&&this.frames%17===0&&wish.lengthSq()>.06)this.water.splash(this.pos,.55)
   if(this.grounded)this.coyote=.11;else this.coyote-=dt
   if(this.jumped>0&&(this.coyote>0||this.swim)){
    this.vel.y=this.swim?6.69:5.55;this.grounded=false;this.coyote=0;this.jumped=0
    if(this.swim){this.swim=false;this.swimKick=.42;this.water.splash(this.pos,.83,true)}
   }
   this.jumped-=dt
   const response=1-Math.exp(-dt*(this.grounded?19:this.swim?6.7:5))
   const pace=this.swim?Math.min(.72,2.62/Math.max(.1,wish.length())):1-this.wade*.23
   this.vel.x+=(wish.x*pace-this.vel.x)*response;this.vel.z+=(wish.z*pace-this.vel.z)*response
   if(this.swim){
    const target=lake-.105+.027*Math.sin(this.frames*.069)
    this.vel.y=clamp(this.vel.y+((target-this.pos.y)*85-this.vel.y*16.8)*dt,-1.55,4.2)
   }else this.vel.y=this.grounded?-.98:Math.max(-27,this.vel.y-15.9*dt)
   const d=this.vel.clone().multiplyScalar(dt)
   if(dash)d.addScaledVector(this.dashDir,dash)
   this.motor.computeColliderMovement(this.ch,d,undefined,undefined,c=>{
    if(c.handle===this.objects?.held?.collider.handle)return false
    // Small fallen debris gets nudged by the moving capsule but must not pin its feet.
    const o=this.lookups.get(c.handle)?.rec
    return !(o?.fragment&&!o.frozen&&(o.r.length()<.27||o.fragment.kind==='wire'||o.fragment.kind==='glass'))
   })
   const pass=this.motor.computedMovement()
   this.grounded=this.motor.computedGrounded()
   if(this.grounded||this.vel.y>0&&pass.y<d.y-.005)this.vel.y=0
   // Pull up at a low water's edge only if there is upright clearance on the far side.
   if(wet&&this.swimKick===0&&this.frames%4===0&&wish.lengthSq()>.55&&
    (Math.hypot(pass.x,pass.z)<Math.hypot(d.x,d.z)*.49||this.swim&&this.grounded)){
    const p=this.pos.clone().addScaledVector(wish.clone().normalize(),.61)
    p.y=lake+.55
    const lip=this.ray(p,DOWN,.85,true)
    if(lip&&lip.n.y>.73&&lip.p.y>lake-.15&&lip.p.y<lake+.38){
     p.y=lip.p.y+FOOT+.038
     if(!this.world.intersectionWithShape(p,ID,this.ch.shape,R.QueryFilterFlags.ONLY_FIXED,undefined,this.ch)){
      this.vel.y=6.47;this.swimKick=.43;this.swim=false;this.grounded=false
     }
    }
   }
   this.pos.add(pass);this.body.setNextKinematicTranslation(this.pos)
   if(this.grounded&&this.frames%21===0&&!wet)this.safe.copy(this.pos)
   if(this.pos.y< -24||Math.max(Math.abs(this.pos.x),Math.abs(this.pos.z))>9100)this.centre(this.safe,false)
  }else{
   this.vel.lerp(wish,1-Math.exp(-dt*10))
   this.pos.addScaledVector(this.vel,dt)
   if(dash)this.pos.addScaledVector(this.dashDir,dash)
   this.pos.y=clamp(this.pos.y,-8,1620);this.pos.x=clamp(this.pos.x,-6000,6000);this.pos.z=clamp(this.pos.z,-6000,6000)
  }
  if(this.fields)this.fields.step()
  if(this.lab)this.lab.before()
  if(this.objects&&!this.indoor)this.objects.before(holdPoint)
  this.refresh()
  if(this.objects&&!this.indoor)this.objects.after(this.events)
  else this.events.drainCollisionEvents(()=>{})
  if(this.lab)this.lab.after()
  this.view.x=this.pos.x;this.view.z=this.pos.z
  this.view.y=this.fly?this.pos.y:this.view.y+(this.pos.y-this.view.y)*(this.grounded?.26:.63)
 }
 dispose(){this.events.free();this.world.free()}
}
export {R,props,playerGroups,groundGroups,heldGroups,events}

