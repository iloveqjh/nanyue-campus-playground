const {start}=require('./driver.cjs'),assert=require('node:assert/strict')
;(async()=>{
 const {b,p,snap,send,report,errors}=await start({channel:'msedge',lobby:true,w:1380,h:810})
 const wait=t=>p.waitForTimeout(t),log=async tag=>{const a=await report();console.log(tag,a.pos,a.look,a.fps);return a.pos}
 const run=async ms=>{await p.keyboard.down('Shift');await p.keyboard.down('w');await wait(ms);await p.keyboard.up('w');await p.keyboard.up('Shift')}
 try{
  await p.locator('#lobby [data-rift=split]').click();await wait(620)
  const origin=await log('origin')
  await p.mouse.down();await p.mouse.up()
  await p.waitForFunction(()=>window.__game.rift.stage.phase===1)
  await run(6630);const end=await log('across')
  await snap('qa/gate-out')
  assert(end[2]<origin[2]-35)
  await p.keyboard.press('z');await wait(1230)
  const after=await log('close')
  assert(await send(g=>g.rift.stage.phase===0))
  await p.keyboard.press('r');await wait(360)
  await run(5660);const blocked=await log('closed')
  await snap('qa/gate-solid')
  assert(blocked[2]>origin[2]-28&&blocked[2]<origin[2]-25)
  await p.keyboard.down('s');await wait(510);await p.keyboard.up('s')
  const clear=await log('walk away')
  assert(clear[2]>blocked[2]+1)
  assert.equal(errors.length,0);console.log('PASS gate')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
