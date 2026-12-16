const {start}=require('./driver.cjs'),assert=require('node:assert/strict')
;(async()=>{
 const {b,p,snap,send,report,errors,requests}=await start({channel:'msedge',lobby:true,w:1440,h:840})
 try{
  await p.locator('#play').click();await p.waitForTimeout(820)
  console.log('enter',await send(g=>[g.locked,g.gear.active,g.gear.index]))
  for(const view of [0,1]){
   if(view)await p.keyboard.press('v')
   for(const k of [1,2,3]){
    await p.keyboard.press(''+k);await p.waitForTimeout(320)
    await snap('qa/arm'+view+k)
    await p.mouse.down();await p.waitForTimeout(163);await p.mouse.up()
    console.log('shots',await send(g=>[g.gear.shots,g.gear.fx.list.length,g.gear.fx.count,Math.round(g.fps)]))
   }
  }
  await p.keyboard.press('e');await p.waitForTimeout(350);await p.keyboard.press('Tab')
  console.log('tools',await send(g=>[g.gear.active,g.slot,g.sim.pos.toArray()]))
  await p.keyboard.press('c');await p.waitForTimeout(240)
  console.log('magic',await send(g=>[g.gear.active,g.arcana.active]))
  await p.keyboard.press('Tab');await p.waitForTimeout(220)
  console.log('restore',await send(g=>[g.gear.active,g.arcana.active,g.gear.index]))
  assert.equal(errors.length,0)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
