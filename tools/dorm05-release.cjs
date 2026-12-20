// Smoke test an unpacked offline copy. Only use visible controls and prompts.
const {start}=require('../driver.cjs'),assert=require('node:assert/strict')
;(async()=>{
 const {b,p,errors,requests,warnings}=await start({lobby:true,channel:'msedge',w:1366,h:800,final:true})
 const key=k=>p.keyboard.press(k),wait=t=>p.waitForTimeout(t)
 const held=async(k,t)=>{await p.keyboard.down(k);try{await wait(t)}finally{await p.keyboard.up(k)};await wait(330)}
 const lock=()=>p.waitForFunction(()=>document.pointerLockElement?.id==='view')
 const hint=async t=>{
  await p.locator('#residenceHint').filter({hasText:t}).waitFor({state:'visible',timeout:9000})
  console.log('PASS',await p.locator('#residenceHint').textContent())
 }
 const go=async i=>{await key('m');await p.locator('#destList [data-id="'+i+'"]').click();await lock();await wait(780)}
 try{
  assert.equal(await p.evaluate(()=>typeof window.__game),'undefined')
  await p.locator('#visit').click();await lock();await wait(500)
  await go(47)
  await held('w',1720);await hint('打开A5 大门');await key('e');await wait(780)
  await held('w',1950);await hint('打开电梯');await key('e');await wait(780)
  await held('w',620);await hint('选层');await key('4');await hint('4 F    1');await wait(870)
  await held('s',2170);await hint('01 四人间')
  for(const id of [16,68,69]){
   await go(id);await hint('卫生间门');await held('w',625)
   await key('n');await wait(600)
  }
  await go(67);await held('w',2260);await hint('103');await key('e');await wait(750);await hint('关闭103')
  assert.deepEqual([...errors,...requests,...warnings],[])
  console.log('PASS release from disk, entrance and ride, 3 rooms, classroom, offline, no debug object')
 }catch(e){
  console.error('Page',await p.locator('#residenceHint').textContent())
  await p.screenshot({path:'qa/release-dorm-error.jpg'})
  throw e
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
