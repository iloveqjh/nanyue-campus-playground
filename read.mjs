import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {loadCampus} from './packet.mjs'
export function read(){
 const file='cache/campus.packet'
 const packet=fs.existsSync(file)?fs.readFileSync(file):gunzipSync(fs.readFileSync(file+'.gz'))
 const t=performance.now()
 const world=loadCampus(packet.buffer.slice(packet.byteOffset,packet.byteOffset+packet.byteLength))
 console.log('load ms',Math.round(performance.now()-t),world.cells.length)
 return world
}
if(process.argv[1]?.endsWith('read.mjs')){
 const campus=read()
 let a=0,b=0
 for(const cell of campus.cells){
  const g=cell.geo,p=g.attributes.position.array,index=g.index.array
  if(!g.boundingBox.min.toArray().every((x,i)=>Math.abs(x-campus.metadata.cells[cell.id].bb[i])<.001))throw Error('bbox')
  if(index.some(i=>i>=p.length/3))throw Error('indices')
  if(g.attributes.matId.array.some(i=>i>=campus.metadata.materials.length))throw Error('materials')
  a+=index.length/3;b+=p.length/3
 }
 const seen=new Set()
 console.log(a,b)
 for(const batch of campus.batches){
  if(seen.has(batch.name))continue;seen.add(batch.name)
  const box=batch.forms.at(-1).boundingBox
  console.log(batch.name,[...box.min,...box.max].map(x=>Math.round(x*100)*.01).map(x=>x.toFixed(2)).join(' '),Array.from(batch.poses.slice(4,7),v=>v.toFixed(1)).join('/'))
 }
}
