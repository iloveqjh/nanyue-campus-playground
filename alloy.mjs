// Display-space metal, enamel and emissive inlay. Bake one draw per moving piece.
import * as T from 'three'
import {indirect} from './light-field.mjs'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const V=T.Vector3,Y=new V(0,1,0),half=Math.PI/2
const vertex=`
attribute vec3 dye;
attribute vec2 finish;
varying vec3 n,pos,hue,modelPoint;
varying vec2 kind;
void main(){
 vec4 v=modelMatrix*vec4(position,1.);
 modelPoint=position;pos=v.xyz;hue=dye;kind=finish;
 n=normalize(mat3(modelMatrix)*normal);
 gl_Position=projectionMatrix*viewMatrix*v;
}`
const fragment=`
varying vec3 n,pos,hue,modelPoint;
varying vec2 kind;
uniform sampler2D brushed,weave;
uniform float dark,amber,studio,energy,hit,overcast;
uniform vec3 sun;
#ifndef STUDIO
${indirect}
#endif
void main(){
 vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
 vec3 V=normalize(cameraPosition-pos),L=studio>.5?normalize(vec3(-.61,.77,.56)):normalize(sun);
 vec3 R=reflect(-V,N);
 float rim=pow(1.-clamp(dot(N,V),0.,1.),3.2);
 float m=kind.y;
 float soft=1.-smoothstep(.13,.33,m);
 vec2 st=modelPoint.xz+modelPoint.y*vec2(.372,-.859)+vec2(.14,.37);
 vec3 pat=texture2D(brushed,st*1.17).rgb;
 if(soft>.1){
  vec2 f=vec2(.22+.26*abs(fract(st.x*3.77)-.5),st.y*3.14);
  pat=mix(pat,texture2D(weave,f).rgb,soft);
 }
 float micro=clamp(dot(pat,vec3(.66,.68,.66)),.39,1.72);
 float roughness=mix(.434,.796,soft)+.21*(micro-1.);
 float occ=1.;
 #ifndef STUDIO
 occ=.628+.372*openSky(pos+N*.24+vec3(0.,.412,0.));
 #endif
 float d=clamp(dot(N,L)*.81+.241,.0,1.);
 float sky=smoothstep(-.5,.61,R.y);
 vec3 lit=mix(vec3(.357,.335,.318),vec3(.719,.756,.772),N.y*.5+.5)*occ;
 lit+=vec3(.534,.49,.409)*d*(1.-.61*overcast);
 lit*=mix(vec3(1.),vec3(1.075,.862,.732),amber*.694);
 lit*=mix(vec3(1.),vec3(.53,.608,.736),dark);
 vec3 tint=hue*(1.+(micro-1.)*(.486+.37*soft));
 float spec=pow(max(dot(normalize(V+L),N),.0),mix(83.,5.,roughness))*(1.-roughness)*.737;
 vec3 shine=vec3(.93,.98,1.)*(.094*rim+(.088+.845*m)*spec);
 shine+=m*mix(vec3(.018,.015,.016),vec3(.159,.175,.202),sky)*(.97-.28*dark);
 shine+=m*.105*vec3(.93,.959,1.)*smoothstep(.949,1.,sin(dot(R,vec3(4.1,8.,-3.7))));
 vec3 rgb=lit*tint+shine*occ;
 float power=kind.x*energy;
 float bloom=max(0.,power-.3);
 rgb=mix(rgb,hue*(.748+.294*power)+rim*.091,min(1.,power*1.16));
 gl_FragColor=vec4(rgb+hit*vec3(1.,.82,.67),studio>.5?1.:bloom*.624+hit*.5);
}`
export function lacquer(world,studio=false){
 const u=world.u
 return new T.ShaderMaterial({
  defines:studio?{STUDIO:1}:{},
  uniforms:{sun:u.sun,skyField:u.skyField,skyBounds:u.skyBounds,weave:u.weave,brushed:u.brushed,overcast:studio?{value:0}:u.overcast,amber:studio?{value:.17}:u.amber,dark:studio?{value:0}:u.dark,studio:{value:+studio},energy:{value:1},hit:{value:0}},
  vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide
 })
}
export class Forge {
 constructor(){this.p=[];this.n=[];this.tint=[];this.part=[];this.indices=[]}
 add(g,p,c,q=null,glow=0,metal=.45){
  if(q)g.applyQuaternion(Array.isArray(q)?new T.Quaternion().setFromEuler(new T.Euler(...q)):q)
  if(p)g.translate(...p)
  const {position,normal}=g.attributes,shift=this.p.length/3
  const rgb=Array.isArray(c)?c:[(c>>>16)/255,((c>>>8)&255)/255,(c&255)/255]
  for(let i=0;i<position.count;i++){
   this.p.push(position.getX(i),position.getY(i),position.getZ(i))
   this.n.push(normal.getX(i),normal.getY(i),normal.getZ(i))
   this.tint.push(...rgb);this.part.push(glow,metal)
  }
  if(g.index)for(const i of g.index.array)this.indices.push(i+shift)
  else for(let i=0;i<position.count;i++)this.indices.push(i+shift)
  g.dispose()
  return this
 }
 box(p,s,c,r=.005,q=null,glow=0,metal=.5){
  return this.add(r?new RoundedBoxGeometry(...s,1,r):new T.BoxGeometry(...s),p,c,q,glow,metal)
 }
 orb(p,s,c,glow=0,metal=.4,q=null){
  return this.add(new T.SphereGeometry(1,16,10).scale(...s),p,c,q,glow,metal)
 }
 bar(a,b,r,c,glow=0,end=r,n=16,metal=.57){
  const from=new V(...a),to=new V(...b),d=to.clone().sub(from)
  const q=new T.Quaternion().setFromUnitVectors(Y,d.clone().normalize())
  return this.add(new T.CylinderGeometry(end,r,d.length(),n),from.lerp(to,.5).toArray(),c,q,glow,metal)
 }
 line(points,r,c,glow=0,loop=false){
  const shape=new T.CatmullRomCurve3(points.map(p=>new V(...p)),loop)
  return this.add(new T.TubeGeometry(shape,Math.max(12,points.length*4),r,6,loop),null,c,null,glow)
 }
 ring(p,r,t,c,glow=0,q=null,scale=null,arc=Math.PI*2){
  const g=new T.TorusGeometry(r,t,8,40,arc)
  if(scale)g.scale(...scale)
  return this.add(g,p,c,q,glow)
 }
 gem(p,s,c,glow=0,q=null){
  return this.add(new T.OctahedronGeometry(1).scale(...s),p,c,q,glow,.75)
 }
 geometry(){
  const geom=new T.BufferGeometry()
  for(const [k,a,b] of [['position',this.p,3],['normal',this.n,3],['dye',this.tint,3],['finish',this.part,2]])geom.setAttribute(k,new T.Float32BufferAttribute(a,b))
  geom.setIndex(this.indices);geom.computeBoundingSphere();return geom
 }
 mesh(mat,parent=null){
  const m=new T.Mesh(this.geometry(),mat)
  parent?.add(m)
  return m
 }
}
export const graphite=0x24282e,slate=0x494c54,brass=0xb48248,ivory=0xc1bfb6,ice=0x72d2cc,amber=0xf39442,violet=0x9d85e9
// Casual wear attaches to the real bones so bags, sleeves and the camera
// follow a walk or jump and remain valid in both renderers.
function fieldKit(id,nodes,cy,attach){
 const s=new Forge(),watch=new Forge()
 const ink=0x252528,web=0x423d38,strap=0x4a4136,canvas=id==='ji'?0x87694a:id==='yan'?0x393f42:0x6d7367
 const trim=id==='snow'?0x765948:id==='yan'?0x5e4035:0x59392a
 const steel=0x94918b,fabric=.05
 const end=nodes.hand_l.position.x
 watch.bar([end*.799,0,0],[end*.916,0,0],.031,ink,0,.030,20,.09)
 watch.box([end*.856,.029,0],[.034,.008,.032],steel,.003,null,0,.81)
 watch.box([end*.856,.034,0],[.031,.004,.029],0x17242e,.003,null,0,.32)
 watch.box([end*.86,.0365,.003],[.013,.0012,.001],0xdfdcd4,0,[0,-.35,0])
 watch.box([end*.88,.0364,-.001],[.0015,.001,.011],0xe7e2da)
 attach(watch,'lowerarm_l')
 if(id==='lin'){
  const buds=new Forge()
  for(const k of [-1,1]){
   buds.orb([k*.071,.012,.005],[.008,.0084,.0067],0xdededa)
       .bar([k*.076,.011,.006],[k*.0765,-.006,.01],.0033,0xecebe7)
       .orb([k*.078,.014,.005],[.0016,.0031,.0017],0x403d41)
  }
  attach(buds,'head');return
 }
 const z=id==='yan'?-.112:id==='ji'?-.148:-.135
 const cy0=.063,k=id==='yan'?.046:0
 s.box([0,cy0,z],[.261,.354,.124],canvas,.057,null,0,fabric)
 s.box([0,cy0-.063,z-.071],[.217,.151,.052],canvas,.023,null,0,fabric)
 s.box([0,cy0-.13,z-.007],[.264,.075,.131],trim,.033,null,0,.09)
 s.box([0,cy0+.05,z-.071],[.20,.071,.017],trim,.009,null,0,.09)
 s.line([[-.036,.217,z],[-.028,.262,z],[.029,.262,z],[.041,.217,z]],.0064,ink)
 s.line([[-.13,.093,z],[-.108,.21,z],[0,.245,z],[.108,.21,z],[.13,.093,z]],.0034,web)
 s.box([0,.055,z-.099],[.188,.005,.005],ink,.002,null,0,.16)
 s.box([-.067,.046,z-.104],[.006,.021,.003],steel,.001,[0,0,-.32],0,.76)
 s.box([0,.129,z-.083],[.049,.029,.005],0xd3be94,.002,null,0,fabric)
 for(const d of [-1,1]){
  s.box([.133*d,.023,z],[.034,.135,.09],canvas,.015,null,0,.07)
  s.box([.074*d,.125,z-.082],[.021,.116,.009],trim,.004,null,0,.085)
  s.box([.074*d,.096,z-.089],[.029,.023,.004],0xab8e67,.003,null,0,.69)
  s.box([.074*d,.096,z-.092],[.021,.013,.003],trim,.003,null,0,.06)
  for(let i=-1;i<=1;i++){
   const x=.009*i
   const rope=[[.073,.183,z],[.098,cy+.034,-.062+k],[.109,cy+.054,.023+k*.58],[.098,cy+.006,.103+k*.48],[.103,cy-.093,.149+k*.22],[.122,.037,.129],[.143,-.017,.045],[.114,-.045,z]]
   s.line(rope.map(([r,y,z])=>[d*(r+x),y,z]),.006,web)
  }
  s.box([.106*d,cy-.085,.149+k*.16],[.039,.018,.012],ink,.003,null,0,.28)
 }
 s.bar([.13,.03,z],[.13,.182,z],.028,0xb0ac9e,0,.027,18,.68)
 s.bar([.13,.18,z],[.13,.201,z],.023,ink,0,.022,18,.19)
 if(id==='ji'){
  for(const d of [-1,1])s.line([[.085*d,cy+.027,.065],[.087*d,.197,.135],[.062*d,.083,.171],[.052*d,.03,.187]],.0036,strap)
  s.box([0,.008,.186],[.125,.076,.043],ink,.009,null,0,.1)
  s.box([0,.04,.187],[.125,.014,.042],steel,.003,null,0,.74)
  s.box([-.016,.05,.185],[.039,.018,.036],ink,.005)
  s.bar([.037,.043,.193],[.037,.057,.193],.014,steel)
  s.bar([-.008,.009,.205],[-.008,.009,.244],.036,0x262627,0,.033,28,.56)
  for(let j=0;j<4;j++)s.bar([-.008,.009,.212+.007*j],[-.008,.009,.215+.007*j],.036,0x494746,0,.036,28,.69)
  s.bar([-.008,.009,.244],[-.008,.009,.247],.028,0x102121,0,.026,28,.65)
  s.orb([-.015,.02,.247],[.009,.006,.001],0x63908d,.01,.56)
 }else{
  s.box([-.108,.104,.16],[.036,.063,.006],id==='yan'?0x34434c:0xdac39a,.002,[0,.13,-.092],0,.09)
  for(let i=0;i<2;i++)s.box([-.108,.098-i*.006,.165],[.019,.002,.002],ivory,.001)
 }
 attach(s,'spine_03')
}

