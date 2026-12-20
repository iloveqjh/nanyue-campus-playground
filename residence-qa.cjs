// Read-only position feedback. All navigation after entering A5 uses ordinary key and mouse events.
const {start}=require('./driver.cjs'),fs=require('fs'),assert=require('node:assert/strict')
const out=process.env.NY_EVIDENCE||'qa/dorm';fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const {b,p,send,errors,warnings,requests}=await start({lobby:true,channel:'msedge',w:1366,h:800,final:!!process.env.FINAL_FILE})
 const key=k=>p.keyboard.press(k),wait=t=>p.waitForTimeout(t),click=s=>p.locator(s).click()
 const read=()=>send(g=>{
  const x=g.residence,d=g.world.campus.halls[0],pos=g.sim.pos.clone().applyMatrix4(d.inv)
  return {xyz:pos.toArray().map(x=>+x.toFixed(3)),floor:x.floor,hint:document.getElementById('residenceHint').textContent,angle:g.yaw-d.yaw,pitch:g.pitch}
 })
 const pic=async name=>{
  await wait(260)
  console.log(name,JSON.stringify(await read()))
  await p.screenshot({path:out+'/'+name+'.jpg',quality:94})
 }
 const lock=()=>p.waitForFunction(()=>document.pointerLockElement?.id==='view')
 const go=async i=>{await key('m');await click('#destList [data-id="'+i+'"]');await lock();await wait(450)}
 const hold=async (k,t)=>{await p.keyboard.down(k);await wait(t);await p.keyboard.up(k);await wait(290)}
 const to=async (key,i,v)=>{
  const s=Math.sign(v-(await read()).xyz[i])
  await p.keyboard.down(key)
  try{await p.waitForFunction(([i,v,s])=>{
   const g=window.__game,q=g.sim.pos.clone().applyMatrix4(g.world.campus.halls[0].inv)
   return (q.toArray()[i]-v)*s>-.178
  },[i,v,s],{timeout:5200})}
  finally{await p.keyboard.up(key)}
  await wait(330)
 }
 let x=683,y=400
 async function turn(a,e=-.08){
  for(let j=0;j<4;j++){
   const {angle,pitch}=await read()
   const dx=Math.round((angle-a)/.00238),dy=Math.round((pitch-e)/.0022)
   if(Math.abs(dx)+Math.abs(dy)<3)break
   x+=dx;y+=dy;await p.mouse.move(x,y,{steps:Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/48)});await wait(370)
  }
  assert(Math.abs((await read()).angle-a)<.015)
 }
 const use=async t=>{assert((await read()).hint.includes(t),t);await key('e');await wait(650)}
 const n=Math.PI/2
 try{
  await click('#visit');await lock();await wait(500)
  await key('m');await click('#filters button:text-is("宿舍")');await pic('map')
  await click('[data-id="47"]');await lock();await wait(1800);await pic('A5')
  await hold('w',1490);assert((await read()).xyz[2]>.4)
  await use('大门');await pic('entry')
  await hold('w',1730);await pic('lift')
  await use('电梯');await to('w',2,-5.9);await pic('cabin')
  await key('4');await wait(4070);assert.equal((await read()).floor,4)
  await turn(-2*n);await pic('arrive')
  await to('w',2,-2.4);await turn(-3*n,-.176);await pic('kitchen')
  await to('w',0,-1.96);await turn(-3*n+.36,-.186);await pic('fridge')
  await turn(-3*n);await to('a',2,-.694);await to('w',0,-3.81)
  await turn(-3*n,-.343);await use('冰箱');await pic('cooler');await use('冰箱')
  await turn(-3*n);await to('s',0,-1.972);await to('d',2,-2.4);await to('s',0,0)
  await turn(-2*n);await pic('corridor')
  await to('w',2,1.73);await turn(-n);await pic('front')
  await hold('w',520);assert((await read()).xyz[0]<1.15)
  await use('401');await pic('open')
  await to('w',0,3.065);await pic('wash')
  await turn(-2*n,-.158);await use('卫生间');await pic('shower')
  await to('w',2,3.101);await pic('bath');await to('s',2,1.73)
  await turn(-n);await to('w',0,5.36);await turn(-n+.75,-.326);await pic('desk')
  await key('n');await wait(1100);await key('n');await wait(1290);await pic('night')
  await key('n');await wait(970)
  await turn(-n);await to('d',2,2.34);await to('w',0,8.2);await use('阳台');await to('w',0,9.49);await pic('balcony')
  await to('s',0,5.4);await to('a',2,1.73);await to('s',0,.01);await pic('exit')
  await use('宿舍门')
  await turn(0);await to('w',2,-5.94);await key('1');await wait(4150);await pic('back')
  await turn(-2*n);await to('w',2,4.06);await pic('street')
  for(const id of [16,68,69]){
   await go(id);await key('h');await wait(1580);await pic('room'+id)
   await hold('w',695);await turn(-n,-.19);await pic('deep'+id)
   await key('h')
  }
  await go(67);await pic('class');await hold('w',2190);await pic('door')
  await use('103');await hold('w',860);await pic('classroom')
  assert.deepEqual(errors.concat(requests,warnings),[])
  console.log('PASS full walking route, 3 room types, class and offline')
 }catch(e){await pic('failure');console.log(errors,warnings,requests);throw e}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})