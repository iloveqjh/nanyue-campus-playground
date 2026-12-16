const {start}=require('./driver.cjs')
const assert=require('node:assert/strict')
;(async()=>{
 const {b,send,errors,requests,warnings}=await start({w:1136,h:648,channel:'msedge'})
 try{
  const report=await send(g=>{
   const V=g.sim.pos.constructor,v=new V(0,0,-1),p=new V(111,1.5,-240.2)
   const a=g.arcana,items=g.items
   function advance(n){
    for(let j=0;j<n;j++){a.fixed();g.sim.step(new V());a.frame(1/60)}
   }
   g.go(27,true);g.restore();advance(18)
   const area=()=>g.fields.local(p,12)
   const high=()=>area().filter(o=>o.visual.position.y>2.4).length
   const before=high()
   a.choose(2)
   a.impact(2,{p,v});advance(68)
   const lifted=high()
   a.impact(3,{p,v});advance(6)
   const icy=a.frost.size
   a.impact(1,{p,v});advance(5)
   const thawed=icy-a.frost.size
   g.undo();advance(200)
   const frozen=area().filter(o=>o.frozen).length
   g.fields.cast('hush',p);advance(212)
   const original=area().filter(o=>o.frozen).length
   g.restore();advance(20)
   const box=[...g.items.records].find(o=>o.type==='crate'&&o.visual.position.distanceTo(p)<6)
   const intact=!!box?.live
   a.impact(0,{p:box.visual.position.clone(),h:{p:box.visual.position.clone(),rec:box},v})
   advance(2)
   const removed=!box.live
   g.undo();advance(4)
   const restored=area().filter(o=>o.type==='crate').length
   let barrier
   for(const id of [14,4,2,3,9,10,11,12,16]){
    g.go(id,true)
    const dir=new V(),point=g.sim.pos.clone()
    for(let j=0;j<32;j++){
     const angle=Math.PI*j/16
     dir.set(-Math.sin(angle),0,-Math.cos(angle))
     const h=g.sim.ray(point,dir,4.8,true)
     if(!h||h.distance<1.3||!h.cell||h.n.dot(dir)>-.985)continue
     g.yaw=angle;g.snapCamera(.1,0,true);a.choose(4);a.ready[4]=0;a.cast(560,310)
     advance(18)
     barrier={id,wall:h.distance,dash:point.distanceTo(g.sim.pos)}
     break
    }
    if(barrier)break
   }
   return {before,lifted,icy,thawed,frozen,original,intact,removed,restored,barrier}
  })
  console.log(report)
  assert(report.lifted>report.before+8&&report.icy>10&&report.thawed>1&&report.frozen===0&&report.original>1)
  assert(report.intact&&report.removed&&report.restored)
  assert(report.barrier&&report.barrier.dash<report.barrier.wall+.05)
  for(const e of [errors,requests,warnings])assert.deepEqual(e,[])
  console.log('PASS')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
