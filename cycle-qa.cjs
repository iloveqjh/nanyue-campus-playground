// Round-trip the same six actors and three arena types. Warm up before
// comparing counts so lazy GPU cache population isn't mistaken for a leak.
const {start}=require('./driver.cjs'),assert=require('node:assert/strict')
;(async()=>{
 const {p,b,send,errors,requests,warnings}=await start({channel:'msedge',w:1392,h:818,lobby:true})
 try{
  const click=s=>p.locator(s).click(),key=k=>p.keyboard.press(k),wait=n=>p.waitForTimeout(n)
  await click('#lobby [data-wardrobe]');await click('#wingView');await click('#confirmActor')
  await click('#play');await wait(663)
  await key('Escape');await click('#pauseOpts')
  await p.locator('#volume').fill('41');await p.locator('#music').uncheck()
  await p.reload();await p.waitForSelector('#loading',{state:'hidden',timeout:18000})
  assert.equal(await send(g=>g.cast.finish),1)
  assert.equal(await send(g=>g.sound.volume),.41)
  assert.equal(await p.locator('#music').isChecked(),false)
  console.log('PASS wings, volume and music preference after reload')
  await click('#play');await wait(562)
  const counts=async()=>send(g=>{
   const sim=g.sim,inf=g.world.r.info
   return {extra:g.world.extras.length,roots:g.scene.children.length,bodies:sim.world.bodies.len(),colliders:sim.world.colliders.len(),lookups:sim.lookups.size,geometry:inf.memory.geometries,images:inf.memory.textures,programs:inf.programs.length,island:!!g.world.island}
  })
  const history=[]
  for(let round=0;round<4;round++){
   for(const [i,mode] of ['split','parkour','siege'].entries()){
    await send((g,m,k)=>{g.cast.select(k);g.trials.start(m)},mode,i*2)
    await wait(mode==='siege'?701:395)
    if(mode==='split'){await p.mouse.down();await p.mouse.up();await wait(560)}
    await send((g,k)=>{g.cast.select(k);g.trials.leave()},i*2+1)
    await wait(420)
    assert(await send(g=>!g.world.island&&g.world.campus.group.visible&&g.items.group.visible&&!g.trials.kind&&g.cast.actor.wings.mesh.visible))
   }
   const data=await counts()
   console.log(round+1,JSON.stringify(data));history.push(data)
  }
  const a=history[1],c=history.at(-1)
  assert.equal(a.bodies,c.bodies)
  assert.equal(a.colliders,c.colliders)
  assert.equal(a.lookups,c.lookups)
  assert.equal(a.extra,c.extra)
  assert.equal(a.roots,c.roots)
  assert(c.geometry-a.geometry<=6&&c.images-a.images<=4)
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
  console.log('PASS four cycles with bounded render object counts, warnings='+warnings.length)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

