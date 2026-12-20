import {read} from './read.mjs'
import {R,Physics} from './physics.mjs'
import {Vector3 as V} from 'three'
import {addClassrooms} from './classroom05.mjs'
import assert from 'node:assert/strict'

await R.init()
const c=read()
addClassrooms(c)
const sim=new Physics(c)
const range=(n,dx=0,dz=0)=>{
 const wish=new V(dx,0,dz)
 for(let i=0;i<n;i++)sim.step(wish)
}
const turnTo=(z)=>{
 const speed=Math.sign(z-sim.pos.z)*3.35
 for(let j=0;j<245&&Math.abs(sim.pos.z-z)>.168;j++)range(1,0,speed)
 range(14)
 assert.ok(Math.abs(sim.pos.z-z)<.19)
}
const info=()=>sim.pos.toArray().map(a=>a.toFixed(3)).join(' ')
try{
 assert.equal(c.classDoors.length,4)
 for(const i of [0,1,2,3]){
  const [x,y,z]=c.classDoors[i].center
  const entry=c.classDoors[i-i%2].center[2]
  sim.teleport(new V(5.1,1.76,entry));sim.refresh();range(13)
  console.log(i,'start',info())
  range(93,-3.5);range(12)
  console.log('hall',info())
  assert.ok(Math.abs(sim.pos.x-.3)<.25&&Math.abs(sim.pos.y-1.64)<.08)
  if(i%2)turnTo(z)
  console.log("on-turn",info());assert.ok(Math.abs(sim.pos.z-z)<.19)
  const col=sim.link(R.ColliderDesc.cuboid(.036,1.17,.64).setTranslation(x,y,z),{})
  sim.refresh()
  range(30,-3.4);range(10)
  console.log('closed',info())
  assert.ok(sim.pos.x>x+.3&&sim.pos.x<x+.4)
  col.setEnabled(false)
  const swung=sim.link(R.ColliderDesc.cuboid(.64,1.17,.036).setTranslation(x-.64,y,z+.64),{})
  sim.refresh()
  range(90,-3.4);range(12)
  console.log('inside',info())
  assert.ok(sim.pos.x < -5.3 && Math.abs(sim.pos.z-z)<.19)
  range(109,3.4);range(12)
  console.log('hall',info())
  if(i%2)turnTo(entry)
  range(88,3.5);range(12)
  console.log('outside',info())
  assert.ok(sim.pos.x>4.6&&Math.abs(sim.pos.z-entry)<.19&&sim.grounded)
  swung.setEnabled(false)
 }
}finally{sim.dispose()}
