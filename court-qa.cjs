const {start}=require('./driver.cjs')
const assert=require('node:assert/strict')
const final=process.argv.includes('--final')
;(async()=>{
 const {b,p,send,snap,errors,requests}=await start({w:1336,h:795,channel:'msedge',lobby:true,final})
 const key=k=>p.keyboard.press(k),click=s=>p.locator(s).click(),wait=t=>p.waitForTimeout(t)
 const ready=async()=>p.waitForFunction(()=>{
  const m=document.getElementById('shotMeter')
  if(m.hidden||m.disabled||!m.classList.contains('inside'))return false
  const el=document.getElementById('shotGreen')
  const gap=parseFloat(document.getElementById('shotTick').style.left)-parseFloat(el.style.left)-parseFloat(el.style.width)*.5
  return Math.abs(gap)<3.82
 },null,{timeout:8000})
 const run=async()=>{await key('j');await click('[data-run=court]');await p.waitForSelector('#shotMeter')}
 try{
  await click('#play');await run();await ready()
  await key('Space');await wait(421);await snap('qa/shot-up')
  const score=()=>p.locator('#roundScore').textContent().then(parseFloat)
  await wait(1120)
  assert.ok(await score()>=250)
  await snap('qa/shot-made')
  await key('j');await p.waitForSelector('#adventures')
  const clock=await p.locator('#roundState').textContent()
  await wait(1360);assert.equal(await p.locator('#roundState').textContent(),clock)
  await click('#resumeTrial')
  await ready();await p.mouse.click(673,354);await wait(1690)
  assert.ok(await score()>480)
  await key('v');await wait(556);await snap('qa/shot-hands')
  console.log('PASS keyboard, click, two makes, pause, resume, first person',await score())
  if(!final){
   await send(g=>{
    const c=g.court,t=g.trials
    g.loop=()=>{}
    g.testAssets=g.sim.world.bodies.len()
    for(let i=0;i<3400&&t.kind;i++){
     if(!c.travel&&!c.shot&&Math.abs(c.value-c.goal)<.024)c.release()
     g.sim.step(c.walk());c.fixed()
     c.orient();c.hands()
     g.elapsed+=1/60;g.sceneTime+=1/60;t.step(1/60)
    }
   })
   const record=await send(g=>[g.court.made,g.trials.records.court,g.sim.world.bodies.len(),g.testAssets,g.court.active,g.court.shot?.age])
   console.log('simulated rest of round, makes, best and bodies',record)
   assert.ok(record[0]>=9&&record[1]>2900&&!record[4]&&record[2]<=record[3]+1)
  }else{
   let count=0
   while(count++<18&&!await p.locator('#results').isVisible()){
    if(!await p.locator('#shotMeter').isVisible())break
    const got=await Promise.race([ready().then(()=>true),p.waitForSelector('#results',{timeout:8000}).then(()=>false)])
    if(!got)break
    await key('Space');await wait(1490)
   }
  }
  await p.waitForSelector('#results');await snap('qa/shot-results')
  assert.match(await p.locator('#endName').textContent(),/投篮接力/)
  console.log('PASS end and score',await p.locator('#finalInfo').textContent())
  if(final){
   await click('#againTrial')
   await ready();await key('g');await wait(250)
   await key('j');await click('#leaveTrial');await wait(500)
   assert(!await p.locator('#shotMeter').isVisible())
   assert(!await p.locator('#statusBoard').isVisible())
   console.log('PASS retry, leave while ball is moving')
  }
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
