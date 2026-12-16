// Exercise the real buttons on every companion, including pointer-lock recovery.
const {start}=require('./driver.cjs'),assert=require('node:assert/strict')
;(async()=>{
 const final=process.argv.includes('--final')
 const {p,b,send,errors,warnings,requests,snap}=await start({lobby:true,channel:'msedge',final,w:1280,h:720})
 const click=x=>p.locator(x).click(),wait=t=>p.waitForTimeout(t),key=k=>p.keyboard.press(k)
 const lock=()=>p.waitForFunction(()=>document.pointerLockElement?.id==='view')
 try{
  const roster=await p.locator('#roster button').evaluateAll(l=>l.map(x=>[x.dataset.actor,+x.dataset.section,x.querySelector('span').textContent,x.querySelector('small').textContent]))
  assert.equal(roster.length,26)
  assert.equal(new Set(roster.map(r=>r[0])).size,26)
  await click('#visit');await lock()
  for(const [id,section,label,action] of roster.slice(6)){
   await key('k')
   await click('#actorGroups [data-group="'+section+'"]')
   assert.equal(await p.locator('#roster button:visible').count(),roster.filter(row=>row[1]===section).length)
   await click('[data-actor="'+id+'"]')
   assert.equal(await p.locator('#actorCaption').textContent(),label)
   assert.equal(await p.locator('#laughView').textContent(),action)
   assert.equal(await p.isVisible('#moodButton'),false)
   if(['naidan','naigou','naimao','naixiang','naijing','angelwa','miniwa','naifen','naigma'].includes(id)){
    await click('#laughView');await wait(id==='naidan'?830:410)
    await snap('qa/try-'+id)
   }
   await click('#confirmActor');await lock()
   assert.equal(await p.textContent('#actorName'),label)
   await key('i');await p.keyboard.down('w');if(final)await wait(382)
   else await p.waitForFunction(()=>window.__game.cast.actor.crouch>.694)
   await p.keyboard.up('w')
   if(!final){
    const stats=await send(g=>{
     const a=g.cast.actor
     return [a.id,a.crawl,a.crouch,g.mode,a.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite))]
    })
    assert.equal(stats[0],id);assert(stats[1]&&stats[2]>.516&&stats[3]===0&&stats[4],JSON.stringify(stats))
   }
   await key('i');await key('o');await wait(336)
   if(!final)await p.waitForFunction(()=>window.__game.cast.actor.laughing>.54)
   if(['naidan','naigou','naitu','naima','naicha','angelwa','miniwa','naishen'].includes(id))await snap('qa/inworld-'+id)
   if(!final)await send(g=>g.go(0,true))
   console.log('PASS',id,label,action)
  }
  await key('k');await click('#actorGroups [data-group="1"]');await click('[data-actor="naigou"]');await click('#confirmActor')
  await lock();await key('Escape');await click('#pauseHome');await click('#play');await lock()
  for(const n of ['1','2','3']){
   await key(n);await wait(226)
   await snap('qa/friend-slot-'+n)
  }
  await key('k');await click('#actorGroups [data-group="0"]');await click('[data-actor="ji"]')
  assert(await p.isHidden('#laughView'));await click('#confirmActor')
  await lock()
  if(final)assert(await p.evaluate(()=>typeof window.__game==='undefined'))
  assert.deepEqual([...errors,...warnings,...requests],[])
  console.log('PASS 20 companions: switch, live lock, low pose and walk, emotes, three equipment styles, return to human. final='+final)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
