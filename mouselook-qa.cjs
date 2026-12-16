// Check the release file via the live compass drawing, with no game debug API.
const {start}=require('./driver.cjs'),assert=require('node:assert/strict')
;(async()=>{
 const {b,p,errors,requests}=await start({channel:'msedge',lobby:true,final:true,w:1280,h:720})
 try{
  await p.evaluate(()=>{
   if(window.__game)throw Error('debug bundle')
   const ctx=document.getElementById('mini').getContext('2d'),rotate=ctx.rotate.bind(ctx)
   ctx.rotate=a=>{if(Math.abs(a-.63355)>.00001)window.heading=a;return rotate(a)}
   window.dragged=false
   document.addEventListener('mousemove',e=>{if(e.buttons)window.dragged=true},true)
  })
  const heading=()=>p.evaluate(()=>window.heading),key=k=>p.keyboard.press(k),click=s=>p.locator(s).click()
  const check=async mode=>{
   await p.waitForFunction(m=>document.body.dataset.look===m,mode)
   const cursor=await p.evaluate(()=>getComputedStyle(document.querySelector('#view')).cursor)
   assert.equal(cursor,'none')
   await p.mouse.move(541,332,{steps:12});await p.waitForTimeout(350)
   const first=await heading()
   await p.mouse.move(721,352,{steps:15});await p.waitForTimeout(350)
   const turn=(await heading())-first
   assert(Math.abs(turn-.4284)<.012,'turn '+turn)
   assert.equal(await p.evaluate(()=>window.dragged),false)
   console.log('PASS',mode,'without held buttons, cursor hidden, compass moved',turn.toFixed(4))
  }
  await click('#visit');await check('relative')
  await key('Escape');await click('#pauseHome')
  await p.evaluate(()=>{document.querySelector('#view').requestPointerLock=undefined})
  await click('#play');await check('window')
  await key('v');await check('window')
  await key('k');await p.waitForSelector('#wardrobe');await key('k');await check('window')
  await key('Escape');await click('#pauseHome')
  await p.evaluate(()=>{document.querySelector('#view').requestPointerLock=()=>{throw new DOMException('Unavailable','NotAllowedError')}})
  await click('#visit');await check('window')
  await key('Escape');await p.waitForSelector('#pause')
  assert.equal(await p.evaluate(()=>document.body.dataset.look),'cursor')
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
  console.log('PASS actual relative input, missing API, sync denial, both modes, V, wardrobe, Esc and offline')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})