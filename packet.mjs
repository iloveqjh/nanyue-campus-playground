import * as T from 'three'
import {basketballRig} from './basket.mjs'
import {crown} from './botany.mjs'
import {addClassrooms} from './classroom05.mjs'
import {openHalls} from './residence-shell.mjs'
import {dressEntry} from './entry-sign.mjs'
import {dressBridge} from './zidu-bridge.mjs'
import {dressRooms} from './interiors.mjs'
import {dressArcade,cityBicycle} from './street.mjs'

const V=T.Vector3, UP=new V(0,1,0)
export const xyz=(x,y,h=0)=>new V(x,h,-y)
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))

// Decode delta planes directly into GPU-friendly buffers. Local files require no web server.
export async function unpack(encoded) {
 const binary=Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
 const stream=new Blob([binary]).stream().pipeThrough(new DecompressionStream('gzip'))
 return new Response(stream).arrayBuffer()
}
export function decode(buffer,offset,size,coords,units=2048){
 const bytes=new Uint8Array(buffer,offset,size*4), count=coords?size/3:size
 const values=coords?new Float32Array(size):new Uint32Array(size)
 let n=0
 for(let i=0;i<size;i++){
  const b=bytes[i]|bytes[i+size]<<8|bytes[i+2*size]<<16|bytes[i+3*size]<<24
  n+=(b>>>1)^-(b&1)
  if(coords)values[(i%count)*3+Math.floor(i/count)]=n/units
  else values[i]=n
 }
 return values
}
export function buildGeometry(p,mat,idx){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(p,3))
 geo.setAttribute('matId',new T.BufferAttribute(mat,1))
 geo.setIndex(new T.BufferAttribute(idx,1))
 geo.computeBoundingBox()
 geo.boundingSphere=geo.boundingBox.getBoundingSphere(new T.Sphere())
 return geo
}
function pullGeometry(buffer,header,rec){
 const offset=rec.o+header
 const p=decode(buffer,offset,rec.v*3,true)
 const i=decode(buffer,offset+12*rec.v,rec.i,false)
 const mat=new Uint16Array(buffer,offset+12*rec.v+4*rec.i,rec.v).slice()
 return buildGeometry(p,mat,i)
}
export function distances(runs){
 let n=0
 return [0,2,4,6].map(i=>n+=runs[i]+runs[i+1])
}
export function colliderIndices(g,runs){
 const ix=g.index.array
 const count=runs[0]+runs[2]+runs[4]+runs[6]
 if(!count)return null
 if(count===ix.length)return ix
 const a=new Uint32Array(count)
 let t=0,j=0
 for(let k=0;k<8;k+=2){
  a.set(ix.subarray(t,t+runs[k]),j)
  j+=runs[k];t+=runs[k]+runs[k+1]
 }
 return a
}
const viewLimits={
 '山林':[42,2140],'山树':[65,1360],'林冠':[31,2220],'远坡林冠':[0,3000],
 '庭树':[64,1380],'细叶':[53,1400],'花篱':[39,325],'花丛':[58,122],
 '书柜':[18,50],'阅览桌':[0,58],'阅览椅':[0,58],'学生桌椅':[0,50],'电脑工位':[11,42],'报告厅座椅':[13,52],
 '单车':[23,151],'步行':[0,165],'拱棚单元':[86,1390],'球架':[0,196],'黄色长椅':[9,180],'黄色茶几':[0,79],
 '菱形围网':[72,265],'拱形围网':[58,250],'路灯':[0,428],'衣物':[0,160],'通勤车':[75,870]
}
const eye=new V(),tmp=new V(),scale=new V(),m=new T.Matrix4(),q=new T.Quaternion()
const buffer16=new Float32Array(16)
function batch(group,data,poses,templates,material,palette) {
 const forms=data.forms.map(k=>templates[k])
 if(data.type==='球架')forms[0]=basketballRig(forms[0],palette)
 if(data.type==='单车')forms.unshift(cityBicycle(forms[0],palette))
 const [hi,lo]=viewLimits[data.type]||[85,820]
 const mats=new Float32Array(16*data.n),points=new Float32Array(3*data.n),hidden=new Uint8Array(data.n)
 const mid=crown(data.type,forms,palette)
 const meshes=(mid?[forms[0],mid.model,forms.at(-1)]:forms).map(g=>{
  const mesh=new T.InstancedMesh(g,material,data.n)
  mesh.name=data.type;mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.count=0
  group.add(mesh);return mesh
 })
 for(let i=0;i<data.n;i++){
  const j=i*7
  tmp.fromArray(poses,j);tmp.toArray(points,i*3)
  q.setFromAxisAngle(UP,poses[j+3]);scale.fromArray(poses,j+4)
  m.compose(tmp,q,scale).toArray(mats,16*i)
 }
 const radius=Math.max(...forms.map(g=>g.boundingSphere.radius))*2
 const veg=/^(山林|山树|远坡林冠|林冠|庭树|细叶)/.test(data.type)
 function draw(eye,quality,all=false,frustum=null){
  const max=(lo*quality)**2,near=(hi*quality)**2,nearMesh=meshes[0],farMesh=meshes.at(-1)
  for(const mesh of meshes)mesh.count=0
  const middle=mid&&quality>.9&&!all?(mid.range*quality)**2:0
  const loose=veg?32:Math.max(6,radius)
  for(let i=0,j=0;i<data.n;i++,j+=3){
   if(hidden[i])continue
   const x=points[j],y=points[j+1],z=points[j+2]
   const d=(x-eye.x)**2+(y-eye.y)**2+(z-eye.z)**2
   if(d>max&&!all&&!(eye.y>125&&lo>750&&d<(eye.y*eye.y*3.5+2950000)))continue
   if(all&&(Math.abs(x)>860||z>1020||z< -780))continue
   if(frustum){
    let culled=false
    for(let a=0;a<6;a++){
     const p=frustum.planes[a],n=p.normal
     if(n.x*x+n.y*y+n.z*z+p.constant< -loose){culled=true;break}
    }
    if(culled)continue
   }
   const chosen=d<near&&!all?nearMesh:d<middle?meshes[1]:farMesh
   const into=chosen.instanceMatrix.array,l=chosen.count++*16,o=i*16
   for(let a=0;a<16;a++)into[l+a]=mats[o+a]
  }
  for(const x of meshes){
   x.visible=x.count>0
   if(!x.visible)continue
   x.instanceMatrix.clearUpdateRanges()
   x.instanceMatrix.addUpdateRange(0,x.count*16)
   x.instanceMatrix.needsUpdate=true
  }
 }
 return {name:data.type,count:data.n,draw,forms,meshes,points,poses,mats,hidden}
}
export function loadCampus(buffer,materials={}){
 const len=new DataView(buffer).getUint32(0,true)
 const metadata=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,len)))
 if(metadata.v!==5)throw Error('模型数据版本不一致')
 const head=len+4
 const group=new T.Group(),water=new T.Group(),solids=new T.Group()
 group.add(water,solids)
 const cells=metadata.cells.map((row,id)=>{
  const g=pullGeometry(buffer,head,row)
  const mesh=new T.Mesh(g,row.type===2?materials.water:materials.main)
  mesh.matrixAutoUpdate=false;mesh.name='分区 '+id
  const cell={id,mesh,geo:g,box:g.boundingBox,type:row.type,runs:row.runs,dist:distances(row.runs),collider:null,dirty:false}
  mesh.userData.cell=cell
  if(row.type===2)water.add(mesh);else solids.add(mesh)
  return cell
 })
 const templates={}
 for(const [k,rec] of Object.entries(metadata.templates))templates[k]=pullGeometry(buffer,head,rec)
 const batches=metadata.batches.map(b=>batch(solids,b,new Float32Array(buffer,head+b.o,b.n*7).slice(),templates,materials.main,metadata.materials))
 const frustum=new T.Frustum(),pv=new T.Matrix4()
 function arrange(camera,quality=1,farShadow=false,viewCull=true,passCam=camera){
  eye.copy(camera.position)
  const s=quality
  if(viewCull){passCam.updateMatrixWorld();frustum.setFromProjectionMatrix(pv.multiplyMatrices(passCam.projectionMatrix,passCam.matrixWorldInverse))}
  for(const cell of cells){
   const r=cell.box.distanceToPoint(eye)
   const n=farShadow?cell.dist[1]:r<43*s?cell.dist[3]:r<115*s?cell.dist[2]:r<335*s||eye.y>195&&r<2600&&cell.type===1?cell.dist[1]:cell.dist[0]
   cell.mesh.visible=!!n&&(!cell.snowOnly||materials.main?.uniforms?.snowCover?.value>.01)
   cell.geo.setDrawRange(0,n)
  }
  for(const b of batches)b.draw(eye,s,farShadow,viewCull?frustum:null)
 }
 const campus={group,metadata,water,solids,batches,cells,arrange}
 dressBridge(campus,materials)
 dressArcade(campus,materials)
 dressRooms(campus,materials)
 openHalls(campus,materials)
 addClassrooms(campus,materials)
 dressEntry(campus,materials)
 return campus
}
