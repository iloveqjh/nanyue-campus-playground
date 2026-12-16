// Adapted from Westlake Campus Game shared/world.ts and client/landscape.ts
// Copyright (c) 2026 Westlake Campus Game contributors. MIT, see LICENSE-Westlake.txt
import * as T from 'three'
export function inside([x,z],poly){
  let hit=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [a,b]=poly[i], [c,d]=poly[j]
    if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a) hit=!hit
  }
  return hit
}
export function smooth(points,closed=false){
  const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)),closed,'centripetal')
  return curve.getPoints(Math.max(16,points.length*6)).map(v=>[v.x,v.z])
}
export function strip(points,width,y,base=0){
  const vertices=[],indices=[],lengths=[0]
  for(let i=1;i<points.length;i++) lengths.push(lengths[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
  const total=lengths.at(-1)
  for(let i=0;i<points.length;i++){
    const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)]
    const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1
    for(const s of [-1,1]) vertices.push(points[i][0]+s*dz/l*width/2,y(lengths[i]/total),points[i][1]-s*dx/l*width/2)
    if(i<points.length-1){const j=i*2;indices.push(j,j+2,j+1,j+1,j+2,j+3)}
  }
  // Give the pavement a vertical edge. Separate vertices keep the top faces flat.
  if(base!==null){
    function curb(a,b){
      const q=vertices.length/3
      const [x,h,z]=vertices.slice(a*3,a*3+3),[u,k,v]=vertices.slice(b*3,b*3+3)
      vertices.push(x,h,z,u,k,v,x,base,z,u,base,v)
      indices.push(q,q+1,q+2,q+2,q+1,q+3)
    }
    for(let i=0;i<points.length-1;i++){
      curb(2*i,2*i+2);curb(2*i+3,2*i+1)
    }
    const end=2*points.length-1
    curb(1,0);curb(end-1,end)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setIndex(indices);g.computeVertexNormals()
  return g
}
