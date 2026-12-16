// Collect checkpoint and collision evidence from a deterministic controller,
// steering and jumping with normal motion constraints. No teleports or scoring shortcuts.
const {start}=require('./driver.cjs'),assert=require('node:assert/strict')
;(async()=>{
const {b,p,send,snap,report,errors,requests}=await start({channel:'msedge',lobby:true,w:1420,h:830})
try{
 await p.locator('#allTrials').click();await snap('qa/trials07')
 await p.locator('[data-run=parkour]').click();await p.waitForTimeout(2180)
 await snap('qa/course')
 await p.keyboard.down('w');await p.waitForTimeout(2010);await p.keyboard.up('w')
 console.log('fall',await send(g=>[g.course.falls,g.course.index,g.course.penalty,g.sim.pos.toArray(),g.locked]))
 await p.waitForTimeout(1010)
 await p.keyboard.press('r')
 await send(g=>{
  const original=g.wish.bind(g);g.queries=[]
  g.wish=dt=>{
   const c=g.course,s=g.sim
   if(!c.active||c.index>=17)return original(dt)
   if(c.falls>5)return original(dt)
   const here=c.cells[c.index],next=c.cells[c.index+1],p=next.p.clone()
   if(next.kind==='slide')p.x=next.home.x+Math.cos((c.t+.86)*1.4+next.i)*1.69
   const diff=p.sub(s.pos);diff.y=0
   const dist=diff.length(),r=g.course.index
   if(dist>.25){
    g.face=g.yaw=Math.atan2(-diff.x,-diff.z)
    g.keys.add('KeyW')
   }else g.keys.delete('KeyW')
   const traveled=Math.hypot(here.p.x-s.pos.x,here.p.z-s.pos.z)
   if(s.grounded){if(traveled>1.22&&dist<Math.hypot(here.p.x-next.p.x,here.p.z-next.p.z)-.95&&here.kind!=='spring')c.jump()}
   else if(s.vel.y<-.45&&c.extra&&dist>1.8)c.jump()
   const res=original(dt)
   if(g.samples!==r||g.stash!==c.falls){g.samples=r;g.stash=c.falls;g.queries.push([r,c.falls,c.stars,Math.round(c.t)]) }
   if(!s.grounded&&dist<1.05)res.multiplyScalar(.1)
   return res
  }
 })
 const t=Date.now()
 let n=0
 while(Date.now()-t<49000){
  await p.waitForTimeout(420)
  const d=await send(g=>[g.modal,g.course.index,g.course.falls])
  if(d[0]||d[2]>5)break
  if(d[1]>=n*5+3){await snap('qa/course'+n);n++}
 }
 console.log('end',JSON.stringify(await send(g=>[g.modal,g.queries,g.sim.pos.toArray(),g.course.falls,g.trials.score])))
 await snap('qa/parkEnd')
 assert(await p.locator('#results').isVisible())
 await p.locator('#claimWings').click();assert.equal(await send(g=>g.cast.tryFinish),2)
 await snap('qa/gold')
 await p.locator('#confirmActor').click()
 assert.equal(await send(g=>g.cast.finish),2)
 assert(await p.locator('#results').isVisible())
 console.log('PASS gold reward')
 assert.equal(errors.length,0);assert.equal(requests.length,0)
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
