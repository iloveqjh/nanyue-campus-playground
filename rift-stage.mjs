import * as T from 'three'
import {Forge,lacquer,graphite,slate,ivory,brass,amber,ice} from './alloy.mjs'
import {vista} from './rift-vista.mjs'
import {R} from './physics.mjs'
import {clamp} from './packet.mjs'
import {glow} from './flux.mjs'
const V=T.Vector3,Q=T.Quaternion,PI=Math.PI,TAU=PI*2,HALF=PI/2
const UP=new V(0,1,0),Y=46,W=2.74,H=3.12,D=3.72
const rim=0xb55038,glass=0x244960,teal=0x3c8f99,pearl=0xffe5af
export const floorY=Y
const fieldCenter=new V(0,Y,-68)
const deckV=`
varying vec3 local,world;
void main(){
 local=position;
 world=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`
const deckF=`
uniform float dark,clock,mode,reflectOn,mapSize;
uniform highp sampler2DArray surfaces;
uniform vec3 eye;
uniform mat4 reflectMatrix,sunA;
uniform highp sampler2D reflectMap,shadowA;
varying vec3 local,world;
float hash(vec2 p){vec3 r=fract(p.xyx*vec3(.1213,.133,.1191));r+=dot(r,r.yzx+27.);return fract((r.x+r.y)*r.z);}
float band(float a,float w){return 1.-smoothstep(w,w+max(.008,fwidth(a)*1.2),abs(a));}
void main(){
 vec2 p=vec2(local.x,-local.y);
 vec2 cell=p/1.56;
 vec2 f=abs(fract(cell)-.5);
 float grid=max(f.x,f.y);
 vec3 grout=vec3(.053,.106,.152);
 float h=hash(floor(cell));
 vec3 tile=mix(vec3(.145,.25,.29),vec3(.22,.325,.37),h);
 vec2 stone=p*.475;
 vec3 rock=texture(surfaces,vec3(stone,18.)).rgb;
 vec3 polish=texture(surfaces,vec3(stone,19.)).rgb;
 vec3 steel=texture(surfaces,vec3(p*.196,22.)).rgb;
 tile=mix(tile,vec3(dot(tile,vec3(.21,.72,.07))),.36);
 tile*=.48+.88*rock+.19*steel;
 tile+=.052*(polish.x-.5);
 tile+=.1*band(grid-.465,.003);
 vec3 c=mix(tile,grout,smoothstep(.48,.51,grid));
 float d=length(p);
 float ring=band(d-13.1,.022)+band(d-12.7,.034)+band(d-6.,.021)+band(d-23.,.036);
 float beam=max(band(p.x,.013),band(p.y,.014))*.61;
 float runes=band(d-13.51,.175)*step(.56,sin(atan(p.x,p.y)*96.));
 float shine=ring+beam+runes;
 vec3 hue=mix(vec3(.37,.97,.91),vec3(.97,.319,.165),mode);
 float rim=pow(smoothstep(19.,34.,max(abs(p.x),abs(p.y))),2.);
 c*=mix(vec3(1.42,1.35,1.19),vec3(.48,.61,.79),dark);
 c+=hue*shine*(.246+.049*sin(d*2.2-clock*3.))+rim*hue*.22;
 vec2 q=vec2(min(abs(p.x),abs(p.y)),max(abs(p.x),abs(p.y)));
 float rays=pow(.5+.5*cos(atan(p.y,p.x)*12.),11.)*band(d-17.8,3.15);
 float plate=band(d-18.63,.067)+band(d-16.45,.043)+band(q.y-31.46,.039);
 float bevel=band(d-18.87,.09)+band(q.y-31.78,.058)+band(q.x-.41,.082);
 float seam=band(q.x-2.64,.031)*smoothstep(9.,26.,q.y);
 float trail=pow(max(0.,cos(4.8*q.y-clock*3.)),2.);
 c+=vec3(.62,.45,.21)*(plate*.46+bevel*.26);
 c+=hue*(seam*(.3+.35*trail)+rays*.16);
 c+=vec3(.048,.078,.09)*(1.-max(0.,sin(p.x*.49+sin(p.y*.64))));
 vec2 glint=q-vec2(0.,33.);
 float light=pow(1.-smoothstep(0.,12.,length(glint*vec2(1.96,.66))),2.);
 c+=hue*(.46+.11*sin(clock*2.13))*light*mode;
 c*=1.-.116*mode;
 if(reflectOn>.5){
  vec4 projected=sunA*vec4(world,1.);
  vec3 shadowUV=.5+.5*projected.xyz/projected.w;
  float penumbra=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
   float z=texture2D(shadowA,shadowUV.xy+vec2(float(i),float(j))*1.34/mapSize).x;
   penumbra+=step(z+.00018,shadowUV.z);
  }
  c*=1.-vec3(.46,.38,.29)*(penumbra/9.);
  vec4 rp=reflectMatrix*vec4(world,1.);
  vec2 uv=.5+.5*rp.xy/rp.w;
  vec2 edge=min(uv,1.-uv);
  float strength=smoothstep(0.,.042,min(edge.x,edge.y));
  float fresnel=pow(1.-abs(normalize(eye-world).y),3.);
  vec2 wobble=(polish.xy-.5)*.015;
  vec2 bias=vec2(.003,.0045)*(.4+1.9*h);
  vec3 ref=texture2D(reflectMap,uv+wobble).rgb*.4;
  ref+=.15*(texture2D(reflectMap,uv+bias).rgb+texture2D(reflectMap,uv-bias).rgb
    +texture2D(reflectMap,uv+vec2(bias.x,-bias.y)).rgb+texture2D(reflectMap,uv+vec2(-bias.x,bias.y)).rgb);
  float gloss=(.099+.236*fresnel+.036*h)*(.57+.8*(1.-polish.b))*(1.-.72*smoothstep(.457,.504,grid));
  c=mix(c,ref,gloss*strength);
  c+=max(ref-vec3(.48),vec3(0.))*.23*strength;
 }
 gl_FragColor=vec4(c,shine*.29+rim*.12+light*.25*mode);
}
`
function deck(stage){
 const arena=stage.siege
 const {dark,tick,eye,reflectMap,reflectMatrix,shadowA,sunA,reflectOn,mapSize,surfaces}=stage.game.world.u
 const floor=stage.floor=new T.Mesh(new T.PlaneGeometry(72,72),new T.ShaderMaterial({
  vertexShader:deckV,fragmentShader:deckF,uniforms:{dark,clock:tick,eye,surfaces,reflectMap,reflectMatrix,shadowA,sunA,reflectOn,mapSize,mode:{value:+arena}}
 }))
 floor.rotation.x=-HALF;stage.group.add(floor)
 const f=new Forge(),light=arena?0xff5642:ice
 // The floor spans the arena. A solid underside would obscure its planar reflection.
 for(let j=0;j<4;j++){
  const a=j*HALF,x=Math.sin(a),z=Math.cos(a),q=[0,a,0]
  const at=(w,y,d)=>[x*d+z*w,y,z*d-x*w]
  f.box(at(0,.116,34.61),[69.7,.32,.59],graphite,.043,q)
  f.box(at(0,.287,34.61),[69.7,.048,.068],light,0,q,1)
  for(let k=-4;k<=4;k++){
   const w=k*8.3
   f.box(at(w,.51,35.13),[.65,1.34,.65],slate,.09,q)
   f.box(at(w,1.23,35.13),[.72,.142,.72],brass,.04,q)
   f.gem(at(w,1.66,35.13),[.151,.39,.151],light,.86)
   if(k!==4){
    f.bar(at(w+.3,.61,35.13),at(w+8,.61,35.13),.043,teal,.45)
    f.bar(at(w+.3,1.03,35.13),at(w+8,1.03,35.13),.049,light,.69)
   }
  }
  for(const s of [-1,1]){
   const w=28.3*s
   f.bar(at(w,-3.5,39),at(w,4,39),1.7,slate,.04,1.07,8)
   f.bar(at(w,3.98,39),at(w,4.37,39),1.31,brass,.22,1.41,8)
   f.gem(at(w,7.16,39),[.874,2.37,.874],light,.75)
   f.ring(at(w,7.16,39),1.81,.055,light,.8,[HALF,.08,.31])
   f.bar(at(w,-7,39),at(w,-3.5,39),.12,ivory,0,1.76,8)
  }
  if(arena){
   f.ring(at(0,3.55,35.95),4.41,.25,slate,.08,q)
   f.ring(at(0,3.55,35.72),4.02,.094,light,.92,q)
   for(let n=0;n<12;n++){
    const r=n*TAU/12
    f.gem(at(Math.sin(r)*4.92,3.55+Math.cos(r)*4.92,35.9),[.162,.561,.12],amber,.69,[0,a,-r])
   }
  }
 }
 const mesh=f.mesh(stage.mat,stage.group)
 mesh.name='浮空庭院'
 // A broad phase floor and a low lip around it. The top rail remains visible when
 // the camera swings outside. No collider is shared with the persistent campus.
 stage.wall([0,-.53,0],[36,.53,36])
 for(const s of [1,-1]){
  stage.wall([34.8*s,1.42,0],[.35,1.94,35])
  stage.wall([0,1.42,34.8*s],[35,1.94,.35])
 }
}
// The facade is built as decorated bays so every opening also removes a collider.
function bay(level,side,wing,roof,variant,crown){
 const f=new Forge()
 const sign=side?1:-1,front=sign*D*.5,t=variant%2
 f.box([0,.067,0],[W,.134,D],0x597080,0)
 f.box([0,H-.12,0],[W,.24,D],crown?teal:ivory,0)
 f.box([0,H-.27,front],[W,.15,.32],brass,0)
 f.box([0,.28,front],[W,.48,.21],level?ivory:slate,0)
 for(const d of [-1,1]){
  const x=d*W*.469
  f.box([x,H*.5,front],[.174,H,.362],level?rim:ivory,0)
  f.box([x,H*.5,front+sign*.187],[.079,H,.042],brass,0)
 }
 // Twin arcade, stepped cornices and fluted piers. Everything is attached to
 // this same bay, so removing it also removes trim, glazing and the balcony.
 const face=front+sign*.204
 const arch=!level||roof||crown
 if(arch){
  const c=crown?0xb9714f:0xefdbb9
  f.ring([0,1.63,face],1.11,.102,c,.072,null,null,PI)
  f.ring([0,1.63,face],.98,.024,brass,.61,null,null,PI)
  f.box([0,2.65,face],[.219,.41,.287],brass,.022)
  for(const d of [-1,1]){
   const x=1.114*d
   const loc=y=>[x,y,face]
   f.bar(loc(.23),loc(1.67),.127,c,.034,.112,10)
   for(const y of [.205,1.482,1.637])f.bar(loc(y),loc(y+.099),.166,brass,.26,.167,10)
   f.box([x,.084,face],[.394,.173,.382],slate,0)
  }
 }else{
  for(const d of [-1,1]){
   const x=d*1.181
   f.box([x,1.725,face],[.147,2.514,.356],rim,0)
   f.box([x,1.725,face+sign*.19],[.052,2.514,.03],brass,0,null,.14)
  }
  if(level===2){
   f.box([0,.27,face],[W,.32,.797],teal,0)
   f.box([0,.5,face],[W,.108,.837],ivory,0)
   for(let k=-4;k<=4;k++)f.box([k*.32,.823,face+sign*.334],[.038,.63,.047],slate,0)
   f.box([0,1.121,face+sign*.334],[W,.061,.083],brass,0,null,.13)
  }
 }
 const pane=level===0?glass:t?0x315b70:0x254257
 const warm=variant===1||variant===3||!level
 f.box([0,1.611,front-sign*.043],[W-.19,2.264,.078],warm?0xffb764:pane,0,null,warm?.54:.02,.09)
 for(let k=-1;k<=1;k++)f.box([k*.615,1.614,front+sign*.023],[.053,2.249,.06],graphite,0)
 f.box([0,2.213,front+sign*.023],[W,.067,.065],slate,0)
 f.box([0,.543,front+sign*.135],[W,.117,.405],pearl,0)
 if(!level)f.box([0,2.95,front],[W,.17,1.19],teal,0)
 if(crown)for(const x of [-.927,.927])f.box([x,1.537,face-.12],[.087,2.44,.073],brass,0,null,.26)
 if(wing){
  f.box([wing*W*.47,H*.48,0],[.17,H*.9,D],0x374858,0)
  for(let j=-1;j<=1;j++)f.box([wing*W*.501,H*.48,j*D*.329],[.131,H*.92,.18],rim,0)
  f.box([wing*W*.5,H-.195,0],[.39,.34,D],ivory,0)
 }
 // Lit beams, arcade woodwork and shelves are visible on the newly exposed sides.
 f.box([0,H-.26,.07],[1.45,.068,.141],warm?pearl:ice,0,null,.67)
 if(!wing&&variant%3===0){
  f.box([0,.5,0],[1.31,.12,.64],0x895038,0)
  for(const x of [-.55,.55])f.box([x,.25,0],[.1,.5,.5],slate,0)
 }
 if(roof){
  f.box([0,H+.08,front],[W,.16,.48],rim,0)
  f.box([0,H+.31,front],[W,.31,.13],teal,0)
  f.box([0,H+.51,front],[W,.11,.203],brass,0)
  f.box([0,H-.087,front],[W,.229,1.19],teal,0)
  f.box([0,H+.045,front+sign*.27],[W,.061,.79],pearl,0)
  const x=wing?wing*1.09:0,y=H+.53
  f.box([x,y,front],[.566,.762,.553],slate,0)
  f.box([x,y+.39,front],[.706,.087,.697],brass,0)
  f.gem([x,y+.803,front],[.223,.476,.223],crown?amber:ice,.59)
  if(crown){
   f.box([0,H+.32,0],[W,.787,D],teal,0)
   f.box([0,H+.747,0],[W,.098,D+.19],brass,0,null,.25)
   f.bar([x,H+.83,.112],[x,H+1.75,.112],.247,0x456574,.07,.154,12)
   f.gem([x,H+1.99,.112],[.146,.526,.146],pearl,.74)
  }
 }
 return f.geometry()
}
function clockWing(side){
 const f=new Forge()
 const x=side*.086,z=D+.73
 f.add(new T.CircleGeometry(2.185,40,side>0?-HALF:HALF,PI),[x,0,z-.07],0x092740,null,.155)
 for(let j=0;j<30;j++){
  const r=(j+.5)*PI/30
  f.box([x+side*2.068*Math.sin(r),2.068*Math.cos(r),z+.087],[.043,j%5?.127:.246,.072],pearl,0,[0,0,-side*r],.87)
 }
 for(let i=0;i<3;i++)f.ring([x,0,z],2.27-i*.22,i===0?.169:.052,i===2?ice:brass,i===2?.87:.26,[0,0,side>0?-HALF:HALF],null,PI)
 for(let i=0;i<6;i++){
  const a=(i+.5)*PI/6
  f.box([side*1.656*Math.sin(a),1.656*Math.cos(a),z+.08],[.125,.352,.12],pearl,.01,[0,0,-side*a],.87)
 }
 f.gem([x,0,z+.173],[.155,.224,.116],pearl,.93)
 f.bar([0,0,z+.145],[side*(side>0?.78:1.09),side>0?1.19:.38,z+.145],.058,ice,.86)
 f.bar([side*W*1.67,-1,0],[side*W*1.67,3.89,0],.352,brass,.27,.085)
 f.gem([side*W*1.67,3.76,0],[.41,1.41,.41],ice,.88)
 f.bar([side*W*.41,2.4,0],[side*.36,5,0],.42,slate,.11,.21,8)
 f.gem([side*.36,5.3,0],[.372,1.321,.372],amber,.93)
 return f.geometry()
}
export class RiftStage {
 constructor(game,siege){
  this.game=game;this.sim=game.sim;this.siege=siege
  this.base=fieldCenter.clone();this.group=new T.Group()
  this.group.position.copy(this.base);game.scene.add(this.group)
  this.mat=lacquer(game.world);this.rails=[];this.bays=[];this.wings=[];this.fragments=[];this.history=[]
  this.templates=new Map();this.phase=0;this.target=0;this.elapsed=0
  deck(this)
  this.horizon=vista(this)
  game.world.setIsland(this)
  this.hidden=[game.items.group,game.lab.group].map(group=>[group,group.visible])
  for(const [group] of this.hidden)group.visible=false
  if(!siege)this.build()
  this.shards=[]
  if(!siege){
   for(const [color,edge,shape] of [[0xb96143,ivory,0],[0x41758e,ice,1],[ivory,brass,2],[0x946143,amber,3]]){
    const f=new Forge()
    if(shape===0){
     f.box([0,0,0],[1.46,.77,.75],color,.025)
     f.box([0,.405,0],[1.51,.069,.78],edge,.015)
     f.box([0,-.405,0],[1.5,.068,.76],edge,.015)
    }else if(shape===1){
     f.gem([0,0,0],[.93,.51,.187],color,.21,[0,.18,.21])
     f.bar([-.83,-.171,-.033],[.76,.16,-.031],.052,edge,.85)
    }else if(shape===2){
     f.box([0,0,0],[.37,1.84,.445],color,.02)
     f.box([0,.42,.21],[.415,.14,.12],edge,.035)
    }else{
     f.add(new T.DodecahedronGeometry(.66).scale(1.28,.88,1.03),null,color)
     f.gem([.34,-.24,.36],[.216,.157,.259],edge,.61)
    }
    const shard=f.geometry()
    // Use the actual silhouette. A sphere lets the broken lintels roll forever.
    const pos=shard.attributes.position,points=new Map()
    for(let j=0;j<pos.count;j++){
     const v=new V().fromBufferAttribute(pos,j).toArray()
     points.set(v.map(x=>Math.round(x*200)).join(','),v)
    }
    shard.userData.hull=new Float32Array([...points.values()].flat())
    this.shards.push(shard)
   }
  }
  this.sim.refresh()
 }
 wall(p,r){
  const x=this.base.clone().add(new V(...p))
  const collider=this.sim.link(R.ColliderDesc.cuboid(...r).setTranslation(x.x,x.y,x.z),{riftFloor:true})
  this.rails.push(collider)
 }
 build(){
  const zone=this.sim.world
  this.tower=this.base.clone().add(new V(0,0,-11))
  for(const side of [-1,1]){
   const g=new T.Group();g.position.z=-11;this.group.add(g)
   const body=zone.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(this.tower.x,Y,this.tower.z))
   const wing={g,body,side}
   this.wings.push(wing)
   for(let i=0;i<5;i++){
    const top=i===0?7:i===1?7:i===4?4:5
    for(let level=0;level<top;level++)for(let j=0;j<2;j++){
     const variant=(level*31+i*7+j+(side>0?3:0))%6
     const outer=(i===4||i===1&&level>=5||i===3&&level===4)?side:0
     const roof=level===top-1
     const crown=level>=5
     const k=[level===2?2:+!!level,j,outer,roof,variant,crown].join(':')
     if(!this.templates.has(k))this.templates.set(k,bay(level,j,outer,roof,variant,crown))
     const mesh=new T.Mesh(this.templates.get(k),this.mat)
     mesh.position.set(side*(i+.5)*W,level*H,(j-.5)*D)
     g.add(mesh)
     const piece={wing,mesh,column:i,row:j,level,idx:this.bays.length,center:mesh.position.clone().add(new V(0,H*.5,0)),hp:3}
     this.bays.push(piece);this.restore(piece)
     if(!i&&level===5&&j===1)wing.hub=piece
    }
   }
   const details=wing.details=new T.Mesh(clockWing(side),this.mat)
   details.position.y=5.77*H;g.add(details)
   const seam=new Forge()
   for(const d of [1,-1])seam.bar([0,0,d*(D+.16)],[0,7*H,d*(D+.16)],.078,0xa875ff,1)
   for(let j=1;j<=7;j++)seam.bar([0,H*j,-D],[0,H*j,D],.035,0xf6d4ff,.91)
   wing.light=seam.mesh(this.mat,g);wing.light.visible=false
  }
  // Each half is an independent puzzle grid. Loose tiles tumble as groups
  // of animated pieces. Keep the same neighbors through the split animation.
  for(const p of this.bays)p.links=this.bays.filter(q=>p.wing===q.wing&&
   Math.abs(p.column-q.column)+Math.abs(p.row-q.row)+Math.abs(p.level-q.level)===1)
 }
 loose(){
  const seen=new Set(this.bays.filter(p=>p.col&&p.level===0))
  for(const p of seen)for(const q of p.links)if(q.col)seen.add(q)
  return this.bays.filter(p=>p.col&&!seen.has(p))
 }
 restore(p){
  p.hp=3
  if(p.col)return
  const {x,y,z}=p.center
  p.mesh.visible=true;p.hp=3
  p.col=this.sim.world.createCollider(R.ColliderDesc.cuboid(W*.499,H*.499,D*.499).setTranslation(x,y,z),p.wing.body)
  this.sim.lookups.set(p.col.handle,{bay:p})
 }
 dropCollider(c){
  this.sim.lookups.delete(c.handle)
  this.sim.world.removeCollider(c,false)
 }
 fragment(b,m,block=false){
  while(this.fragments.length>=52)this.expire(this.fragments.pop())
  this.group.add(m)
  this.fragments.unshift({b,m,t:0,block,size:m.scale.clone()})
 }
 break(p,block=false){
  this.dropCollider(p.col);p.col=null;p.mesh.visible=false
  const wing=p.wing.g
  const world=p.center.clone().applyQuaternion(wing.quaternion).add(wing.position).add(this.base)
  if(block){
   const m=new T.Group(),part=new T.Mesh(p.mesh.geometry,this.mat)
   m.add(part);part.position.y=-H*.5
   const b=this.sim.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(world.x,world.y,world.z)
    .setRotation(wing.quaternion).setLinvel(p.wing.side*(.69+Math.random()*1.8),.7,(p.row?1:-1)*(1.17+Math.random()*2.6))
    .setAngvel({x:Math.random()-.5,y:Math.random()-.5,z:-p.wing.side*(.45+Math.random())}))
   this.sim.world.createCollider(R.ColliderDesc.cuboid(W*.485,H*.488,D*.485).setCollisionGroups(0x00040001).setRestitution(.18),b)
   this.fragment(b,m,true)
   return
  }
  for(let i=0;i<4;i++){
   const x=world.x+(Math.random()-.5)*2,y=world.y+(Math.random()-.5)*1.86,z=world.z+(Math.random()-.5)*3
   const b=this.sim.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x,y,z).setLinvel((Math.random()-.5)*6,Math.random()*3,Math.random()*5-1).setAngvel({x:Math.random()*5,y:Math.random()*4,z:2}).setLinearDamping(.12))
   const r=.17+Math.random()*.32
   const geo=this.shards[i],size=r*1.61
   const solid=R.ColliderDesc.convexHull(geo.userData.hull.map(x=>x*size))
   this.sim.world.createCollider(solid.setRestitution(i===1?.32:.216).setFriction(.66).setCollisionGroups(0x00040005),b)
   const m=new T.Mesh(geo,this.mat);m.scale.setScalar(size)
   this.fragment(b,m)
  }
 }
 expire(d){d.m.removeFromParent();this.sim.world.removeRigidBody(d.b)}
 clearFragments(){for(const d of this.fragments)this.expire(d);this.fragments.length=0}
 impact(i,point,hit){
  const fx=this.game.gear.fx
  if(i===2&&hit?.bay){
   if(this.target===0){
    this.history.push({split:true});this.target=1
    fx.fracture.open(this)
    fx.rend(this.tower.clone().add(new V(0,10,D+.3)),new V(0,0,-1),10.5,17)
    this.game.sound.play(89,29,2.03,.87,0,'triangle')
    this.game.sound.play(1863,137,.88,.51,.11,'noise')
    this.game.guide('裂隙已打开 · 可以穿过两半楼体 · Z 撤销 · R 重建',6)
   }else this.game.guide('Z 撤销上一步 · R 重建后可再次劈开',3)
   return true
  }
  if(i===0&&hit?.bay&&--hit.bay.hp>0){
   if(point)fx.fracture.bay(point,i,0,this.base.y+.04)
   return true
  }
  const list=[]
  if(i===0&&hit?.bay?.col)list.push(hit.bay)
  if(i===1){
   for(const p of this.bays)if(p.col){
    const center=p.center.clone().applyQuaternion(p.wing.g.quaternion).add(p.wing.g.position).add(this.base)
    if(center.distanceToSquared(point)<40.88)list.push(p)
   }
  }
  if(!list.length)return false
  if(point)fx.fracture.bay(point,i,list.length,this.base.y+.04)
  for(const p of list)this.break(p)
  const loose=this.loose()
  for(const p of loose)this.break(p,true)
  if(loose.length){
   this.game.sound.play(145,36,.94,.58,0,'triangle')
   this.game.sound.play(370,171,1.27,.48,.07,'noise')
   this.game.guide('连锁坠落　'+loose.length+' 个单元　·　Z 一起撤销',3.25)
  }
  this.history.push({list:[...list,...loose]})
  this.game.sim.refresh();return true
 }
 undo(){
  const prev=this.history.pop()
  if(!prev)return false
  if(prev.split)this.target=0
  else for(const p of prev.list)this.restore(p)
  this.clearFragments()
  this.sim.refresh()
  return true
 }
 rebuild(){
  this.history.length=0;this.target=0;this.phase=0
  for(const p of this.bays)this.restore(p)
  this.clearFragments()
  for(const w of this.wings){
   w.g.position.set(0,0,-11);w.g.rotation.set(0,0,0)
   w.body.setTranslation(this.tower,true)
   w.body.setRotation(new Q(),true)
   w.light.visible=false;w.details.visible=true
  }
  this.sim.refresh()
 }
 fixed(dt){
  if(this.siege||this.target===this.phase)return
  this.phase=clamp(this.phase+(this.target?dt*.59:-dt*1.28),0,1)
  const a=this.phase,k=a*a*(3-2*a)
  for(const {g,body,side,light} of this.wings){
   g.position.set(side*(k*3.72+.087*Math.sin(a*14)*Math.sin(PI*a)),.97*k+Math.sin(PI*a)*1.36,-11-.22*k)
   g.rotation.z=-side*.151*k
   // Move the compound as a static obstacle. A moving kinematic parent
   // cancels the controller's lateral motion on repeated contacts.
   body.setTranslation(g.position.clone().add(this.base),true);body.setRotation(g.quaternion,true)
   light.visible=k>.005
  }
 }
 tick(dt){
  this.elapsed+=dt
  this.horizon(this.elapsed,this.game.rift.wave)
  if(this.siege)return
  for(const w of this.wings)w.details.visible=!!w.hub.col
  for(let i=this.fragments.length-1;i>=0;i--){
   const d=this.fragments[i];d.t+=dt
   if(d.t>4.7){this.expire(d);this.fragments.splice(i,1);continue}
   // Detect the actual first impact with the deck, even if the large
   // rectangular piece contacts on a tilted corner.
   if(!d.landed){
    const y=d.b.translation().y,v=d.b.linvel().y
    if(d.falling< -2.26&&v-d.falling>1.7&&y<this.base.y+(d.block?3.35:1.12)){
     d.landed=true
     const contact=new V().copy(d.b.translation());contact.y=this.base.y+.118
     if(d.block)this.game.gear.fx.motes(contact,glow[1],14,.087,5.2,5,.68)
     this.game.gear.fx.fracture.land(contact,d.block,Math.min(1,-d.falling/8))
    }
    d.falling=v
   }
   d.m.position.copy(d.b.translation()).sub(this.base)
   d.m.quaternion.copy(d.b.rotation());d.m.scale.copy(d.size).multiplyScalar(clamp(4.7-d.t,0,1))
  }
 }
 dispose(){
  this.game.world.setIsland(null)
  for(const [group,visible] of this.hidden)group.visible=visible
  this.group.removeFromParent()
  const geometries=new Set(),materials=new Set()
  this.group.traverse(m=>{if(m.geometry)geometries.add(m.geometry);if(m.material)materials.add(m.material)})
  this.clearFragments()
  for(const c of this.rails)this.dropCollider(c)
  for(const p of this.bays)if(p.col)this.sim.lookups.delete(p.col.handle)
  for(const w of this.wings)this.sim.world.removeRigidBody(w.body)
  for(const part of this.shards)geometries.add(part)
  for(const g of geometries)g.dispose()
  for(const m of materials)m.dispose()
  this.sim.refresh()
 }
}
