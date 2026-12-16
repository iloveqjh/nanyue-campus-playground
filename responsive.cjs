const {start}=require('./driver.cjs'),assert=require('node:assert/strict')
const fs=require('fs')
;(async()=>{
 const issues=[]
 fs.mkdirSync('layout',{recursive:true})
 for(const touch of [true,false]){
  const {b,p,snap,errors,warnings,requests}=await start({channel:'msedge',w:1280,h:720,touch,final:process.argv.includes('--final')})
  try{
   const click=async s=>touch?p.tap(s):p.click(s)
   const check=async (key,sel)=>{
    await p.waitForTimeout(90)
    const bounds=await p.evaluate(sel=>{
     let list=[]
     for(const el of document.querySelectorAll(sel)){
      const r=el.getBoundingClientRect()
      if(!r.width||!r.height)continue
      const at=(x,y)=>document.elementFromPoint(r.left+r.width*x,r.top+r.height*y)
      const m=[[.5,.5],[.5,.14],[.5,.86],[.18,.5],[.82,.5]].map(([x,y])=>at(x,y)).find(x=>!el.contains(x))||at(.5,.5)
      const name=el.id||el.title||el.textContent.trim().slice(0,18)||el.ariaLabel
      if(!el.contains(m)||r.left<-.6||r.right>innerWidth+.6||r.top<-.6||r.bottom>innerHeight+.6)list.push([name,Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height),m?.id||m?.nodeName||'-'])
     }
     return list
    },sel)
    if(bounds.length)issues.push([key,bounds])
    await snap('layout/'+key)
   }
   for(const [w,h] of touch?[[390,844],[360,780],[320,568],[844,390],[740,360],[1024,768]]:[[1440,900],[1280,720],[1024,620],[800,600],[970,580],[980,540],[700,550]]){
    const k=(touch?'touch':'desktop')+w
    await p.setViewportSize({width:w,height:h})
    await check(k,'#bottom button,#tools button,#loc,#touch button,#pad')
    await click('#loc')
    await check(k+'map','#mapBtns button,#destination header button,#filters button,#destList button:first-child')
    await click('#book .close')
    await click('#help')
    await p.locator('#lab').scrollIntoViewIfNeeded()
    await check(k+'keys','#keys header button,#practice,#lab')
    await click('#keys .close')
    await click('#more')
    await check(k+'settings','#options .close,#quality,#speed')
    await click('#options .close')
    console.log('checked',k)
   }
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);assert.deepEqual(warnings,[])
  }finally{await b.close()}
 }
 console.log('ISSUES',JSON.stringify(issues))
 assert.equal(issues.length,0)
})().catch(e=>{console.error(e);process.exit(1)})
