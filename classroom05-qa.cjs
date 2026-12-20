// Edge walk-through; the QA object is read only for phase gates and position checks.
// Build first with npm run qa. FINAL_FILE may point at an independent QA build.
const {start}=require('./driver.cjs')
const assert=require('node:assert/strict'), fs=require('node:fs')
const dir=process.env.NY_EVIDENCE||'qa/classrooms'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const {b,p,errors,warnings,requests,send,report}=await start({channel:'msedge',lobby:true,final:!!process.env.FINAL_FILE,w:1366,h:768})
 const wait=t=>p.waitForTimeout(t),press=k=>p.keyboard.press(k)
 const lock=()=>p.waitForFunction(()=>document.pointerLockElement?.id==='view')
 const shot=async name=>{
  await wait(230)
  console.log(name,JSON.stringify(await report()),await p.locator('#residenceHint').textContent())
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:94})
 }
 const walk=async(key,axis,target)=>{
  const dir=key==='s'||key==='a'?1:-1
  await p.keyboard.down(key)
  try{
   await p.waitForFunction(([axis,dir,target])=>(window.__game.sim.pos[axis]-target)*dir>-.17,[axis,dir,target],{timeout:18000})
  }finally{await p.keyboard.up(key)}
  await wait(325)
 }
 let x=683,y=384
 const turn=async(yaw,pitch)=>{
  for(let i=0;i<4;i++){
   const [az,el]=await send(g=>[g.yaw,g.pitch])
   const dx=Math.round((az-yaw)/.00238),dy=Math.round((el-pitch)/(.00238*.926))
   if(Math.abs(dx)+Math.abs(dy)<3)break
   x+=dx;y+=dy
   await p.mouse.move(x,y,{steps:Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/45)})
   await wait(345)
  }
  assert.ok(Math.abs((await report()).look[0]-yaw)<.01)
 }
 try{
  await p.locator('#visit').click();await lock()
  await press('m')
  await p.locator('#destList [data-id]').filter({hasText:'南教学楼教室'}).click();await lock()
  await shot('arrival')
  await walk('w','x',.29)
  for(const i of [3,2,1,0]){
   const z=-31.7+i*10.5
   await walk(i===3?'a':'d','z',z)
   const name=101+i
   await shot(name+'-approach')
   assert.ok(Math.abs((await report()).pos[2]-z)<.24)
   await p.keyboard.down('w');await wait(630);await p.keyboard.up('w')
   await shot(name+'-closed')
   assert.ok(Math.abs((await report()).pos[0]+.75)<.065)
   assert.match(await p.locator('#residenceHint').textContent(),new RegExp('打开'+name))
   await press('e');await wait(610)
   await shot(name+'-open')
   await walk('w','x',-4.7)
   await turn(2.967,-.147)
   await shot(name+'-inside')
   assert.ok((await report()).pos[0]<-4)
   await turn(Math.PI/2,-.05)
   await walk('s','x',.29)
   await press('e');await wait(740)
   assert.match(await p.locator('#residenceHint').textContent(),new RegExp('打开'+name))
   assert.equal(await send((g,i)=>g.residence.classes[i].t,i),0)
  }
  await walk('s','x',5.1)
  await shot('exit')
  const end=await report()
  assert.ok(end.pos[0]>4.72&&end.ground)
  assert.deepEqual([...errors,...warnings,...requests],[])
  console.log('PASS both entrances, hall, 4 closed contacts, open, enter, look, leave and close')
 }catch(err){await shot('failure');throw err}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
