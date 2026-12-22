// The 16 meshes in the film's reviewed bridge, exported in game coordinates.
// The dimensions are fitted to the model and are not survey measurements.
import * as T from 'three'
import {unzlibSync} from 'three/examples/jsm/libs/fflate.module.js'
import {Shape,Paint} from './models.mjs'
import {tile} from './street.mjs'
import {buildGeometry,decode,distances} from './packet.mjs'
import bridge from './model/zidu-06.json' with {type:'json'}

const swatches={
 '铁红钢构':['a55238',0,22],'节点板':['7b3825',0,22],'六角螺栓':['a5a09a',0,22],
 '铜棕压顶':['703c28',0,22],'浅砂檩条':['ece7db',0,10],
 '磨砂银扶手':['c2c3b8',0,22],'勾花网':['aaaead',0,22],'深棕边梁':['503f34',0,8],
 '铭牌包边':['ab7845',0,22],'栗色漆底':['59231b',0,22],'石材压边':['968e82',0,10],
 '桥台石':['bfb9a9',0,10],'方砖':['d2cebf',0,7],'砖缝':['7b7367',0,7],
 '防滑条':['8b7c6c',0,22],'花池土':['523d30'],'浅草坡':['779455',0,4],
 '油木 1':['c49562',0,8],'油木 2':['c89969',0,8],'油木 3':['bd8b60',0,8],'油木 4':['c99368',0,8],
 '鎏金字':['ffda86',.32,22]
}

// Exact triangle intervals from matching the old Blender meshes (384–397
// and 473) on the packet's 1/2048 coordinate grid. Work on index runs only
// so no wall, bank or water surface is cut by a volume or material guess.
const retired=[
 [320,145974,[[173,189],[957,1021],[4196,4260],[4298,4362],[33005,36661]]],
 [321,57582,[[2466,3918],[7428,7928],[8784,12184],[12692,13374],[13510,19194]]],
 [324,3654,[[0,1218]]]
]
function retireOldBridge(campus){
 for(const [id,count,intervals] of retired){
  const cell=campus.cells[id],index=cell.geo.index
  if(index.count!==count)throw Error('自度桥的原始网格已变，请重新核对分区 '+id)
  const skip=new Uint8Array(count/3)
  for(const [a,b] of intervals)skip.fill(1,a,b)
  const kept=new Uint32Array(count-skip.reduce((a,b)=>a+b,0)*3)
  let src=0,dst=0
  const runs=cell.runs.map(n=>{
   const start=dst,end=src+n
   for(;src<end;src+=3){
    if(skip[src/3])continue
    kept[dst++]=index.array[src];kept[dst++]=index.array[src+1];kept[dst++]=index.array[src+2]
   }
   return dst-start
  })
  cell.geo.setIndex(new T.BufferAttribute(kept,1))
  cell.runs=campus.metadata.cells[id].runs=runs
  cell.dist=distances(runs)
 }
}

function banks(campus){
 const lights=campus.metadata.lights
 let j=0
 for(const lamp of lights){
  if(!lamp[0].startsWith('自度桥'))continue
  lamp[1]=[-22.66+3.43*(j+.5),3.73,105.6]
  j++
  lamp[3]=33;lamp[5]=1.22
 }
 for(const side of [-1,1]){
  lights.push(['自度桥 · 桥名灯',[-15.8+side*8.62,3.216,105.6],'ffe6c2',24,'AREA',1.6,[-side*.936,.352,0]])
 }
 // Re-seat the flower clusters and the on-deck walker on the new landings.
 for(const batch of campus.batches){
  if(!['花丛','步行'].includes(batch.name))continue
  for(let i=0;i<batch.count;i++){
   const [x,y,z]=batch.points.subarray(i*3,i*3+3)
   let dest
   if(batch.name==='花丛'&&Math.abs(x-.246)<1.1&&Math.abs(Math.abs(z-105.6)-4.476)<.05&&Math.abs(y-.592)<.04)
    dest=[x-.246-2.1,.553,105.6+Math.sign(z-105.6)*3.2]
   if(batch.name==='步行'&&Math.abs(x+3.416)<.03&&Math.abs(z-106.991)<.03)
    dest=[-28.21,.249,89.6]
   if(!dest)continue
   batch.points.set(dest,i*3);batch.poses.set(dest,i*7);batch.mats.set(dest,i*16+12)
  }
 }
}

function snowRoof(campus,materials,palette){
 const shape=new Shape(palette)
 const cap=new T.PlaneGeometry(15.09,4.93,108,36).rotateX(-Math.PI/2)
 const p=cap.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i)
  const edge=Math.min(1,Math.max(0,7.54-Math.abs(x))/.15,Math.max(0,2.464-Math.abs(z))/.14)
  const drift=.036+.007*Math.sin(1.13*x+z*4.2)+.005*Math.sin(x*5.45-z*2.65)+.0016*Math.cos(x*112.+z*87.)
  p.setY(i,.003+drift*Math.sqrt(edge))
 }
 cap.computeVertexNormals()
 shape.add(cap,palette.get('cad5de'),-15.8,4.29,105.6)
 tile(campus,'自度桥 · 薄雪屋面',shape,new T.Matrix4(),0,materials.main,0)
 const roof=campus.cells.at(-1)
 roof.snowOnly=true;roof.mesh.visible=false
}

export function dressBridge(campus,materials){
 retireOldBridge(campus)
 banks(campus)
 const palette=new Paint(campus.metadata.materials)
 const ids=bridge.materials.map(k=>palette.get(...swatches[k]))
 const {v,i,data,runs}=bridge
 const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),c=>c.charCodeAt(0))
 const raw=unzlibSync(bytes)
 const p=decode(raw.buffer,raw.byteOffset,v*3,true,100000)
 const indices=decode(raw.buffer,raw.byteOffset+12*v,i,false)
 const colors=Uint16Array.from(raw.subarray(12*v+4*i),m=>ids[m])
 const geo=buildGeometry(p,colors,indices)
 tile(campus,'自度桥 · 独立廊桥与两岸步道',{mesh:()=>geo},new T.Matrix4(),0,materials.main,0)
 const cell=campus.cells.at(-1)
 cell.runs=campus.metadata.cells[cell.id].runs=runs.slice()
 cell.dist=distances(runs)
 snowRoof(campus,materials,palette)
}
