import assert from 'node:assert/strict'
import {Vector3 as V,Quaternion} from 'three'
import {read} from './read.mjs'
import {xyz} from './packet.mjs'
import {R,Physics,FOOT} from './physics.mjs'
import {Paint} from './models.mjs'
import {Lab} from './lab.mjs'
import {Fields} from './fields.mjs'
import {Objects} from './items.mjs'
import {stops} from './locations.mjs'
await R.init()
const campus=read(),sim=new Physics(campus),items=new Objects(sim,new Paint(campus.metadata.materials))
const fields=new Fields(items),lab=new Lab(items)
const zero=new V(),right=new V(1,0,0),left=new V(-1,0,0),up=new V(0,1,0)
const tick=(n,velocity=zero,goal=null)=>{for(let j=0;j<n;j++)sim.step(velocity,goal)}
const launch=(p,fly=false)=>{sim.teleport(p,fly);items.visit();lab.visit();sim.refresh()}
const reset=p=>{items.reset();launch(p);tick(4)}
const places=stops(campus.metadata)
const cases=[]
const test=(name,fn)=>{const t=performance.now();fn();cases.push(name);console.log('PASS',name,Math.round(performance.now()-t)+' ms')}
try{
test('mesh indices, material IDs, render and collision ranges',()=>{
 let tri=0
 for(const c of campus.cells){
  const g=c.geo
  assert.equal(c.dist.at(-1),g.index.count)
  assert.ok(!g.index.array.some(index=>index>=g.attributes.position.count))
  assert.ok(!g.attributes.matId.array.some(id=>id>=campus.metadata.materials.length))
  assert.ok(!g.attributes.position.array.some(v=>!Number.isFinite(v)))
  tri+=g.index.count/3
 }
 assert.ok(tri>2800000)
 assert.equal(campus.batches.reduce((sum,b)=>sum+b.count,0),39205)
 console.log({tri,cells:campus.cells.length,instances:39205,proxies:sim.proxies})
})
test('translucent shop windows retain their own collider and the existing street is clear',()=>{
 const windows=campus.cells.filter(c=>/ · (门窗|玻璃)$/.test(c.mesh.name))
 assert.equal(windows.length,5)
 for(const pane of windows){
  const p=pane.box.getCenter(new V()),n=new V().fromBufferAttribute(pane.geo.attributes.normal,0).normalize()
  // The central span at the residences is now an opening. Test a remaining sidelight.
  if(pane.mesh.name.includes('入口')){
   p.set(0,0,0)
   for(let i=0;i<4;i++)p.add(new V().fromBufferAttribute(pane.geo.attributes.position,i))
   p.multiplyScalar(.25)
  }
  const start=p.clone().addScaledVector(n,.118).add(new V(n.z*.304,.511,-n.x*.304))
  launch(start,true)
  const hit=sim.ray(start,n.negate(),.18,true)
  assert.equal(hit?.cell?.id,pane.id,pane.mesh.name)
  assert.ok(Math.abs(hit.distance-.118)<.003)
 }
 assert.equal(campus.cells.filter(c=>c.mesh.name.endsWith('外摆桌椅')).length,4)
 const bikes=campus.batches.filter(b=>b.name==='单车')
 assert.equal(bikes.reduce((n,b)=>n+b.count,0),19)
 for(const b of bikes){
  assert.equal(b.forms.length,2)
  assert.ok(b.forms[0].index.count>b.forms[1].index.count*2)
  assert.ok(b.forms[0].boundingBox.min.distanceTo(b.forms[1].boundingBox.min)<.085)
  assert.ok(b.forms[0].boundingBox.max.distanceTo(b.forms[1].boundingBox.max)<.085)
 }
})
test('all '+places.length+' locations, character clearance and forward movement',()=>{
 const shape=new R.Capsule(FOOT-.31,.257)
 assert.equal(new Set(places.map(p=>p.name)).size,places.length)
 for(const stop of places){
  const p=new V(...stop.p)
  launch(p,stop.mode===2)
  const start=sim.pos.clone()
  assert.ok(start.toArray().every(Number.isFinite))
  if(stop.mode===2){assert.equal(sim.fly,true);continue}
  const overlap=sim.world.intersectionWithShape(sim.pos,new Quaternion(),shape,R.QueryFilterFlags.ONLY_FIXED,undefined,sim.ch)
  assert.ok(!overlap,stop.name+' clipped')
  assert.ok(sim.grounded||sim.swim,stop.name+' unsupported')
  const forward=new V(-Math.sin(stop.yaw),0,-Math.cos(stop.yaw))
  tick(52,forward.clone().multiplyScalar(3.48))
  const movement=sim.pos.clone().sub(start).dot(forward)
  assert.ok(movement>1.16,stop.name+' blocked at '+movement)
 }
})
test('A5 both directions, both levels at the courts, covered bridge',()=>{
 const [a,,,b]=campus.metadata.passthrough.map(pos=>new V(...pos).setY(2.1))
 const run=(p,v,t,min,dh=0)=>{
  launch(p);const start=sim.pos.clone()
  v.setY(0).normalize();tick(t,v.clone().multiplyScalar(3.8))
  assert.ok(sim.pos.clone().sub(start).dot(v)>min)
  if(dh)assert.ok((sim.pos.y-start.y)*Math.sign(dh)>Math.abs(dh))
  assert.equal(sim.grounded,true)
 }
 run(a,b.clone().sub(a),525,31)
 run(b,a.clone().sub(b),525,31)
 run(xyz(175.1,237,-1.4),xyz(0,1),300,16,1.37)
 run(xyz(175.1,256,.22),xyz(0,-1),300,16,-1.37)
 run(xyz(-29.58,-105.6,2.84),right.clone(),205,12)
})
test('jump, return, flight, landing and recovery',()=>{
 reset(xyz(111,234,1.77))
 const h=sim.pos.y
 sim.jump();tick(19);assert.ok(sim.pos.y>h+.7)
 tick(60);assert.ok(Math.abs(sim.pos.y-h)<.05&&sim.grounded)
 launch(sim.pos.clone(),true);tick(131,up.clone().multiplyScalar(15))
 assert.ok(sim.pos.y>h+27)
 const floor=sim.landing(sim.pos.clone())
 assert.ok(floor&&Math.abs(floor.y-h)<.15)
 launch(floor);assert.equal(sim.fly,false)
 tick(5);assert.ok(sim.grounded)
})
test('the same four fence panels stop movement before a cut and permit it afterwards',()=>{
 for(const y of [227,232,239,214]){
  const p=xyz(175.36,y,-1.75),drive=new V(3.8,0,0)
  reset(p);tick(92,drive)
  assert.ok(sim.pos.x<178.5,'missed fence '+y)
  launch(p);const hit=sim.ray(p,right)
  assert.ok(hit?.distance<3.35)
  assert.ok(items.smash(hit,right,1.35))
  tick(3);tick(123,drive)
  if(sim.pos.x<=180.3){
   const blocked=[]
   for(let j=0;j<sim.motor.numComputedCollisions();j++){
    const hit=sim.motor.computedCollision(j),what=sim.lookups.get(hit.collider?.handle)
    blocked.push([what?.cell?.id,what?.prop?.b.name,what?.rec?.type,hit.normal1])
   }
   console.log('obstruction',y,sim.pos.toArray(),JSON.stringify(blocked).slice(0,700))
  }
  assert.ok(sim.pos.x>180.3,'blocked after cut '+y)
  assert.ok([...items.records].some(x=>x.fragment))
  items.undo();tick(3);assert.ok(sim.ray(p,right)?.distance<3.35)
 }
})
test('solid wall changes both triangles and collision, exact undo and full reset',()=>{
 const p=xyz(175.09,226,-1.75)
 reset(p)
 const h=sim.ray(p,left),before=h.cell.geo,range=h.distance
 assert.equal(h.cell.type,1)
 assert.ok(items.smash(h,left,1.65))
 tick(5);assert.notEqual(h.cell.geo,before)
 assert.ok((sim.ray(p,left,10,true)?.distance??10)>range+.9)
 items.undo();tick(3)
 assert.equal(h.cell.geo,before);assert.ok(Math.abs(sim.ray(p,left,10,true).distance-range)<.001)
 items.smash(sim.ray(p,left),left,1.39);items.reset()
 assert.equal(h.cell.geo,before);assert.equal(items.edits.base.size,0)
})
test('held crate collides with the wall and fragments settle and expire',()=>{
 const p=xyz(175.09,226,-1.75)
 reset(p)
 const box=items.spawn('crate',p,left,null,0,true)
 assert.ok(box&&items.held===box)
 const goal=p.clone().addScaledVector(left,1.4)
 tick(55,zero,goal);assert.ok(box.visual.position.distanceTo(goal)<.095)
 items.drop(left.clone().multiplyScalar(14));tick(74)
 assert.equal(items.count,1);assert.ok(items.edits.base.size>0)
 assert.ok([...items.records].some(o=>o.fragment))
 tick(1640)
 assert.ok(![...items.records].some(o=>o.fragment))
 items.reset();assert.equal(items.history.length,0)
})
test('detach real yellow bench, then restore its render and collider',()=>{
 reset(xyz(257.4,249.72,-1.6))
 const bench=[...sim.features].find(a=>a.b.name==='黄色长椅')
 assert.ok(bench?.col&&bench.grab)
 assert.equal(items.pick({prop:bench}),true)
 assert.ok(bench.b.hidden[bench.i]&&!bench.col)
 tick(50,zero,bench.p.clone().addScaledVector(up,1.13))
 assert.ok(items.held.visual.position.y>bench.p.y+.74)
 items.drop();items.undo();tick(4)
 assert.ok(!bench.b.hidden[bench.i]&&bench.col)
 assert.equal(items.hidden.size,0)
})
test('stacked bricks, move, remove, undo, overlapping placements and history limit',()=>{
 reset(xyz(111,234,1.77))
 const wall=[...items.records].filter(x=>x.type==='block')
 assert.equal(wall.length,24)
 const top=wall.at(-1),begin=top.visual.position.clone()
 assert.ok(items.pick({rec:top}))
 tick(62,zero,begin.clone().addScaledVector(up,1.17))
 assert.ok(top.visual.position.y>begin.y+.9)
 items.drop();items.smash({rec:top,p:top.visual.position},left)
 assert.ok(!top.live)
 items.undo();items.undo();tick(10)
 assert.ok([...items.records].some(o=>o.type==='block'&&o.visual.position.distanceTo(begin)<.05))
 const p=xyz(111,234,1.23)
 const brick=items.spawn('block',p,left,null)
 assert.ok(brick);sim.refresh()
 assert.ok(items.proposal('block',p,left,null).blocking)
 items.undo()
 for(let j=0;j<31;j++){items.pick({rec:wall[0]});items.drop()}
 assert.equal(items.history.length,24)
 items.reset();assert.equal(items.history.length,0)
})
test('two water elevations, swimming, buoyancy, water exit, dry footbridge',()=>{
 reset(xyz(42,65,2.51))
 assert.ok(sim.swim)
 let splashes=0
 sim.water.signal=(type,pos)=>{
  assert.ok(pos.isVector3&&type==='splash'&&Number.isFinite(pos.y))
  splashes++
 }
 const things=['ball','crate','block','plank'].map((kind,i)=>items.add(kind,xyz(44+i*1.7,65,1.28)))
 tick(240)
 const h=sim.water.height(42,-65)
 assert.ok(splashes>=4)
 sim.water.signal=()=>{}
 const downward=new V(0,-1,0)
 assert.ok(Math.abs(sim.water.surfaceHit(xyz(42,65,1.6),downward,4).y-h)<.01)
 assert.equal(sim.water.surfaceHit(xyz(42,65,1.6),downward,.8),null)
 assert.ok(Number.isFinite(h)&&Math.abs(sim.pos.y-h)<.22)
 assert.ok(sim.water.height(-556,-225)>3.2)
 for(const j of [0,1,3])assert.ok(Math.abs(things[j].body.translation().y-h)<.18)
 assert.ok(things[2].body.translation().y<h-1.42)
 sim.jump();tick(22);assert.ok(sim.pos.y>h+1)
 tick(430,new V(0,0,3.5))
 assert.ok(sim.grounded&&!sim.swim&&sim.pos.z> -48.5)
 launch(xyz(23.1,18.1,2.54));tick(5)
 assert.ok(sim.grounded&&sim.wade===0)
})
test('stack falls when the bottom crate is removed and undo restores its neighbour',()=>{
 reset(xyz(23.1,18.1,2.54))
 const stack=[...items.records].filter(o=>o.type==='crate')
 const [bottom,top]=stack
 const a=top.visual.position.clone()
 items.smash({rec:bottom,p:bottom.visual.position},left)
 tick(138)
 assert.ok(top.visual.position.y<a.y-.42)
 items.undo();tick(87)
 assert.ok(top.visual.position.distanceTo(a)<.08)
 assert.ok([...items.records].filter(o=>o.type==='crate').length===3)
})
test('dynamic body limit and repeated resets preserve references',()=>{
 reset(xyz(111,234,1.77))
 for(let j=0;j<149;j++)items.add('block',new V(113+j%9,4+Math.floor(j/9),-222),{sleep:true})
 assert.equal(items.records.size,122)
 for(let i=0;i<4;i++)items.reset()
 assert.equal(items.records.size,28)
 assert.equal(items.held,null)
 assert.equal(items.hidden.size,0)
 assert.equal(sim.world.bodies.len(),items.records.size+1)
})
test('no falling through streamed ground on repeated cross-campus transfers',()=>{
 reset(xyz(111,234,1.77));tick(17)
 for(const i of [45,0,14,30,29,13,1,24,45,27]){
  const p=places[i]
  launch(new V(...p.p),p.mode===2);tick(24)
  const blocks=[...items.records].filter(x=>x.type==='block')
  assert.equal(blocks.length,24)
  assert.ok(blocks.every(o=>o.visual.position.y>.2&&o.visual.position.y<1.36))
  assert.equal(blocks.filter(o=>o.visual.position.y>1).length,6)
 }
})
test('attract 24 bricks, move, pause motion, resume, undo and settle',()=>{
 reset(xyz(111,234,1.77));tick(71)
 const wall=[...items.records].filter(x=>x.type==='block')
 const target=xyz(111,240.2,.69),to=target.clone().add(new V(2.2,2.6,0))
 assert.ok(fields.cast('gravity',target))
 assert.ok(fields.attract.objects.length>=24)
 tick(44);fields.move(to);tick(70);fields.release()
 assert.ok(wall.every(o=>o.visual.position.y>1.88))
 assert.ok(fields.cast('hush',to))
 assert.ok(wall.every(o=>o.frozen))
 const frozen=wall.map(o=>o.visual.position.clone())
 tick(95)
 assert.ok(wall.every((o,i)=>o.visual.position.distanceTo(frozen[i])<.0001))
 assert.ok(fields.cast('hush',to))
 assert.ok(wall.every(o=>!o.frozen))
 tick(90)
 assert.ok(wall.some((o,i)=>o.visual.position.distanceTo(frozen[i])>1.28))
 items.undo();tick(8)
 assert.ok(wall.every(o=>o.frozen))
 items.undo();items.undo();tick(74)
 assert.equal(wall.filter(o=>o.visual.position.y>1).length,6)
 assert.ok(wall.every(o=>!o.frozen))
})
test('resonance moves loose bodies, leaves character and frozen objects intact',()=>{
 reset(xyz(111,234,1.77));tick(60)
 const actor=sim.pos.clone(),target=xyz(111,240.2,.69)
 const wall=[...items.records].filter(x=>x.type==='block')
 fields.freeze(wall[0],true);const fixed=wall[0].visual.position.clone()
 assert.ok(fields.cast('pulse',target))
 tick(35)
 assert.ok(wall.some(o=>o.visual.position.y>1.82))
 assert.ok(wall[0].visual.position.distanceTo(fixed)<.005)
 assert.ok(sim.pos.distanceTo(actor)<.06)
 assert.equal(items.edits.base.size,0)
 items.reset();tick(73)
 assert.ok(![...items.records].some(o=>o.frozen))
 assert.ok(!fields.attract&&!fields.spark&&!fields.surge)
})
test('hinged cradle, suspended spring and solver-driven cloth with 19 fixed pins',()=>{
 reset(xyz(131,251.8,2.1));tick(82)
 assert.equal(lab.orbs.length,6);assert.equal(sim.world.impulseJoints.len(),6)
 assert.equal(lab.fabric.numParticles(),266)
 const pins=[...Array(266).keys()].filter(i=>lab.fabric.isParticlePinned(i))
 assert.equal(pins.length,19)
 const first=lab.orbs[0],last=lab.orbs[4],spring=lab.spring.o
 const rest=last.visual.position.clone(),base=spring.visual.position.clone()
 first.body.applyImpulse(new V(-3.22,0,0),true)
 spring.body.applyImpulse(new V(0,-4.1,0),true)
 let swing=0,extent=0
 for(let i=0;i<224;i++){
  tick(1);swing=Math.max(swing,last.visual.position.distanceTo(rest))
  extent=Math.max(extent,Math.abs(spring.visual.position.y-base.y))
 }
 assert.ok(swing>.137&&swing<2.72)
 assert.ok(extent>.21&&extent<.94)
 assert.ok(Math.abs(spring.visual.position.y-base.y)<.11)
 const pt=xyz(133.84,258,1.78),h=sim.ray(xyz(133.84,252,1.78),new V(0,0,-1))
 assert.equal(h?.fabric,lab)
 const anchor=lab.fabric.particlePosition(pins[8])
 lab.grip(pt);lab.dest=pt.clone().add(new V(-.37,.5,1.45))
 tick(62)
 assert.ok(lab.fabric.particlePosition(lab.pin).z> -257.55)
 assert.ok(new V().copy(lab.fabric.particlePosition(pins[8])).distanceTo(anchor)<.001)
 lab.letGo();tick(117)
 assert.ok(lab.fabric.particlePositions().every(Number.isFinite))
 items.undo();tick(2);assert.equal(lab.pin,null)
 for(let i=0;i<4;i++){items.reset();tick(10)}
 assert.equal(sim.world.impulseJoints.len(),6);assert.equal(sim.world.bodies.len(),9)
})
test('equipment and cloth combined, transition away, clean dismantling',()=>{
 const p=xyz(132,258,1.68)
 for(const type of ['gravity','pulse','hush','hush','pulse']){
  assert.ok(fields.cast(type,p));tick(47);fields.release()
  assert.ok(lab.fabric.particlePositions().every(Number.isFinite))
  assert.ok(lab.orbs.every(o=>o.visual.position.distanceTo(p)<8))
 }
 launch(xyz(23.1,18.1,2.54));tick(3);assert.ok(lab.suspended)
 launch(xyz(131,251.8,2.1));tick(4);assert.ok(!lab.suspended)
 launch(xyz(111,234,1.77));items.reset();tick(10)
 assert.equal(sim.world.impulseJoints.len(),0);assert.equal(lab.active,false)
 assert.equal(sim.world.bodies.len(),items.records.size+1)
})
test('material-specific debris, hulls, thin sheets and rebuilding a removed fragment',()=>{
 const p=xyz(110,229,1.23)
 reset(xyz(111,234,1.77))
 const gmat=campus.metadata.materials.findIndex(m=>m[2]===2)
 assert.ok(gmat>=0)
 for(const flavor of ['wire','wood','glass','tile','stone']){
  const chips=items.shards(p,left,.66,[{material:flavor==='glass'?gmat:1,mid:p,area:1}],flavor==='glass'?null:flavor)
  assert.ok(chips.length>7)
  for(const o of chips){
   const g=o.visual.children[0].geometry
   assert.ok(g.attributes.position.array.every(Number.isFinite))
   assert.equal(o.fragment.kind,flavor)
   assert.equal(o.collider.shapeType(),flavor==='wire'?R.ShapeType.Cuboid:R.ShapeType.ConvexPolyhedron)
   if(flavor==='wire')assert.ok(g.index.count>250)
   if(flavor==='glass')assert.ok(o.r.z<.016)
   if(flavor==='wood')assert.ok(o.r.x>o.r.y*2)
  }
  tick(19)
  const gone=chips[0],seed=gone.fragment.seed
  const a=gone.visual.children[0].geometry.attributes.position.array.slice()
  items.smash({rec:gone,p:gone.visual.position},left);items.undo()
  const rebuilt=[...items.records].find(o=>o.fragment?.seed===seed)
  assert.ok(rebuilt&&rebuilt.live)
  assert.deepEqual(rebuilt.visual.children[0].geometry.attributes.position.array,a)
  tick(22)
  items.reset()
 }
})
test('aim at water through empty space and preserve solid bridge priority',()=>{
 const source=xyz(42,65,3.3),v=new V(.071,-1,.31).normalize()
 const hit=sim.water.surfaceHit(source,v,15)
 assert.ok(hit&&Math.abs(hit.y-sim.water.height(hit.x,hit.z))<.001)
 assert.equal(sim.water.surfaceHit(source,v,1.2),null)
 assert.equal(sim.water.surfaceHit(source,up,10),null)
 launch(xyz(23.1,18.1,2.54))
 const down=up.clone().negate(),pt=sim.pos.clone().addScaledVector(up,.56)
 const floor=sim.ray(pt,down,10,true)
 assert.ok(floor?.distance<1.6)
 assert.equal(sim.water.surfaceHit(pt,down,floor.distance),null)
})
test('visible ground detail meshes and 3-D foliage keep a fixed collision footprint',()=>{
 const groves=campus.batches.filter(x=>x.meshes.length===3)
 assert.ok(groves.length>=10)
 for(const tree of groves){
  assert.equal(tree.forms.length,2)
  const n=tree.meshes[1].geometry
  assert.ok(n.attributes.position.array.every(Number.isFinite))
  assert.ok(n.index.array.every(v=>v<n.attributes.position.count))
  assert.ok(n.attributes.matId.array.every(v=>v<campus.metadata.materials.length))
  assert.ok(n.attributes.clothUV.count===n.attributes.position.count)
 }
})
test('at capacity a building edit or new placement cannot evict intact constructions',()=>{
 const p=xyz(175.09,226,-1.75)
 reset(p)
 const total=122-items.records.size
 for(let i=0;i<total;i++){
  const pos=new V(181.9+i%13,1.1,-230-Math.floor(i/13))
  assert.ok(items.add('block',pos,{sleep:true}))
 }
 const initial=[...items.records]
 assert.equal(initial.length,122)
 assert.equal(items.add('ball',p,{voluntary:true}),null)
 assert.ok(items.smash(sim.ray(p,left),left,1.55))
 assert.ok(initial.every(o=>o.live&&items.records.has(o)))
 assert.equal([...items.records].filter(o=>o.fragment).length,0)
 items.undo()
 const target=initial.at(-1)
 items.smash({rec:target,p:target.visual.position},left)
 assert.equal([...items.records].filter(o=>o.fragment).length,1)
 assert.ok(initial.slice(0,-1).every(o=>o.live))
 items.undo()
 assert.equal(items.records.size,122)
 assert.ok(initial.slice(0,-1).every(o=>o.live))
 items.reset()
})
test('twelve dominoes, one impulse and a stable ten-storey toy tower',()=>{
 reset(xyz(141,215,1.72))
 const tiles=[...items.records].filter(o=>o.type.startsWith('pip'))
 const logs=[...items.records].filter(o=>o.type.startsWith('toy'))
 assert.equal(tiles.length,12);assert.equal(logs.length,30)
 tick(130)
 const height=logs.at(-1).visual.position.y
 assert.ok(height>2.22&&tiles.every(x=>x.visual.position.y>.515))
 assert.ok(items.tip());tick(44)
 assert.ok(tiles[0].visual.position.y<.472&&tiles[11].visual.position.y>.51)
 tick(165)
 assert.ok(tiles.every(x=>x.visual.position.y<.45))
 items.undo();tick(82)
 assert.ok(tiles.every(x=>x.visual.position.y>.515))
 assert.ok(Math.abs(logs.at(-1).visual.position.y-height)<.026)
 const block=logs[1]
 assert.ok(items.pick({rec:block}))
 tick(133,zero,block.visual.position.clone().add(new V(2.28,.02,0)))
 items.drop();tick(96)
 assert.ok(block.visual.position.x>143.21)
 items.undo();tick(119)
 assert.ok(block.visual.position.x<141.67&&Math.abs(logs.at(-1).visual.position.y-height)<.031)
 assert.ok(fields.cast('pulse',xyz(141.4,220.78,.51)))
 tick(287)
 assert.ok(logs.filter(o=>o.visual.position.y<.66).length>17)
 items.reset()
})
console.log('Pass',cases.length,'suites ·',places.length,'stops ·',sim.frames,'fixed steps · Rapier',R.version())
} finally {sim.dispose()}
