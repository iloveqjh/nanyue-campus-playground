const assert=require('node:assert/strict'),{start}=require('./driver.cjs')
;(async()=>{
 const {b,p,send,errors,warnings,requests,snap}=await start({lobby:true,channel:'msedge',w:1440,h:810})
 const key=k=>p.keyboard.press(k),wait=ms=>p.waitForTimeout(ms)
 const hit=async()=>{await p.mouse.down();await p.mouse.up()}
 const stage=()=>send(g=>{
  const f=g.gear.fx.fracture,s=g.rift.stage
  return [s.phase,s.history.length,f.puffs.length,f.chips.length,f.after,s.fragments.length,f.big,g.world.pu.shock.value.w]
 })
 const intercept=()=>p.waitForFunction(()=>window.__game.gear.fx.fracture.chips.length>0)
 const clean=async()=>{
  await wait(238)
  const row=await stage()
  assert.deepEqual(row.slice(1,4),[0,0,0])
  assert(!row[5]&&!row[7])
 }
 try{
  await p.locator('#lobby [data-rift=split]').click()
  await wait(750)
  await hit();await intercept()
  const a=await stage()
  assert(a[1]===1&&a[2]&&a[3]);console.log('sweep',a)
  await wait(489);await snap('qa/impact-split');await wait(1710)
  assert.equal((await stage())[0],1)
  await key('z');await clean()
  await wait(711)
  await key('2');await wait(373)
  await hit();await intercept()
  const row=await stage()
  console.log('fracture',row)
  assert(row[2]>10&&row[2]<=80&&row[3]>=68&&row[3]<=334&&row[5]>=4)
  await wait(251);await snap('qa/impact-mid')
  await wait(261);await snap('qa/impact-after')
  await p.waitForFunction(()=>window.__game.gear.fx.fracture.after>0)
  console.log('secondaries',await stage())
  await key('r');await clean()
  await send(g=>{g.shake=false})
  await wait(315);await hit();await intercept()
  await wait(75)
  assert.deepEqual(await send(g=>[g.gear.fx.fracture.pause,g.world.pu.shock.value.w]),[0,0])
  await wait(3130)
  const idle=await send(g=>{const f=g.gear.fx.fracture;return [f.puffs.length,f.chips.length,f.field.mesh.visible,f.shards.visible]})
  assert.deepEqual(idle,[0,0,false,false])
  await key('r');await clean()
  assert.deepEqual([...errors,...warnings,...requests],[])
  console.log('PASS split, repeated break, landing, reset, secondary expiry, reduced motion, offline')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
