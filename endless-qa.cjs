// Real input to trigger freeze/shatter, then fast-forward spawn intervals
// and apply damage through Foe.hit to cover late menus without an hour of play.
const {start}=require('./driver.cjs'),assert=require('node:assert/strict')
;(async()=>{
 const {p,b,errors,send,snap,requests}=await start({channel:'msedge',lobby:true,w:1280,h:750})
 const key=k=>p.keyboard.press(k),wait=n=>p.waitForTimeout(n||200),click=s=>p.locator(s).click()
 try{
  await key('j');await click('#survive');await wait(5330)
  const controls=await p.evaluate(()=>{const el=document.querySelector('#reticle');return [getComputedStyle(el).display,el.getBoundingClientRect().toJSON()]})
  console.log('aim cue',controls);assert(controls[1].width>14)
  await key('q');await wait(278)
  const ice=await send(g=>g.rift.horde.pool.filter(a=>a.frozen>0).length)
  await snap('qa/ice-charge');assert(ice>0)
  await key('3');await wait(216);await p.mouse.down();await p.mouse.up()
  await wait(321)
  const shatter=await send(g=>g.rift.resonance.pool.filter(a=>a.el.textContent.includes('破冰')).length)
  console.log('Q + 3',ice,shatter)
  await snap('qa/ice-hit');assert(shatter>0)
  for(let i=1;i<=11;i++){
   const info=await send(g=>{
    const r=g.rift,h=r.horde
    r.invuln=999
    const spawn=()=>{while(h.queue<h.pattern.length&&h.alive()<11)h.summon()}
    while(h.queue<h.pattern.length||h.alive()){
     spawn()
     for(const a of h.pool)if(a.active&&a.hp>0){
      if(!a.valid)a.solid()
      a.hit(50000,a.mid.clone().set(0,0,1),1)
     }
    }
    return {wave:r.wave,pattern:h.pattern,k:r.waveKills,all:r.kills,world:g.sim.world.bodies.len(),size:h.pool.length,score:g.trials.score}
   })
   await p.waitForSelector('#levelUp',{state:'visible',timeout:5900})
   const options=await p.locator('[data-buff]').evaluateAll(els=>els.map(x=>x.dataset.buff))
   assert.equal(info.k,info.pattern.length);assert.equal(options.length,3);assert.equal(new Set(options).size,3)
   assert.equal(info.wave,i);assert.equal(info.pattern.includes('L'),i%5===0)
   console.log(JSON.stringify(info),options.join(' '))
   if(i===11){await snap('qa/excess-perks');await click('#stopWaves');break}
   await key('1');await wait(268)
   assert(await send(g=>g.locked))
  }
  await wait(222)
  const state=await send(g=>[g.modal,g.trials.records.survived,g.trials.records.survival,g.rift.active,g.rift.buff])
  console.log('finished',state);assert(state[0]==='results'&&state[1]===11&&state[2]>0&&!state[3]&&state[4]===null)
  await click('#againTrial');await wait(520)
  assert.deepEqual(await send(g=>[g.rift.wave,g.rift.max,g.rift.buff.power,g.rift.resonance.cd,g.rift.kills]),[1,100,1,0,0])
  await key('j');await click('#leaveTrial');await wait()
  await p.reload();await p.waitForSelector('#play',{timeout:24000})
  await key('j');await wait()
  assert.match(await p.locator('#longRecord').innerText(),/11/)
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
  console.log('PASS survival progression, buffs, Q combo, records and reset')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
