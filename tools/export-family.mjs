// Individual animated GLBs for the club. Source imagery is never embedded.
// Runtime-only effects are represented as fixed vertex colours.
import * as T from 'three'
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {portable} from './rig-write.mjs'
import {family} from '../family-data.mjs'
import {Kin} from '../kin.mjs'
import {clips,sample} from './companion-clips.mjs'
const {smoothstep:ss,clamp}=T.MathUtils
const dir=path.resolve(process.argv[2]||'dist/ensemble')
fs.mkdirSync(dir,{recursive:true})
const registry=[]
const only=process.argv.slice(3)
const meta={unit:'m',source:'Nanyue 0.7 / club edition. Original procedural models and motions. No desktop images, sounds or downloaded character meshes included.'}
const kinClips=clips.filter((_,i)=>[0,1,2,3,4,5,6,8,9,10].includes(i)).map(([k,...rest])=>[k.replace('Laugh','Emote'),...rest])
function animated(a,spec,j){
 sample(a,spec[0].endsWith('Emote')?clips[3]:spec,j)
 // End the periodic loops at the first pose, even if the tail or ears
 // have a secondary clock of their own.
 const [name,len]=spec
 if(/LieDown|GetUp/.test(name)||j<.875*len)return
 const w=ss(j,len*.875,len)
 const keys=a.bones.map(b=>[b.position.clone(),b.quaternion.clone(),b.scale.clone()])
 const shape=a.mesh.morphTargetInfluences.slice()
 sample(a,spec,0)
 a.bones.forEach((b,i)=>{
  b.position.lerp(keys[i][0],1-w)
  b.quaternion.slerp(keys[i][1],1-w)
  b.scale.lerp(keys[i][2],1-w)
 })
 a.mesh.morphTargetInfluences.forEach((x,i,arr)=>arr[i]=T.MathUtils.lerp(shape[i],x,w))
}
async function save(row,actor,rest,list,key,metadata,filter){
 const {bytes,gltf}=await portable(actor,rest,list,key,metadata,filter)
 const file=(row.mood?'moods':'actors')+'/'+row.id+'.glb'
 const out=path.join(dir,file)
 fs.mkdirSync(path.dirname(out),{recursive:true})
 fs.writeFileSync(out,bytes)
 const prims=gltf.meshes[0].primitives
 const faces=prims.reduce((t,p)=>t+gltf.accessors[p.indices].count/3,0)
 for(const a of gltf.accessors)for(const v of [...a.min||[],...a.max||[]])assert(Number.isFinite(v))
 const item={...row,file,faces,bones:gltf.skins[0].joints.length,actions:gltf.animations.map(a=>a.name),bytes:bytes.length}
 registry.push(item)
 console.log(row.id,bytes.length,item.bones,faces,item.actions.length)
}
for(const [id,s] of Object.entries(family)){
 if(only.length&&!only.includes(id))continue
 const build=()=>new Kin(null,{id})
 const a=build(),r=build()
 r.mesh.geometry=r.mesh.geometry.clone()
 const list=kinClips
 const data={...meta,character:s.name,action:s.emote}
 const f=animated
 await save({id,name:s.name,mood:false,group:s.group,emote:s.emote},a,r,list,f,data)
}
if(!only.length){
 assert.equal(registry.length,Object.keys(family).length)
 fs.writeFileSync(path.join(dir,'models.json'),JSON.stringify(registry,null,2))
 console.log('PASS',registry.length,'glb files',registry.reduce((t,o)=>t+o.actions.length,0),'clips')
}