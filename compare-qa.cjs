const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
  const p=await b.newPage({viewport:{width:1430,height:876}})
  const net=[],errors=[]
  p.on('request',r=>{if(r.url().startsWith('http'))net.push(r.url())})
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL(resolve(process.argv[2]||'dist/南粤校园画面对照.html')).href)
  const buttons=p.locator('#row button')
  assert.equal(await buttons.count(),19)
  const names=[]
  for(let i=0;i<19;i++){
   await buttons.nth(i).click()
   const [name,old,now,ok]=await p.evaluate(async()=>{
    const [a,b]=[document.getElementById('old'),document.getElementById('now')]
    await Promise.all([a.decode(),b.decode()])
    return [document.querySelector('#subject').textContent,a.naturalWidth,b.naturalWidth,a.src!==b.src]
   })
   assert(ok&&Math.min(old,now)>560)
   names.push(name)
   for(const [key,n] of [['left',100],['right',0],['slide',null]]){
    await p.locator('#'+key).click()
    const val=await p.locator('#photo').evaluate(el=>parseFloat(el.style.getPropertyValue('--split')))
    if(n===null)assert(val>0&&val<100)
    else assert.equal(val,n)
   }
   if(name==='跑姿'){
    await p.click('#gaitPlay')
    await p.waitForFunction(()=>!document.getElementById('gait').hidden&&document.getElementById('gaitPlay').textContent==='暂停',null,{timeout:4500})
    await p.waitForTimeout(533)
    await p.click('#gaitPlay')
    assert.equal(await p.textContent('#gaitPlay'),'继续播放')
    const pixels=await p.evaluate(()=>{
     const ctx=document.querySelector('#gait').getContext('2d')
     const shot=k=>{document.getElementById(k).click();return ctx.getImageData(386,289,500,317).data.reduce((a,b)=>a+b,0)}
     return [shot('left'),shot('right'),shot('slide')]
    })
    assert.equal(new Set(pixels).size,3)
    await p.screenshot({path:'qa/compare-motion.jpg',quality:92})
   }else assert.equal(await p.locator('#gaitPlay').isVisible(),false)
   if(i===0)await p.screenshot({path:'qa/compare-overview.jpg',quality:90})
  }
  await p.setViewportSize({width:390,height:844})
  await p.click('#next');await p.click('#prev')
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2))
  await p.screenshot({path:'qa/compare-phone.jpg',quality:90})
  assert.deepEqual(errors,[]);assert.deepEqual(net,[])
  console.log('PASS 19 sliders, 38 decoded images, play, wipe, pause, phone width, offline',names.join(' / '))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})