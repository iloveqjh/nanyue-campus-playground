const {start}=require('./driver.cjs'),assert=require('node:assert/strict')
;(async()=>{
 const {b,p,send,report,errors,snap}=await start({channel:'msedge',lobby:true,w:1420,h:848})
 try{
  await p.locator('#play').click()
  const inspect=()=>send(g=>g.walkers.active.map(a=>[a.id,+(a.d.toFixed(1)),...a.p.toArray().map(x=>+x.toFixed(2)),a.checked]))
  await p.waitForTimeout(550)
  const before=await inspect()
  await snap('qa/square')
  await p.waitForTimeout(920);const after=await inspect()
  console.log('stroll',before.slice(0,2),after.slice(0,2))
  assert(after.length>=2)
  await send(g=>{
   const a=g.walkers.active[0]
   const p=a.p.clone();p.z+=2.85;p.y+=1.15;g.sim.teleport(p,false)
   g.pitch=-.14;g.yaw=g.face=0;g.setMode(1)
  })
  await p.waitForTimeout(370);await p.keyboard.press('y')
  await p.waitForTimeout(340);await snap('qa/chat')
  console.log('chat',await send(g=>[g.walkers.closest?.name,g.walkers.messageTo,g.walkers.t]))
  assert(await p.locator('#speech').isVisible())
  for(const id of [14,4,26,7,13]){
   await send((g,i)=>g.go(i,true),id);await p.waitForTimeout(370)
   console.log('at',id,(await inspect()).length)
   await snap('qa/stroll'+id)
  }
  assert.equal(errors.length,0)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
