// Interact with the delivered HTML without a server. No use of internal page state.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const file=path.resolve(process.argv[2]||'dist/studio/南粤校园-0.7-日夜图册.html')
const out='qa/book'
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
   const p=await browser.newPage({viewport:{width:1440,height:900}})
   p.setDefaultTimeout(7400)
   const errors=[],requests=[],checks=[]
   p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
   p.on('pageerror',e=>errors.push(e.message))
   const snap=label=>p.screenshot({path:out+'/'+label+'.jpg',quality:94})
   const loc=id=>p.locator('#'+id)
   const click=async id=>loc(id).click()
   const ready=async id=>p.waitForFunction(id=>{
     const e=k=>document.getElementById(k)
     return e('busy').hidden&&+e('pos').innerText===id&&e('sun').naturalWidth===1456&&e('moon').naturalHeight===896
   },id)
   const areaCheck=async(w,h)=>{
     await p.setViewportSize({width:w,height:h})
     await p.waitForTimeout(120)
     const result=await p.evaluate(()=>{
       const issues=[],q=s=>document.querySelector(s)
       const box=s=>q(s).getBoundingClientRect()
       const panel=box('#theatre'),image=box('#image')
       if(image.width<151||image.height<90||Math.abs(image.width/image.height-1.625)>.02||image.width>panel.width+2||image.height>panel.height+2)issues.push(['dimensions',image.width,image.height,panel.width,panel.height])
       if(document.documentElement.scrollWidth>innerWidth+1||document.documentElement.scrollHeight>innerHeight+1)issues.push('overflow')
       for(const s of ['#group','#query','#mapOpen','#stretch','#previous','#next','#fresh','#save','#modes','#list']){
         const r=box(s)
         if(r.left<0||r.top<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5||!r.height)issues.push('outside '+s)
       }
       if(box('#list').height<51)issues.push('no list')
       if(box('#mapOpen').left<box('#modes').right&&box('#mapOpen').bottom>box('#modes').top)issues.push('modes overlap')
       return issues
     })
     if(result.length)checks.push({w,h,result})
     if([1440,390,844].includes(w))await snap('view-'+w)
     await click('mapOpen')
     await p.waitForTimeout(88)
     const collisions=await p.evaluate(()=>{
       const pins=Array.from(document.querySelectorAll('#pins button'),p=>p.getBoundingClientRect())
       const found=[]
       for(let i=0;i<pins.length;i++)for(let j=i+1;j<pins.length;j++){
         const a=pins[i],b=pins[j]
         if(a.right>b.left&&a.bottom>b.top&&a.left<b.right&&a.top<b.bottom)found.push([i,j])
       }
       return found
     })
     if(collisions.length)checks.push({w,h,collisions})
     if([1440,390,844].includes(w))await snap('map-'+w)
     await p.keyboard.press('Escape')
   }
   await p.goto(pathToFileURL(file).href)
   await ready(88)
   assert.equal(await p.locator('#list button').count(),89)
   assert.equal(await p.locator('#pins button').count(),11)
   for(const [w,h] of [[1440,900],[1920,1080],[1280,720],[1024,768],[768,1024],[820,650],[844,390],[740,360],[568,320],[390,844],[360,640],[320,568],[1366,768]])await areaCheck(w,h)
   console.log('layout',JSON.stringify(checks))
   await click('fresh')
   assert.equal(await p.locator('#list button').count(),14)
   await ready(76)
   await click('next');await ready(77)
   await click('previous');await ready(76)
   await click('previous');await ready(89)
   await click('fresh')
   await loc('query').fill('不存在的机位')
   assert(await loc('empty').isVisible())
   await click('showAll')
   assert.equal(await p.locator('#list button').count(),89)
   await loc('query').fill('A-5')
   assert(await p.locator('#list button').count()>=6)
   await loc('query').fill('78')
   await ready(78)
   assert.match(await loc('subject').innerText(),/饮品店/)
   const r=await loc('drag').boundingBox()
   await p.mouse.move(r.x+r.width*.48,r.y+r.height*.5)
   await p.mouse.down();await p.mouse.move(r.x+r.width*.73,r.y+r.height*.54,{steps:9});await p.mouse.up()
   assert(Math.abs(73-Number(await loc('drag').inputValue()))<2)
   await click('stretch')
   assert.equal(await p.locator('aside').isVisible(),false)
   await p.keyboard.press('Escape')
   assert.equal(await p.locator('aside').isVisible(),true)
   for(const m of ['day','night','both']){
     await p.locator('[data-mode='+m+']').click()
     assert.equal(await loc('image').getAttribute('data-show'),m)
     const [download]=await Promise.all([p.waitForEvent('download'),click('save')])
     assert(!await download.failure())
     const name=download.suggestedFilename()
     const bytes=fs.readFileSync(await download.path())
     assert(bytes.length>12000&&name.startsWith('78-'))
     if(m==='both')assert(bytes[0]===255&&bytes[1]===216)
     else assert.equal(bytes.toString('ascii',8,12),'WEBP')
   }
   await p.reload()
   await ready(78)
   for(let k=0;k<11;k++){
     await click('mapOpen')
     await p.locator('#pins button').nth(k).click()
     assert.equal(await loc('mapDialog').isVisible(),false)
     assert((await p.locator('#list button').count())>0)
     assert.equal(await loc('group').inputValue(),String(k))
   }
   await loc('group').selectOption('-1')
   const seen=new Set()
   for(let i=1;i<=89;i++){
     await p.locator('#list button').nth(i-1).click()
     await ready(i);seen.add(i)
     if([17,78,88].includes(i))await snap('photo-'+i)
   }
   assert.equal(seen.size,89)
   assert.deepEqual(checks,[]);assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
   console.log('PASS 89 pairs, 11 locations, 14 new, 13 viewports, resize, map pins, search and reset, drag, three downloads, bookmark, offline')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
