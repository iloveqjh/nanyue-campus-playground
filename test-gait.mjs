import fs from 'node:fs'
import * as T from 'three'
import {loadActors,Rig,roster} from './cast.mjs'
globalThis.createImageBitmap=async()=>({})
const bank=await loadActors(fs.readFileSync('cache/actors.pack.gz','base64'))
const fake={u:new Proxy({},{get:()=>({value:null})})}
function pt(r,k){return r.nodes[k].getWorldPosition(new T.Vector3())}
function xyz(r,k){return pt(r,k).toArray().map(n=>Math.round(n*1000)).join(',')}
import assert from 'node:assert/strict'
const probe=process.argv.includes('--probe')
const point=new T.Vector3()
let poses=0,vertices=0
for(const [id] of [...roster.slice(0,6),['reader'],['guide'],['studio'],['guest']]){
 const r=new Rig(bank,id,fake)
 const {mesh}=r
 const a=mesh.geometry.attributes.position,sel=[]
 for(let k=0;k<a.count;k++)if(a.getY(k)<.152)sel.push(k)
 let penetration=0,maxBob=0,peakSpeed=0,widest=0,peakStep=0,maxIdle=0,slip=0
 const stats=[]
 for(const speed of [0,1.33,2.28,3.48,6.62]){
  let low=8,high=0,pelvis=80,top=-2,min=99,peak=0,grounded=0,pt0,previous
  r.speed=speed
  const rate=r.gait.cadence(speed)
  const n=120
  for(let i=0;i<=n;i++){
   r.phase=i/n
   r.motion(1e-6,i/(n*rate),speed)
   r.g.updateMatrixWorld(true)
   let y=9
   for(const k of sel){
    if(a.getY(k)>.051&&k%4>0)continue
    mesh.getVertexPosition(k,point).applyMatrix4(mesh.matrixWorld)
    y=Math.min(y,point.y)
    vertices++
   }
   poses++
   const foot=pt(r,'foot_l'),right=pt(r,'foot_r')
   const head=pt(r,'head'),wrist=pt(r,'hand_l'),shoulder=pt(r,'upperarm_l')
   const coords=[foot,right,head,wrist,shoulder]
   assert.ok(coords.every(p=>p.toArray().every(Number.isFinite)))
   maxIdle=Math.max(maxIdle,speed===0?Math.abs(y):0)
   if(speed>=1.33){
    widest=Math.max(widest,Math.abs(foot.x-right.x))
    peakStep=Math.max(peakStep,Math.abs(wrist.x))
    const d=r.gait.limbs[0]
    if(d.pitch===0&&d.amount===.76){
     const placed=foot.z+speed/rate*i/n
     if(pt0!=null)slip=Math.max(slip,Math.abs(placed-pt0))
     pt0=placed
    }else pt0=null
   }
   if(previous)peakSpeed=Math.max(peakSpeed,Math.abs(head.y-previous.y)*n*rate)
   previous=head
   if(y<.019)grounded++
   min=Math.min(y,min);peak=Math.max(y,peak)
   top=Math.max(top,head.y);pelvis=Math.min(pelvis,head.y)
   low=Math.min(low,Math.abs(foot.x-right.x));high=Math.max(high,Math.abs(foot.x-right.x))
  }
  penetration=Math.min(penetration,min)
  maxBob=Math.max(maxBob,top-pelvis)
  stats.push([Math.round(grounded*100/(n+1)),Math.round(min*1000),Math.round(peak*1000)])
 }
 // Short transitions: land from a jump, reverse direction, carry or stop.
 for(let i=0;i<400;i++){
  const t=i*.01667
  r.motion(.01667,t,i%128<30?0:i%128<70?3.48:6.62,i%193<36,i>360,i%98<56?1:-1)
  if(i>180&&i<227)r.mix('carry',t,.88,true)
  r.g.updateMatrixWorld(true)
  assert.ok(r.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)))
  poses++
 }
 console.log(id,stats.map(a=>a.join('/')).join(' '),'min',penetration.toFixed(4),'height',maxBob.toFixed(3),'speed',peakSpeed.toFixed(2),'width',widest.toFixed(3),'wrist',peakStep.toFixed(3),'idle',maxIdle.toFixed(3),'slip',slip.toFixed(6))
 if(!probe){
  assert.ok(peakSpeed<3&&maxBob<.156)
  assert.ok(peakStep<.392&&widest<.204)
  assert.ok(penetration>-.006&&maxIdle<.018)
  assert.ok(slip<.002,'toe slips while loaded')
  for(const [d] of stats)assert.ok(d>23)
 }
 r.dispose()
}
console.log('Checked',poses,'poses',vertices,'shoe samples; stance %, min / max clearance (mm)')