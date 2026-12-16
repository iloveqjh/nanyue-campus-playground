const {start}=require('./driver.cjs')
const assert=require('node:assert/strict')
const fs=require('node:fs')
;(async()=>{
 const {b,p,snap,errors,warnings,requests}=await start({channel:'msedge',final:true,w:1360,h:810})
 const wait=n=>p.waitForTimeout(n),key=k=>p.keyboard.press(k),click=s=>p.locator(s).click()
 const events=[]
 const note=async label=>{const raw=await p.evaluate(()=>['roundScore','roundState','roundChain','novaLevel','finalInfo','finalScore'].map(id=>document.getElementById(id).textContent));console.log(label,raw);events.push({label,raw});return raw}
 try{
  await wait(560);await snap('shots/final-home');await key('j');await snap('shots/final-menu')
  await click('[data-run=hunt]');await wait(2820);await snap('shots/final-hunt')
  await key('3');await p.mouse.click(664,338);await wait(773);await snap('shots/final-tornado')
  await key('1');await p.mouse.click(683,336);await wait(381)
  await key('4');await p.mouse.click(600,402);await wait(321);await key('2');await p.mouse.click(721,360)
  await wait(565);const charge=await note('spells');assert.equal(charge[3],'就绪')
  await key('g');await wait(450);await snap('shots/final-nova');await wait(1153)
  const result=await note('nova');assert.equal(result[3],'0%');assert(parseInt(result[0])>0)
  await key('j');await wait(240);const paused=await note('pause');await wait(1500);assert.deepEqual(await note('paused'),paused)
  await click('#resumeTrial')
  for(let i=0;i<9;i++){
   if(!await p.isVisible('#results')){
    await key('3');await p.mouse.click(701,332);await wait(1190)
    await key('2');await p.mouse.click(702,330);await wait(740)
    await key('1');await p.mouse.click(688,319);await wait(920)
    if(await p.textContent('#novaLevel')==='就绪')await click('#nova')
    await wait(1456)
   }
  }
  await p.locator('#results').waitFor({state:'visible',timeout:29000})
  await snap('shots/hunt-end');await note('huntEnd')
  await click('#againTrial');await wait(500);await note('again');await key('j')
  await click('[data-run=race]');await wait(2250);await p.keyboard.down('w');await snap('shots/final-race')
  let dir=''
  const deadline=Date.now()+67000
  let saved=false
  while(Date.now()<deadline&&!await p.isVisible('#results')){
   const current=await p.textContent('#roundChain')
   const next=current.includes('向左')?'a':current.includes('向右')?'d':''
   if(dir!==next){if(dir)await p.keyboard.up(dir);if(next)await p.keyboard.down(next);dir=next}
   if(!saved&&parseInt(await p.textContent('#roundState'))>7){await snap('shots/flight-middle');saved=true}
   await wait(72)
  }
  if(dir)await p.keyboard.up(dir);await p.keyboard.up('w')
  await p.locator('#results').waitFor({state:'visible',timeout:5000})
  await snap('shots/flight-end');const race=await note('raceEnd');assert(parseInt(race[5])>1000)
  await click('#backCampus');await wait(230);await key('j');await snap('shots/records')
  const savedText=await p.locator('.story small').allTextContents()
  await p.reload();await p.waitForSelector('#loading',{state:'hidden',timeout:19000})
  await key('j');assert.deepEqual(await p.locator('.story small').allTextContents(),savedText)
  console.log('Records persisted',savedText)
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);assert.deepEqual(warnings,[])
  console.log('PASS release playthrough')
 }finally{fs.writeFileSync('playthrough.json',JSON.stringify({events,errors,requests,warnings},null,2));await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
