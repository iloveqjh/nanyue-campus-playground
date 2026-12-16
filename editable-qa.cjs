// End-to-end mesh and collider test on a synthetic coloured test card in empty sky.
const {start}=require('./driver.cjs'),assert=require('node:assert/strict')
;(async()=>{
 const {p,b,errors,requests,snap,send}=await start({channel:'msedge',lobby:true,w:1200,h:750})
 const wait=t=>p.waitForTimeout(t||260),key=k=>p.keyboard.press(k)
 try{
  await p.locator('#play').click();await wait(530)
  await send(g=>{
   const campus=g.world.campus,copy=campus.cells.find(c=>c.type===1)
   const geo=new copy.geo.constructor(),mesh=new copy.mesh.constructor(geo,copy.mesh.material)
   const attr=copy.geo.attributes.position.constructor
   const P=[],M=[],I=[]
   for(let i=-19;i<=19;i++)for(let j=-16;j<=16;j++){
    const o=M.length
    P.push(i,145+j,-13,i+1,145+j,-13,i+1,146+j,-13,i,146+j,-13)
    I.push(o,o+1,o+2,o+2,o+3,o)
    const m=(i+j)%2===0?3:8
    M.push(m,m,m,m)
   }
   geo.setAttribute('position',new attr(Float32Array.from(P),3))
   geo.setAttribute('matId',new attr(Uint16Array.from(M),1));geo.setIndex(new attr(Uint32Array.from(I),1))
   geo.computeBoundingBox();geo.computeBoundingSphere()
   const test={id:campus.cells.length,geo,mesh,box:geo.boundingBox,type:1,runs:[I.length,0,0,0,0,0,0,0],dist:[I.length,I.length,I.length,I.length],collider:null,dirty:false}
   campus.cells.push(test);campus.solids.add(mesh)
   g.sim.cells.push(test);mesh.userData.cell=test
   g.mode=2;g.yaw=g.pitch=0
   g.sim.teleport(g.sim.pos.clone().set(0,145,0),true);g.sim.openCell(test);g.sim.refresh()
   g.testCard=test;g.savedCard=geo;g.snapCamera(.04,0,true)
  })
  const status=()=>send(g=>{
   const c=g.testCard,s=g.sim,z=s.pos.clone().set(0,0,-1)
   const hit=(x,y)=>s.ray(s.pos.clone().set(x,145+y,0),z,18,true)?.cell===c
   return {same:c.geo===g.savedCard,center:hit(0,0),side:hit(9,0),top:hit(0,8),count:c.geo.index.count,actions:g.items.history.length,body:!!c.collider,pieces:[...g.items.records].filter(r=>r.fragment).length}
  })
  await wait()
  const base=await status()
  assert(base.center&&base.side&&base.top&&base.same)
  for(const k of [2,3]){
   await key(String(k));await wait(340);await p.mouse.down();await p.mouse.up()
   await wait(930)
   await snap('qa/testcard-'+k)
   let a=await status();console.log(k,a)
   assert(!a.same&&!a.center&&a.side&&a.body&&a.pieces>0)
   if(k===2)assert(a.top)
   await key('z');await wait(445)
   const back=await status();console.log('restored',back)
   assert.deepEqual(base,back)
  }
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
  console.log('PASS both ready-to-play edit paths and exact mesh rollback')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
