// Export only the additions. Preserve the buildings, instance libraries, materials,
// cameras and art direction in each original day/night Blender file.
import * as T from 'three'
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {loadCampus} from '../packet.mjs'
import {region} from '../landscape.mjs'
import {stops} from '../locations.mjs'

const dir=path.resolve(process.argv[2]||'dist/studio')
fs.mkdirSync(dir,{recursive:true})
const unpack=name=>{
 const b=gunzipSync(fs.readFileSync(path.join('cache',name)))
 return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
}
const data=unpack('campus.packet.gz')
const base=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,new DataView(data).getUint32(0,true))))
const glass=new T.MeshBasicMaterial(),main=new T.MeshBasicMaterial()
const campus=loadCampus(data,{displayGlass:glass,main})
const world=campus.metadata
const chunks=[],geometry=[],pieces=[],batches=[]
let offset=0
function save(a){
 const start=offset
 const raw=Buffer.from(a.buffer,a.byteOffset,a.byteLength)
 chunks.push(raw);offset+=raw.length
 return start
}
function model(g){
 if(!g)return null
 const {position:p,normal:n,matId:m}=g.attributes
 const ix=g.index.array
 const slots=new Uint32Array(ix.length/3)
 for(let i=0;i<ix.length;i+=3){
  const a=m.array[ix[i]]
  assert(a===m.array[ix[i+1]]&&a===m.array[ix[i+2]]&&world.materials[a])
  slots[i/3]=a
 }
 const r={n:p.count,t:slots.length,p:save(p.array),i:save(Uint32Array.from(ix)),m:save(slots)}
 if(n)r.norm=save(n.array)
 geometry.push(r)
 return geometry.length-1
}
for(const c of campus.cells.slice(base.cells.length)){
 pieces.push({name:c.mesh.name,key:model(c.geo),glass:c.mesh.material===glass})
}
// Each table is an instance of its original 0.5 template. Each set of
// desktop items has its own origin in the local frame of its parent.
const desks=new Set(['阅览桌','学生桌椅','电脑工位'])
for(const batch of campus.batches){
 if(!desks.has(batch.name)&&!['球架','单车'].includes(batch.name))continue
 const name=batch.name
 const row={name,poses:[],trays:[]}
 if(!desks.has(name))row.model=model(batch.forms[0])
 for(let i=0;i<batch.count;i++){
  row.poses.push([...batch.poses.subarray(7*i,7*i+7)])
  if(desks.has(name))row.trays.push(model(batch.deskContents.part(i)?.geometry))
 }
 batches.push(row)
}
const counts=Object.fromEntries([...desks,'球架','单车'].map(n=>[n,batches.filter(b=>b.name===n).reduce((t,b)=>t+b.poses.length,0)]))
assert.deepEqual(Object.values(counts),[96,132,60,18,19])
const ridges=model(region(campus,main,0,unpack('outer.gz')).geometry)
function facade(k,i){
 const pts=world.map.bld[k],[x,y]=pts[i],[a,b]=pts[i+1]
 return [(x+a)/2,(y+b)/2,Math.atan2(y-b,x-a)]
}
const front={A1:facade('A1',3),A5:facade('A5',0)}
const mark=[]
const xy=([x,h,z])=>[x,-z,h]
function view(name,pt,aim,lens){
 mark.push({name,pt,aim,lens})
}
function point(site,u,d,h){
 const [x,y,a]=front[site]
 return [x+u*Math.cos(a)+d*Math.sin(a),y+u*Math.sin(a)-d*Math.cos(a),h]
}
function windowView(name,site,start,end,lens){
 view(name,point(site,...start),point(site,...end),lens)
}
windowView('便利店 · 橱窗','A1',[-1,7,1.94],[-.396,0,2.086],21)
windowView('A1 门厅细部','A1',[9.82,7.853,1.873],[11.534,.16,2.876],20.55)
windowView('A5 饮品店 · 单车','A5',[15.13,9.32,1.743],[12.26,.58,2.253],22.8)
windowView('A5 理发店 · 外摆','A5',[.68,8.18,1.96],[-2.82,.52,2.364],23.1)
windowView('A5 · 店内吧台','A5',[9.273,.473,2.134],[13.361,-2.117,1.89],19.8)
windowView('A5 · 理发店内景','A5',[-.183,.471,1.979],[-3.938,-2.387,1.839],19.43)
const places=stops(world)
for(const [id,lens] of [[16,17.9],[2,18.3],[4,22.8],[11,20.8],[12,20.3]]){
 const {name,p,yaw,pitch}=places[id],pt=xy(p)
 const aim=[pt[0]-Math.sin(yaw)*Math.cos(pitch),pt[1]+Math.cos(yaw)*Math.cos(pitch),pt[2]+Math.sin(pitch)]
 view(name,pt,aim,lens)
}
const rim=batches.find(r=>r.name==='球架').poses[0],center=xy(rim)
view('篮球场 · 绳网与篮筐',[center[0]+3.812,center[1]+6.25,center[2]+2.609],[center[0]-.4,center[1]+2.63,center[2]+2.836],39)
view('站校山水 · 一期鸟瞰',[214,-695,621],[1,42,3],28)
view('远山 · 沿水库回望',[-797,106,362],[18,-12,5],28)
const lights=world.lights.slice(base.lights.length)
const info={pieces,batches,ridges,geometry,counts,front,mark,lights,materials:world.materials}
fs.writeFileSync(path.join(dir,'additions.bin'),Buffer.concat(chunks))
fs.writeFileSync(path.join(dir,'additions.json'),JSON.stringify(info))
console.log('Campus additions',counts,'lights',lights.length,'glazing',pieces.filter(c=>c.glass).length)
console.log('PASS',pieces.length,'sets',geometry.length,'meshes',mark.length,'views',offset,'bytes')
