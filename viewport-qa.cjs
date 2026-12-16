const {start}=require('./driver.cjs'),assert=require('node:assert/strict')
;(async()=>{
 const issues=[]
 for(const touch of [true,false]){
  const {p,b,snap,errors,requests}=await start({channel:'msedge',lobby:true,final:!process.env.QA,touch,w:1280,h:720})
  const wait=n=>p.waitForTimeout(n||200),click=s=>touch?p.locator(s).tap():p.locator(s).click()
  const dims=touch?[[390,844],[320,568],[740,360],[844,390],[1024,768]]:[[1280,720],[1024,600],[1440,900],[800,580]]
  const test=async (name,selectors)=>{
   for(const [width,height] of dims){
    await p.setViewportSize({width,height});await wait(135)
    const key=name+'-'+width
    const bad=await p.evaluate(([sel,checkHit])=>{
     const found=[]
     for(const e of document.querySelectorAll(sel)){
      const r=e.getBoundingClientRect()
      if(!r.width||!r.height)continue
      const m=document.elementFromPoint(r.x+.5*r.width,r.y+.5*r.height)
      const desc=e.id||e.textContent.slice(0,11)
      if(r.left<-.6||r.top<-.6||r.right>innerWidth+.6||r.bottom>innerHeight+.6||(checkHit&&!e.contains(m))){
       found.push([desc,m?.id||m?.tagName,Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)])
      }
     }
     return found
    },[selectors,touch||name==='start'||name==='dress'||name==='up'])
    if(bad.length)issues.push([key,...bad])
    if(bad.length||[390,740,1280].includes(width))await snap('qa/screen-'+key)
   }
   console.log(name,'issues',JSON.stringify(issues.filter(x=>x[0].startsWith(name))).slice(0,960))
  }
  try{
   await test('start','#lobby button')
   await click('#lobby [data-wardrobe]');await test('dress','#wardrobe button')
   await click('#wardrobe .close')
   await click('#play');await wait(320)
   const main='#firePad,#quests,#menuPlay,#arsenalRow button,#pad,#touch button'
   await test('campus',main+',#switchBelt,#arsenal,#loc,#tools button')
   if(touch)await click('#quests');else await p.keyboard.press('j')
   await click('#adventures [data-rift=split]');await wait(480)
   await test('split',main+',#studioHud button,#abort')
   if(touch)await click('#quests');else await p.keyboard.press('j')
   await click('#adventures [data-rift=siege]');await wait(480)
   await test('invasion',main+',#ultimate,#abort')
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
  }finally{await b.close()}
 }
 console.log(issues.length,'layout failures')
 assert.equal(issues.length,0)
})().catch(e=>{console.error(e);process.exitCode=1})
