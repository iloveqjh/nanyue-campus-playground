// Render directly in the QA build. This never loads the release page's UI in debug mode.
const {start}=require('../driver.cjs'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
;(async()=>{
 const dir=path.resolve(process.env.MAP_PROOFS||'qa/map-art')
 fs.mkdirSync(dir,{recursive:true})
 const {b,p,errors,requests}=await start({channel:process.env.CHANNEL||'msedge',final:true,lobby:true,w:1024,h:576})
 try{
  await p.click('#visit')
  await p.waitForFunction(()=>window.__game?.tourMode&&document.pointerLockElement)
  await p.keyboard.press('u')
  const all=await p.evaluate(()=>{
   const g=window.__game
   g.map.show()
   const a=g.map.visible.map(s=>[s.id,s.name,'',s.preview])
   for(const name of ['向晚','冬至','雪景全景','晴雪']){
    g.map.show(name);a.push(...g.map.visible.map(s=>[s.id,s.name,name,s.preview]))
   }
   return a
  })
  assert.equal(all.length,108)
  const sample=process.argv.slice(2).map(Number)
  for(const [id,name,film,preview] of all){
   if(sample.length&&!sample.includes(id))continue
   const info=await p.evaluate(async({id,film})=>{
    const g=window.__game
    if(film){
     g.map.show(film)
     g.map.activate(g.map.visible.find(s=>s.id===id))
    }else g.go(id,true)
    g.showUI(false)
    const frame=g.frames
    while(g.frames-frame<7)await new Promise(requestAnimationFrame)
    const c=g.camera
    return {name:g.currentStop.name,p:c.position.toArray().map(x=>+x.toFixed(2)),fov:c.fov,snow:!!g.snowOn}
   },{id,film})
   assert.equal(info.name,name)
   assert.equal(info.snow,!!film&&film!=='向晚')
   const encoded=await p.screenshot({type:'png'})
   const data=await p.evaluate(async({png,w})=>{
    const img=new Image()
    img.src='data:image/png;base64,'+png;await img.decode()
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=w*9/16
    const c=canvas.getContext('2d')
    c.imageSmoothingQuality='high'
    c.drawImage(img,0,0,canvas.width,canvas.height)
    const pix=c.getImageData(0,0,w,canvas.height).data
    let lo=255,hi=0
    for(let i=0;i<pix.length;i+=40){const n=pix[i+1];lo=Math.min(lo,n);hi=Math.max(hi,n)}
    if(hi-lo<18)throw Error('blank view')
    return canvas.toDataURL('image/webp',.87).split(',')[1]
   },{png:encoded.toString('base64'),w:film?768:512})
   const output='map-'+(film?preview:'spot'+id)+'.webp'
   fs.writeFileSync(path.join(dir,output),Buffer.from(data,'base64'))
   console.log(id,name,info.p,info.fov.toFixed(2),info.snow?'snow':'dry',output)
  }
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})