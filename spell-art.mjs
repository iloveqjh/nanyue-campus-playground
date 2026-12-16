import {Strokes,blast,travelFX,relic,paints} from './spell-art-strokes.mjs'
import * as T from 'three'
const V=T.Vector3,{exp}=Math
export class SpellArt{
 constructor(scene,camera){
  this.group=new T.Group()
  this.group.name='南粤 • 星术'
  scene.add(this.group)
  this.camera=camera; this.clock=0; this.id=-1; this.charge=0;this.active=[]
  this.right=new V();this.up=new V();this.forward=new V()
  this.fx=new Strokes(this.group,32000,false)
  this.rel=new Strokes(this.group,3100,true)
 }
 equip(id){
  if(this.id===id)return
  this.id=paints[id]?id:-1
  this.charge=0
  if(this.id<0)this.rel.end()
 }
 origin(){
  const c=this.camera,d=Math.max(.56,c.near*1.5),h=d*Math.tan(c.fov*Math.PI/360)/c.zoom
  this.unit=h*Math.min(.157,.213*c.aspect)
  return new V(h*Math.min(.746*c.aspect,c.aspect-.214),h*(-.352+.018*Math.sin(this.clock*2.62)+.059*this.charge),-d)
    .applyQuaternion(c.quaternion).add(c.position)
 }
 push(state){
  if(this.active.length>=20)this.active.shift()
  this.active.push({...state,t:0,seed:(this.clock*36+this.active.length*97)%27})
 }
 cast(id,from,to,extra=[],travel=.45){
  if(!paints[id])return
  this.charge=1
  const a=from.clone(),b=to.clone(),dir=b.clone().sub(a)
  if(dir.lengthSq()<.00001)dir.copy(this.camera.getWorldDirection(new V()))
  const duration=[Math.max(.02,travel)+.18,.468,.33,.39,.43][id]
  this.push({id,a,b,dir:dir.normalize(),chain:extra.slice(0,14).map(p=>p.clone()),travel:Math.max(.02,travel),duration})
 }
 impact(id,point,combo=false){
  if(!paints[id])return
  this.push({id,b:point.clone(),combo,burst:true,duration:[1.12,.72,3,1.91,.63][id]})
 }
 update(dt){
  this.clock+=dt;this.charge*=exp(-dt*9)
  this.right.set(1,0,0).applyQuaternion(this.camera.quaternion)
  this.up.set(0,1,0).applyQuaternion(this.camera.quaternion)
  this.forward.set(0,0,-1).applyQuaternion(this.camera.quaternion)
  this.fx.begin(this);this.rel.begin(this)
  let k=0
  for(const e of this.active){
   e.t+=dt
   if(e.t>=e.duration)continue
   this.active[k++]=e
   if(e.burst)blast(this.fx,e)
   else travelFX(this.fx,e)
  }
  this.active.length=k
  if(this.id!==-1)relic(this.rel,this)
  this.fx.end();this.rel.end()
 }
 clear(){
  this.active.length=0;this.charge=0
  this.fx.end();this.rel.end()
 }
 dispose(){this.clear();this.fx.dispose();this.rel.dispose();this.group.removeFromParent()}
}


