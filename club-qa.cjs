const {start}=require('./driver.cjs'), assert=require('node:assert/strict')
;(async()=>{
 const {b,p,send,errors,requests}=await start({lobby:true,channel:'msedge'})
 try {
  await p.click('#allTrials')
  await p.click('[data-run="club-shuttle"]')
  await p.waitForSelector('#statusBoard')
  const run=await send(g=>{
    const t=g.trials
    const group=t.clubGroup
    const start=g.sim.pos.clone()
    t.time=0
    g.sim.pos.x+=5
    t.step(.016)
    g.sim.pos.copy(start)
    t.step(.016)
    t.time=30
    t.step(.016)
    return [t.score, t.records['club-shuttle'], group.parent===null, g.modal]
  })
  assert.deepEqual(run,[500,500,true,'results'])
  assert.equal(await p.textContent('#finalScore'),'500 分')
  await p.click('#againTrial')
  assert.equal(await send(g=>{const t=g.trials; t.leave();return t.kind}), '')
  assert.deepEqual(errors,[])
  assert.deepEqual(requests,[])
  console.log('PASS club challenge, record, cleanup and restart')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
