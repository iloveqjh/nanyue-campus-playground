// Standalone covered bridge. The west apron branches before the ADM facade.
import {read} from './read.mjs'
import {Physics,R} from './physics.mjs'
import {Vector3} from 'three'
import assert from 'node:assert/strict'
import paths from './cache/strolls.json' with {type:'json'}
await R.init()
const c=read(),s=new Physics(c),p=s.pos
const at=()=>p.toArray().map(x=>+x.toFixed(2))
const walk=(axis,goal,speed=3)=>{
 const sign=Math.sign(goal-p[axis]),dir=new Vector3()
 dir[axis]=sign*speed
 for(let i=0;i<1850&&sign*(goal-p[axis])>.16;i++){
  s.step(dir)
  assert(!s.swim,'underwater on approach near '+at())
 }
 for(let i=0;i<28;i++)s.step(new Vector3())
 console.log(axis,goal,at(),s.grounded)
 assert(Math.abs(p[axis]-goal)<.38&&s.grounded&&!s.swim,'blocked near '+at()+' heading to '+axis+'='+goal)
}
try{
 const down=new Vector3(0,-1,0),west=new Vector3(-1,0,0)
 s.teleport(new Vector3(-15.8,1.7,105.6));s.refresh()
 function groundPath(length,x,z,dx,dz){
  let last
  for(let i=0;i<length;i++){
   const h=s.ray(new Vector3(x+i*dx,2.68,z+i*dz),down,3,true)
   assert(h&&h.p.y>=.18&&h.p.y<.72,'gap or old deck at '+[x+i*dx,z+i*dz])
   if(last!=null)assert(Math.abs(h.p.y-last)<.154,'step '+[h.p.y,last])
   last=h.p.y
  }
 }
 for(const dz of [-.62,0,.62])groundPath(139,-.16,105.6+dz,-.2,0)
 for(const side of [-1,1])groundPath(37,-27.55,105.6,0,side*.33)
 const walkers=paths.filter(route=>route[0]===5)
 assert.equal(walkers.length,2)
 for(const [,a,b,heights] of walkers){
  const from=new Vector3(...a),to=new Vector3(...b)
  heights.forEach((height,i)=>{
   const {x,z}=from.clone().lerp(to,i/(heights.length-1))
   // A point probe can hit the joint between wooden boards. A foot spans it.
   const floor=Math.max(...[-.015,0,.015].map(dx=>s.ray(new Vector3(x+dx,2.68,z),down,3,true)?.p.y??-Infinity))
   assert(Math.abs(floor-height)<.01,'walker height at '+[x,z,height,floor])
  })
 }
 for(const z of [104.6,105.6,106.6]){
  const wall=s.ray(new Vector3(-24.01,2.05,z),west,10,true)
  assert(wall&&wall.p.x< -30,'missing wall or blocked apron at '+z)
 }
 for(const k of [0,-1,1]){
  s.teleport(new Vector3(6.16,1.27,105.6+k*1.38));s.refresh()
  walk('x',-29.88)
  for(let i=0;i<92;i++)s.step(new Vector3(-3,0,0))
  assert(p.x> -32.5&&p.x< -30&&!s.swim,'walked into building '+at())
  walk('x',6.1)
 }
 for(const side of [-1,1]){
  s.teleport(new Vector3(6.16,1.27,105.6));s.refresh()
  walk('x',-29.66)
  walk('z',side<0?68:137)
  walk('z',105.6)
  walk('x',6.1)
 }
 for(const side of [-1,1])for(const x of [-23.51,-18.6,-15.8,-8.15]){
  s.teleport(new Vector3(x,1.58,105.6));s.refresh()
  for(let i=0;i<100;i++)s.step(new Vector3(0,0,side*3.4))
  assert(Math.abs(p.z-105.6)<1.85&&s.grounded&&!s.swim,'rail gap '+at())
 }
 console.log('PASS bridge, 491 ground samples, three wall checks, both banks and rails',s.frames,'steps')
}finally{s.dispose()}
