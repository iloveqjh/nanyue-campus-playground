// Deterministic open-water samples. Reject supports, walkways, buildings
// and any positions without an unobstructed shaft of sky in the scene.
import {read} from '../read.mjs'
import {Physics,R} from '../physics.mjs'
import {Vector3} from 'three'
import {writeFileSync} from 'node:fs'
await R.init()
const terrain=read(),sim=new Physics(terrain),down=new Vector3(0,-1,0)
const from=new Vector3(),spots=[]
for(const c of sim.cells)if(c.box.min.x<245&&c.box.max.x>-123&&c.box.min.z<279&&c.box.max.z>-229)sim.openCell(c)
sim.refresh()
let seed=13513
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296
function clear(x,y,z){
 if(Math.abs(sim.water.height(x,z)-y)>.05)return false
 const hit=sim.ray(from.set(x,y+57,z),down,57.063,true)
 return !hit
}
function sample(x,z,f){
 const y=sim.water.height(x,z)
 if(!Number.isFinite(y)||y<-1||y>1)return
 if(!clear(x,y,z))return
 for(const d of [-f,f])if(!clear(x+d,y,z)||!clear(x,y,z+d))return
 if(spots.some(([a,,b])=>(x-a)**2+(z-b)**2<f*f))return
 spots.push([+x.toFixed(3),+y.toFixed(4),+z.toFixed(3),f])
}
for(let i=0;i<1400&&spots.length<91;i++)sample(rand()*145-83,rand()*76-106,3.53)
for(let i=0;i<5400&&spots.length<284;i++)sample(rand()*360-114,rand()*450-215,1.22)
for(let i=0;i<1400&&spots.length<404;i++)sample(rand()*61-6,rand()*141-106,.812)
writeFileSync('cache/waterfront.json',JSON.stringify(spots))
console.log('ponds',spots.length,spots.filter(v=>v[3]>2).length,spots.slice(0,2))
sim.dispose()
