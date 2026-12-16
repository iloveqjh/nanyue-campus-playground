const {start}=require('./driver.cjs'),fs=require('node:fs')
;(async()=>{
 const w=+(process.env.WIDTH||1920),h=+(process.env.HEIGHT||1080),q=+(process.env.QUALITY||2)
 const {p,b,send,errors,requests,warnings}=await start({channel:'msedge',w,h})
 const report=[]
 try{
  await send((g,q)=>{g.sound.toggle(false);g.world.setQuality(q);g.hints=false;g.chips()},q)
  const gl=await p.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');const e=gl.getExtension('WEBGL_debug_renderer_info');return gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER)})
  for(const [id,time,s,d,keys,rot] of [[0,0,.43,2450,['w'],0],[14,1,.45,3230,['w'],0],[23,.51,.45,2430,['w'],0],[27,1,.42,2480,['a'],0],[30,0,.35,3580,['Shift','w'],.003],[31,1,.4,3160,['Shift','w'],.002],[1,0,.35,2660,['w'],.0018]]){
   await send((g,id,time)=>{g.go(id);g.setTime(time);g.clock=time;g.world.time(time)},id,time)
   await p.waitForTimeout(s*1000)
   for(const k of keys)await p.keyboard.down(k)
   const data=await send((g,d,rot)=>new Promise(done=>{
    const times=[],draws=[],tris=[],begin=performance.now(),start=g.sim.pos.clone()
    let prev=0
    const frame=t=>{
     if(prev)times.push(t-prev)
     prev=t;g.yaw+=rot
     draws.push(g.stats?.calls||0);tris.push(g.stats?.triangles||0)
     if(t-begin<d)return requestAnimationFrame(frame)
     const avg=x=>x.reduce((u,v)=>u+v,0)/x.length
     times.sort((u,v)=>u-v)
     const n=times.length
     done({name:g.currentStop.name,clock:g.clock,frames:n,fps:+(1000/avg(times)).toFixed(1),p95:+times[Math.floor(n*.95)].toFixed(1),peak:+times[n-1].toFixed(1),slow:times.filter(x=>x>50).length,distance:+start.distanceTo(g.sim.pos).toFixed(1),draws:Math.round(avg(draws)),tris:Math.round(avg(tris))})
    }
    requestAnimationFrame(frame)
   }),d,rot)
   for(const k of keys)await p.keyboard.up(k)
   console.log(JSON.stringify(data));report.push(data)
  }
  fs.writeFileSync('performance-'+w+'-'+q+'.json',JSON.stringify({gl,w,h,q,report,errors,requests,warnings},null,2))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