export function outfit(rig,world,studio){
 const mat=lacquer(world,studio),s=rig.id
 const parts=[]
 const colors={xing:0xb195ff,yao:0x5effd9}
 const color=colors[s],nodes=rig.nodes
 const panel=s==='xing'?0x392669:slate
 const gold=s==='xing'?brass:slate
 const magus=s==='xing',cyber=s==='yao'
 function attach(f,b){
  const piece=f.mesh(mat,nodes[b])
  parts.push(piece)
  return piece
 }
 const head=new Forge(),spine=new Forge()
 const eye=nodes.eye_l.position,cy=nodes.clavicle_l.position.y
 const release=()=>{mat.dispose();for(const m of parts)m.geometry.dispose()}
 if(!magus&&!cyber){
  fieldKit(s,nodes,cy,attach)
  return release
 }
 if(cyber){
  for(const a of [-1,1]){
   head.bar([a*.086,eye.y,.013],[a*.108,eye.y,.013],.025,graphite,0,.02,12)
   head.bar([a*.108,eye.y,.013],[a*.114,eye.y,.013],.014,color,1)
  }
  head.line([[-.088,eye.y,.053],[-.043,eye.y,.101],[0,eye.y,.106],[.043,eye.y,.101],[.088,eye.y,.053]],.0024,color,.9)
 }else{
  head.ring([0,.203,-.003],.116,.004,brass,.38,[half,0,.12],[1,.85,1])
  head.ring([0,.211,-.003],.102,.0017,color,1,[half,.16,0])
  for(const i of [-1,0,1])head.gem([i*.058,.205-i*i*.012,.091],[.005,.016,.005],color,1)
 }
 attach(head,'head')
 if(magus){
  spine.line([[-.174,cy+.014,.028],[-.122,cy+.036,.087],[0,cy-.038,.135],[.125,cy+.038,.087],[.173,cy+.013,.032]],.004,brass)
  spine.gem([0,cy-.049,.137],[.018,.035,.014],color,.98)
  for(const k of [0,1])spine.ring([0,.114,-.142],.103-.023*k,.003,k?color:brass,k?.8:0)
  spine.gem([0,.114,-.154],[.038,.072,.021],color,.78)
 }else{
  const z=-.173,hh=.235
  spine.box([0,.111,z],[.202,hh,.086],graphite,.026)
  spine.box([0,.121,z-.041],[.18,hh-.044,.034],panel,.016)
  spine.ring([0,.134,z-.063],.053,.008,graphite)
  spine.ring([0,.134,z-.069],.043,.004,color,.93)
  spine.gem([0,.134,z-.067],[.023,.034,.016],color,.84)
  for(const a of [-1,1]){
   spine.bar([.101*a,.042,z],[.101*a,.191,z],.021,gold,.05)
   spine.bar([.101*a,.081,z],[.101*a,.161,z],.022,color,.85)
  }
  for(let i=0;i<3;i++)spine.box([0,.046+i*.012,z-.061],[.071+i*.011,.006,.007],slate,.002)
 }
 // A rigid collar, segmented fabric loops and the badge are local to the
 // moving thorax. Forearm and boot guards below follow separate joints.
 if(s==='yao'){
  spine.orb([0,cy-.089,.129],[.123,.103,.048],graphite,.031,.76)
  spine.ring([0,cy-.091,.176],.055,.009,slate,.02)
  spine.ring([0,cy-.091,.184],.046,.004,color,.93)
  spine.gem([0,cy-.091,.195],[.028,.04,.013],color,.93)
  for(const d of [-1,1]){
   const angle=[0,0,.184*d]
   spine.orb([.2*d,cy-.018,.021],[.086,.052,.12],slate,.02,.76,angle)
   spine.orb([.2*d,cy+.016,.029],[.07,.023,.079],ivory,.015,.69,angle)
   spine.line([[.029*d,cy+.01,.103],[.117*d,cy+.012,.113],[.165*d,cy-.019,.117]],.016,graphite)
   spine.line([[.049*d,cy-.088,.15],[.096*d,cy-.04,.163],[.177*d,cy-.029,.118]],.023,slate)
   spine.line([[.043*d,cy-.087,.172],[.092*d,cy-.045,.179],[.183*d,cy-.021,.12]],.004,color,.96)
   spine.bar([.073*d,.19,-.19],[.179*d,.334,-.17],.022,graphite,0,.012,10)
   spine.gem([.18*d,.34,-.17],[.008,.022,.008],color,1)
  }
 }else if(s==='xing'){
  for(const d of [-1,1]){
   for(let i=0;i<3;i++){
    spine.line([[d*.127,cy+.009,.041],[d*.151,cy-.018-i*.011,.079],[d*.126,cy-.04-i*.011,.094]],.002,brass,.08)
   }
   spine.orb([d*.134,cy-.028,.092],[.018,.019,.01],brass,.24)
  }
 }
 attach(spine,'spine_03')
 if(s==='yao'){
  for(const d of [-1,1]){
   const leg=new Forge(),suffix=d===1?'l':'r'
   const v=nodes['foot_'+suffix].position
   leg.orb([v.x*.17,-.103,.052],[.056,.113,.033],slate,.023,.72)
   leg.line([[0,-.017,.077],[v.x*.22,-.102,.087],[v.x*.41,-.162,.076]],.004,color,.89)
   leg.bar([v.x*.84,v.y*.801,v.z*.83],[v.x*.856,v.y*.847,v.z*.85],.053,graphite,0,.052,12)
   attach(leg,'calf_'+suffix)
  }
 }
 for(const sign of [-1,1]){
  const end=nodes[sign===1?'hand_l':'hand_r'].position.x
  const arm=new Forge()
  arm.bar([end*.46,0,0],[end*.896,0,0],magus?.054:.043,magus?brass:graphite,0,.036,14)
  for(const k of [.54,.79])arm.bar([k*end,0,0],[(k+.048)*end,0,0],.046,k>.7?color:gold,k>.7?.82:0,.045,14)
  arm.box([end*.69,.032,0],[.048,.023,.052],panel,.009)
  arm.box([end*.69,.045,0],[.034,.006,.027],color,.002,null,.88)
  attach(arm,sign===1?'lowerarm_l':'lowerarm_r')
 }
 return release
}
