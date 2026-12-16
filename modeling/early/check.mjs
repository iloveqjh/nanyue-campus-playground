import {Vector3,Raycaster,Matrix4} from 'three'
import {bridges,waters} from './plan.js'
import {make} from './scene.js'
import {blocks,streets,paths} from './plan.js'
import {inside,smooth} from './geo.js'
import fs from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import validator from 'gltf-validator'
for(const [i,p] of [...streets,...paths,...bridges].entries()){
 const samples=smooth(p);const pts=samples.flatMap(([x,y],j)=>{const [a,b]=samples[j+1]||[x,y];return Array.from({length:20},(_,k)=>[x+(a-x)*k/20,y+(b-y)*k/20])})
 for(const b of blocks){
  const hits=pts.filter(t=>inside(t,b.points))
  if(hits.length)throw Error('Street '+i+' intersects '+b.id)
 }
}
const bytes=fs.readFileSync('Nanyue.glb')
const v=await validator.validateBytes(bytes)
const glb=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
const ids=new Set()
glb.scene.traverse(o=>{if(o.userData.id)ids.add(o.userData.id)})
console.log('errors',v.issues.numErrors,'warnings',v.issues.numWarnings,'ids',ids.size)
if(v.issues.numErrors||v.issues.numWarnings||ids.size!==26||blocks.some(b=>!b.extra&&!ids.has(b.id)))throw Error('GLB invalid')



const {root,trees}=make()
root.updateMatrixWorld(true)
const gate=root.getObjectByName('一号门 · 砖拱与柱廊')
for(const [offset,height,solid] of [[0,2,false],[0,5.76,false],[0,6.2,true],[-5,3,true],[5,3,true]]){
  const ray=new Raycaster(new Vector3(11+offset,height,165),new Vector3(0,0,-1),0,25)
  if(!!ray.intersectObject(gate).length!==solid)throw Error('Gate opening or jamb geometry invalid')
}
const lakes=waters.map(p=>smooth(p,true)),vtx=new Vector3(),matrix=new Matrix4()
function dry(v){
  if(v.y<2&&lakes.some(p=>inside([v.x,v.z],p)))throw Error('Plant in water at '+v.toArray().join(','))
}
for(const obj of trees.children){
  if(obj.isInstancedMesh){
    for(let i=0;i<obj.count;i++){
      obj.getMatrixAt(i,matrix)
      dry(vtx.setFromMatrixPosition(matrix))
    }
  }else if(obj.material.name==='NY_98846c'){
    const pos=obj.geometry.attributes.position
    for(let i=0;i<pos.count;i++)dry(vtx.fromBufferAttribute(pos,i))
  }
}
console.log('Validated '+streets.length+' streets, '+paths.length+' paths, '+bridges.length+' bridges, arch opening and planting')

const {walkRoute}=await import('./walk-route.js')
let distance=0
for(let i=1;i<walkRoute.length;i++){
  const [x,z]=walkRoute[i-1],[a,b]=walkRoute[i]
  distance+=Math.hypot(x-a,z-b)
  for(let j=0;j<=20;j++){
    const pos=[x+(a-x)*j/20,z+(b-z)*j/20]
    if(blocks.some(o=>inside(pos,o.points)))throw Error('Walk centerline intersects footprint at '+pos)
  }
}
console.log('Walk points',walkRoute.length,'estimated map units',distance.toFixed(1))
