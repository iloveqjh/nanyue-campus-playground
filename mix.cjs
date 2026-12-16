// Combined physics and GPU load in an isolated, locally rendered Edge tab.
const {start}=require('./driver.cjs'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const w=+(process.env.WIDTH||1920),h=+(process.env.HEIGHT||1080),q=+(process.env.QUALITY||2)
 const {p,b,send,errors,requests,warnings,snap}=await start({w,h,channel:'msedge'})
 const results=[]
 try{
  await send((g,q)=>{g.world.setQuality(q);g.sound.toggle(false);g.hints=false;g.chips()},q)
  const gl=await p.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');const ext=gl.getExtension('WEBGL_debug_renderer_info');return gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)})
  for(const [i,id,k] of [[0,27,1],[1,45,.6],[2,42,.52],[3,27,.06],[4,27,.34]]){
   await send((g,id,k,q,i)=>{
    g.setTool(0);g.go(id);g.restore();g.go(id);g.world.time(k);g.targetTime=g.clock=k
    const v=(...a)=>g.sim.pos.clone().set(...a)
    const add=(type,p)=>{const o=g.items.add(type,p);if(!o)throw Error('cannot add '+type);return o}
    if(i===0||i>=3){
     g.setMode(1)
     const n=i===3?94:i===4?48:41
     for(let j=0;j<n;j++)add(['block','ball','crate','cone'][j%4],v(107.8+j%8*.888,2.36+Math.floor(j/32)*1.01,-238-Math.floor(j/8)%4*.926))
    }else if(i===1){
     for(let j=0;j<28;j++)add(['crate','block','ball'][j%3],v(127+j%9*.86,1.13+Math.floor(j/9)*.93,-257.18))
    }else{
     for(let j=0;j<35;j++)add(['ball','crate','plank','block'][j%4],v(31+j%9*1.68,1.17+j%7*.61,-70-Math.floor(j/9)*1.44))
    }
   },id,k,q,i)
   await p.waitForTimeout(730)
   const stats=await send((g,i)=>new Promise((resolve,reject)=>{
    const time=[],a=performance.now(),v=(...x)=>g.sim.pos.clone().set(...x)
    const center=[v(111,1.2,-240),v(131.35,1.69,-258),v(37,.132,-71.4),v(111,1.25,-240),v(111,1.25,-240)][i]
    let stage=-1,prev=0,peak=0,ice=0,frags=0,tri=0,tmax=0,draws=0,calls=0
    const step=t=>{
     try{
      if(prev)time.push(t-prev);prev=t
      const idx=Math.floor((t-a)/665)
      if(idx>stage&&idx<9){
       stage=idx
       if(idx===0||idx===5){g.setTool(7);g.fields.cast('gravity',center)}
       if(idx===1||idx===2||idx===6||idx===7){
        g.setTool(9)
        g.fields.cast('hush',center.clone().add(v(0,1.27,0)))
       }
       if(idx===3||idx===8){g.setTool(8);g.fields.cast('pulse',center)}
       if(idx===4){
        g.setTool(0)
        if(i===1){g.lab.grip(v(133.1,1.94,-258));g.lab.dest.add(v(-1,.52,.83))}
        else{
         for(const o of [...g.items.records].filter(x=>x.type==='crate'||x.type==='block').slice(0,8)){
          g.items.smash({rec:o,p:o.visual.position.clone()},v(0,0,-1))
         }
        }
       }
      }
      if(g.fields.attract)g.fields.move(center.clone().add(v(.8*Math.sin(t*.003),1.15+.38*Math.sin(t*.007),0)))
      if(i===0||i>=3)g.pitch=-.092+.102*Math.sin((t-a)*.002)
      calls++;draws+=g.stats.calls;tri+=g.stats.triangles;tmax=Math.max(tmax,g.stats.triangles)
      ice=Math.max(ice,g.effect.ice.count);peak=Math.max(peak,g.items.records.size)
      frags=Math.max(frags,[...g.items.records].filter(o=>o.fragment).length)
      if(t-a<6150)return requestAnimationFrame(step)
      time.sort((a,b)=>a-b)
      resolve({id:i,scene:g.currentStop.name,clock:g.clock,frames:time.length,fps:+(1000*time.length/time.reduce((a,b)=>a+b)).toFixed(1),p95:+time[time.length*.95|0].toFixed(1),peakMs:+time.at(-1).toFixed(1),slow:time.filter(x=>x>50).length,peakItems:peak,frozen:ice,fragments:frags,triangles:Math.round(tri/calls),peakTris:tmax,draws:Math.round(draws/calls)})
     }catch(e){reject(e)}
    }
    requestAnimationFrame(step)
   }),i)
   results.push(stats);console.log(JSON.stringify(stats))
   assert.ok(stats.peakItems<=122&&stats.frames>10&&stats.frozen>=1)
   // 122 counts both the original items and the fragments. Never evict an intact
   // user placement for an effect. The 76-body run leaves 54 slots after 8 breaks.
   if(i===3)assert.ok(stats.peakItems===122&&stats.fragments===8)
   if(i===4)assert.ok(stats.peakItems===122&&stats.fragments===54)
   await snap('mix'+i)
  }
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);assert.deepEqual(warnings,[])
  fs.writeFileSync('mix-'+w+'-'+q+'.json',JSON.stringify({gl,w,h,q,results,errors,requests,warnings},null,2))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
