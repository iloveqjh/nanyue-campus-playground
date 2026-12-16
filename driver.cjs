const {chromium}=require('playwright'),fs=require('fs'),{pathToFileURL}=require('url'),{resolve}=require('path')
async function start({w=1536,h=864,channel,final=false,real=false,touch=false,lobby=false}={}){
 fs.mkdirSync('qa',{recursive:true});fs.mkdirSync('shots',{recursive:true})
 const opts={channel,headless:!real,args:process.env.NORMAL?[]:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']}
 const b=await chromium.launch(opts)
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:touch})
 const errors=[],requests=[],warnings=[]
 p.setDefaultTimeout(9500)
 p.on('console',m=>{
  const s=m.text().slice(0,360)
  if(m.type()==='error'){console.error('CONSOLE',s);errors.push(s)}
  if(m.type()==='warning'&&!warnings.includes(s)){warnings.push(s);console.warn(s.slice(0,137))}
 })
 p.on('crash',()=>{errors.push('CRASH');console.error('CRASH')})
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message,String(e.stack).slice(0,245))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
 const f=final?process.env.FINAL_FILE||'dist/南粤校园漫游.html':'dist/test.html'
 const t=Date.now()
 await p.goto(pathToFileURL(resolve(f)).href)
 try{await p.waitForSelector('#loading',{state:'hidden',timeout:18500})}
 catch(e){console.error(await p.locator('#loadText').textContent().catch(()=>'-'));await b.close();throw e}
 if(!lobby){if(touch)await p.locator("#play").tap();else await p.locator("#manual").click();await p.keyboard.press("Tab")}
 const snap=async(key,png=false)=>{
  await p.waitForTimeout(170)
  const opts=png?{path:key+'.png'}:{path:key+'.jpg',quality:92}
  await p.screenshot(opts)
 }
 const send=async(fn,...args)=>p.evaluate(([fn,args])=>{const g=window.__game;return Function('g','args','return ('+fn+')(g,...args)')(g,args)},[String(fn),args])
 const report=async()=>send(g=>({frames:g.frames,t:g.elapsed.toFixed(1),pos:g.sim.pos.toArray().map(v=>+v.toFixed(2)),fps:g.fps.toFixed(1),mode:g.mode,slot:g.slot,tool:g.items.held?.type,n:g.items.records.size,level:g.location,ground:g.sim.grounded,look:[g.yaw,g.pitch].map(v=>+v.toFixed(3)),arm:g.actualArm}))
 console.log('startup ms',Date.now()-t,'browser',channel||'chromium')
 return {b,p,snap,errors,requests,warnings,send,report}
}
module.exports={start}
