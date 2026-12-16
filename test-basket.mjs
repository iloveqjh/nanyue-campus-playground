import assert from 'node:assert/strict'
import {Vector3 as V} from 'three'
import {read} from './read.mjs'
import {R,Physics} from './physics.mjs'
import {Paint,createProps} from './models.mjs'
import {arc,toss,baskets,crossing,track} from './basket.mjs'
await R.init()
const campus=read(),s=new Physics(campus),zero=new V(),Y=new V(0,1,0)
const hoops=baskets(campus),ball=createProps(new Paint(campus.metadata.materials)).ball
assert.equal(hoops.length,18)
assert.equal(crossing(new V(1,-.32,1),new V(1,.23,1),new V(1,0,1)),Infinity)
assert.ok(crossing(new V(.1,.2,0),new V(-.2,-.4,0),zero)<.001)
let made=0,hit=0,miss=0,high=0,worst=0
try{
 for(const [i,rim] of hoops.entries()){
  const {center,normal,side}=rim
  s.teleport(center.clone().addScaledVector(normal,5.6).addScaledVector(Y,-1.16))
  const live=[...s.features].find(x=>x.b===rim.batch&&x.i===i)
  assert.ok(live?.col)
  const before=s.world.bodies.len()
  for(const [range,x,bias] of [[4.18,0,0],[4.81,-2.51,.026],[6.88,2.857,0],[6.334,-2.4,.068],[4.52,0,1.42],[4.82,-.81,.192]]){
   const from=center.clone().addScaledVector(normal,range).addScaledVector(side,x).addScaledVector(Y,-1.457)
   const target=center.clone().addScaledVector(side,bias)
   const shot=toss(s,ball,from,arc(from,target))
   let crossingDistance=Infinity,pass=false
   for(let j=0;j<135;j++){
    s.step(zero)
    const d=track(shot,center)
    if(d!=null){crossingDistance=d;made++}
    if(shot.scored&&shot.prev.y<center.y-.523)pass=true
   }
   if(bias<.1){
    worst=Math.max(worst,crossingDistance)
    if(!pass)console.log('miss',i,range,bias,shot.hit,shot.prev.toArray(),crossingDistance)
    assert.ok(pass&&crossingDistance<.119)
    high++
   }
   if(bias===1.42){assert.equal(shot.scored,false);miss++}
   if(bias===.192&&shot.hit)hit++
   s.world.removeRigidBody(shot.body)
   assert.equal(s.world.bodies.len(),before)
  }
 }
 console.log('scored',made,'ideal',high,'deliberate misses',miss,'rim contacts',hit,'worst',worst)
 assert.equal(miss,18)
 assert.equal(high,72)
 assert.equal(hit,18)
 console.log('PASS all hoops, free net, rim deflection, misses, cleanup')
}finally{s.dispose()}