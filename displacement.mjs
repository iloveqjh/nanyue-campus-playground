// Moments of the part of a rigid body that lies below a horizontal waterline.
// Box and sphere are the actual collision shapes for the ball, boards, blocks
// and crates. Decorative meshes and shards use their oriented bounds.
import {Vector3 as V} from 'three'
const empty={fraction:0,offset:null},full={fraction:1,offset:null}
const fact=[1,1,2,6]
export function displaced(r,q,level,ball=false){
 if(ball){
  const k=(level+r.y)/(2*r.y)
  if(k<=0)return empty
  if(k>=1)return full
  // Spherical cap, integrating circular slices along the local vertical.
  return {fraction:k*k*(3-2*k),offset:new V(0,-3*r.y*(1-k)**2/(3-2*k),0)}
 }
 const up=[2*(q.x*q.y+q.z*q.w),1-2*(q.x*q.x+q.z*q.z),2*(q.y*q.z-q.x*q.w)]
 const size=[r.x,r.y,r.z]
 const axes=[],span=[],moment=[0,0,0]
 let total=1,sum=0
 for(let j=0;j<3;j++){
  const s=2*size[j]*Math.abs(up[j])
  // Axes parallel to the surface have no influence on immersion.
  if(s<.00001)continue
  axes.push(j);span.push(s);sum+=s;total*=s
 }
 const h=sum*.5
 if(level<=-h)return empty
 if(level>=h)return full
 const n=span.length
 const deep=level>0,t=h-Math.abs(level)
 let volume=0
 // Integrate the truncated lower corner: a simplex minus the pieces beyond
 // each pair of parallel faces. Reflect to compute the smaller half only.
 for(let mask=0;mask<(1<<n);mask++){
  let d=t,sign=1
  for(let j=0;j<n;j++)if(mask&(1<<j)){d-=span[j];sign=-sign}
  if(d<=0)continue
  const piece=sign*d**n/fact[n]
  volume+=piece
  for(let j=0;j<n;j++)moment[j]+=piece*(d/(n+1)+(mask&(1<<j)?span[j]:0))
 }
 const wet=Math.min(.5,volume/total)
 if(wet<1e-7)return deep?full:empty
 const offset=new V()
 for(let j=0;j<n;j++){
  const axis=axes[j],z=moment[j]/(volume*span[j])
  offset.setComponent(axis,Math.sign(up[axis])*size[axis]*(2*z-1))
 }
 offset.applyQuaternion(q)
 if(deep)offset.multiplyScalar(wet/(1-wet))
 return {fraction:deep?1-wet:wet,offset}
}
