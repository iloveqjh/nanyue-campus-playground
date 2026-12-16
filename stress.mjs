// Deterministic soak test for the actual game simulation. Runs without a WebGL context.
import assert from 'node:assert/strict'
import {Vector3 as V} from 'three'
import {read} from './read.mjs'
import {xyz} from './packet.mjs'
import {R,Physics,STEP} from './physics.mjs'
import {Paint} from './models.mjs'
import {Lab} from './lab.mjs'
import {Fields} from './fields.mjs'
import {Objects} from './items.mjs'
import {stops} from './locations.mjs'
await R.init()
const campus=read(),s=new Physics(campus),things=new Objects(s,new Paint(campus.metadata.materials))
const lab=new Lab(things),fields=new Fields(things),sites=stops(campus.metadata)
const zero=new V(),left=new V(-1,0,0)
const started=performance.now()
let maxItems=0,maxV=0,maxFragments=0,maxDeviation=0,undos=0,resets=0,transfers=0
function check(){
 const items=[...things.records]
 maxItems=Math.max(maxItems,items.length)
 maxFragments=Math.max(maxFragments,items.filter(o=>o.fragment).length)
 assert.ok(items.length<=122&&things.history.length<=24)
 // The cloth has its own parent rigid body in addition to the fixed support.
 assert.equal(s.world.bodies.len(),items.length+1+(lab.active?2:0))
 assert.equal(s.world.impulseJoints.len(),lab.active?6:0)
 assert.ok(s.warmTris<=342000)
 assert.ok(s.pos.toArray().every(Number.isFinite))
 const flags=Number(lab.active)
 assert.equal(s.lookups.size,items.length+[...s.fixed].filter(c=>c.collider).length+s.features.size+flags*(lab.stand.length+1))
 for(const o of items){
  const speed=new V().copy(o.body.linvel()).length()
  maxV=Math.max(maxV,speed)
  assert.ok(speed<110,'invalid speed '+o.type+' '+speed)
  assert.ok(o.live&&s.lookups.get(o.collider.handle).rec===o)
  assert.ok(o.visual.position.toArray().every(Number.isFinite)&&o.visual.quaternion.toArray().every(Number.isFinite))
  assert.ok(o.visual.position.y>=-24)
  if(o.frozen)assert.ok(o.body.isFixed()&&speed<.0001)
 }
 if(lab.active){
  const vertices=lab.fabric.particlePositions()
  assert.ok(vertices.every(Number.isFinite)&&lab.fabric.particleVelocities().every(Number.isFinite))
  for(let i=0;i<19;i++){
   const j=i*14*3
   const dv=Math.hypot(vertices[j]-132.19-i*3.31/18,vertices[j+1]-3.29,vertices[j+2]+258)
   maxDeviation=Math.max(maxDeviation,dv)
   assert.ok(dv<.001,'cloth detached')
  }
  assert.ok(lab.orbs.every(o=>o.visual.position.distanceTo(xyz(131,258,1.67))<9))
 }
}
const tick=(n,t=null,vel=zero)=>{for(let i=0;i<n;i++){s.step(vel,t);if(s.frames%43===0)check()}}
const go=(id)=>{
 const pos=sites[id]
 s.teleport(new V(...pos.p),pos.mode===2);things.visit();lab.visit();s.refresh();transfers++;tick(7)
}
const undo=()=>{things.undo();undos++;tick(2)}
const reset=()=>{things.reset();resets++;tick(5);check();assert.ok(!things.hidden.size&&!things.held&&!things.history.length&&!things.edits.base.size)}
const meta=()=>console.log('Progress',s.frames,'steps',Math.round(performance.now()-started)+'ms')
try{
 go(2)
 const sources=Array.from(s.bins.values()).flat().filter(o=>o.grab)
 for(let i=0;i<things.sourceLimit;i++){
  assert.ok(things.pick({prop:sources[i]}))
  things.drop()
 }
 assert.ok(!things.pick({prop:sources[things.sourceLimit]}))
 for(let i=0;i<122;i++)things.add('block',new V(110+1.22*(i%10),1.63+.9*Math.floor(i/10),-215),{sleep:true})
 assert.equal(things.records.size,122)
 go(45);assert.equal(lab.orbs.length,6)
 go(27);tick(120);check();reset()
 console.log('PASS object capacity, protected sources and late entry to the lab')
 meta()
 go(45)
 const cloth=xyz(133.84,258,1.8),experiment=xyz(131,258,1.77)
 for(let i=0;i<34;i++){
  lab.grip(cloth)
  lab.dest.add(new V(1.93*Math.sin(i),-.14,2.08*Math.cos(i)))
  tick(29);lab.letGo()
  const o=lab.orbs[i%6]
  assert.ok(things.pick({rec:o}))
  tick(37,o.visual.position.clone().add(new V((i%2?1:-1)*1.22,.8,.97)))
  things.drop()
  fields.cast('gravity',experiment)
  fields.move(experiment.clone().add(new V(Math.sin(i)*.45,1.39,.48)))
  tick(39);fields.stop()
  fields.cast('hush',experiment);tick(23)
  fields.cast('hush',experiment);fields.cast('pulse',experiment);tick(87)
  check()
  if(i%2===1)undo()
  if(i%6===4){go(31);assert.ok(lab.suspended);go(45);assert.ok(!lab.suspended)}
  if(i%8===7)reset()
 }
 tick(240);check()
 console.log('PASS 34 rounds of fabric pulls, joint limits, mixed field effects, sleep and wake')
 meta()
 for(let cycle=0;cycle<26;cycle++){
  go(27);reset()
  const center=xyz(111,240.2,.74)
  assert.ok(fields.cast('gravity',center))
  for(let i=0;i<66;i++){
   fields.move(center.clone().add(new V(1.51*Math.sin(i/50+cycle),i/24,Math.sin(i/31))))
   tick(1)
  }
  const top=fields.attract.p.clone()
  fields.stop();fields.cast('hush',top);tick(15)
  assert.ok([...things.records].filter(o=>o.frozen).length>=16)
  fields.cast('hush',top);fields.cast('pulse',top);tick(20)
  for(const o of [...things.records].filter(o=>o.type==='block').slice(0,9)){
   assert.ok(things.smash({rec:o,p:o.visual.position},left));tick(3)
  }
  check()
  for(let j=0;j<6;j++)undo()
  tick(26);check()
  if(cycle%5===0){go(42);tick(20);go(27);check()}
 }
 console.log('PASS 26 lift, freeze and resonance cycles, 234 block fractures and 156 undo operations')
 meta()
 const wall=xyz(175.09,226,-1.75)
 s.teleport(wall);reset()
 for(let i=0;i<45;i++){
  const hit=s.ray(wall,left)
  assert.ok(hit?.cell?.type===1)
  const before=hit.cell.geo
  assert.ok(things.smash(hit,left,[.59,1.27,2.25][i%3]))
  tick(7)
  if(i%5===0)reset();else undo()
  assert.equal(hit.cell.geo,before)
  assert.ok(Math.abs(s.ray(wall,left).distance-hit.distance)<.002)
 }
 console.log('PASS 45 geometric cuts, physics rebuilds and exact rollbacks')
 meta()
 for(let n=0;n<2;n++){
  for(let j=0;j<sites.length;j++){
   go((j*13+7*n)%sites.length);tick(21)
   if(j%11===10)reset()
  }
 }
 go(45)
 for(let i=0;i<28;i++){
  reset();assert.equal(lab.group.children.length,3)
  fields.cast('pulse',experiment);tick(10)
 }
 go(0);reset();check()
 console.log('PASS two further tours of all sites and 28 consecutive laboratory resets')
 if(process.argv.includes('--hour')){
  // Same WASM instance for a full simulated hour. Sweep different kinds of terrain,
  // pause and resume distant bodies, then exercise every material from the debris pool.
  let cycle=0,peakHeap=0
  const loose=['crate','plank','cone','ball','block']
  const order=[27,45,42,0,29,14,23,27,45,31,4,41,38,34,44,17,45,27,46]
  while(s.frames<60*60*60){
   const id=order[cycle%order.length]
   go(id)
   if(cycle%5===0||id===27||id===45)reset()
   if(id===46){
    reset()
    assert.ok(things.tip());tick(202);undo();tick(52)
    const wood=xyz(141.3,220.8,1.63)
    assert.ok(fields.cast('pulse',wood));tick(217)
   }else if(id===45){
    const target=xyz(131.29,258,1.3)
    fields.cast('pulse',target);tick(70)
    lab.grip(xyz(133,258,1.12));lab.dest.add(new V(.5,.4,.83));tick(125);lab.letGo()
    tick(108)
    fields.cast('hush',target);tick(35);fields.cast('hush',target);tick(146)
    undo()
   }else if(id===27){
    const c=xyz(111,240.2,.67)
    fields.cast('gravity',c);tick(113);fields.stop()
    fields.cast('pulse',c);tick(144)
    for(let j=0;j<8;j++){
     const p=xyz(110+j*.63,236.79,1.8)
     const o=things.add(loose[(cycle+j)%5],p)
     assert.ok(o)
     tick(17);things.smash({p:o.visual.position.clone(),rec:o},left);tick(18)
    }
   }else if(id===42){
    const c=xyz(42,65,1.31)
    for(let i=0;i<12;i++)things.add(loose[i%5],c.clone().add(new V(i*.82-5,i%3,-1.75)))
    tick(130);fields.cast('pulse',c.setY(.132));tick(216)
    assert.ok(s.swim)
   }else if(!s.fly){
    tick(67,null,new V(1.98,0,-2.19));s.jump();tick(78)
    tick(70,null,new V(-1.98,0,2.19))
   }else tick(205,null,new V(23,-6,12))
   tick(610);check()
   peakHeap=Math.max(peakHeap,process.memoryUsage().heapUsed)
   if(++cycle%40===0)console.log('elapsed simulation s',Math.floor(s.frames/60),'cycles',cycle,'peak JS heap MiB',Math.ceil(peakHeap/1048576))
  }
  go(0);reset();check()
  console.log('PASS mixed 60 min simulation',cycle,'extra cycles, maximum sampled JS heap',Math.ceil(peakHeap/1048576),'MiB')
 }
 console.log(JSON.stringify({seconds:Math.round(s.frames*STEP),steps:s.frames,transfers,undos,resets,maxItems,maxFragments,maxSpeed:+maxV.toFixed(3),clothAnchorErrorMeters:+maxDeviation.toFixed(7),elapsedMs:Math.round(performance.now()-started)}))
}finally{s.dispose()}
