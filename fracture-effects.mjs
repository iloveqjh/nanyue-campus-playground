// Secondary visuals for successful edits. Large pieces and the puzzle tower
// still use Rapier. The two small particle pools are strictly cosmetic.
import * as T from 'three'
const V=T.Vector3,{sin,cos,PI,min,max,abs,exp}=Math
const UP=new V(0,1,0),DOWN=new V(0,-1,0),tau=PI*2
const {clamp,smoothstep:ss}=T.MathUtils
const palettes={
 stone:[[.39,.322,.286],[.633,.552,.481],[.866,.765,.627]],
 glass:[[.219,.445,.56],[.526,.795,.832],[.884,.964,1]],
 tile:[[.492,.232,.167],[.717,.421,.274],[.816,.643,.531]],
 wood:[[.396,.206,.094],[.772,.47,.23],[.974,.787,.49]],
 wire:[[.191,.251,.321],[.681,.714,.835],[.786,.916,.937]],
 rift:[[.327,.256,.477],[.614,.443,.896],[.934,.891,.981]]
}
const colors={stone:[.786,.696,.607],tile:[.781,.546,.413],wood:[.775,.61,.41],glass:[.545,.762,.851],wire:[.686,.74,.796],rift:[.601,.403,.827]}
const cyan=[.342,1,.942],light=[1,.943,.752],ice=[.916,.818,1],nova=[1,.393,.089],violet=[.685,.362,1]
function random(seed){
 let i=seed|0
 return ()=>{i=Math.imul(i^i>>>15,1|i);i^=i+Math.imul(i^i>>>7,61|i);return ((i^i>>>14)>>>0)/4294967296}
}
const moteVS=`
attribute vec3 at;
attribute vec4 radiusSpin;
attribute vec4 shade;
varying vec4 rgba;
varying vec2 offset;
varying float seed;
void main(){
 offset=position.xy;
 float a=radiusSpin.z;
 vec2 dv=position.xy*radiusSpin.xy;
 dv=mat2(cos(a),sin(a),-sin(a),cos(a))*dv;
 vec4 c=viewMatrix*vec4(at,1.);
 c.xy+=dv;
 rgba=shade;
 rgba.a*=smoothstep(.4,1.43,-c.z);
 seed=radiusSpin.w;
 gl_Position=projectionMatrix*c;
}
`
const moteFS=`
varying vec2 offset;
varying vec4 rgba;
varying float seed;
float hash(vec2 s){
 vec3 a=fract(vec3(s.xyx)*vec3(.1031,.103,.0973));
 a+=dot(a,a.yzx+19.19);
 return fract((a.x+a.y)*a.z);
}
float cloud(vec2 uv){
 vec2 i=floor(uv),f=fract(uv);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
void main(){
 float dist=dot(offset,offset);
 if(dist>1.)discard;
 vec2 uv=offset*1.56+seed;
 float v=.54*cloud(uv)+.31*cloud(uv*2.42+seed)+.15*cloud(uv*6.162);
 float a=(1.-smoothstep(.08,.99,dist))*(.157+.843*smoothstep(.079,.79,v));
 gl_FragColor=vec4(rgba.rgb*(.76+.42*v),a*rgba.a);
}
`
function smoke(group,limit){
 const geo=new T.InstancedBufferGeometry()
 geo.setIndex([0,1,2,2,3,0])
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
 const make=(name,n)=>{
  const a=new T.InstancedBufferAttribute(new Float32Array(limit*n),n).setUsage(T.DynamicDrawUsage)
  geo.setAttribute(name,a);return a
 }
 const at=make('at',3),radius=make('radiusSpin',4),rgba=make('shade',4)
 const mat=new T.ShaderMaterial({vertexShader:moteVS,fragmentShader:moteFS,transparent:true,depthWrite:false})
 const mesh=new T.Mesh(geo,mat);mesh.name='碎尘';mesh.frustumCulled=false
 mesh.renderOrder=911;mesh.visible=false;group.add(mesh)
 return {geo,at,radius,rgba,mesh}
}
function slivers(group,count){
 const shape=new T.IcosahedronGeometry(1,0)
 const mat=new T.ShaderMaterial({
  vertexShader:`
   varying vec3 rgb;
   varying vec3 normalWS;
   void main(){
    rgb=instanceColor;
    normalWS=normalize(mat3(instanceMatrix)*normal);
    gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
   }
  `,
  fragmentShader:`
   varying vec3 rgb;
   varying vec3 normalWS;
   void main(){
    float n=dot(normalWS,normalize(vec3(.64,.853,.12)));
    gl_FragColor=vec4(rgb*(.796+.36*n)+.216*pow(max(0.,n),6.),0.);
   }
  `})
 const mesh=new T.InstancedMesh(shape,mat,count)
 mesh.setColorAt(0,new T.Color())
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.instanceColor.setUsage(T.DynamicDrawUsage)
 mesh.frustumCulled=false;mesh.name='飞屑';mesh.visible=false
 group.add(mesh);return mesh
}
const cloudCap=80,chipCap=334
export class FractureFX{
 constructor(game,fx){
  this.g=game;this.fx=fx;this.puffs=[];this.chips=[]
  this.field=smoke(fx.group,cloudCap);this.shards=slivers(fx.group,chipCap)
  this.seq=0;this.big=0;this.after=0;this.stamp=0;this.contacts=0
  this.out=game.world.pu.shock.value
  this.col=game.world.pu.shockTint.value
  this.tmp=new T.Object3D()
  this.point=new V();this.proj=new V()
  this.clear()
 }
 clear(){
  this.puffs.length=this.chips.length=0
  this.shards.visible=this.field.mesh.visible=false
  this.shards.count=this.field.geo.instanceCount=0
  this.pause=0;this.hitTime=1;this.intensity=0;this.landedAt=-100
  this.out.set(.5,.5,0,0)
 }
 elapsed(dt){
  // One frame of resistance with a short recovery. Never change a timed run.
  if(!dt||!this.pause)return dt
  const loss=Math.min(dt,this.pause)
  this.pause-=loss
  return this.g.shake===false||this.g.trials.timed&&this.g.trials.kind!=='split'?dt:dt-loss*.813
 }
 kick(p,power,tint,stop=0){
  if(this.g.shake===false||this.g.sim.fly&&this.g.camera.position.distanceTo(p)>96)return
  if(this.hitTime<.128&&this.intensity>power)return
  this.point.copy(p);this.hitTime=0;this.intensity=power
  this.col.setRGB(...tint)
  this.pause=max(this.pause,stop)
 }
 spray(p,kind,r,count,amount,flat=false,floor){
  const rand=random(++this.seq*74977)
  const quality=this.g.world.pu.fidelity.value
  const strength=quality>.9?1:.63
  const tint=colors[kind]||colors.stone,table=palettes[kind]||palettes.stone
  const dark=this.g.clock*.62
  const size=min(5.44,r),thin=kind==='wire'||kind==='glass',wood=kind==='wood'
  const ground=floor??this.g.sim.ray(p.clone().addScaledVector(UP,.124),DOWN,30,true)?.p.y
  const y=Number.isFinite(ground)?min(ground,p.y-.022):p.y-18
  for(let i=0;i<Math.ceil(count*strength);i++){
   const a=i*2.39996,d=size*(.063+rand()*.707)
   const speed=(.36+rand()*.98)*(.588+size*.768)
   const center=new V(p.x+cos(a)*d,p.y+size*(flat?.023:(rand()-.387)*.52),p.z+sin(a)*d)
   if(this.puffs.length===cloudCap)this.puffs.shift()
   this.puffs.push({center,v:new V(cos(a)*speed,(flat?.049:.168)*speed,sin(a)*speed),
    r:(.244+size*.55)*(.633+rand()*.73),life:(.606+.444*rand())*(flat?1.72:1.348),
    t:-rand()*.172,phase:rand()*14,spin:rand()-.5,tint,flat,opacity:(thin?.262:.493)*(1-dark*.17)})
  }
  for(let j=0;j<Math.ceil(amount*strength);j++){
   const a=j*2.39996+rand()*.27,dist=size*rand()*(flat?.637:.278)
   const speed=(1.546+size*1.577)*(.449+rand()*.85),s=(.021+.019*size)*(.342+rand()**2*1.624)
   const v=new V(cos(a)*speed,speed*(flat?.053+.34*rand():rand()*1.43-.204),sin(a)*speed)
   const head=new V(p.x+cos(a)*dist,p.y+size*(flat?.012:rand()*.336),p.z+sin(a)*dist)
   const scale=new V(s*(thin?2.02:wood?2.72:1.38),s,s*(thin?.162:.659))
   const color=new T.Color(...table[Math.floor(rand()*table.length)]).multiplyScalar(1-dark*.51)
   if(this.chips.length===chipCap)this.chips.shift()
   this.chips.push({head,v,scale,color,t:0,life:1.39+rand()*1.118,axis:new V(rand()-.5,rand()-.5,rand()-.5).normalize(),floor:y,angle:0,omega:rand()*18+3,bounces:0})
  }
 }

