// Scripted rendering stress: directly select the later waves. No gameplay win is implied.
const {start}=require('./driver.cjs'),assert=require('node:assert/strict'),fs=require('node:fs')
;(async()=>{
 const w=+(process.env.WIDTH||1920),h=+(process.env.HEIGHT||1080),quality=Number(process.env.QUALITY||2)
 const {p,b,send,errors,requests,warnings}=await start({channel:'msedge',w,h,lobby:true})
 const samples=[]
 const record=async (scene,ms)=>{
  const res=await send((g,ms)=>new Promise(resolve=>{
   const start=performance.now(),f0=g.frames
   let last=0,frames=[],previous=g.frames,draws=0,n=0,live=0,fragments=0
   function frame(now){
    if(g.frames!==previous){
     if(last)frames.push(now-last)
     last=now;previous=g.frames
     n++;draws+=g.stats?.calls||0
     live=Math.max(live,g.rift.horde?.alive()||0)
     fragments=Math.max(fragments,g.rift.stage?.fragments?.length||0)
    }
    if(now-start<ms)return requestAnimationFrame(frame)
    frames.sort((a,b)=>a-b)
    const quantile=q=>+(frames[Math.floor((frames.length-1)*q)]||0).toFixed(1)
    resolve({frames:g.frames-f0,fps:+((g.frames-f0)*1000/(now-start)).toFixed(1),p95:quantile(.95),peak:quantile(1),slow:frames.filter(x=>x>50).length,draws:Math.round(draws/Math.max(1,n)),live,fragments})
   }
   requestAnimationFrame(frame)
  }),ms)
  console.log(scene,JSON.stringify(res));samples.push({scene,...res});assert(res.frames>1)
  return res
 }
 try{
  const gl=await p.evaluate(()=>{const gl=document.querySelector('#view').getContext('webgl2'),e=gl.getExtension('WEBGL_debug_renderer_info');return gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER)})
  await p.locator('#lobby [data-rift=split]').click()
  await send((g,q)=>{g.world.setQuality(q)},quality)
  await p.waitForTimeout(606)
  await p.mouse.down();await p.mouse.up();await record('钟楼分离',2400)
  await p.keyboard.press('z');await p.waitForTimeout(1100);await p.keyboard.press('2')
  await p.mouse.down();await p.mouse.up()
  assert((await record('碎块',2810)).fragments>0)
  for(const wave of [4,5]){
   await send((g,v)=>{
    g.trials.start('siege');const r=g.rift;r.wave=v;r.horde.start(v);r.invuln=90
   },wave)
   await p.waitForTimeout(160)
   await record('第'+wave+'波生成',6700)
   await p.keyboard.press('q')
   await p.waitForTimeout(440)
   await p.keyboard.press('3')
   await p.mouse.down();await p.mouse.up()
   await p.waitForTimeout(210)
   await p.keyboard.press('2')
   await p.mouse.down()
   const busy=await record('第'+wave+'波交战',3300)
   await p.mouse.up()
   assert(busy.live>3)
  }
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
  fs.writeFileSync('qa/rift-perf.json',JSON.stringify({w,h,quality,gl,samples,warnings},null,2))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

