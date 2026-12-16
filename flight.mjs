import * as T from 'three'
import {clamp} from './packet.mjs'
const V=T.Vector3,up=new V(0,1,0),tau=2*Math.PI
const line=new T.CatmullRomCurve3([[19,21,304],[18,24,220],[25,38,113],[20,36,12],[50,40,-88],[143,51,-153],[141,56,-305],[33,65,-349],[-88,49,-263],[-145,48,-139],[-105,52,-27],[-21,47,59],[99,50,121],[189,58,73],[232,63,-74],[169,63,-167],[49,67,-131],[19,55,3],[17,49,136]].map(p=>new V(...p)))
line.arcLengthDivisions=1250
const length=line.getLength()
const offsets=[0,5,-5,-8,4,8,1,-6,0,8,4,-7,2,8,-6,-1,6,-6,5,0]
const climbs=[0,0,1.8,-2.1,2,3.4,1,-3.2,-2,3.8,3.4,0,-2.9,-3.6,1.3,3.1,-3.7,-1.1,2,0]
const gates=offsets.map((dx,i)=>({at:64+i*(length-155)/(offsets.length-1),dx,dy:climbs[i]}))
function path(d,x=0){
 const u=clamp(d/length,0,1),p=line.getPointAt(u),forward=line.getTangentAt(u)
 const right=forward.clone().cross(up).normalize()
 return {p:p.addScaledVector(right,x),forward,right}
}
function bird(){
 const group=new T.Group(),wing=[]
 const shades=['#fff6ca','#ffb63e','#137888','#e8ffff','#ed6342','#56efd9']
 const palette=shades.map(color=>new T.MeshBasicMaterial({color,side:T.DoubleSide}))
 for(const side of [-1,1]){
  const panel=new T.Group()
  const a=[0,.05,-1.87],b=[.29,.21,.69],c=[.42,-.06,-.42],d=[2.71,.33,-.79],e=[1.37,.08,.63],f=[.88,.22,1.17],h=[0,.16,1.6]
  const delta=(color,...vs)=>{
   const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(vs.flatMap(([x,y,z])=>[x*side,y,z]),3))
   panel.add(new T.Mesh(geo,palette[color]))
  }
  delta(3,a,b,[0,.47,-.04]);delta(0,a,b,c);delta(1,a,c,d);delta(2,c,b,e)
  delta(0,c,e,d);delta(1,e,b,f);delta(4,b,h,[0,.47,-.04]);delta(2,f,b,h)
  delta(4,[1.75,.25,-.31],[1.92,.29,-.15],[2.72,.355,-.8])
  delta(5,[.15,.35,.14],[.32,.25,.62],[.46,.29,.89])
  group.add(panel);wing.push(panel)
 }
 group.scale.setScalar(.81)
 return {group,wing}
}
function trails(group){
 const count=26,tail=[]
 for(const side of [-1,1]){
  const data=new Float32Array(count*6),colors=[],ix=[]
  for(let j=0;j<count;j++){
   for(let n=0;n<2;n++)colors.push(.48,.99,.98,(1-j/count)**2*(n?.87:.59))
   let i=j*2
   if(j>0)ix.push(i-2,i-1,i,i-1,i+1,i)
  }
  const geo=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(data,3)).setAttribute('color',new T.Float32BufferAttribute(colors,4))
  geo.setIndex(ix)
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  mesh.frustumCulled=false
  group.add(mesh)
  tail.push({data,side,geo})
 }
 return tail
}
function ring(parent,at,dx,dy){
 const ring=new T.Group(),{p,forward}=path(at,dx)
 p.y+=dy
 ring.position.copy(p);ring.lookAt(p.clone().add(forward))
 const make=(r,w,color,opacity=1,arc=tau)=>{
  const m=new T.Mesh(new T.TorusGeometry(r,w,7,92,arc),new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false}))
  ring.add(m);return m
 }
 const band=make(5,.21,0xffb131),bright=make(4.875,.088,0xfff8dd),rim=make(5.24,.045,0xffed9a),guide=make(2,.048,0xfff9dc,.84)
 const blades=new T.Group();ring.add(blades)
 for(let j=0;j<4;j++){
  const m=make(5.52,.106,0x95fffb,.9,.97)
  m.rotation.z=j*tau/4;blades.add(m)
  const mark=new T.Mesh(new T.OctahedronGeometry(.53),band.material)
  mark.position.set(5.39*Math.cos(j*tau/4),5.39*Math.sin(j*tau/4),0)
  mark.scale.x=1.58;mark.rotation.z=j*tau/4;ring.add(mark)
 }
 parent.add(ring)
 return {ring,band,bright,rim,guide,blades}
}
export class Flight {
 constructor(group){
  this.group=new T.Group();group.add(this.group)
  this.gates=gates.map(({at,dx,dy})=>ring(this.group,at,dx,dy))
  this.bird=bird();this.group.add(this.bird.group)
  this.trails=trails(this.group)
  const dots=[]
  for(let i=1;i<1800;i++){
   const d=length*i/1800
   if(i%3!==0)continue
   const t=clamp((d-64)/(length-155)*(offsets.length-1),0,offsets.length-1)
   const x=T.MathUtils.lerp(offsets[Math.floor(t)],offsets[Math.ceil(t)],t%1)
   const p=path(d,x).p
   p.y+=T.MathUtils.lerp(climbs[Math.floor(t)],climbs[Math.ceil(t)],t%1)
   dots.push(...p.toArray())
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(dots,3))
  this.dots=new T.Points(geo,new T.PointsMaterial({color:0xffefbb,size:.29,transparent:true,opacity:.84,depthWrite:false}))
  this.group.add(this.dots)
 }
 reset(g){
  this.index=this.count=this.x=this.dx=this.perfect=0;this.speed=31;this.d=8;this.t=0;this.g=g
  this.group.visible=true;this.steer=this.lift=null;this.lastStroke=-1
  this.y=this.dy=this.turbo=0;this.feathers=1;this.streak=0
  this.place(0)
 }
 burst(){
  if(this.feathers<=0||this.turbo>0||this.g.trials.time<0)return
  this.feathers--;this.turbo=1.64
  this.g.sound.play(188,1466,.79,.52,0,'noise')
  this.g.trials.notice('御风冲刺')
 }
 step(dt,round){
  const g=this.g,keys=g.keys
  const amount=(a,b)=>Number(keys.has(a)||keys.has(b))
  const stick=amount('KeyD','ArrowRight')-amount('KeyA','ArrowLeft')+g.joyX
  if(Math.abs(stick)>.08)this.steer=null
  const vertical=amount('Space','PageUp')-amount('KeyQ','PageDown')
  if(vertical)this.lift=null
  const raise=this.lift==null?vertical:clamp((this.lift-this.y)*.45,-1,1)
  const lastY=this.y
  this.dy+=(raise*11.2-this.dy)*(1-Math.exp(-dt*11))
  this.y=clamp(this.y+dt*this.dy,-6,6)
  const turn=this.steer==null?clamp(stick,-1,1):clamp((this.steer-this.x)*.33,-1,1)
  this.dx+=(turn*15.8-this.dx)*(1-Math.exp(-dt*11))
  const before=this.x
  this.x=clamp(this.x+this.dx*dt,-12,12)
  const boost=amount('KeyW','ArrowUp')||g.joyY>.53,brake=amount('KeyS','ArrowDown')||g.joyY<-.56
  this.turbo=Math.max(0,this.turbo-dt)
  this.speed+=((this.turbo>0?74:boost?54:brake?22:36)-this.speed)*(1-Math.exp(-dt*3.75))
  this.d+=dt*this.speed;this.t+=dt
  this.place(dt)
  const next=gates[this.index]
  if(!next)return this.d>gates.at(-1).at+39
  if(this.d>=next.at){
   const at=T.MathUtils.lerp(before,this.x,1-(this.d-next.at)/(dt*this.speed))
   const h=T.MathUtils.lerp(lastY,this.y,clamp(1-(this.d-next.at)/(dt*this.speed),0,1))
   const dist=Math.hypot(next.dx-at,next.dy-h);this.index++
   if(dist<=5){
    const center=dist<=2
    this.count++;this.streak++
    if(center)this.perfect++
    if(center||this.streak%3===0)this.feathers=Math.min(3,this.feathers+1)
    const mid=this.gates[this.index-1].ring.position.clone()
    g.gear.fx.motes(mid,[.79,1,.81],31,.28,11,0,.66)
    round.award((center?150:90)+Math.round(Math.max(0,this.speed-35)*2),center?'正中光环':'穿环',6)
    this.gates[this.index-1].band.material.color.setHex(0x58ffe0)
   }else{this.streak=0;round.miss('错过光环')}
  }
  return false
 }
 place(dt){
  const g=this.g,{p,forward,right}=path(this.d,this.x)
  const bird=this.bird.group
  p.y+=this.y
  bird.position.copy(p);bird.lookAt(p.clone().sub(forward));bird.rotateZ(-this.dx*.036);bird.rotateX(.09)
  this.bird.wing.forEach((m,i)=>m.rotation.z=(i===0?1:-1)*(.09+.105*Math.cos(this.t*5)))
  const camera=g.camera,c=path(this.d-7.1,this.x*.68)
  camera.position.copy(c.p).addScaledVector(up,2.56+this.y*.87)
  camera.lookAt(path(this.d+21,this.x*.73).p.addScaledVector(up,this.y*.72))
  camera.rotateZ(-this.dx*.006)
  camera.fov=Math.min(93,(innerWidth<innerHeight?83:63)+Math.max(0,this.speed-34)*.54)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  g.sim.pos.copy(p);g.sim.view.copy(p);g.yaw=Math.atan2(-forward.x,-forward.z)
  for(const [i,r] of this.gates.entries()){
   const d=gates[i].at-this.d
   r.ring.visible=d> -6&&d<243
   if(!r.ring.visible)continue
   r.blades.rotation.z=this.t*(i%2?1.22:-1.14)
   if(i>=this.index)r.band.material.color.setHex(i===this.index?0xffad35:0x48f6f1)
   r.guide.visible=i===this.index
  }
  if(!dt||this.t-this.lastStroke>1/80){
   for(const {data,side,geo} of this.trails){
    data.copyWithin(6,0,data.length-6)
    for(let j=0;j<2;j++)bird.localToWorld(new V(side*(2.54+j*.14),.33,-.6)).toArray(data,3*j)
    if(!dt)for(let i=6;i<data.length;i++)data[i]=data[i%6]
    geo.attributes.position.needsUpdate=true
   }
   this.lastStroke=this.t
  }
 }
 status(){
  const target=gates[this.index]
  const shift=target?target.dx-this.x:0
  const direction=Math.abs(shift)<2?'保持航线':shift<0?'向左':'向右'
  const dy=(target?.dy||0)-this.y
  const climb=Math.abs(dy)<=1.55?'':dy>0?'上升':'下降'
  const hint=(climb&&direction==='保持航线'?'':direction)+climb
  return [this.count+' / '+gates.length+' 环',target?hint+'　'+Math.ceil(target.at-this.d)+' m':'抵达终点',this.d/(length-120)]
 }
}
