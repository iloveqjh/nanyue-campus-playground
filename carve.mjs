import * as T from 'three'
import {buildGeometry,distances} from './packet.mjs'

const V=T.Vector3
// A chipped convex cutout. All faces use the same planes, including those across tile seams.
function cutter(p,r,seed){
 const planes=[]
 function add(x,y,z,d){
  const s=1/Math.hypot(x,y,z)
  planes.push([x*s,y*s,z*s,(x*p.x+y*p.y+z*p.z)*s+d*r])
 }
 for(const a of [-1,1]){
  add(a,0,0,.98);add(0,a,0,1);add(0,0,a,.98)
  for(const b of [-1,1]){
   const t=.913+.049*Math.sin(seed+3*a+b)
   add(a,b,0,t);add(0,a,b,t+.035);add(a,0,b,t-.025)
   for(const d of [-1,1])add(a,b,d,.86+.047*Math.cos(seed+a*5+b*3+d*2))
  }
 }
 return planes
}
const signed=(p,l)=>p[0]*l[0]+p[1]*l[1]+p[2]*l[2]-l[3]
function cutPoly(pol,planes){
 const outside=[]
 let remaining=pol
 for(const pl of planes){
  const ds=remaining.map(q=>signed(q,pl))
  if(ds.every(d=>d>=-1e-6))return null
  if(ds.every(d=>d<=1e-6))continue
  const pos=[],neg=[]
  for(let i=0;i<remaining.length;i++){
   const j=(i+1)%remaining.length,a=remaining[i],b=remaining[j]
   if(ds[i]>=0)pos.push(a)
   if(ds[i]<=0)neg.push(a)
   if(ds[i]*ds[j]<0){
    const t=ds[i]/(ds[i]-ds[j])
    const q=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])]
    pos.push(q);neg.push(q)
   }
  }
  if(pos.length>2)outside.push(pos)
  if(neg.length<3)return null
  remaining=neg
 }
 return {outside,chip:remaining}
}
export function modify(cell,planes,point,r,dir,samples,rim,bandPlane=null){
 const geo=cell.geo,P=geo.attributes.position.array,M=geo.attributes.matId.array,I=geo.index.array
 const runs=[],coords=[],mats=[],idx=[],count=P.length/3
 const l=point.x-r,h=point.x+r,b=point.y-r,t=point.y+r,f=point.z-r,k=point.z+r
 const pos=j=>[P[j],P[j+1],P[j+2]]
 const v0=new V(),v1=new V(),v2=new V()
 let start=0,altered=false
 function append(poly,mat){
  const off=count+coords.length/3
  for(const p of poly){coords.push(...p);mats.push(mat)}
  for(let i=2;i<poly.length;i++)idx.push(off,off+i-1,off+i)
 }
 for(let band=0;band<8;band++){
  const end=start+cell.runs[band],last=idx.length
  for(let u=start;u<end;u+=3){
   const u0=I[u],u1=I[u+1],u2=I[u+2],a=u0*3,c=u1*3,d=u2*3
   if(Math.max(P[a],P[c],P[d])<l||Math.min(P[a],P[c],P[d])>h||
      Math.max(P[a+1],P[c+1],P[d+1])<b||Math.min(P[a+1],P[c+1],P[d+1])>t||
      Math.max(P[a+2],P[c+2],P[d+2])<f||Math.min(P[a+2],P[c+2],P[d+2])>k){
    idx.push(u0,u1,u2);continue
   }
   if(bandPlane){
    const [nx,ny,nz,q,w]=bandPlane
    const da=P[a]*nx+P[a+1]*ny+P[a+2]*nz-q,dc=P[c]*nx+P[c+1]*ny+P[c+2]*nz-q,dd=P[d]*nx+P[d+1]*ny+P[d+2]*nz-q
    if(Math.min(da,dc,dd)>w||Math.max(da,dc,dd)<-w){idx.push(u0,u1,u2);continue}
   }
   const vertex=[pos(a),pos(c),pos(d)],clip=cutPoly(vertex,planes)
   if(!clip){idx.push(u0,u1,u2);continue}
   altered=true
   const material=M[u0]
   for(const poly of clip.outside)append(poly,material)
   const mid=new V()
   for(const x of clip.chip)mid.add(v0.fromArray(x))
   mid.multiplyScalar(1/clip.chip.length)
   const [v,w,z]=vertex
   v0.fromArray(v);v1.fromArray(w).sub(v0);v2.fromArray(z).sub(v0)
   const norm=v1.cross(v2)
   const area=norm.length()*.5
   norm.normalize()
   samples.push({mid,material,norm:norm.clone(),area})
   // A short return gives single-sided facade sheets a visible cut edge.
   if(area>.024&&norm.dot(dir)<-.27){
    const inset=p=>[p[0]-norm.x*.089,p[1]-norm.y*.089,p[2]-norm.z*.089]
    for(let j=0;j<clip.chip.length;j++){
     const a=clip.chip[j],c=clip.chip[(j+1)%clip.chip.length]
     if(planes.some(pl=>Math.abs(signed(a,pl))<.00003&&Math.abs(signed(c,pl))<.00003))append([a,c,inset(c),inset(a)],rim)
    }
   }
  }
  runs.push(idx.length-last);start=end
 }
 if(!altered)return null
 const next=new Float32Array(P.length+coords.length);next.set(P);next.set(coords,P.length)
 const meta=new Uint16Array(M.length+mats.length);meta.set(M);meta.set(mats,M.length)
 const updated=buildGeometry(next,meta,new Uint32Array(idx))
 return {cell,before:{geo,runs:cell.runs},after:{geo:updated,runs}}
}
export class Edits{
 constructor(physics,rim){
  this.physics=physics;this.rim=rim;this.base=new Map();this.changed=0
 }
 apply({cell},data){
  if(!this.base.has(cell))this.base.set(cell,{geo:cell.geo,runs:cell.runs})
  const old=cell.geo
  cell.geo=data.geo;cell.mesh.geometry=data.geo;cell.box=data.geo.boundingBox
  cell.runs=data.runs;cell.dist=distances(data.runs)
  this.physics.rebuild(cell)
  old.dispose();this.changed++
 }
 cut(p,r,dir){
  const planes=cutter(p,r,p.x*2+p.z*3.37)
  const samples=[],changes=[]
  for(const c of this.physics.campus.cells){
   if(c.type!==1||c.box.distanceToPoint(p)>r*1.12)continue
   const v=modify(c,planes,p,r,dir,samples,this.rim)
   if(v)changes.push(v)
  }
  for(const v of changes)this.apply(v,v.after)
  return {changes,samples}
 }
 // Magic cuts are oriented, bounded gaps in the display mesh. They never touch
 // terrain, trees or background terrain and participate in the edit history.
 slice(point,dir){
  const depth=new V(dir.x,0,dir.z).normalize()
  if(depth.lengthSq()<.5)depth.set(0,0,-1)
  const n=new V(-depth.z,-.24,depth.x).normalize()
  const axis=n.clone().cross(depth).normalize()
  const center=point.clone().addScaledVector(depth,8)
  const planes=[],w=1.78
  for(const [v,r] of [[n,w],[depth,17],[axis,28]])for(const side of [-1,1]){
   const a=v.clone().multiplyScalar(side)
   planes.push([a.x,a.y,a.z,a.dot(center)+r])
  }
  const strip=[n.x,n.y,n.z,n.dot(center),w]
  const changes=[],samples=[]
  for(const cell of this.physics.campus.cells){
   if(cell.type!==1||cell.box.distanceToPoint(center)>34)continue
   const v=modify(cell,planes,center,34,dir,samples,this.rim,strip)
   if(v)changes.push(v)
  }
  for(const v of changes)this.apply(v,v.after)
  return {samples,changes}
 }
 revert(changes){for(const v of changes)this.apply(v,v.before)}
 reset(){
  for(const [cell,data] of this.base)this.apply({cell},data)
  this.base.clear()
 }
}
