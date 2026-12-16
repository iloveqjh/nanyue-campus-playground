// Repeatable eye-level checks in the observed A-district and creek approaches.
const {start}=require('../driver.cjs'),fs=require('node:fs'),assert=require('node:assert/strict')
const foot=require('../model/core.json').buildings
function face(id,i){
 const p=foot[id].points,[x,y]=p[i],[u,v]=p[(i+1)%p.length],l=Math.hypot(x-u,y-v)
 return (a,b,h)=>[(x+u)*.5+(a*(x-u)-b*(y-v))/l,h,-(y+v)*.5-(a*(y-v)+b*(x-u))/l]
}
const a5=face('A5',0)
const {portal:[x1,y1,ang]}=foot.A1
const a1=(x,d,h)=>[x1+x*Math.cos(ang)+d*Math.sin(ang),h,-y1-x*Math.sin(ang)+d*Math.cos(ang)]
const lenses={
 market:[a1(-1,7,1.94),a1(-.396,0,2.086)],
 outlet:[a1(-3.08,2.79,2.226),a1(-.858,-2.045,1.971)],
 dorm:[a1(9.14,6,1.95),a1(11.31,.23,2.17)],
 tea:[a5(15,-8.5,1.64),a5(12.3,-.47,1.92),1],
 barber:[a5(1.09,-7.57,1.86),a5(-2.85,-.38,2.073),1],
 avenue:[[43.72,1.981,-35.46],[56.9,4.77,-73.08]],
 plaza:[[20.8,1.994,-46.97],[23,4.03,-103.46]],
 shop:[a5(5.5,-10,1.81),a5(11.78,-.381,2.44)],
 bar:[a5(1.09,-7.57,1.86),a5(-2.85,-.38,2.073)],
 bay:[a5(15,-8.5,1.64),a5(12.3,-.47,1.92)],
 passage:[a5(3.35,14.58,1.99),a5(3.18,-5,1.85)],
 clinic:[[161,2.14,-65],[157,2.48,-48]],
 bank:[[161.04,2.09,-170.5],[203,-1.8,-158]],
 stream:[[130.994,2.293,-145.41],[151.864,-3.615,-156.511]],
 shore:[[162,1.939,-168],[187,-.608,-224]],
 flag:[[139.02,1.824,-177.479],[187.392,4.27,-248.419]],
 sculpture:[[22.2,1.83,-38.4],[24.51,2.53,-104.74]],
 dusk:[[50,2,-71],[9,5,-114],.51],
 inside:[[18.1,2.08,274.21],[18.19,6,247.84]],
 near:[[26,1.47,-24],[28,.66,-26.5]],
 stop:[[174.088,2.33,-57.993],[155.465,3.22,-45.94]],
 track:[[197.8,-.988,-216],[209,1,-240]]
}
;(async()=>{
 const out=process.env.OUT||'qa/street'
 fs.mkdirSync(out,{recursive:true})
 const {p,b,send,errors,requests,snap}=await start({w:+process.env.WIDTH||1440,h:+process.env.HEIGHT||810,lobby:true,channel:'msedge'})
 try{
  await p.locator('#visit').click()
  await send(g=>{g.hints=false;g.sound.toggle(false);g.showUI(false);g.walkers.enabled=false;g.setMode(2)})
  for(const name of process.argv.length>2?process.argv.slice(2):Object.keys(lenses)){
   const [p0,p1,light=0]=lenses[name]
   await send((g,s,t,v,sky)=>{
    const a=g.sim.pos.clone().fromArray(s),b=a.clone().fromArray(t)
    g.sim.teleport(a,true)
    g.camera.position.copy(a);g.camera.lookAt(b);g.camera.rotation.reorder('YXZ')
    g.pitch=g.camera.rotation.x;g.yaw=g.camera.rotation.y
    g.clock=g.targetTime=v;g.world.time(v)
    g.tour.weather(sky)
    g.world.invalidate();g.needsRender=true
   },p0,p1,light,process.env.CLOUD||'.18')
   await p.waitForTimeout(429)
   await snap(out+'/'+name)
   console.log(name)
  }
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
