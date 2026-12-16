// A small irradiance volume sampled by the ground, facade and moving characters.
// Offline only. Rays sample solid angle, including overhangs and courtyard trees.
// No direct light, time-of-day or physics edits are baked into these values.
import fs from 'node:fs'
import os from 'node:os'
import {gzipSync} from 'node:zlib'
import {Worker,workerData,parentPort} from 'node:worker_threads'
import * as T from 'three'
import {MeshBVH} from 'three-mesh-bvh'
import {read} from '../read.mjs'
const W=384,H=384,D=26,step=2,dy=1.625,lower=-6,upper=lower+D*dy
const extent=new T.Box3(new T.Vector3(-420,-8,-420),new T.Vector3(420,upper+32,420))
const shared=(C,n)=>new C(new SharedArrayBuffer(n*C.BYTES_PER_ELEMENT))
const geometry=(points,indices)=>new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(points,3)).setIndex(new T.BufferAttribute(indices,1))
function scene(){
 const campus=read()
 const pieces=[]
 let verts=0,indices=0
 const add=(shape,mat=null)=>{
  pieces.push([shape,mat]);verts+=shape.attributes.position.count;indices+=shape.index.count
 }
 for(const c of campus.cells)if(c.type<2&&extent.intersectsBox(c.box))add(c.geo)
 for(const b of campus.batches){
  if(!['庭树','花篱','细叶','广场棕榈','拱棚单元','山树'].includes(b.name))continue
  for(let i=0;i<b.hidden.length;i++){
   const p=new T.Vector3().fromArray(b.points,i*3)
   if(extent.containsPoint(p))add(b.forms.at(-1),new T.Matrix4().fromArray(b.mats,16*i))
  }
 }
 const ix=shared(Uint32Array,indices),pos=shared(Float32Array,verts*3)
 let start=0,k=0
 const v=new T.Vector3()
 for(const [g,m] of pieces){
  const p=g.attributes.position.array
  if(!m)pos.set(p,start*3)
  else for(let i=0;i<p.length;i+=3)v.fromArray(p,i).applyMatrix4(m).toArray(pos,start*3+i)
  for(const j of g.index.array)ix[k++]=start+j
  start+=p.length/3
 }
 console.log('occluders',verts,indices/3)
 const tree=new MeshBVH(geometry(pos,ix),{useSharedArrayBuffer:true,maxLeafSize:7})
 return {pos,ix,data:MeshBVH.serialize(tree,{cloneBuffers:false})}
}
if(parentPort){
 const {pos,ix,data,volume,job}=workerData
 const tree=MeshBVH.deserialize(data,geometry(pos,ix),{setIndex:false})
 const ray=new T.Ray()
 const count=40
 const dirs=Array.from({length:count},(_,j)=>{
  const r=(j+.5)/count,y=Math.pow(r,.749),a=j*2.39996323
  const d=Math.sqrt(1-y*y)
  return new T.Vector3(d*Math.sin(a),y,d*Math.cos(a))
 })
 for(;;){
  const r=Atomics.add(job,0,1)
  if(r>=H*D)break
  const y=Math.floor(r/H),z=r%H
  for(let x=0;x<W;x++){
   ray.origin.set((x+.5-W/2)*step,lower+(y+.5)*dy,(z+.5-H/2)*step)
   let occ=0
   for(const dir of dirs){
    ray.direction.copy(dir)
    const hit=tree.raycastFirst(ray,T.DoubleSide,.032,31)
    if(hit)occ+=Math.exp(-hit.distance*.061)*(1-Math.max(0,hit.distance-24)/7)
   }
   volume[r*W+x]=Math.round(63*(1-occ/count))
  }
 }
}else{
 const start=Date.now()
 const volume=shared(Uint8Array,W*H*D),job=shared(Int32Array,1)
 const args={...scene(),volume,job}
 const threads=Math.max(1,Math.min(8,Math.floor(os.availableParallelism()*.56)))
 const timer=setInterval(()=>console.log('rows',job[0],'of',H*D,(Date.now()-start)/1000,'seconds'),15000)
 try{
  await Promise.all(Array.from({length:threads},()=>new Promise((ok,bad)=>{
   const worker=new Worker(new URL(import.meta.url),{workerData:args})
   worker.on('error',bad);worker.on('exit',c=>c?bad(Error('worker '+c)):ok())
  })))
 }finally{clearInterval(timer)}
 const out=Buffer.alloc(volume.length+12)
 out.writeUInt16LE(W);out.writeUInt16LE(H,2);out.writeUInt16LE(D,4)
 out.writeInt16LE(1000*lower,6);out.writeUInt16LE(1000*step,8);out.writeUInt16LE(1000*dy,10)
 for(let i=0;i<volume.length;i++)out[12+i]=Math.round(volume[i]*255/63)
 const zip=gzipSync(out,{level:8});fs.writeFileSync('cache/sky-light.gz',zip)
 console.log('irradiance',volume.length,'samples',zip.length,'bytes',(Date.now()-start)/1000,'seconds')
}
