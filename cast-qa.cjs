const {start}=require('./driver.cjs'),assert=require('node:assert/strict')
;(async()=>{
 const {b,p,snap,send,report,errors,requests}=await start({channel:'msedge',lobby:true,w:1408,h:824})
 try{
  await snap('qa/castHome')
  await p.locator('#lobby [data-wardrobe]').click()
  for(const id of ['ji','yan','xing','lin','snow','yao','naigou']){
   if(id==='naigou')await p.locator('#actorGroups [data-group="1"]').click()
   await p.locator('[data-actor='+id+']').click()
   await snap('qa/dress-'+id)
  }
  await p.locator('#poseView').click();await snap('qa/run')
  await p.locator('#zoomView').click();await snap('qa/face')
  await p.locator('#confirmActor').click();await p.locator('#play').click();await p.waitForTimeout(440)
  await snap('qa/body')
  await p.keyboard.down('w');await p.waitForTimeout(420)
  await snap('qa/bodyMove')
  await p.keyboard.up('w')
  console.log('selected',await send(g=>g.cast.actor.id),await report(),errors.length,requests.length)
  await p.keyboard.press('k');await p.locator('#actorGroups [data-group="0"]').click();await p.locator('[data-actor=ji]').click();await p.locator('#confirmActor').click()
  await snap('qa/body2');console.log('return',await send(g=>[g.cast.actor.id,g.locked,g.modal]))
  assert.equal(errors.length,0)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
