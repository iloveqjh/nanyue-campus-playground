// Check the skinned surface in addition to matrices. A morph that switches
// from relative to absolute can produce valid matrices and a broken mesh.
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {family} from './family-data.mjs'

import {Kin} from './kin.mjs'
const quick=process.argv.includes('--quick')
const samples=quick?5:16
const probe=process.argv.includes('--probe')
const rows=Object.values(family)
assert.equal(rows.length,20)
// In particular, start with a different body to exercise a fresh procedural base.
rows.unshift(...rows.splice(15,1))
let total=0,verts=0
for(const d of rows){
 const rig=new Kin(null,{id:d.id})
 const m=rig.mesh,g=m.geometry,{position,skinIndex,skinWeight}=g.attributes
 assert.ok(g.morphTargetsRelative)
 assert.ok(g.index.count%3===0)
 assert.ok(g.index.array.every(i=>i<position.count))
 for(const a of [...Object.values(g.attributes),...Object.values(g.morphAttributes).flat()]){
  assert.ok(a.array.every(Number.isFinite),d.id+'/'+a.name)
  assert.equal(a.count,position.count)
 }
 for(let i=0;i<position.count;i++){
  const j=4*i
  let weight=0
  for(let q=j;q<j+4;q++){
   assert.ok(skinIndex.array[q]<rig.bones.length)
   weight+=skinWeight.array[q]
  }
  assert.ok(Math.abs(weight-1)<1e-5)
 }
 const point=new Vector3(),report={}
 const stats=[]
 for(const [label,stride,low,emote,air,swim] of [
  ['idle',0,0,0,0,0],['run',1,0,0,0,0],['low',.48,1,0,0,0],['call',0,0,1,0,0],['crouch',0,1,1,0,0],['swim',.68,0,0,1,1],['leap',.32,0,0,1,0]
 ]){
  let bottom=2,top=-1,extent=0,hover=-3,loss=4
  for(let i=0;i<samples;i++){
   const t=i*2.88/samples
   rig.g.rotation.y=Math.sin(t)*1.37
   rig.animate(.74+t,t*2.17,stride,low,emote,t,air,swim,i===1?1:0,i%2)
   rig.g.updateMatrixWorld(true)
   assert.ok(rig.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)))
   let floor=3,head=-1
   for(let k=0;k<position.count;k+=quick?13:3){
    m.getVertexPosition(k,point)
    floor=Math.min(floor,point.y)
    head=Math.max(head,point.y)
    extent=Math.max(extent,Math.abs(point.x),Math.abs(point.z))
    verts++
   }
   bottom=Math.min(bottom,floor);top=Math.max(top,head)
   hover=Math.max(hover,floor);loss=Math.min(loss,head-floor)
   total++
  }
  if(!probe){
   for(const v of [extent,top,bottom,loss])assert.ok(Number.isFinite(v))
   assert.ok(extent<1.79&&top<2.6&&bottom>-.61&&loss>.296,d.id+' '+label+' '+[bottom,top,extent,loss])
   if(label==='idle')assert.ok(top>d.height*.74&&top<d.height*1.331,d.id+' idle height '+top)
  }
  report[label]=[bottom,hover,top,extent,loss]
  stats.push([bottom,hover].map(x=>Math.round(x*1000)).join('/'))
 }
 console.log(d.id.padEnd(10),stats.join(' '),':',report.idle[2].toFixed(3))
 rig.dispose()
}
console.log('PASS',rows.length,'actors',total,'poses',verts,'transformed vertices (mm min/max of lowest point by gait above)')