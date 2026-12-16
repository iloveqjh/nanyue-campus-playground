// Repeated, same-lens local renders of the model, used also to refresh the map thumbnails.
const {start}=require('../driver.cjs'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const out=process.env.OUT||'qa/stills',thumbs=!!process.env.THUMBS
 fs.mkdirSync(out,{recursive:true})
 const {p,b,send,snap,errors,requests}=await start({channel:'msedge',lobby:true,w:parseInt(process.env.WIDTH)||1440,h:parseInt(process.env.HEIGHT)||810})
 try{
  await p.locator(process.env.VISIT?'#visit':'#manual').click()
  await send(g=>{g.sound.toggle(false);g.gear.exit();g.hints=false;g.showUI(false)})
  const shots=process.argv.slice(2).length?process.argv.slice(2):(thumbs?Array.from({length:47},(_,i)=>String(i)):['0','13','14','15','17','19','20','23','26','7','1','30','5','3','4','11','35','38','28','0n','13n','1n','0e','23e'])
  for(const s of shots){
   const id=parseInt(s),time=s.endsWith('n')?1:s.endsWith('e')?.52:0
   const info=await send((g,id,time)=>{
    g.go(id,true)
    g.setTime(time);g.clock=time;g.world.time(time);g.world.invalidate()
    g.showUI(false);g.needsRender=true
    document.getElementById('message').hidden=true
    return [g.currentStop.name,g.currentStop.preview,g.mode]
   },id,time)
   await p.waitForTimeout(thumbs?366:520)
   if(info[2]!=2&&info[2]!==1)await p.keyboard.press('v')
   await p.waitForTimeout(423)
   console.log(s,...info)
   if(thumbs){
    const data=await send((g,splash)=>{
     const c=document.createElement('canvas');c.width=272;c.height=153
     const ctx=c.getContext('2d')
     ctx.imageSmoothingQuality='high'
     g.world.draw(g.sceneTime,g.items.edits.changed,true)
     ctx.drawImage(g.world.r.domElement,0,0,c.width,c.height)
     const picture=c.toDataURL('image/webp',.9).split(',')[1]
     if(splash){
      c.width=1360;c.height=765
      ctx.imageSmoothingQuality='high'
      ctx.drawImage(g.world.r.domElement,0,0,c.width,c.height)
      return [picture,c.toDataURL('image/webp',.87).split(',')[1]]
     }
     return [picture]
    },id===0)
    fs.writeFileSync(out+'/td'+info[1]+'.webp',Buffer.from(data[0],'base64'))
    if(data[1])fs.writeFileSync(out+'/d17.webp',Buffer.from(data[1],'base64'))
   }else await snap(out+'/s'+s)
  }
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

