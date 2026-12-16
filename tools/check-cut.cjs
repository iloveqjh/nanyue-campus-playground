// Replay the LOCAL distribution movie, from start to end.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),{resolve}=require('node:path')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
  const p=await b.newPage({viewport:{width:1280,height:640}}),errors=[],outbound=[]
  p.on('request',r=>{if(/^https?:/.test(r.url()))outbound.push(r.url())})
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL(resolve(process.argv[2]||'dist/下课以后·裂隙之夜.mp4')).href)
  await p.waitForFunction(()=>document.querySelector('video')?.readyState>=2)
  const summary=await p.evaluate(async()=>{
   const v=document.querySelector('video');v.muted=true;v.controls=false;v.currentTime=0
   const stop=new Promise((ok,bad)=>{
    v.onended=ok;v.onerror=()=>bad(Error(v.error.message));setTimeout(()=>bad(Error('no end')),76000)
   })
   await v.play();await stop
   return {w:v.videoWidth,h:v.videoHeight,duration:v.duration,ended:v.ended,currentTime:v.currentTime,
    frames:v.getVideoPlaybackQuality().totalVideoFrames,dropped:v.getVideoPlaybackQuality().droppedVideoFrames}
  })
  console.log(JSON.stringify(summary))
  assert.ok(summary.ended&&summary.w===1920&&summary.h===900&&Math.abs(summary.duration-51.2)<.083)
  assert.deepEqual(errors,[]);assert.deepEqual(outbound,[])
  console.log('PASS Edge offline complete playback')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})