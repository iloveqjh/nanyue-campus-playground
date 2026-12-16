// Bake short-range occlusion on the actual dressed meshes before skinning.
// Re-run after tools/avatars.py. The shipping page uses only the packed bytes.
import {Worker,workerData,parentPort} from 'node:worker_threads'
import fs from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import * as T from 'three'
import {MeshBVH} from 'three-mesh-bvh'
const name='cache/actors.pack.gz'
const raw=gunzipSync(fs.readFileSync(name))
const meta=JSON.parse(raw.subarray(4,4+raw.readUInt32LE(0)).toString('utf8'))
const off=raw.readUInt32LE(0)+4
const V=T.Vector3
function packed([a,n],C){return new C(raw.buffer,raw.byteOffset+off+a,n/C.BYTES_PER_ELEMENT)}
function bake(key){
 const {parts}=meta.actor[key]
 const p=[],indices=[]
 for(const a of parts){
  const offset=p.length/3
  for(const x of packed(a.p,Int16Array))p.push(x/8192)
  if(a.a||a.name==='eyes'||a.name.includes('glasses'))continue
  for(const i of packed(a.i,Uint16Array))indices.push(offset+i)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setIndex(indices)
 const tree=new MeshBVH(geo,{maxLeafSize:5})
 const acc=new Uint8Array(p.length/3)
 const n=new V(),pt=new V(),ray=new T.Ray()
 const dirs=Array.from({length:92},(_,i)=>{
  const y=1-2*(i+.5)/92,t=i*2.39996323,r=Math.sqrt(1-y*y)
  return new V(r*Math.cos(t),y,r*Math.sin(t))
 })
 let at=0
 for(const a of parts){
  const norm=packed(a.norm,Int8Array)
  for(let k=0;k<a.n;k++,at++){
   n.fromArray(norm,k*3).normalize()
   pt.fromArray(p,at*3)
   ray.origin.copy(pt).addScaledVector(n,.0025)
   let sum=0,total=0
   for(const d of dirs){
    const cos=d.dot(n)
    if(cos<=.035)continue
    ray.direction.copy(d)
    const h=tree.raycastFirst(ray,T.DoubleSide,.0011,.229)
    if(h)sum+=cos*Math.exp(-h.distance*12.3)
    total+=cos
   }
   const strength=a.name==='eyes'?.6:a.a?.53:1
   acc[at]=Math.round(255*(1-strength*Math.min(1,sum/Math.max(.001,total))))
  }
 }
 return acc
}
if(parentPort){
 for(const id of workerData)parentPort.postMessage([id,bake(id)])
}else{
 const keys=Object.keys(meta.actor)
 const answers={}
 await Promise.all(Array.from({length:5},(_,i)=>new Promise((resolve,reject)=>{
  const w=new Worker(new URL(import.meta.url),{workerData:keys.filter((_,k)=>k%5===i)})
  w.on('message',([id,v])=>{answers[id]=v;console.log(id,v.length,Math.round(v.reduce((a,b)=>a+b)/v.length))})
  w.on('error',reject);w.on('exit',code=>code?reject(Error('occlusion worker '+code)):resolve())
 })))
 const body=[raw.subarray(off,off+(meta.bakedAt??raw.length-off))]
 meta.bakedAt=body[0].length
 let offset=meta.bakedAt
 for(const key of keys){
  const v=answers[key]
  meta.actor[key].ao=[offset,v.length]
  body.push(v);offset+=v.length
 }
 const json=Buffer.from(JSON.stringify(meta))
 const h=Buffer.alloc(4+Math.ceil(json.length/4)*4,32)
 h.writeUInt32LE(h.length-4);json.copy(h,4)
 const data=gzipSync(Buffer.concat([h,...body]),{level:8})
 fs.writeFileSync(name,data)
 console.log('actor archive',data.length)
}
