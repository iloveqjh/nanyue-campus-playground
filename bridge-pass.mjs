// Cross the former wall and both stair landings in both directions.
import {read} from './read.mjs'
import {Physics,R} from './physics.mjs'
import {Vector3} from 'three'
import assert from 'node:assert/strict'
await R.init()
const c=read(),s=new Physics(c),p=s.pos
const at=()=>p.toArray().map(x=>+x.toFixed(2))
const walk=(axis,goal,speed=3)=>{
 const sign=Math.sign(goal-p[axis]),dir=new Vector3()
 dir[axis]=sign*speed
 for(let i=0;i<1850&&sign*(goal-p[axis])>.16;i++)s.step(dir)
 for(let i=0;i<28;i++)s.step(new Vector3())
 console.log(axis,goal,at(),s.grounded)
 assert(Math.abs(p[axis]-goal)<.38&&s.grounded&&!s.swim,'blocked near '+at()+' heading to '+axis+'='+goal)
}
try{
 for(const k of [0,-1,1]){
  s.teleport(new Vector3(6.16,1.27,105.6+k*1.38));s.refresh()
  walk('x',-54.7)
  walk('x',6.1)
 }
 for(const side of [-1,1]){
  s.teleport(new Vector3(6.16,1.27,105.6));s.refresh()
  walk('x',-29.66)
  walk('z',side<0?68:137)
  walk('z',105.6)
  walk('x',6.1)
 }
 console.log('PASS bridge, through arcade, two side stairs and path returns',s.frames,'steps')
}finally{s.dispose()}
