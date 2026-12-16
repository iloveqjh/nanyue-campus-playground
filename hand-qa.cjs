// Exercise the actual render rig. Compare animated bones with rendered world contacts.
const {start}=require('./driver.cjs'),assert=require('node:assert/strict')
;(async()=>{
 const {b,p,send,errors,requests}=await start({channel:'msedge',w:1250,h:780,lobby:true})
 try{
  await p.click('#play')
  await p.waitForFunction(()=>!!document.pointerLockElement)
  const metrics=await send(g=>{
   const v=(x=0,y=0,z=0)=>g.sim.pos.clone().set(x,y,z)
   const rows=[]
   for(let j=0;j<26;j++){
    g.cast.select(j)
    const rig=g.cast.actor,n=rig.nodes,m=g.gear.model
    const hand=s=>n['hand_'+s].localToWorld(rig.airMount?v():rig.pet?v(0,-.058):n['middle_01_'+s].position.clone().multiplyScalar(.715))
    const row={id:rig.id,palm:0,secondary:0,samples:0,mount:0}
    for(let i=0;i<3;i++){
     g.gear.choose(i,true)
     const {shell,hand:gloves}=m.models[i]
     for(let k=0;k<27;k++){
      const yaw=k*.19
      g.sceneTime+=.0417;g.yaw=yaw;g.pitch=1.35*Math.sin(k*.53)
      g.speed=k<5?0:k<12?3.5:6.41
      g.student.yaw=yaw-.115*Math.sin(k)
      g.student.group.rotation.y=g.student.yaw
      g.gear.slashAge=k%14*.052
      g.student.group.visible=true
      rig.pose(g,.0417);m.mount(i,.0417,g.sceneTime,k%8===0?.64:0,g.gear.slashAge,0)
      if(gloves.visible||!shell.visible||m.carrier.frame.visible!==!!rig.airMount)throw Error('unexpected mode')
      const right=shell.localToWorld([v(.038,-.084,.042),v(.038,-.112,.027),v(.016,0,0)][i])
      row.palm=Math.max(row.palm,right.distanceTo(hand('r')))
      if(rig.airMount){
       const {link,clasp}=m.carrier
       row.mount=Math.max(row.mount,right.distanceTo(clasp.position),right.distanceTo(link.localToWorld(v(0,1))))
      }else if(i<2&&!rig.pet){
       const left=shell.worldToLocal(hand('l')),target=i?v(-.025,-.08,-.278):v(-.017,-.055,-.255)
       target.z=Math.min(target.z+.162,Math.max(target.z,left.z))
       row.secondary=Math.max(row.secondary,left.distanceTo(target)*shell.scale.x)
      }
      row.samples++
     }
     g.student.group.visible=false;m.mount(i,.016,g.sceneTime,0,1,0)
     if(!gloves.visible||m.carrier.frame.visible)throw Error('first-person')
    }
    rows.push(row)
   }
   g.cast.select(0)
   return rows
  })
  console.log('Max secondary support offset, m',metrics.slice(0,6).sort((a,b)=>b.secondary-a.secondary).slice(0,14).map(r=>[r.id,+r.secondary.toFixed(4)]))
  for(const r of metrics)assert(r.palm<.0001&&r.mount<.0001&&r.secondary<.002&&r.samples===81,JSON.stringify(r))
  console.log('PASS',metrics.length,'characters',metrics.length*81,'animated poses and first-person visibility. Worst primary contact error m',Math.max(...metrics.map(r=>r.palm)))
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
