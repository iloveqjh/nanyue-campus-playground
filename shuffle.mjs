// Exercise sequences that are easy to miss when testing one tool at a time.
import {read} from './read.mjs'
import {R,Physics} from './physics.mjs'
import {Paint} from './models.mjs'
import {Objects} from './items.mjs'
import {Fields} from './fields.mjs'
import {Lab} from './lab.mjs'
import {stops} from './locations.mjs'
import {Vector3 as V} from 'three'
import assert from 'node:assert/strict'
await R.init()
const data=read(),world=new Physics(data),items=new Objects(world,new Paint(data.metadata.materials))
const lab=new Lab(items),power=new Fields(items),dest=stops(data.metadata)
const range=['block','cone','crate','ball','plank']
const sites=[27,46,45,42,0,14,22,27,46]
const zero=new V(),dir=new V(0,0,-1)
let state=63911
const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
const roll=n=>Math.floor(random()*n)
const one=a=>a[roll(a.length)]
const stats={steps:0,changes:0,restores:0,undos:0,casts:0,drags:0,breaks:0,placements:0,high:0,pieces:0}
function go(id){
 power.stop();lab.letGo();items.drop()
 world.teleport(new V(...dest[id].p),dest[id].mode===2)
 items.visit();lab.visit();world.refresh()
 stats.changes++
}
function verify(){
 const all=[...items.records],pieces=all.filter(o=>o.fragment).length
 assert.ok(all.length<=122&&pieces<=54&&items.history.length<=24)
 stats.high=Math.max(stats.high,all.length);stats.pieces=Math.max(stats.pieces,pieces)
 assert.equal(world.world.colliders.len(),world.lookups.size+world.parked.size+1)
 assert.equal(world.world.bodies.len(),all.length+1+(lab.active?2:0))
 assert.equal(world.world.impulseJoints.len(),lab.active?6:0)
 assert.equal(all.filter(o=>o.held).length,items.held?1:0)
 assert.ok(world.pos.toArray().every(Number.isFinite))
 for(const o of all){
  assert.ok(o.live&&world.lookups.get(o.collider.handle)?.rec===o)
  assert.ok(o.visual.position.toArray().every(Number.isFinite))
  assert.ok(o.visual.quaternion.toArray().every(Number.isFinite))
  assert.ok(new V().copy(o.body.linvel()).length()<100)
  if(o.frozen)assert.ok(o.body.isFixed())
 }
}
function step(n){
 while(n--){
  const hold=items.held?world.pos.clone().add(new V(Math.sin(stats.steps/19)*.61,1.27,-2.51)):null
  world.step(zero,hold);stats.steps++
 }
}
try{
 for(let i=0;i<2048;i++){
  if(i%128===0){
   go(sites[(i/128)%sites.length])
   items.reset();stats.restores++
  }else if(i%43===0)go(one(sites))
  if(items.held)items.drop()
  const all=[...items.records].filter(o=>o.visual.position.distanceTo(world.pos)<9.4)
  const target=one(all)
  const p=target?.visual.position.clone()||world.pos.clone().add(new V(0,.6,-3.8))
  const action=roll(12)
  if(action<=2&&target){
   if(power.cast(['pulse','hush','gravity'][action],p))stats.casts++
   step(6);power.release()
  }else if(action<5&&target&&!target.rig){
   if(items.smash({rec:target,p},dir))stats.breaks++
  }else if(action<7&&target){
   if(items.pick({rec:target})){step(14);items.drop();stats.drags++}
  }else if(action===7||action===8){
   items.undo();world.refresh();stats.undos++
  }else{
   const f=new V(random()-.5,0,-1).normalize()
   if(items.spawn(one(range),world.pos,f,null,roll(12)*Math.PI/12))stats.placements++
  }
  step(roll(14)+1)
  verify()
 }
 go(0);items.reset();step(40);verify()
 assert.equal(items.history.length,0);assert.equal(items.records.size,5)
 assert.ok(!lab.active&&!items.held)
 console.log('PASS 2048 seeded actions',JSON.stringify(stats))
}finally{world.dispose()}
