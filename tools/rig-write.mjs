// Skin, morph curves and material groups for the club's interchangeable models.
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {fps} from './companion-clips.mjs'
globalThis.FileReader=class {
 readAsArrayBuffer(blob){
  blob.arrayBuffer().then(data=>{
   this.result=data
   this.onloadend?.({target:this})
  })
 }
}

export async function portable(puppet,rest,clips,sample,userData,group=null){
const tracks=[]
for(const spec of clips){
 const [name,count]=spec,channels=[]
 for(let i=0;i<puppet.bones.length;i++){
  const bone=puppet.bones[i],base=rest.bones[i]
  for(const property of ['position','quaternion','scale']){
   channels.push({target:bone.name+'.'+property,get:()=>bone[property].toArray(),base:base[property].toArray(),type:property==='quaternion'?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack,values:[]})
  }
 }
 channels.push({target:puppet.mesh.name+'.morphTargetInfluences',get:()=>puppet.mesh.morphTargetInfluences,base:rest.mesh.morphTargetInfluences,type:T.NumberKeyframeTrack,values:[]})
 const time=[]
 for(let i=0;i<=count;i++){
  sample(puppet,spec,i);time.push(i/fps)
  for(const ch of channels){
   let vals=ch.get()
   const n=ch.values.length
   if(n&&ch.type===T.QuaternionKeyframeTrack&&vals.reduce((d,x,k)=>d+x*ch.values[n-4+k],0)<0)vals=vals.map(x=>-x)
   ch.values.push(...vals)
  }
 }
 const data=channels.filter(({values,base})=>values.some((n,i)=>Math.abs(n-base[i%base.length])>1e-7))
  .map(ch=>new ch.type(ch.target,time,ch.values))
 tracks.push(new T.AnimationClip(name,count/fps,data))
}
// Carry surface roughness across interchange without a texture or a custom shader.
const geo=rest.mesh.geometry,finish=geo.attributes.glaze
const groups=[[],[],[],[]]
for(let i=0;i<geo.index.count;i+=3){
 const v=finish.getX(geo.index.getX(i))
 const slot=group?group(geo.index.getX(i),v):v>1.05?3:v>.6?2:v>.3?1:0
 if(slot<0)continue
 const dst=groups[slot]
 dst.push(geo.index.getX(i),geo.index.getX(i+1),geo.index.getX(i+2))
}
geo.clearGroups()
let offset=0
groups.forEach((group,i)=>{if(group.length)geo.addGroup(offset,group.length,i);offset+=group.length})
geo.setIndex(groups.flat())
geo.deleteAttribute('glaze')
// glTF reserves joint index 0 for unused components. Clamped skin weights
// may have kept the neighbouring joint id at the end of an interpolation.
const J=geo.getAttribute('skinIndex').clone(),W=geo.getAttribute('skinWeight')
for(let n=0;n<J.array.length;n++)if(W.array[n]===0)J.array[n]=0
geo.setAttribute('skinIndex',J)
const first=rest.mesh.material
rest.mesh.material=[first,...['牙齿与舌头','眼睛','眼神光'].map((name,i)=>{
 const m=first.clone()
 m.name=userData.character+' · '+name
 m.roughness=[.34,.195,.114][i]
 if(i===2)m.emissive.setHex(0xfffef0)
 return m
})]
// The game uses a parent for navigation. A portable skinned node must
// carry its own root transform for other engines to respect it.
rest.mesh.userData=userData
const data=await new GLTFExporter().parseAsync(rest.mesh,{binary:true,animations:tracks,trs:true,onlyVisible:false})
const bytes=Buffer.from(data),length=bytes.readUInt32LE(12)
const gltf=JSON.parse(bytes.toString('utf8',20,20+length))
if(gltf.animations.length!==clips.length||gltf.skins[0].joints.length!==puppet.bones.length||gltf.meshes[0].primitives[0].targets.length!==3)throw Error('Invalid export')
for(const m of rest.mesh.material.slice(1))m.dispose()
rest.mesh.material=first
puppet.dispose();rest.dispose()

return {bytes,gltf}
}
