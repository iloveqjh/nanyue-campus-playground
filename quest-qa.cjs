const {start}=require('./driver.cjs'),assert=require('node:assert/strict')
const fs=require('node:fs')
const final=process.argv.includes('--final')
;(async()=>{
 const {b,p,snap,send,requests,errors}=await start({channel:'msedge',final,w:1320,h:816})
 const wait=n=>p.waitForTimeout(n),key=k=>p.keyboard.press(k),click=s=>p.locator(s).click()
 const show=k=>p.locator('#'+k).waitFor({state:'visible',timeout:12000})
 const report={}
 try{
  fs.mkdirSync('shots',{recursive:true})
  await key('j');await snap('shots/hub')
  await click('[data-run=quest]')
  await wait(400)
  await snap('shots/stamp')
  await key('w')
  for(const [i,id] of [0,14,4,26,10,29,5,7].entries()){
   if(i){
    await click('#openMap'); await click('#destList [data-id="'+id+'"]');await wait(160)
   }
   await p.keyboard.down('w')
   try{
    await p.waitForFunction(i=>i===7?!document.getElementById('results').hidden:document.getElementById('collectCount').textContent.includes(String(i+1)+' / '),i,{timeout:3100})
   }finally{await p.keyboard.up('w')}
   if(i===1){
    await key('j');await click('#leaveTrial');await key('j');await click('[data-run=quest]')
    if(!final)assert.equal(await send(g=>g.trials.score),450)
   }
   console.log('校徽',i+1)
  }
  await show('results')
  report.score=await p.textContent('#finalScore')
  assert.equal(report.score,'1800 分')
  await snap('shots/quest-end')
  await click('#backCampus')
  await wait(520);await snap('shots/companion')
  await click('#more');await show('companionRow')
  assert(await p.locator('#companion').isChecked())
  await click('#options .close')
  await key('j');await click('#freeSpell');await wait(400)
  await p.mouse.click(660,430);await wait(330)
  await key('1');await p.mouse.click(660,316);await wait(333)
  if(!final){
   await send(g=>g.go(27,true))
   const frozen=await send(g=>{
    const a=g.arcana,p=new g.sim.pos.constructor(111,1.4,-240.1),v=g.cameraDir.clone()
    a.impact(3,{p,v});const n=a.frost.size
    a.impact(1,{p,v});g.undo()
    const reverted=a.frost.size
    for(let i=0;i<204;i++)a.fixed()
    return [n,reverted,[...g.items.records].filter(o=>o.frozen).length]
   })
   console.log('frost',frozen);assert(frozen[0]>15&&frozen[0]===frozen[1]&&frozen[2]===0)
   const dash=await send(g=>{
    g.go(14);const d=g.sim.pos.clone()
    g.arcana.choose(4);g.arcana.cast(0,0)
    for(let i=0;i<20;i++)g.sim.step(d.clone().setScalar(0))
    return g.sim.pos.distanceTo(d)
   })
   console.log('dash',dash);assert(dash>1)
   const nav=await send(g=>{
    g.go(14);g.setMode(2);g.arcana.choose(3)
    const p=g.sim.pos.clone()
    g.trials.start('hunt');g.trials.start('race')
    g.trials.leave()
    return [g.location,g.mode,g.arcana.active,g.arcana.id,p.distanceTo(g.sim.pos)]
   })
   console.log('nav',nav);assert.deepEqual(nav,[14,2,true,3,0])
  }
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
  report.errors=errors;report.remote=requests
  console.log('OK',report)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
