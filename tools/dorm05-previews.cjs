// Capture real model frames into offline map cards. Requires an independent --qa build.
const {start}=require('../driver.cjs'),fs=require('fs')
;(async()=>{
 const {p,b,send,errors}=await start({channel:'msedge',lobby:true,final:!!process.env.FINAL_FILE,w:1088,h:640})
 try{
  await p.locator('#visit').click()
  await p.keyboard.press('h')
  for(const id of [16,68,69,...Array.from({length:20},(_,i)=>47+i)]){
   await send((g,id)=>g.go(id,true),id)
   await p.waitForTimeout(290)
   const url=await send(g=>{
    const cv=document.createElement('canvas')
    cv.width=272;cv.height=160
    const ctx=cv.getContext('2d')
    g.world.draw(g.sceneTime,0,true)
    ctx.drawImage(g.world.r.domElement,0,0,272,160)
    return cv.toDataURL('image/webp',.91)
   })
   fs.writeFileSync('art/residence-'+id+'.webp',Buffer.from(url.split(',')[1],'base64'))
  }
  if(errors.length)throw Error(errors.join('\n'))
  console.log('PASS 23 offline previews')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})