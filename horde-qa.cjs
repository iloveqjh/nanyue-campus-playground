// QA may orient the scenario camera at an actor. Damage, timers, decisions,
 // victory and inventory all use the real game code and browser controls.
const {start}=require('./driver.cjs'),assert=require('node:assert/strict')
;(async()=>{
 const {b,p,snap,send,report,errors,requests}=await start({channel:process.env.CHANNEL||'msedge',lobby:true,w:1400,h:810})
 const key=k=>p.keyboard.press(k),wait=t=>p.waitForTimeout(t||220)
 const info=()=>send(g=>({health:g.rift.hp,wave:g.rift.wave,score:g.trials.score,kind:g.trials.kind,kills:g.rift.kills,choice:g.modal,fps:~~g.fps,boost:g.rift.buff,lock:g.locked}))
 try{
  await p.locator('#lobby [data-rift=siege]').click()
  let wave=0,upgrade=0,skills=[],start=Date.now(),last=0,hitWave=0
  await wait(410)
  while(Date.now()-start<151000){
   const d=await send(g=>{
    const r=g.rift
    let d={modal:g.modal,live:r.active,stage:r.wave,k:r.waveKills,foes:r.horde?.alive(),power:r.energy,hp:r.hp,available:g.gear.ready,lock:g.locked,fps:g.fps}
    if(g.modal||!r.active)return d
    const b=r.horde.pool.filter(a=>a.valid).sort((a,b)=>a.p.distanceTo(g.sim.pos)-b.p.distanceTo(g.sim.pos))[0]
    if(!b)return d
    const v=b.mid.clone().sub(g.camera.position).normalize()
    g.yaw=Math.atan2(-v.x,-v.z);g.pitch=Math.asin(v.y);d.type=b.type;d.dist=g.camera.position.distanceTo(b.mid)
    return d
   })
   if(d.modal==='levelUp'){
    await snap('qa/upgrade'+d.stage)
    console.log('clear',JSON.stringify(await info()))
    let items=await p.locator('[data-buff]').evaluateAll(els=>els.map(e=>e.dataset.buff))
    let pick=['power','radius','haste','chain','life','charge','drain','agility'].find(x=>items.includes(x))
    skills.push(pick)
    await p.locator('[data-buff='+pick+']').click()
    await wait(460);assert((await info()).lock)
    continue
   }
   if(d.modal==='results')break
   if(!d.lock)throw Error(JSON.stringify(d))
   if(d.stage!==wave){
    wave=d.stage
    await wait(wave===5?3300:1590)
    await snap('qa/wave'+wave)
   }
   if(d.type){
    if(d.power>=100&&d.stage>1)await key('g')
    const i=d.dist<15&&d.available[2]===0?2:d.dist<27&&d.available[1]===0?1:0
    await key(''+(i+1));await wait(67)
    await p.mouse.down();await wait(i===0?257:58);await p.mouse.up()
   }else await wait(132)
   if(d.stage>2&&d.k>0&&Date.now()-last>2568){
    await snap('qa/wave'+wave+'-hit');last=Date.now()
   }
  }
  console.log('end',JSON.stringify(await info()),skills)
  await snap('qa/win')
  assert.equal((await info()).choice,'results')
  assert.equal(skills.length,4)
  assert.match(await p.locator('#endName').textContent(),/入侵平息/)
  await p.keyboard.press('k')
  assert.equal(await send(g=>g.cast.tryFinish),3)
  await snap('qa/purple')
  await p.locator('#confirmActor').click()
  assert.equal(await send(g=>g.cast.finish),3)
  assert(await p.locator('#results').isVisible())
  console.log('PASS purple reward')
  await p.locator('#againTrial').click();await wait(1300)
  console.log('replay',JSON.stringify(await info()));assert.equal((await info()).wave,1)
  await p.waitForSelector('#results',{state:'visible',timeout:62000})
  await snap('qa/defeat')
  assert.match(await p.locator('#endName').textContent(),/失守/)
  console.log('lost',JSON.stringify(await info()))
  await p.locator('#backCampus').click();await wait(620)
  assert.equal((await info()).choice,null);assert.equal(errors.length,0);assert.equal(requests.length,0)
  console.log('returned',await report())
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
