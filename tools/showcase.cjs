// Time-controlled camera passes inside the same engine that ships with the game.
// No pasted-in backgrounds or video plates. Each unit (beat) is 16 frames.
const {start}=require('../driver.cjs'),fs=require('node:fs'),assert=require('node:assert/strict')
const shots=[
 ['lake',0,4,.455],['aerial',30,8,.263],['walk',14,4,.211],
 ['room',16,4,.283],['atrium',2,4,.214],['read',4,4,.184],
 ['court',23,8,.266],['pendulum',45,4,.798],['tiles',46,4,.833],
 ['pulse',46,6,.876],['race',30,6,.382],['hunt',26,4,.822],
 ['split',0,8,.489],['shock',0,8,.557],['siege',0,8,.95],['evening',30,8,.916],['title',0,4,.94]
]
let frames=0
const timeline=shots.map(([id,loc,beats,sun])=>{
 const first=frames,length=16*beats;frames+=length
 return {id,loc,beats,sun,first,length}
})
function configure(g,{w,h,draft,timeline}){
 const c=g.camera,r=g.world
 g.loop=()=>{};g.sound.toggle(false)
 r.setQuality(draft?2:3)
 r.resize=()=>{
  r.r.setSize(w,h,false);c.aspect=w/h;c.updateProjectionMatrix()
  r.pu.px.value.set(1/w,1/h);r.frame.setSize(w,h)
  r.mirrorTarget.setSize(Math.round(w*.71),Math.round(h*.71));r.invalidate()
 }
 r.resize()
 const cvs=document.createElement('canvas');cvs.width=w;cvs.height=h
 const ctx=cvs.getContext('2d',{alpha:false}),raw=g.snapCamera.bind(g),render=r.draw.bind(r)
 const v=(...xyz)=>g.sim.pos.clone().set(...xyz),lerp=(a,b,k)=>a+(b-a)*k
 const fade=(a,b,x)=>{let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
 const mix=(a,b,t)=>v(...a).lerp(v(...b),t).toArray()
 const clamp=x=>Math.max(0,Math.min(1,x)),P=Math.PI
 const time=n=>{g.clock=g.targetTime=n;r.time(n)}
 let skip=false,eye,aim,bank,fov,first,base,right,ahead,notes,start,clip,once,follow
 const set=(p,q,f,b=0)=>{eye=p;aim=q;fov=f;bank=b}
 g.snapCamera=(...args)=>{
  raw(...args)
  if(eye){c.position.fromArray(eye);c.lookAt(...aim)}
  if(bank)c.rotateZ(bank)
  if(fov)c.fov=fov
  c.updateProjectionMatrix();c.updateMatrixWorld()
 }
 r.draw=(...arg)=>skip?g.stats:render(...arg)
 const wait=n=>{
  skip=true
  for(let i=0;i<n;i++)g.frame(g.last+1000/60)
  skip=false
 }
 const local=(x,y,d)=>base.clone().addScaledVector(right,x).addScaledVector(ahead,d).add(v(0,y,0)).toArray()
 const log=(type,...a)=>notes.push([type,...a])
 const event=(ok,tag)=>{if(!ok)throw Error(clip.id+' '+tag+' did not trigger');log(tag)}
 g.setupFilm=id=>{
  clip=timeline.find(s=>s.id===id)
  notes=[];once=false;eye=null;bank=fov=0;follow=null;first=null
  if(id==='shock'){
   if(!g.rift.active||!g.rift.stage.target)throw Error('continue the split take')
   g.gear.choose(1,true)
   return ['shock',g.rift.stage.phase]
  }
  if(g.trials.kind)g.trials.leave()
  if(g.tourMode)g.tour.end()
  g.gear.exit();g.arcana.clear();g.setTool(0)
  g.keys.clear();g.speed=0;g.rate=1;g.fov=62;g.accum=0
  g.mouse.x=innerWidth*.5;g.mouse.y=innerHeight*.5
  g.cast.select(1)
  if(['lake','aerial','walk','room','atrium','read','evening','title'].includes(id))g.tour.begin()
  g.go(clip.loc,true)
  g.sceneTime=6
  if(['court','race','hunt','split','siege'].includes(id)){
   g.trials.start(id)
   g.trials.time=.01
   if(id==='siege'){
    g.rift.wave=5;g.rift.horde.start(5);g.setMode(0);g.gear.choose(2,true)
   }
  }
  time(clip.sun);g.showUI(false)
  if(id==='walk'){
   g.setMode(0);g.arm=g.actualArm=3.2;g.pitch=-.06
   g.keys.add('KeyW')
  }
  if(id==='race')g.keys.add('KeyW')
  if(['tiles','pulse','pendulum'].includes(id))g.setMode(1)
  if(id==='pendulum')g.lab.orbs[0].body.applyImpulse(v(-4,1.1,0),true)
  wait(id==='pendulum'?107:id==='race'?36:id==='siege'?345:23)
  if(id==='tiles'){
   const tiles=[...g.items.records].filter(o=>o.type.startsWith('pip'))
   first=tiles[0].visual.position.clone()
  }
  base=c.position.clone()
  ahead=c.getWorldDirection(v(0,0,0)).setY(0).normalize()
  right=v(-ahead.z,0,ahead.x)
  if(id==='court'){
   base.copy(g.court.rim.center);ahead.copy(g.court.rim.normal).negate();right.copy(g.court.rim.side)
  }
  if(id==='pulse')g.setTool(8)
  start=g.sceneTime;g.accum=0;r.invalidate()
  return [id,base.toArray(),ahead.toArray(),first?.toArray(),g.mode]
 }
 function direct(j,t,key){
  const id=clip.id,z=Math.sin(P*t),u=.67*t+.33*fade(0,1,t)
  eye=null;bank=fov=0
  switch(id){
   case 'lake':
    set(mix([46,1.05,-58],[27,6.5,-55],u),mix([1,6,-119],[-7,7,-116],u),42+3*u,-.02+.03*u)
    break
   case 'aerial':
    set(mix([271,248,289],[142,151,228],u),mix([-60,9,-37],[-54,10,-43],t),46-4*t,-.049+.073*u)
    break
   case 'walk':
    g.pitch=.023-.105*u;g.arm=3.28-.77*u;fov=55+2*z;bank=-.018+.018*u
    break
   case 'room':
    set(local(-.23+.39*u,-.266+.337*u,.05+1.58*u),local(.46-.92*u,-.017,5.82),69-5*u,-.018+.028*u)
    break
   case 'atrium':
    set(local(-.65+1.72*u,-.41+u,1.1+2*u),local(-.31+.55*u,3.21-2.16*u,10),65-5*t,-.028+.041*u)
    break
   case 'read':
    set(local(.34-.69*u,-.59+.545*u,.13+1.894*u),local(-.73+1.49*u,-.72,6),52+4*u,.021-.024*u)
    break
   case 'court':{
    if(key&&j===38){
     g.court.value=g.court.goal;g.court.release()
     event(g.court.shot,'toss')
    }
    if(g.court.made&&!once){log('swish',j,g.court.clean);once=true}
    g.rate=lerp(1,.503,fade(34,51,j))
    if(j<65){
     set(local(1.956-1.43*u,-1.61+.765*u,-6.92+1.4*u),local(-.24,-1.03+.93*fade(21,65,j),-3.03+2*fade(18,70,j)),52+4*z,-.046+.044*u)
    }else{
     const a=(j-65)/63
     const ball=g.court.mesh.position.clone().lerp(base,.32+.56*fade(92,124,j))
     set(local(2.48+.658*a,1.05-1.8*a,-1.88+.78*a),ball.toArray(),45-6*a,.062-.1*a)
    }
    break}
   case 'pendulum':{
    const s=fade(0,.9,t)
    set([129.7+4.2*s,.87+.43*u,-255.3+1.57*z],[129.7+4.23*s,1.28+.1*u,-257.88+.39*u],26+11*z+13*u,.015-.104*u)
    if(key&&j===5){g.lab.grip(v(134.3,1.31,-258));log('grip')}
    if(j>=5&&j<41)g.lab.dest.copy(v(134.3-1.51*fade(5,40,j),1.34+1.64*fade(5,38,j),-256.68))
    if(key&&j===41){g.lab.letGo();log('release')}
    break}
   case 'tiles':{
    g.rate=1.64
    if(key&&j===4)event(g.items.tip(),'tiles')
    const q=-.07+4.72*u
    set([first.x+1.16+q*.745,first.y+.103+.46*u,first.z+1.62-.18*z+.42*u],[first.x+q,first.y-.015-.096*u,first.z-.053],36+2*u,.061-.117*u)
    break}
   case 'pulse':{
    if(key&&j===26)g.setTool(0)
    if(key&&j===17)event(g.fields.cast('pulse',v(141.43,.48,-220.75)),'pulse')
    g.rate=.393
    const k=fade(17,94,j),a=-.843+2.03*u,d=4.02+1.18*k
    set([141.43+Math.sin(a)*d,.64+8.11*k,-220.75+Math.cos(a)*d],[141.43,1.48+6.49*k,-220.75],55+4*k,.058-.146*u)
    break}
   case 'race':break
   case 'hunt':
    if(key&&j===3){g.arcana.choose(2);g.action(innerWidth*.5,innerHeight*.49);log('whirl')}
    if(key&&j===24){g.arcana.choose(1);g.action(innerWidth*.5,innerHeight*.49);log('chain')}
    g.arm=4.1+2*u;g.pitch=.127-.108*u;bank=-.04+.06*u
    break
   case 'split':{
    if(key&&j===32){g.gear.shoot(innerWidth*.5,innerHeight*.5);log('split',g.gear.shots)}
    const a=fade(39,124,j)
    g.rate=1-.405*fade(33,50,j)
    set([-1.32+1.47*fade(0,37,j)+8.8*a,47.13+.92*fade(0,42,j)+7.98*a,-44.46-.42*fade(0,36,j)+3.2*a],[.41-1.29*a,51.38+4.61*a,-68],51+5*z,-.023+.094*a)
    break}
   case 'shock':{
    if(key&&j===19){g.gear.shoot(innerWidth*.5,innerHeight*.5);log('break',g.gear.shots)}
    const a=fade(29,118,j)
    time(.489+.035*u)
    g.rate=1.05-.589*fade(22,49,j)+.277*fade(88,126,j)
    set([6.41-19.02*u,55.69-7.23*u,-47.1-19.56*u],[-10.61,52.81-2.58*a,-76],34+17.9*z,.05-.137*u)
    break}
   case 'siege':{
    const a=fade(42,115,j),x=fade(0,48,j)
    const p=g.sim.pos
    g.rate=1-.578*fade(28,55,j)
    if(key&&j===47){g.rift.resonance.cast();log('freeze',g.rift.horde.pool.filter(t=>t.frozen>0).length)}
    if(key&&j===93){g.gear.shoot(innerWidth*.5,innerHeight*.5);log('spell')}
    const d=5.43-1.77*x+8.3*a,angle=-.895+1.11*x+.407*a
    set([p.x+Math.sin(angle)*d,p.y+.87-.53*x+a*6.7,p.z+Math.cos(angle)*d],[p.x,p.y-.17,p.z-4.55+a*1.68],46+10*z,.058-.102*u)
    break}
   case 'evening':
    time(.705+.279*fade(.05,.91,t))
    set(mix([106,46,67],[215,192,235],.28*u+.72*u*u),mix([1,6,-97],[-25,9,-66],u),46-4*u,.014-.024*z)
    break
   case 'title':
    set(mix([215,192,235],[259,266,311],u),mix([-25,9,-66],[-29,9,-61],u),42-2*u,.014-.014*t)
    break
  }
 }
 g.film=(j,save)=>{
  const {id,length}=clip
  skip=!save
  const times=draft?1:2
  for(let i=0;i<times;i++){
   const offset=times===1?0:.47*i
   direct(j+offset,clamp((j+offset)/(length-.53)),i===0)
   g.frame(g.last+1000*(times===1?1:i?.47:.53)/30)
   if(save){ctx.globalAlpha=1/(i+1);ctx.drawImage(r.r.domElement,0,0,w,h)}
  }
  if(j===length-1){
   if(id==='court')event(g.court.clean===1,'clean')
   if(id==='split')event(g.rift.stage.target,'fracture')
   if(id==='shock')event(g.rift.stage.history.length===2,'impact')
   if(id==='tiles')log('fallen',[...g.items.records].filter(o=>o.type.startsWith('pip')&&o.visual.position.y<.45).length)
   if(id==='hunt')log('score',g.trials.score)
  }
  return [save?cvs.toDataURL('image/jpeg',draft?.923:.985).split(',')[1]:null,notes]
 }
}
;(async()=>{
 const draft=process.argv.includes('--draft'),w=draft?720:1920,h=draft?336:900
 const out=draft?'qa/film-board':'qa/film-src',events={}
 fs.mkdirSync(out,{recursive:true})
 fs.writeFileSync(out+'/timeline.json',JSON.stringify(timeline))
 const only=process.argv.slice(2).filter(k=>k!=='--draft')
 const {p,b,send,errors,warnings,requests}=await start({w,h,channel:'msedge',lobby:true})
 try{
  await p.locator('#manual').click()
  await send(configure,{w,h,draft,timeline})
  for(const clip of timeline){
   const {id,length}=clip
   if(only.length&&!only.includes(id)&&!(id==='split'&&only.includes('shock')))continue
   console.log(...await send((g,id)=>g.setupFilm(id),id))
   const checks=[0,.2,.4,.6,.8,1].map(t=>Math.round((length-1)*t))
   for(let j=0;j<length;j++){
    const save=!draft||checks.includes(j)
    const [jpg,notes]=await send((g,j,save)=>g.film(j,save),j,save)
    if(save)fs.writeFileSync(out+'/'+String(clip.first+j).padStart(5,'0')+'.jpg',Buffer.from(jpg,'base64'))
    if(j===length-1){events[id]=notes;console.log(id,notes);fs.writeFileSync(out+'/'+id+'.json',JSON.stringify(notes))}
   }
  }
  console.log('total',frames,'warnings',warnings)
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);assert.deepEqual(warnings,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})