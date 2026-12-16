// A virtual damped handle. The local grab point follows the object through
// rotations. Attached apparatus and the ball use their central grip.
import {Vector3 as V,Quaternion as Q,MathUtils} from 'three'
import {STEP} from './physics.mjs'
const {clamp}=MathUtils
const vertical=new V(0,1,0)
export class Grip{
 constructor(item,point){
  const b=item.body,offset=new V()
  this.mass=b.mass()
  this.spring=clamp(16.1*(2.45/this.mass)**.182,11,19.4)
  if(point&&!item.rig&&item.type!=='ball'){
   offset.copy(point).sub(b.translation()).applyQuaternion(new Q().copy(b.rotation()).invert())
   offset.clamp(item.r.clone().negate(),item.r).multiplyScalar(.47)
  }
  this.anchor=offset
  this.point=new V()
  this.force=new V()
  this.velocity=new V()
  this.delta=new V()
  this.lag=0
 }
 pull(item,goal,sim){
  const b=item.body,p=b.translation()
  this.point.copy(this.anchor).applyQuaternion(b.rotation()).add(p)
  const delta=this.delta.copy(goal).sub(this.point)
  const d=delta.length()
  if(d>12)return false
  const near=!sim.fly&&item.type==='ball'&&goal.distanceToSquared(sim.pos)<.65
  const k=near?27.43:item.rig?14.5:this.spring
  const grip=this.velocity.copy(b.velocityAtPoint(this.point))
  const dv=this.force.copy(delta).multiplyScalar(k*k).addScaledVector(grip,-1.76*k)
  if(near)dv.addScaledVector(sim.vel,31)
  // A force limit introduces inertia for heavy props. Capping the target
  // velocity here leaves contact and joint corrections to the solver.
  const maxAccel=near?318:clamp(770/this.mass,68,186)
  const v=b.linvel()
  dv.clampLength(0,maxAccel).multiplyScalar(STEP).add(v).clampLength(0,near?13:16).sub(v)
  b.applyImpulseAtPoint(dv.multiplyScalar(this.mass),this.point,true)
  // If a fixed wall catches an item while its owner walks away, release it.
  // The pendulum and the spring are deliberately tethered.
  this.lag=d>2.6&&!item.rig&&grip.lengthSq()<.55?this.lag+STEP:0
  return this.lag<.63
 }
 release(item,v){
  const b=item.body
  if(item.rig){
   b.setLinvel(v.clone().clampLength(0,3.3),true)
   return
  }
  const spin=new V().copy(b.angvel())
  if(item.type==='ball'){
   // Backspin is relative to the actual direction of travel.
   spin.multiplyScalar(.29).addScaledVector(new V().crossVectors(v,vertical),.63)
  }else{
   const r=this.point.copy(this.anchor).applyQuaternion(b.rotation())
   const scale=.095/Math.max(.047,item.r.lengthSq())
   spin.addScaledVector(r.cross(v),scale)
  }
  b.setLinvel(v,true)
  b.setAngvel(spin.clampLength(0,item.type==='ball'?12.1:6.34),true)
 }
}