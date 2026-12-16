// Physical regression with the actual court, in metres, at the game tick rate.
import assert from 'node:assert/strict'
import {Vector3 as V,Quaternion as Q} from 'three'
import {read} from './read.mjs'
import {xyz} from './packet.mjs'
import {R,Physics,STEP} from './physics.mjs'
import {Paint} from './models.mjs'
import {Objects} from './items.mjs'
await R.init()
const c=read(),s=new Physics(c),items=new Objects(s,new Paint(c.metadata.materials))
const step=()=>s.step(new V()),up=new V(0,1,0),down=new V(0,-1,0)
const bounces=[]
items.signal=(type,p,material,amount)=>{if(type==='bounce')bounces.push({material,amount,t:s.frames})}
const all=[]
try{
 s.teleport(xyz(183.8,214.65,-1.33))
 for(const [x,z] of [[187.2,214.65],[188.5,219],[191.4,217],[185.3,222.6],[193.1,226.34]]){
  const hit=s.ray(xyz(x,z,.03),down,6,true)
  assert.ok(hit&&hit.n.y>.997,'flat court')
  const h=hit.p.y,r=items.prototypes.ball.half[0]
  const ball=items.add('ball',hit.p.clone().addScaledVector(up,1.8+r))
  const curve=[]
  let count=0
  bounces.length=0
  for(let j=0;j<172;j++){
   step()
   const y=ball.body.translation().y-r-h
   if(y<.046)count++
   curve.push(y)
  }
  const peaks=curve.filter((y,j)=>y>.03&&curve[j-1]<y&&curve[j+1]<=y)
  const min=Math.min(...curve)
  console.log('drop',x,z,'y',h.toFixed(4),'rebound',peaks.slice(0,4).map(q=>q.toFixed(4)).join(' '),'min',min.toFixed(4))
  console.log('bounces',bounces.map(b=>b.amount.toFixed(2)).join(' '))
  {
   assert.ok(bounces.length>=3&&bounces.every(b=>b.material==='ball'))
   for(let k=1;k<3;k++){
    assert.ok(bounces[k].amount<bounces[k-1].amount)
    assert.ok(bounces[k].t-bounces[k-1].t>12)
   }
   assert.ok(count>1&&peaks[0]>=1.035&&peaks[0]<=1.085,'basket rebound')
   assert.ok(peaks[0]>peaks[1]&&peaks[1]>peaks[2]&&min>-.055)
  }
  all.push(peaks[0])
  items.remove(ball)
 }
 console.log('mean',all.reduce((a,b)=>a+b)/all.length)
 s.teleport(xyz(42,65,2.51))
 const things=['ball','crate','block','plank'].map((kind,i)=>{
  const where=xyz(44+i*2.36,65,1.28)
  const o=items.add(kind,where,{q:new Q().setFromAxisAngle(new V(0,0,1),kind==='plank'?.611:kind==='crate'?.765:0)})
  return [o,s.water.height(where.x,where.z)]
 })
 for(let j=0;j<655;j++)step()
 for(const [o,h] of things){
  const tilt=Math.acos(Math.min(1,Math.abs(up.clone().applyQuaternion(o.body.rotation()).y)))
  const height=o.body.translation().y-h
  const speed=new V().copy(o.body.linvel()).length()
  console.log(o.type,'surface delta',height.toFixed(4),'tilt (degrees)',(tilt*180/Math.PI).toFixed(2),'speed',speed.toFixed(4))
  {
   if(o.type==='plank')assert.ok(tilt<.034&&Math.abs(height)<.015&&speed<.025)
   if(o.type==='ball')assert.ok(height>0&&height<.13)
   if(o.type==='crate')assert.ok(Math.abs(height)<.142)
   if(o.type==='block')assert.ok(height< -1.31)
  }
 }
 console.log('PASS',s.frames,'steps @',1/STEP,'Hz')
}finally{s.dispose()}