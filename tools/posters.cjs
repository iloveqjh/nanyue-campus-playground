// Renders the six mode covers straight from the WebGL framebuffer. Run after a QA build.
const {start}=require('../driver.cjs'),fs=require('node:fs')
;(async()=>{
 const {b,p,errors,send}=await start({channel:'msedge',lobby:true,w:1120,h:652})
 const wait=n=>p.waitForTimeout(n)
 const cover=async key=>{
  const bytes=await send(g=>{
   g.world.draw(g.sceneTime,g.items.edits.changed,true)
   const out=document.createElement('canvas');out.width=732;out.height=426
   const ctx=out.getContext('2d')
   ctx.imageSmoothingQuality='high'
   ctx.drawImage(g.world.r.domElement,0,0,out.width,out.height)
   return out.toDataURL('image/webp',.916).split(',')[1]
  })
  fs.writeFileSync('art/'+key+'.webp',Buffer.from(bytes,'base64'))
  console.log(key,bytes.length)
 }
 const trial=(kind,k)=>send((g,t,i)=>{
  g.cast.select(i);g.trials.start(t)
  g.clock=g.targetTime
 },kind,k)
 try{
  await p.locator('#manual').click()
  const include=k=>!process.argv[2]||process.argv.includes(k)
  if(include('parkour')){
   await trial('parkour',4);await wait(1306)
   await cover('parkour')
  }
  if(include('split')){
   await trial('split',2);await wait(1129)
   await send(g=>g.gear.shoot(innerWidth*.5,innerHeight*.5))
   await p.waitForFunction(()=>window.__game.rift.stage.phase>.65)
   await cover('split')
  }
  if(include('race')){
   await trial('race',3);await wait(3300);await cover('race')
  }
  if(include('quest')){
   await trial('quest',1);await send(g=>{g.setTime(.22);g.clock=.22;g.sim.teleport(g.sim.pos.clone(),false)})
   await wait(840);await cover('quest')
  }
  if(include('hunt')){
   await trial('hunt',0);await wait(3056)
   await send(g=>g.arcana.choose(2))
   await p.mouse.click(564,317);await wait(688)
   await cover('hunt')
  }
  if(include('siege')){
   await trial('siege',5)
   await send(g=>{const a=g.rift;a.wave=5;a.horde.start(5);a.invuln=9;g.gear.choose(1,true);g.pitch=.033})
   await wait(5640)
   await cover('siege')
  }
  if(errors.length)throw Error(errors.join('\n'))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
