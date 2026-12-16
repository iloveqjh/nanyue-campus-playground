// Create an isolated tile using the puzzle adjacency graph and check the
// entire chain is a single reversible edit, including Rapier ownership.
const {start}=require('./driver.cjs'),assert=require('node:assert/strict')
;(async()=>{
 const {b,p,send,snap,errors,requests}=await start({channel:'msedge',lobby:true,w:1360,h:768})
 const wait=t=>p.waitForTimeout(t)
 try{
  await p.locator('#lobby [data-rift=split]').click();await wait(700)
  const initial=await send(g=>[g.sim.world.bodies.len(),g.sim.world.colliders.len(),g.sim.lookups.size,g.rift.stage.bays.length])
  assert.equal(initial[3],112)
  const chain=await send(g=>{
   const s=g.rift.stage,p=s.bays.find(a=>a.level===6&&a.column===1&&a.row===1)
   for(const e of p.links){
    e.hp=1
    s.impact(0,null,{bay:e})
   }
   return [!!p.col,s.history.at(-1).list.length,s.loose().length,s.fragments.filter(e=>e.block).length]
  })
  console.log('chain',initial,chain)
  assert(!chain[0]&&chain[1]>=2&&chain[2]===0&&chain[3]>0)
  await wait(1010);await snap('qa/dropped')
  await p.keyboard.press('z');await wait(230)
  assert(await send(g=>g.rift.stage.bays.find(a=>a.level===6&&a.column===1&&a.row===1).col!=null&&g.rift.stage.fragments.length===0))
  await p.keyboard.press('r');await wait(360)
  const reset=await send(g=>[g.sim.world.bodies.len(),g.sim.world.colliders.len(),g.sim.lookups.size,g.rift.stage.bays.filter(p=>p.col).length])
  assert.deepEqual(reset,initial)
  const batch=await send(g=>{
   const s=g.rift.stage,n=s.bays.length
   for(let i=0;i<6;i++){
    for(const p of s.bays.filter(a=>a.level===0)){
     p.hp=1;s.impact(0,null,{bay:p})
    }
    if(s.fragments.length>52||s.bays.some(a=>a.col))throw Error('invalid limit or detached tile')
    while(s.undo()){}
    if(s.bays.filter(a=>a.col).length!==n)throw Error('missing tiles')
    s.rebuild()
   }
   return [g.sim.world.bodies.len(),g.sim.world.colliders.len(),g.sim.lookups.size,s.bays.length]
  })
  assert.deepEqual(batch,initial)
  console.log('PASS 6 cycles, live shards capped, bodies and collider lookup counts restored',batch)
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