 radiate(p,normal,r,tint,split=false){
  // A few bright travelling branches, tapering all the way to their tips.
  const n=normal.clone().normalize(),x=new V().crossVectors(n,abs(n.y)<.91?UP:new V(0,0,1)).normalize()
  const y=x.clone().cross(n).normalize()
  const rand=random(++this.seq*534181)
  const lines=[],fx=this.fx
  for(let j=0;j<(split?12:7);j++){
   const a=j*2.39996+rand()*.313,dir=new V().addScaledVector(x,cos(a)).addScaledVector(y,sin(a))
   let at=p.clone().addScaledVector(n,.044)
   const length=r*(.383+rand()*.843)
   for(let k=0;k<7;k++){
    const pos=at.clone().addScaledVector(dir,length/7).addScaledVector(x,length*(rand()-.5)*.111).addScaledVector(y,length*(rand()-.5)*.122)
    lines.push([at,pos,k,.0065*r*(1-k*.117)])
    if(rand()<.34&&k>1){
     const sp=pos.clone().addScaledVector(dir,length*.184).addScaledVector(x,length*(rand()-.5)*.322)
     lines.push([pos,sp,k+.355,.0028*r])
    }
    at=pos
   }
  }
  fx.effect(t=>{
   for(const [a,b,d,size] of lines){
    const pulse=clamp(t*9-d*.37,0,1),fade=1-t*t
    if(pulse<.01)continue
    const end=pulse<1?a.clone().lerp(b,pulse):b
    fx.beam(a,end,size*2.61,tint,.485*fade,size*2)
    fx.beam(a,end,size,light,1.36*fade,size*.55)
   }
  },split?.737:.481)
 }
 edit(p,kind,r,cut=false){
  if(this.g.tourMode)return
  this.contacts++
  const heavy=r>2.04
  const scale=clamp(r,.465,4.23)
  this.spray(p,kind,scale,heavy?14:5,heavy?59:21)
  const tint=cut?violet:kind==='glass'?cyan:nova
  this.radiate(p,this.g.camera.position.clone().sub(p).normalize(),scale*1.047,tint,cut)
  this.kick(p,heavy?.79:.28,tint,heavy?.061:.012)
  if(heavy){this.big++;this.g.sound.crumble(kind==='glass'?'glass':'wall',.762)}
 }
 bay(p,i,level,floor){
  this.contacts++
  if(!level){
   this.spray(p,'glass',.392,2,12,false,floor)
   this.radiate(p,new V(0,0,1),.925,cyan)
   this.fx.flash(p,light,.44,.1)
   this.g.sound.crumble('glass',.342)
   return
  }
  this.big++
  const heavy=i===1
  this.spray(p,'tile',heavy?4.26:1.68,heavy?17:7,heavy?96:42,false,floor)
  this.spray(p,'glass',heavy?3.87:1.11,heavy?4:2,heavy?67:26,false,floor)
  this.radiate(p,this.g.camera.position.clone().sub(p),heavy?7.27:2.75,heavy?nova:cyan)
  this.kick(p,heavy?1:.517,heavy?nova:cyan,heavy?.074:.024)
  this.g.sound.crumble(heavy?'wall':'glass',heavy?1:.624)
 }
 open(stage){
  this.big++;this.contacts++
  const origin=stage.tower.clone(),fx=this.fx
  const p=origin.clone().add(new V(0,10.3,4.02))
  this.kick(p,1,violet,.081)
  this.g.sound.crumble('tear',1)
  for(const d of [-1,1]){
   const at=origin.clone().add(new V(1.55*d,.23,4.48))
   this.spray(at,'rift',2.677,11,49,true,origin.y+.041)
  }
  for(let j=0;j<6;j++){
   const point=p.clone().addScaledVector(UP,10.57-j*3.836)
   this.radiate(point,new V(0,0,1),2.92,violet,true)
  }
  // Connect the two actual moving rims briefly, then snap the strands.
  const strand=Array.from({length:15},(_,i)=>{
   const y=.81+i*1.409
   return {y,phase:i*1.981,life:.524+.361*(.5+.5*cos(i*11.647))}
  })
  fx.effect(t=>{
   if(!stage.target)return
   const elapsed=stage.elapsed
   for(const {y,phase,life} of strand){
    if(life<t||stage.phase<.027)continue
    const a=stage.wings.map(w=>new V(0,y,3.978).applyQuaternion(w.g.quaternion).add(w.g.position).add(stage.base))
    const k=ss(life-t,0,.147),width=.052*k
    let last=a[0]
    for(let i=1;i<=8;i++){
     const u=i*.125,cur=a[0].clone().lerp(a[1],u)
     cur.y+=sin(u*PI)*(.63*sin(phase+24*elapsed+u*11.4)+.36*sin(i*4+phase-.388*elapsed))
     cur.z+=.339*sin(PI*u+phase)*sin(PI*u)
     fx.beam(last,cur,width*3.85,violet,k*.61)
     fx.beam(last,cur,width,ice,k*1.32)
     last=cur
    }
   }
  },1.512)
  for(const s of [-1,1]){
   const a=origin.clone().add(new V(s*1.911,.17,4.03))
   fx.effect(t=>{
    const alpha=(1-t)**1.86
    fx.ring(a,1+15.255*(1-(1-t)**2),.239,violet,alpha*.918,UP)
    fx.ring(a,1+13.413*(1-(1-t)**2),.048,ice,alpha,UP)
   },1.49,.172)
  }
 }
 land(p,big,strength=1){
  const now=this.fx.clock
  if(now-this.landedAt<(big?.093:.207))return
  this.landedAt=now;this.after++
  const r=big?2.661:.676
  this.spray(p,'stone',r,big?10:3,big?30:10,true,p.y-.008)
  if(big){
   this.kick(p,.483*strength,nova,.017)
   this.g.sound.crumble('land',strength*.963)
   this.fx.effect(t=>this.fx.ring(p,.45+5.414*t,.101,light,(1-t)**2*.711,UP),.493)
  }else this.g.sound.crumble('land',.227)
 }
 tick(dt){
  const proj=this.proj,clouds=this.field
  if(this.intensity>.001&&this.hitTime<.456&&this.g.shake!==false){
   const t=this.hitTime/.456
   proj.copy(this.point).project(this.g.camera)
   const power=proj.z>0&&proj.z<1&&abs(proj.x)<1.3&&abs(proj.y)<1.3?this.intensity:0
   this.out.set(proj.x*.5+.5,proj.y*.5+.5,t,power)
   this.hitTime+=dt
  }else{this.out.w=0;this.hitTime=1}
  if(!this.puffs.length&&!this.chips.length)return
  let index=0
  const air=1-this.g.clock*.391
  for(let i=this.puffs.length-1;i>=0;i--){
   const f=this.puffs[i]
   f.t+=dt
   if(f.t>=f.life){this.puffs.splice(i,1);continue}
   if(f.t<0)continue
   const k=f.t/f.life
   f.center.addScaledVector(f.v,dt)
   f.v.multiplyScalar(exp(-dt*3.104));f.center.y+=(f.flat?.142:.513)*dt
   const radius=f.r*(.373+.856*(1-exp(-k*3.46)))
   clouds.at.setXYZ(index,...f.center)
   clouds.radius.setXYZW(index,radius*(f.flat?1.496:1.17),radius*(f.flat?.47:1),f.spin*(.372+f.t)*(f.flat?.46:1.313),f.phase)
   const gain=air*(1.097-.193*k)
   clouds.rgba.setXYZW(index,f.tint[0]*gain,f.tint[1]*gain,f.tint[2]*gain,ss(k,0,.083)*f.opacity*(1-ss(k,.151,1)))
   index++
  }
  clouds.geo.instanceCount=index
  clouds.mesh.visible=index>0
  if(index)for(const a of [clouds.at,clouds.radius,clouds.rgba])a.needsUpdate=true
  const mesh=this.shards,t=this.tmp
  let j=0
  for(let i=this.chips.length-1;i>=0;i--){
   const f=this.chips[i]
   f.t+=dt
   if(f.t>=f.life){this.chips.splice(i,1);continue}
   const k=f.t/f.life
   if(f.bounces<3){
    f.angle+=f.omega*dt
    f.v.y-=9.81*dt
    f.head.addScaledVector(f.v,dt)
    if(f.head.y<f.floor+.56*f.scale.y&&f.v.y<0){
     f.bounces++;f.omega*=.62
     f.head.y=f.floor+.56*f.scale.y;f.v.y*=-.293
     f.v.x*=.727;f.v.z*=.727
    }
   }
   t.position.copy(f.head)
   t.quaternion.setFromAxisAngle(f.axis,f.angle)
   t.scale.copy(f.scale).multiplyScalar(1-ss(k,.627,1))
   t.updateMatrix()
   mesh.setMatrixAt(j,t.matrix);mesh.setColorAt(j,f.color);j++
  }
  mesh.count=j;mesh.visible=!!j
  if(j)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
 }
}