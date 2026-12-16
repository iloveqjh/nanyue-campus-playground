// Mesh primitives in bind space for all campus companions.
import * as T from 'three'
const V=T.Vector3,PI=Math.PI,TAU=2*PI
const up=new V(0,1,0),right=new V(1,0,0),pigment=hex=>new T.Color(hex)
export function armature(){
 const nodes={},bones=[],idx={},bind={}
 function bone(name,parent,x,y,z){
  const b=new T.Bone(),p=new V(x,y,z)
  idx[name]=bones.length;bones.push(b);nodes[name]=b;bind[name]=p
  b.name=name
  b.position.copy(p)
  if(parent){b.position.sub(bind[parent]);nodes[parent].add(b)}
 }
 return {nodes,bones,idx,bind,bone}
}
export function skinBuilder(rig=armature()){
 const {nodes,bones,idx,bind,bone}=rig
 const p=[],rgb=[],shine=[],joints=[],weights=[],indices=[],open=[],wide=[]
 const colorCache=new Map()
 function col(x){
  if(x.isColor)return x
  if(!colorCache.has(x))colorCache.set(x,pigment(x))
  return colorCache.get(x)
 }
 function pt(pos,color,joint,mouth=null,gloss=.1,breath=null){
  p.push(...pos)
  const c=col(color)
  rgb.push(c.r,c.g,c.b);shine.push(gloss)
  if(typeof joint==='string'){joints.push(idx[joint],0,0,0);weights.push(1,0,0,0)}
  else{
   const [a,b,w]=joint
   joints.push(idx[a],idx[b],0,0);weights.push(1-w,w,0,0)
  }
  if(mouth)open.push(mouth[0]-pos[0],mouth[1]-pos[1],mouth[2]-pos[2])
  else open.push(0,0,0)
  if(breath)wide.push(...breath)
  else wide.push(0,0,0)
 }
 function grid(count,rows,sample,closed=true,flip=false,skip=null){
  const off=p.length/3,N=closed?count:count+1
  for(let j=0;j<=rows;j++)for(let i=0;i<N;i++){
   sample(i/count,j/rows,i,j)
   if(i===count||j===rows||skip?.(i,j))continue
   const a=off+j*N+i,b=off+j*N+(i+1)%N
   if(flip)indices.push(a,a+N,b,b,a+N,b+N)
   else indices.push(a,b,a+N,b,b+N,a+N)
  }
 }
 function oval(center,r,color,bone,rot=null,gloss=.1,n=20,morph=null){
  const q=rot&&new T.Quaternion().setFromEuler(new T.Euler(...rot))
  const c=new V(...center)
  grid(n,Math.max(7,Math.round(n*.57)),(u,v)=>{
   const a=TAU*u,b=(v-.5)*PI
   const pos=new V(r[0]*Math.cos(b)*Math.sin(a),r[1]*Math.sin(b),r[2]*Math.cos(a)*Math.cos(b))
   if(q)pos.applyQuaternion(q)
   pos.add(c)
   pt(pos.toArray(),typeof color==='function'?color(u,v):color,bone,morph?morph(pos):null,gloss)
  })
 }
 // Smooth tube along a 3D centreline with independent major and minor widths.
 function tube(knots,color,joint,rings=18,sides=14,gloss=.1,axis=right){
  const curve=new T.CatmullRomCurve3(knots.map(a=>new V(...a.slice(0,3))),false,'catmullrom',.467)
  const radii=new T.CatmullRomCurve3(knots.map(a=>new V(a[3],a[4]??a[3],0)),false,'catmullrom',.449)
  const rows=[]
  for(let j=0;j<=rings;j++){
   const t=j/rings,dir=curve.getTangent(t)
   let x=j?rows[j-1].x.clone():axis.clone()
   if(Math.abs(x.dot(dir))>.94)x=(Math.abs(dir.y)<.94?up:right).clone()
   x.addScaledVector(dir,-x.dot(dir)).normalize()
   rows.push({c:curve.getPoint(t),r:radii.getPoint(t),x,z:x.clone().cross(dir).normalize()})
  }
  grid(sides,rings,(u,v,i,j)=>{
   const {c,r,x,z}=rows[j],a=TAU*u
   const point=c.clone().addScaledVector(x,Math.max(.0001,r.x)*Math.sin(a)).addScaledVector(z,Math.max(.0001,r.y)*Math.cos(a))
   pt(point.toArray(),typeof color==='function'?color(v,point):color,typeof joint==='function'?joint(v,point):joint,null,gloss)
  })
 }

 function finish(settle=new Float32Array(p.length),additional=[]){
  if(settle.length!==p.length)throw Error('Mismatched shape size')
  // Discard samples inside the four limb openings before upload.
  const remap=new Uint32Array(p.length/3)
  for(const v of indices)remap[v]=1
  let used=0
  for(let i=0;i<remap.length;i++)if(remap[i])remap[i]=++used
  const pack=(v,w)=>{
   if(used===remap.length)return v
   const src=ArrayBuffer.isView(v)?v:new Float32Array(v),out=new src.constructor(used*w)
   for(let i=0;i<remap.length;i++)if(remap[i]){
    const ix=(remap[i]-1)*w
    for(let j=0;j<w;j++)out[ix+j]=src[i*w+j]
   }
   return out
  }
  if(used!==remap.length)for(let k=0;k<indices.length;k++)indices[k]=remap[indices[k]]-1
  const geo=new T.BufferGeometry()
  const attribute=(key,data,n)=>geo.setAttribute(key,new T.Float32BufferAttribute(pack(data,n),n))
  attribute('position',p,3);attribute('color',rgb,3);attribute('glaze',shine,1)
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(pack(joints,4),4));attribute('skinWeight',weights,4)
  function smoothNormals(g){
   g.computeVertexNormals()
   const a=g.attributes.normal
   // The two lips meet at each corner, collapsing the last triangle to a point.
   for(let i=0;i<a.count;i++)if(!a.getX(i)&&!a.getY(i)&&!a.getZ(i))a.setXYZ(i,0,0,1)
  }
  geo.setIndex(indices);smoothNormals(geo);geo.computeBoundingBox()
  geo.boundingSphere=new T.Sphere(new V(0,.7,0),1.62)
  const offsets=[new Float32Array(open),new Float32Array(wide),settle,...additional.map(x=>x.offset)].map(x=>pack(x,3))
  geo.morphTargetsRelative=true
  geo.morphAttributes.position=[];geo.morphAttributes.normal=[]
  const base=geo.attributes.position.array,normal=geo.attributes.normal.array
  for(const [i,m] of offsets.entries()){
   const a=new T.BufferAttribute(m,3);a.name=['Laugh','Breath','Settle',...additional.map(x=>x.name)][i]
   const shape=new T.BufferGeometry().setIndex(geo.index)
   shape.setAttribute('position',new T.Float32BufferAttribute(base.map((v,k)=>v+m[k]),3))
   smoothNormals(shape)
   const diff=shape.attributes.normal.array.map((v,k)=>v-normal[k])
   geo.morphAttributes.position.push(a)
   geo.morphAttributes.normal.push(new T.BufferAttribute(diff,3))
  }
  return {geo,bones,nodes,bind}
 }
 return {nodes,bones,idx,bind,bone,pt,grid,oval,tube,p,rgb,shine,indices,joints,weights,open,wide,finish}
}
