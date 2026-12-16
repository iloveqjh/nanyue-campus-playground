const {start}=require('./driver.cjs'),assert=require('node:assert/strict')
;(async()=>{
 const {p,b,snap,send,report,errors,warnings,requests}=await start({channel:'msedge',w:1440,h:900})
 try{
  await send(g=>{
   g.go(42);g.clock=g.targetTime=.51
   for(const [i,k] of ['ball','crate','plank','block'].entries()){
    const v=g.sim.pos.clone().add(g.sim.pos.clone().set((i-1.5)*1.8,2.45+i*.25,-4))
    g.items.add(k,v)
   }
  })
  await p.waitForTimeout(825)
  await snap('lakefall')
  assert.deepEqual(errors,[])
  const data=await send(g=>({active:g.sim.swim,count:g.effect.bursts.filter(x=>x.type==='splash').length,waves:g.sim.water.waves.filter(w=>w.z<1.4).length}))
  console.log('splash',data);assert.ok(data.active&&data.count>=2&&data.waves>=4)
  await p.waitForTimeout(1300)
  assert.ok(await send(g=>[...g.items.records].filter(r=>['crate','plank','ball'].includes(r.type)&&Math.abs(r.visual.position.y-g.sim.water.height(r.visual.position.x,r.visual.position.z))<.28).length>=3))
  await p.keyboard.press('9')
  await p.mouse.move(1105,671)
  const target=await send(g=>{const a=g.fieldHit(1105,671);return [a.p.y,g.sim.water.height(a.p.x,a.p.z)]})
  assert.ok(Math.abs(target[0]-target[1])<.08)
  await p.mouse.click(1105,671);await p.waitForTimeout(90)
  assert.ok(await send(g=>!!g.fields.surge&&g.sim.water.waves.some(w=>w.w>1.5&&w.z<.6)))
  await snap('lakepulse')
  await p.waitForTimeout(370)
  console.log('PASS splash / flotation / resonance on water surface',await report())
  assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert.deepEqual(requests,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
