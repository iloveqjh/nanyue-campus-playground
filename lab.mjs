import * as T from 'three'
import {R,STEP,groundGroups} from './physics.mjs'
import {xyz,buildGeometry,clamp} from './packet.mjs'
import {Shape} from './models.mjs'

const V=T.Vector3,origin=xyz(131,258,.13),tau=2*Math.PI
const cols=19,rows=14,span=3.31,drop=2.43
const lift=3.41
const point=i=>new V(1.19+Math.floor(i/rows)*span/(cols-1),3.16-i%rows*drop/(rows-1),0).add(origin)
const asV=o=>new V().copy(o)
export class Lab{
 constructor(items){
  this.group=new T.Group();this.group.name='运动场 · 物理实验台'
  this.items=items;this.sim=items.sim;this.world=this.sim.world;this.sim.lab=this
  this.paint=items.paint;this.shader=items.shader;this.active=false;this.suspended=false
  this.joints=[];this.stand=[];this.orbs=[];this.lines=[]
 }
 visit(){
  if(this.active||this.sim.pos.distanceToSquared(origin)>12.5**2)return
  // The experimental apparatus is kept separate from the building model.
  this.active=true
  const w=this.world,V3=(x,y,z)=>new V(x,y,z).add(origin)
  const color=this.paint.get('20515e',0,14),ivory=this.paint.get('e9eee5'),glow=this.paint.get('bafee8',.81),orange=this.paint.get('f69343')
  const points=[-4.88,-1.23,.91,4.79]
  const s=new Shape(this.paint)
  for(const x of points){
   s.box(color,[x,lift*.5,0],.13,lift,.14,.02)
   s.box(ivory,[x,.119,0],.5,.238,.97,.056)
   s.box(orange,[x,.31,0],.18,.148,.192,.022)
   s.box(glow,[x,2,.079],.055,1.92,.014,.006)
   for(const z of [-.42,.42])s.rod(color,[x,.19,z],[x,1.08,0],.042)
   this.stand.push(this.sim.link(R.ColliderDesc.cuboid(.088,lift*.5,.095).setTranslation(origin.x+x,origin.y+lift*.5,origin.z),{stand:this}))
  }
  s.box(color,[-.04,lift,0],9.87,.21,.22,.034)
  this.stand.push(this.sim.link(R.ColliderDesc.cuboid(4.95,.112,.118).setTranslation(origin.x-.04,origin.y+lift,origin.z),{stand:this}))
  for(const [x,size,c] of [[-3.05,3.48,glow],[-.16,1.91,orange],[2.85,3.68,glow]]){
   s.box(c,[x,lift,.114],size,.044,.012,.005)
   s.box(ivory,[x,.007,0],size,.026,1.34,.013)
   s.box(color,[x,.024,0],size-.07,.011,1.27)
   for(let j=0;j<size*10;j++)s.box(j%5?ivory:c,[x-size*.5+j*.1+.051,.032,.49],.015,.006,j%5?.086:.205)
  }
  for(let k=0;k<cols;k++)s.rod(orange,[1.19+span*k/(cols-1),3.14,0],[1.19+span*k/(cols-1),3.37,0],.016)
  this.anchor=w.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(origin.x,origin.y+3.24,origin.z))
  const create=(kind,x,height)=>{
   const o=this.items.add(kind,V3(x,height,0),{seed:true})
   if(!o)throw Error('实验台物件数量超出上限')
   o.rig=kind;o.body.setLinearDamping(.026);o.body.setAngularDamping(.037)
   o.body.setAdditionalSolverIterations(5)
   const top=new V(x,0,0),len=3.24-height
   const desc=kind==='pendulum'?R.JointData.revolute(top,new V(0,len,0),new V(0,0,1)):
    R.JointData.spring(1.28,34,2.41,top,new V(0,.281,0))
   const joint=w.createImpulseJoint(desc,this.anchor,o.body,true)
   this.joints.push(joint);this.orbs.push(o)
   s.box(orange,[x,3.25,0],.145,.157,.194,.026)
   if(kind==='spring')this.spring=this.coil(o,V3(x,3.23,0))
   else{
    const cord=new Shape(this.paint)
    for(const dz of [-.084,.084]){
     cord.rod(orange,[0,.21,dz],[0,len,dz*.38],.0115)
     cord.rod(orange,[0,len,dz*.38],[0,len,0],.019)
    }
    o.visual.add(new T.Mesh(cord.mesh(),this.shader))
   }
  }
  for(let j=0;j<5;j++)create('pendulum',-3.055+(j-2)*.482,1.08)
  create('spring',-.151,1.2)
  const frame=new T.Mesh(s.mesh(),this.shader);frame.position.copy(origin);this.group.add(frame)
  this.buildCloth()
  this.suspended=false
 }
 coil(o,anchor){
  const source=new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:233},(_,i)=>{
   const u=i/232,r=.115*Math.min(1,u*13,(1-u)*13)+.002
   return new V(r*Math.cos(16*tau*u),-u,r*Math.sin(16*tau*u))
  })),336,.0175,6,false)
  const g=new Shape(this.paint).add(source,this.paint.get('84b1bf',0,14)).mesh()
  const m=new T.Mesh(g,this.shader)
  this.group.add(m);m.position.copy(anchor)
  return {m,o,anchor}
 }
 buildCloth(){
  const desc=R.SoftBodyDesc.cloth(point(0),new V(span/(cols-1),0,0),new V(0,-drop/(rows-1),0),cols,rows)
  desc.setMass(3.4).setPinnedParticles(Array.from({length:cols},(_,i)=>i*rows))
   .setSoftness(62,.83).setLinearDamping(1.41).setParticleRadius(.016).setAdditionalSolverIterations(2)
  const body=this.fabric=this.world.createSoftBody(desc),data=body.meshVertices(0),indices=body.meshIndices(0)
  const collider=body.meshCollider(0)
  collider.setCollisionGroups(groundGroups);collider.setFriction(.52)
  this.fabricCollider=collider
  this.sim.lookups.set(collider.handle,{fabric:this})
  const materials=new Uint16Array(data.length/3).fill(this.paint.get('22a391',0,15))
  const g=buildGeometry(data,materials,indices);g.computeVertexNormals()
  g.attributes.position.setUsage(T.DynamicDrawUsage)
  this.uv=new Float32Array(data.length/3*2)
  for(let i=0;i<data.length/3;i++){this.uv[2*i]=Math.floor(i/rows)/(cols-1);this.uv[2*i+1]=1-i%rows/(rows-1)}
  g.setAttribute('clothUV',new T.BufferAttribute(this.uv,2))
  this.sail=new T.Mesh(g,this.shader);this.sail.frustumCulled=false;this.group.add(this.sail)
 }
 nearCloth(p,r){
  return !!this.fabric&&point(9*rows+7).distanceTo(p)<r+.9
 }
 snapshot(){
  return this.fabric?{positions:this.fabric.particlePositions(),speeds:this.fabric.particleVelocities()}:null
 }
 revert(s){
  if(!this.fabric||!s)return
  this.letGo()
  for(let i=0;i<cols*rows;i++){
   this.fabric.setParticlePosition(i,new V().fromArray(s.positions,i*3))
   this.fabric.setParticleVelocity(i,new V().fromArray(s.speeds,i*3))
  }
  this.fabric.wakeUp();this.after()
 }
 grip(p){
  if(!this.fabric)return
  this.items.remember({fabric:this.snapshot()})
  let min=Infinity,idx=0
  const coords=this.fabric.particlePositions()
  for(let i=0;i<rows*cols;i++){
   if(!(i%rows))continue
   const dist=new V().fromArray(coords,i*3).distanceToSquared(p)
   if(dist<min){min=dist;idx=i}
  }
  this.pin=idx;this.dest=p.clone()
  this.fabric.setParticlePinned(idx,true)
  this.fabric.wakeUp()
 }
 letGo(){
  if(this.pin==null)return
  this.fabric.setParticlePinned(this.pin,false)
  this.fabric.wakeUp();this.pin=null;this.dest=null
 }
 gust(p){
  if(this.fabric)this.fabric.applyImpulseAtPoint(new V(.001,.014,-.059),point(9*rows+7),1.44,true)
 }
 pull(p){
  if(!this.fabric)return
  const i=9*rows+10,v=asV(this.fabric.particlePosition(i))
  const move=p.clone().sub(v).clampLength(0,1).multiplyScalar(.0065)
  this.fabric.applyImpulseAtPoint(move,v,1.04,true)
 }
 before(){
  if(!this.active){
   if(this.sim.frames%21===0)this.visit()
   return
  }
  const away=this.sim.pos.distanceToSquared(origin)>64**2
  if(away!==this.suspended){
   this.fabric.setEnabled(!away);this.suspended=away
   if(!away)this.fabric.wakeUp()
  }
  if(away)return
  if(this.pin!=null){
   const pt=asV(this.fabric.particlePosition(this.pin))
   const knot=point(this.pin-this.pin%rows)
   const span=Math.min(1.17,(this.pin%rows)*drop/(rows-1)*1.04)
   const q=this.dest.clone().sub(point(this.pin)).clampLength(0,span).add(point(this.pin))
   q.sub(knot).clampLength(0,(this.pin%rows)*drop/(rows-1)*1.06).add(knot)
   const d=q.sub(pt).clampLength(0,.061)
   this.fabric.setParticleKinematicTarget(this.pin,pt.add(d))
  }else if(this.sim.frames%6===0){
   const t=this.sim.frames*STEP
   const i=rows*9+10
   this.fabric.applyParticleImpulse(i,new V(.00011*Math.cos(3*t),0,.0017*Math.sin(t*3.31)+.0008),true)
  }
 }
 after(){
  if(!this.active||this.suspended)return
  const {m,o,anchor}=this.spring
  const d=o.visual.position.clone().add(new V(0,.272,0)).sub(anchor)
  m.scale.y=Math.max(.052,d.length());m.quaternion.setFromUnitVectors(new V(0,-1,0),d.normalize())
  const g=this.sail.geometry
  const data=this.fabric.meshVertices(0)
  g.attributes.position.array.set(data)
  g.attributes.position.needsUpdate=true;g.computeVertexNormals()
 }
 destroy(){
  if(!this.active)return
  this.letGo()
  this.sim.lookups.delete(this.fabricCollider.handle)
  this.world.removeSoftBody(this.fabric)
  this.fabric=null;this.fabricCollider=null
  this.world.removeRigidBody(this.anchor)
  for(const col of this.stand){
   this.sim.lookups.delete(col.handle);this.world.removeCollider(col,false)
  }
  for(const rec of this.orbs){
   rec.visual.children[1]?.geometry.dispose();this.items.remove(rec)
  }
  for(const m of this.group.children)m.geometry.dispose()
  this.group.clear();this.stand=[];this.orbs=[];this.joints=[];this.active=false;this.suspended=false
 }
}
