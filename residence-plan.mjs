// Inward is local -Z. Only the first four portals follow signs on the old facade.
// The other entrances and upper levels are illustrative, not survey coordinates.
import {Matrix4,Vector3} from 'three'
export const hallZ=-4.8, floorY=n=>n===1?.78:4.536+3.399*(n-2)
const edges={A5:[0,-.308],A1:[3,.31],A2:[1,-9.31],A3:[0,1.463],A4:[0],A6:[5],A7:[0],A8:[0],
 B1:[0],B2:[0],B3:[6],B4:[3],B5:[3],B6:[1],C1:[3],C2:[2],C3:[1],C4:[7],C5:[0],C6:[1]}
export function residences(meta){
 return Object.entries(edges).map(([id,[i,offset=0]],index)=>{
  const poly=meta.map.bld[id], [a,b]=poly[i], [c,d]=poly[(i+1)%poly.length]
  const yaw=Math.atan2(b-d,a-c),u=id==='A1'||id==='A5'?offset*Math.hypot(b-d,a-c):offset
  const x=(a+c)*.5+u*Math.cos(yaw),z=-(b+d)*.5-u*Math.sin(yaw)
  const mat=new Matrix4().makeRotationY(yaw).setPosition(x,0,z),inv=mat.clone().invert()
  // The A5 sample room faces the inner courtyard in dorm05.py, on edge 5.
  let courtyard
  if(id==='A5'){
   const [[px,py],[qx,qy]]=poly.slice(5,7),angle=Math.atan2(qy-py,qx-px)
   courtyard={angle,mat:new Matrix4().makeRotationY(angle).setPosition(px,0,-py)}
  }
  return {id,index,mat,inv,yaw,courtyard,count:id==='A8'?19:12,point:(x,y,z)=>new Vector3(x,y,z).applyMatrix4(mat)}
 })
}
export function levelRooms(b,n){
 const row=Math.ceil(b.count/2)
 return Array.from({length:b.count},(_,i)=>{
  const side=i<row?1:-1,mirror=i%2?-1:1
  return {number:n*100+i+1,beds:i===1?2:i===2?1:4,mirror,side,
   x:side*1.44,z:hallZ+4.8+3.84*(.5+i%row),yaw:-side*Math.PI/2,
   seed:b.id==='A5'&&n===4&&!i?0:1+b.index*1000+n*100+i}
 })
}