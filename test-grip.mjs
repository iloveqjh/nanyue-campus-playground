import assert from 'node:assert/strict'
import {Vector3 as V,Quaternion as Q} from 'three'
import {read} from './read.mjs'
import {xyz} from './packet.mjs'
import {R,Physics} from './physics.mjs'
import {Paint} from './models.mjs'
import {Objects} from './items.mjs'
import {displaced} from './displacement.mjs'
import {stops} from './locations.mjs'
const zero=new V(),up=new V(0,1,0)
// Compare volume and centroid against a completely separate voxel quadrature.
let maxFraction=0,maxCentroid=0,n=0
for(const dims of [[.73,.089,.21],[.29,.32,.31],[.33,.15,.18]]){
 const r=new V(...dims)
 for(let i=0;i<16;i++){
  const q=new Q().setFromAxisAngle(new V(Math.cos(i*19),Math.sin(i*7),.637).normalize(),i*.371)
  const vertical=up.clone().applyQuaternion(q.clone().invert())
  const h=Math.abs(vertical.x*r.x)+Math.abs(vertical.y*r.y)+Math.abs(vertical.z*r.z)
  const level=h*.613*Math.sin(i*2.19)
  const {fraction,offset}=displaced(r,q,level)
  let hits=0,sum=new V(),p=new V()
  const dim=48
  for(let j=0;j<dim**3;j++){
   p.set(((j%dim+.5)/dim)*2-1,((Math.floor(j/dim)%dim+.5)/dim)*2-1,((Math.floor(j/(dim*dim))+.5)/dim)*2-1)
   p.multiply(r).applyQuaternion(q)
   if(p.y<level){hits++;sum.add(p)}
  }
  maxFraction=Math.max(maxFraction,Math.abs(fraction-hits/dim**3))
  maxCentroid=Math.max(maxCentroid,sum.multiplyScalar(1/hits).distanceTo(offset))
  assert.equal(displaced(r,q,h+.001).fraction,1)
  assert.equal(displaced(r,q,-h-.001).fraction,0)
  assert.ok(Math.abs(1-fraction-displaced(r,q,-level).fraction)<1e-8)
  n++
 }
}
assert.ok(maxFraction<.003)
assert.ok(maxCentroid<.002)
const cap=displaced(new V(.12,.12,.12),new Q(),0,true)
assert.ok(cap.fraction===.5&&Math.abs(cap.offset.y+.045)<1e-9)
console.log('PASS submerged centroid',n,'orientations, samples',n*48**3,'peak errors',maxFraction,maxCentroid)
await R.init()
const c=read(),s=new Physics(c),items=new Objects(s,new Paint(c.metadata.materials))
const run=(n,goal=null)=>{for(let j=0;j<n;j++)s.step(zero,goal)}
const speed=v=>new V().copy(v).length()
try{
 s.teleport(xyz(188.5,219,-1.5));run(6)
 const origin=xyz(190.5,218,-.4),goal=origin.clone().add(new V(1.44,.64,0))
 function handleTrial(type,offset){
  const o=items.add(type,origin)
  assert.ok(items.pick({rec:o,p:origin.clone().add(offset)}))
  run(6,goal)
  const d=o.visual.position.distanceTo(origin)
  const spin=speed(o.body.angvel())
  run(72,goal)
  const error=items.handle.point.distanceTo(goal)
  assert.ok(error<.035,'target tolerance '+type+': '+error)
  items.drop(new V(0,1,-8))
  const released=o.body.angvel()
  assert.ok(speed(released)<12.11)
  items.undo();run(1)
  assert.ok(o.visual.position.distanceTo(origin)<.02)
  items.remove(o)
  console.log('PASS grip',type,'travel in 100ms',d.toFixed(3),'spin',spin.toFixed(3),'position error',error.toFixed(5))
  return {d,spin,released}
 }
 const ball=handleTrial('ball',zero),crate=handleTrial('crate',zero)
 assert.ok(ball.d>crate.d+.147)
 assert.ok(ball.released.x>1&&Math.abs(ball.released.y)<.01)
 const a=handleTrial('plank',new V(.714,0,0)),b=handleTrial('plank',zero)
 assert.ok(a.spin>b.spin+.057)
 const wall=s.link(R.ColliderDesc.cuboid(.1,3,2).setTranslation(origin.x+.797,origin.y,origin.z),{})
 const o=items.add('crate',origin)
 assert.ok(items.pick({rec:o}))
 run(92,origin.clone().add(new V(5.2,0,0)))
 assert.equal(items.held,null)
 assert.ok(o.visual.position.x<origin.x+.54)
 assert.equal(o.body.gravityScale(),1)
 items.remove(o);s.lookups.delete(wall.handle);s.world.removeCollider(wall,false)
 console.log('PASS collision release')
 // Catch floating stationery when a desk is picked up, smashed or restored.
 const places=stops(c.metadata)
 for(const [name,id] of [['学生桌椅',11],['电脑工位',12],['阅览桌',4]]){
  const spot=new V(...places[id].p)
  s.teleport(spot);run(4)
  const b=c.batches.find(x=>x.name===name),content=b.deskContents
  const draw=()=>b.draw(spot,1,false,null)
  draw()
  const count=content.mesh.geometry.drawRange.count
  const prop=[...s.features].find(a=>a.b===b&&content.present[a.i]&&content.part(a.i))
  assert.ok(prop&&prop.col,name)
  if(prop.grab){
   assert.ok(items.pick({prop,p:prop.p}))
   const part=items.held.visual.children[0].children[0]
   assert.ok(part&&part.geometry.index.count)
   part.geometry.computeBoundingBox()
   assert.ok(part.geometry.boundingBox.max.y<1.34&&part.geometry.boundingBox.min.y>.22)
   draw()
   assert.ok(content.mesh.geometry.drawRange.count<count)
   assert.equal(content.present[prop.i],0)
   items.drop();items.undo();run(1);draw()
   assert.equal(content.mesh.geometry.drawRange.count,count)
  }
  assert.ok(items.smash({prop,p:prop.p},up,.65));run(1);draw()
  assert.equal(content.present[prop.i],0)
  items.undo();run(2);draw()
  assert.equal(content.mesh.geometry.drawRange.count,count)
  console.log('PASS shared desk dressing',name,'visible indices',count)
 }
}finally{s.dispose()}