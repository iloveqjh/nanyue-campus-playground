// The Blender study placed the rim 2.669 m out and 3.058 m above its stand.
// Preserve that placement. The metal and glass are solid, the net is cloth.
import * as T from 'three'
import {buildGeometry} from './packet.mjs'
import {STEP} from './physics.mjs'
const V=T.Vector3,Y=new V(0,1,0)
export const rimHeight=3.058,reach=2.669
export function basketballRig(g,palette){
 const p=g.attributes.position,m=g.attributes.matId,index=g.index.array
 const white=palette.findIndex(v=>v[0]==='05 · 场线白'),red=palette.findIndex(v=>v[0]==='05 · 朱砂')
 if(white<0||red<0)throw Error('未找到球架材质')
 const coords=Array.from(p.array),colors=Array.from(m.array),ix=[]
 for(let i=0;i<index.length;i+=3){
  const a=index[i],b=index[i+1],c=index[i+2],id=m.getX(a)
  const z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3
  if((id===white||id===red)&&z< -2.39)continue
  ix.push(a,b,c)
 }
 function add(shape,color){
  const offset=colors.length
  for(const n of shape.index.array)ix.push(n+offset)
  for(const c of shape.attributes.position.array)coords.push(c)
  for(let i=0;i<shape.attributes.position.count;i++)colors.push(color)
  shape.dispose()
 }
 const rim=new T.TorusGeometry(.238,.012,7,44).rotateX(Math.PI/2).translate(0,rimHeight,-reach)
 add(rim,red)
 const solid=ix.length,first=colors.length
 function point(i,j){
  const angle=(i+(j%2)*.5)*Math.PI/6
  const r=.233-.096*Math.min(1,j*.253)
  return new V(Math.cos(angle)*r,rimHeight-.011-.071*j,-reach+Math.sin(angle)*r)
 }
 // Diamond weave. The upper edge is pinned, the lower edge sways on a make.
 for(let j=0;j<6;j++)for(let i=0;i<12;i++)for(let k=0;k<2;k++){
  const a=point(i,j),b=point(i+(j%2?1:-1)*k,j+1),delta=b.clone().sub(a)
  const tube=new T.CylinderGeometry(.0039,.0039,delta.length()+.004,4,1,true)
  tube.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y,delta.normalize()))
  add(tube.translate(...a.lerp(b,.5).toArray()),white)
 }
 const geo=buildGeometry(new Float32Array(coords),new Uint16Array(colors),new Uint32Array(ix))
 const uv=new Float32Array(2*colors.length)
 for(let i=first;i<colors.length;i++){
  uv[2*i]=Math.max(0,(rimHeight-.011-coords[3*i+1])/.426)
  uv[2*i+1]=7
 }
 // Mesh has flat normals as in the original packet.
 geo.setAttribute('clothUV',new T.BufferAttribute(uv,2))
 geo.userData.hardSurface=solid
 return geo
}
export function baskets(campus){
 const batch=campus.batches.find(b=>b.name==='球架'),list=[]
 for(let i=0;i<batch.count;i++){
  const j=i*7,origin=new V().fromArray(batch.poses,j),angle=batch.poses[j+3]
  const normal=new V(0,0,-1).applyAxisAngle(Y,angle),side=normal.clone().cross(Y)
  const center=origin.clone().addScaledVector(Y,rimHeight).addScaledVector(normal,reach)
  list.push({batch,i,center,normal,side})
 }
 return list
}
export const drag=.08
// Solve for the launch speed in constant gravity with weak linear drag.
// Once released the live body is fully controlled by the scene solver.
export function arc(from,target){
 const flat=target.clone().sub(from).setY(0).length(),t=1.024+flat*.061
 const travel=(1-Math.exp(-drag*t))/drag
 const v=target.clone().sub(from)
 v.y+=9.81/drag*(t-travel)
 return v.divideScalar(travel)
}
// A sampled plane crossing also works when the ball travels more than a rim
// thickness per step. Requiring downward motion rejects a ball from below.
export function crossing(prev,next,rim){
 if(prev.y<=rim.y||next.y>rim.y)return Infinity
 const w=(prev.y-rim.y)/(prev.y-next.y)
 return Math.hypot(prev.x-rim.x+w*(next.x-prev.x),prev.z-rim.z+w*(next.z-prev.z))
}
export function toss(sim,ball,from,velocity){
 const R=sim.R,b=sim.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(from.x,from.y,from.z)
 .setLinvel(velocity.x,velocity.y,velocity.z).setLinearDamping(drag).setAngularDamping(.44).setCcdEnabled(true))
 b.setAngvel(velocity.clone().cross(Y).normalize().multiplyScalar(6.75),true)
 const col=sim.world.createCollider(R.ColliderDesc.ball(ball.half[0]).setMass(ball.mass).setFriction(ball.friction)
   .setRestitution(ball.bounce).setRestitutionCombineRule(R.CoefficientCombineRule.Max)
   .setCollisionGroups(0x00080001),b)
 return {body:b,col,prev:from.clone(),age:0,velocity:velocity.clone(),hit:false,scored:false}
}
export function track(shot,rim){
 const p=shot.body.translation(),m=shot.body.linvel()
 const d=crossing(shot.prev,p,rim)
 // An abrupt velocity change near the basket distinguishes bank shots
 // from clean swishes. Gravity and air drag alone are well below this.
 if(!shot.scored&&shot.velocity.distanceToSquared(m)>.29&&shot.prev.distanceToSquared(rim)<2.9)shot.hit=true
 shot.prev.copy(p);shot.velocity.copy(m);shot.age+=STEP
 if(!shot.scored&&d<.141){shot.scored=true;return d}
 return null
}