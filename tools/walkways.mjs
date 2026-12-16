// Re-sample short pairs of pedestrian lanes with the same Rapier capsule as the game.
import {read} from '../read.mjs'
import {R,Physics} from '../physics.mjs'
import {stops} from '../locations.mjs'
import * as T from 'three'
import {writeFileSync} from 'node:fs'
await R.init()
const scene=read(),sim=new Physics(scene),dest=stops(scene.metadata),v=T.Vector3
const down=new v(0,-1,0),idq=new T.Quaternion(),shape=new R.Capsule(.555,.283)
const lanes=[]
function testPoint(o){
 const h=sim.ray(o,down,4.41,true)
 if(!h||h.prop||h.n.y<.877||h.p.y<sim.water.height(o.x,o.z)+.015)return null
 const p=h.p.clone();p.y+=.917
 if(sim.world.intersectionWithShape(p,idq,shape,R.QueryFilterFlags.ONLY_FIXED,undefined,sim.ch))return null
 return h.p
}
function path(id,o,yaw,priority){
 sim.stream(o,true);sim.refresh()
 let option=null
 const a=new v(-Math.sin(yaw),0,-Math.cos(yaw)),b=new v(Math.cos(yaw),0,-Math.sin(yaw))
 const distances=priority?[5.2,8.2,11.1,3.4]:[0]
 const widths=priority?[2.74,-2.94,4.23,-4.1,-1.33]:[0]
 for(const d of distances)for(const dx of widths){
  const start=o.clone().addScaledVector(a,d).addScaledVector(b,dx)
  const snap=testPoint(start)
  if(!snap||Math.abs(snap.y-(o.y-1.75))>1.25||lanes.some(l=>l.o.distanceTo(snap)<4.45))continue
  for(const theta of [yaw+.15,yaw+Math.PI*.5,yaw-.626,yaw+.676]){
   const dir=new v(-Math.sin(theta),0,-Math.cos(theta))
   const pts=[snap]
   for(const sign of [1,-1]){
    let p=snap
    for(let k=1;k<=18;k++){
     const q=testPoint(p.clone().addScaledVector(dir,.525*sign).add(new v(0,1.38,0)))
     if(!q||Math.abs(q.y-p.y)>.095||lanes.some(l=>l.id===id&&l.pts.some(v=>v.distanceTo(q)<1.43)))break
     if(sign===1)pts.push(q);else pts.unshift(q)
     p=q
    }
   }
   const score=pts.length-.74*d-.734*Math.abs(dx)-Math.abs(theta-yaw)
   if(pts.length>=10&&(!option||score>option.score))option={id,score,pts,o:snap}
   if(pts.length>=35)break
  }
  if(option&&option.pts.length>=35)break
 }
 if(option)lanes.push(option)
}
const priority=[0,13,14,1,15,6,7,8,19,26,2,3,4,9,11,12,17,18,20,21,23,24,25,28,29,35,36,37,38,39,42,43,44,5,0,13,14,15,26,1,6,7]
for(const i of priority)path(i,new v(...dest[i].p),dest[i].yaw,true)
for(const b of scene.batches.filter(b=>b.name==='步行')){
 for(let i=0;i<b.count;i++){
  const p=new v().fromArray(b.poses,i*7)
  if(lanes.some(a=>a.o.distanceTo(p)<9))continue
  const link=dest.map(s=>[s.id,new v(...s.p).distanceTo(p)]).sort((a,b)=>a[1]-b[1])[0]
  if(link[1]<130&&lanes.filter(a=>a.id===link[0]).length<4)path(link[0],p.add(new v(0,1.7,0)),b.poses[i*7+3],false)
 }
}
const coords=p=>p.toArray().map(v=>+v.toFixed(3))
const routes=lanes.map(l=>[l.id,coords(l.pts[0]),coords(l.pts.at(-1)),l.pts.map(v=>+v.y.toFixed(3))])
writeFileSync('cache/strolls.json',JSON.stringify(routes))
console.log(lanes.length,lanes.map(l=>l.id+':'+l.pts.length).join(' '),routes.filter(r=>!r[0]).map(r=>r.slice(0,3)))
sim.dispose()
