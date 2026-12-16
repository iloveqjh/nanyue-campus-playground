const {start}=require('./driver.cjs'),assert=require('node:assert/strict')
;(async()=>{
 const {b,p,errors,warnings,requests,snap}=await start({w:390,h:844,channel:'msedge',final:true,touch:true})
 const click=sel=>p.tap(sel),issues=[]
 const check=async(sel,name)=>{
  await p.waitForTimeout(112)
  const found=await p.evaluate(sel=>Array.from(document.querySelectorAll(sel)).map(el=>{
   const r=el.getBoundingClientRect()
   const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
   if(!el.contains(hit)||r.width<3||r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight)
    return [el.id||el.textContent.slice(0,10),hit?.id,r.left,r.top,r.width,r.height]
  }).filter(Boolean),sel)
  if(found.length){console.error(name,found);issues.push([name,found])}
 }
 try{
  for(const [width,height] of [[320,568],[390,844],[541,360],[844,390],[740,360],[1024,768],[1440,900],[568,320],[800,610]]){
   await p.setViewportSize({width,height})
   console.log('touch',width,height)
   await check(' #arsenal,#switchBelt,#quests','home'+width)
   await click('#switchBelt')
   await check('#spells button,#quests,#switchBelt','spells'+width)
   await click('#quests')
   if([390,740].includes(width))await snap('shots/panel'+width)
   await click('[data-run=race]');await check('#quests','race'+width)
   await click('#quests');await click('[data-run=hunt]')
   await check('#spells button,#quests','hunt'+width)
   if([390,740].includes(width))await snap('shots/hunt'+width)
   await click('#quests');await click('[data-run=quest]')
   await check('#openMap,#reveal,#switchBelt,#arsenal,#quests','quest'+width)
   await click('#quests');await click('#leaveTrial')
   await click('#switchBelt')
  }
  console.log('ISSUES',JSON.stringify(issues))
  for(const a of [issues,errors,requests,warnings])assert.deepEqual(a,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
