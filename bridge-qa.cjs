const {start}=require('./driver.cjs'), a=require('node:assert/strict'), fs=require('node:fs')
const dir=process.env.NY_EVIDENCE||'qa/bridge';fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const {b,p,errors,warnings,requests,send,report}=await start({channel:'msedge',lobby:true,final:!!process.env.FINAL_FILE,w:1440,h:900})
 const click=s=>p.locator(s).click(),key=k=>p.keyboard.press(k),wait=t=>p.waitForTimeout(t)
 async function shot(name){
  await wait(260);console.log(name,JSON.stringify(await report()))
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:94})
 }
 const lock=()=>p.waitForFunction(()=>document.pointerLockElement?.id==='view')
 const map=async id=>{await key('m');await click('#destList [data-id="'+id+'"]');await lock();await wait(650)}
 async function walk(direction,goal,axis='x'){
  const measure=()=>send(g=>[g.frames,performance.now()])
  const [frame0,t0]=await measure()
  await p.keyboard.down('w')
  try{await p.waitForFunction(([dir,x,axis])=>window.__game.sim.pos[axis]*dir>x*dir,[direction,goal,axis],{timeout:60000})}
  finally{await p.keyboard.up('w')}
  const [frame1,t1]=await measure()
  console.log('walk sample',frame1-frame0,Math.round(t1-t0)+'ms',((frame1-frame0)*1000/(t1-t0)).toFixed(1)+'fps')
  await wait(300)
 }
 try{
  await click('#visit');await lock();await map(5)
  console.log('renderer',await p.evaluate(()=>{
   const gl=document.getElementById('view').getContext('webgl2')
   const ext=gl.getExtension('WEBGL_debug_renderer_info')
   return [gl.drawingBufferWidth,gl.drawingBufferHeight,ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown']
  }))
  const nav=await p.evaluate(()=>[...document.querySelectorAll('#destList [title]')].map(x=>x.title))
  console.log(nav);a.equal(nav.length,6)
  await key('h');await shot('start')
  // Relative moves are real browser input. Position and orientation only read for assertions.
  let x=await p.locator('#view').evaluate(c=>c.clientWidth*.5),y=450
  const turn=async(yaw,pitch)=>{
   for(let i=0;i<3;i++){
    const [az,el]=await send(g=>[g.yaw,g.pitch])
    const dx=Math.round((az-yaw)/.00238),dy=Math.round((el-pitch)/(.00238*.926))
    if(Math.abs(dx)+Math.abs(dy)<3)break
    x+=dx;y+=dy;await p.mouse.move(x,y,{steps:Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/45)});await wait(370)
   }
  }
  await turn(Math.PI/2,.116);await shot('sign')
  await key('n');await wait(1150);await key('n');await wait(1300);await shot('sign-night')
  await key('n');await wait(1100)
  await turn(Math.PI/2,-.065)
  await walk(-1,-4);await turn(Math.PI/2,.27);await shot('in')
  await turn(Math.PI/2,-.065)
  await walk(-1,-15.7);await turn(-.24,-.165);await shot('creek')
  const mid=await report();a.ok(Math.abs(mid.look[0]+.24)<.07)
  await key('Shift+n');await wait(2300);await shot('winter')
  const snow=await send(g=>{
   const u=g.world.u, ar=u.palette.value.image.data
   const protectedNames=g.world.campus.metadata.materials.flatMap(([name],i)=>{
    if(!/玻璃|水面/.test(name))return []
    if(ar[(2048+i)*4+3]>=0)throw Error(name)
    return [name]
   })
   return [u.snowCover.value,g.targetTime,protectedNames.length]
  })
  console.log('snow mask',snow)
  a.equal(snow[0],1);a.equal(snow[1],0);a.ok(snow[2]>0)
  await key('Shift+n')
  a.equal(await send(g=>g.world.u.snowCover.value),0)
  await turn(Math.PI/2,-.065)
  await walk(-1,-24);await shot('approach')
  await walk(-1,-27.55);await shot('far')
  a.ok((await report()).ground)
  await turn(-Math.PI/2,.238);await shot('return')
  for(const side of [-1,1]){
   await turn(side<0?0:Math.PI,-.19)
   await shot(side<0?'path-n':'path-s')
   await walk(side,105.6+side*14,'z')
   a.ok((await report()).ground)
   await turn(side<0?Math.PI:0,.035)
   await shot(side<0?'bank-n':'bank-s')
   await walk(-side,105.6+side*.24,'z')
  }
  await turn(-Math.PI/2,-.108);await shot('back-on-deck')
  await walk(1,5.9);await shot('exit')
  const end=await report();a.ok(end.pos[0]>5.88&&end.ground);a.equal(end.mode,1)
  await key('f')
  await p.keyboard.down('Space')
  try{await p.waitForFunction(()=>window.__game.sim.pos.y>11,null,{timeout:7500})}
  finally{await p.keyboard.up('Space')}
  await turn(Math.PI/2,-.38)
  const roof=()=>send(g=>g.world.campus.cells.find(c=>c.snowOnly).mesh.visible)
  await shot('roof-day');a.equal(await roof(),false)
  await key('Shift+n');await wait(1250);await shot('roof-snow');a.equal(await roof(),true)
  await key('Shift+n');await wait(300);a.equal(await roof(),false)
  a.deepEqual([...errors,...warnings,...requests],[])
  console.log('PASS standalone bridge both ways, both path returns, turn and weather')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
