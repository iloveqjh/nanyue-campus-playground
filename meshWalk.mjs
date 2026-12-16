import {read} from './read.mjs'
import {R,Physics} from './physics.mjs'
import {Vector3 as V} from 'three'
import {xyz} from './packet.mjs'
import {Paint} from './models.mjs'
import {Objects} from './items.mjs'
import assert from 'node:assert/strict'
await R.init()
const c=read(),s=new Physics(c),o=new Objects(s,new Paint(c.metadata.materials))
const dir=new V(1,0,0),drive=new V(3.8,0,0)
function walk(v,n){for(let i=0;i<n;i++)s.step(v)}
let obstructed=0,total=0,ok=0
try{
for(let j=0;j<=64;j++){
 const y=211.68+j*.46
 const start=xyz(175.36,y,-1.75)
 s.teleport(start);o.reset()
 const hit=s.ray(start,dir)
 if(!hit||hit.distance>3.36)continue
 walk(drive,92)
 if(s.pos.x>178.6)continue
 s.teleport(start)
 const h=s.ray(start,dir)
 if(!h||!o.smash(h,dir,1.27))continue
 total++
 walk(new V(),3)
 walk(drive,123)
 if(s.pos.x<180.3){
  const why=[]
  for(let k=0;k<s.motor.numComputedCollisions();k++){
   const a=s.motor.computedCollision(k),q=s.lookups.get(a.collider.handle)
   why.push(q?.cell?.id||q?.prop?.b.name||q?.rec?.type)
  }
  console.log('blocked',y,h?.cell?.id,h?.prop?.b.name,h?.prop?.i,s.pos.x,s.pos.z,why);obstructed++
 }else ok++
 o.undo()
 s.refresh()
 assert.ok(s.ray(start,dir)?.distance<3.36)
}
console.log('panel and pole trial',total,ok,obstructed)
assert.ok(total>40&&obstructed===0)
}finally{s.dispose()}
