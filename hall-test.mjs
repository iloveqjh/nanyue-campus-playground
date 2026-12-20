// Fixed-step navigation on the shipped colliders. No pixels needed here.
import {R,Physics,STEP} from './physics.mjs'
import {read} from './read.mjs'
import {Residence} from './residence.mjs'
import {loadRoomKit} from './room-kit.mjs'
import {levelRooms,floorY} from './residence-plan.mjs'
import * as T from 'three'
import fs from 'node:fs'
import assert from 'node:assert/strict'
await R.init()
const campus=read(),s=new Physics(campus)
globalThis.createImageBitmap=async()=>null
const kit=await loadRoomKit(fs.readFileSync('cache/dorm05.pack.gz','base64'))
const g={scene:new T.Scene(),sim:s,world:{campus,u:{dark:{value:0},amber:{value:0}},extras:[],invalidate(){}},rift:{},course:{},trials:{},cameraDir:new T.Vector3()}
const x=new Residence(g,kit),v=new T.Vector3()
const tick=(n,dir=new T.Vector3())=>{for(let j=0;j<n;j++){x.fixed(STEP);s.step(dir)}}
const hit=k=>{assert(x.key(k),'interaction '+k);tick(38)}
let total=0
for(const b of campus.halls){
 const here=()=>s.pos.clone().applyMatrix4(b.inv)
 const move=(dx,dz,n)=>{v.set(dx,0,dz).transformDirection(b.mat).multiplyScalar(3);g.cameraDir.copy(v).normalize();tick(n,v);tick(21)}
 x.reset();b.entry.target=b.lift.target=0;tick(36)
 s.teleport(b.point(0,1.95,4))
 move(0,-1,114)
 assert(Math.abs(here().z-.54)<.06,b.id+' entry '+here().toArray())
 hit('KeyE');move(0,-1,121)
 assert(Math.abs(here().z+4.45)<.06,b.id+' elevator '+here().toArray())
 hit('KeyE');move(0,-1,26)
 const n=2+b.index%5
 hit('Digit'+n);tick(263)
 assert(x.floor===n&&s.grounded&&Math.abs(here().y-floorY(n)-.88)<.04,b.id+' lift failed '+here().toArray())
 move(0,1,68)
 assert(Math.abs(here().z+2.35)<.3,b.id+' exit '+here().toArray())
 if(b.id==='A5'||b.id==='A8'){
  move(-1,0,44)
  assert(here().x<-1.8,'kitchen '+here().toArray())
  move(1,0,44)
  for(const r of x.rooms){
   // Isolate each threshold so that a failure identifies one numbered door.
   s.teleport(r.center.clone().add(new T.Vector3(-r.side,0,0).transformDirection(b.mat).multiplyScalar(1.32)))
   move(r.side,0,38)
   assert(Math.abs(here().x)<1.14,'closed '+r.number)
   hit('KeyE');move(r.side,0,78)
   assert(here().x*r.side>4.3,'entry '+r.number+' '+here().toArray())
   move(-r.side,0,78)
   assert(here().x*r.side<1.19,'exit '+r.number+' '+here().toArray())
  }
  s.teleport(b.point(0,floorY(n)+1.16,-2.35))
 }
 move(0,-1,80)
 assert(here().z<-5.3,b.id+' return '+here().toArray())
 hit('Digit1');tick(268);move(0,1,248)
 assert(s.grounded&&here().z>3.41&&x.floor===1,b.id+' discharge '+here().toArray())
 // A door opening must not also let the player phase through either jamb or side wall.
 for(const side of [-1,1]){
  s.teleport(b.point(side*1.78,1.95,3.5));move(0,-1,95)
  assert(here().z>.65&&here().z<.92,b.id+' jamb '+side+' '+here().toArray())
  s.teleport(b.point(0,1.95,-2.35));move(side,0,68)
  assert(here().x*side>1.57&&here().x*side<1.74,b.id+' side wall '+side+' '+here().toArray())
 }
 for(let j=2;j<=6;j++)total+=levelRooms(b,j).length
 console.log(b.id,'floor',n,'return OK')
}
assert.equal(total,1235)
console.log('PASS',total,'planned doors, 20 return trips, 40 jambs, 40 side walls, 31 room thresholds, two kitchens',s.frames,'steps')
s.dispose()