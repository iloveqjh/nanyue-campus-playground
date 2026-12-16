import * as T from 'three'
const V=T.Vector3, PI=Math.PI, TAU=2*PI, {sin,cos,max,min}=Math
const sky=new V(0,1,0), east=new V(1,0,0), south=new V(0,0,1)
const clamp=t=>min(1,max(t,0)), ease=t=>1-(1-clamp(t))**3
const smooth=t=>(t=clamp(t),t*t*(3-2*t))
const seed=t=>{let x=sin(t*189.713+42.04)*1383.773;return x-Math.floor(x)}
// Campus offscreen frame stores the display color directly; alpha drives the night glows.
const paints=[
 [[1,.23,.025],[1,.77,.09]],
 [[.39,.16,1],[.31,.79,1]],
 [[.02,.76,.52],[.66,1,.31]],
 [[.03,.48,1],[.45,.98,1]],
 [[.98,.13,.53],[1,.68,.19]]
]
const gold=[1,.74,.285], pale=[1,.931,.753],snow=[.91,1,1],navy=[.075,.1,.21]
const move=(p,d,n)=>p.clone().addScaledVector(d,n)
const offset=(p,x,y,z)=>p.clone().add(new V(x,y,z))
function basis(dir){
 const x=new V().crossVectors(dir,Math.abs(dir.y)<.9?sky:east).normalize()
 return [x,new V().crossVectors(x,dir).normalize()]
}

// A single buffer for all world-space strokes. The second, smaller one is the carried orrery.
const vtx=`
 attribute vec4 paint;
 attribute float style;
 varying vec2 q;
 varying vec4 ink;
 varying float mode;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*p;
  ink=paint; mode=style; q=uv;
  #ifndef ORRERY
   ink.a*=smoothstep(.095,.42,-p.z);
  #endif
 }`
const frag=`
 varying vec2 q;
 varying vec4 ink;
 varying float mode;
 float aa(float d,float a){return 1.-smoothstep(a,a+max(fwidth(d),.00001),abs(d));}
 void main(){
  vec3 color=ink.rgb; float alpha=ink.a;
  if(mode<.5){
   // Multi-tone ribbons, soft rim and hot thread
   float t=abs(q.y);
   float spine=1.-smoothstep(.05,.34,t);
   float core=1.-smoothstep(.23,.59,t);
   color=mix(ink.rgb,vec3(1.),spine*.87);
   alpha*=clamp(.56*exp(-t*t*3.7)+.58*core,0.,1.);
  }else if(mode<1.5){
   // Sharp four-point glint with a long soft shoulder
   float d=length(q),l=abs(q.x*q.y);
   float s=exp(-l*155.)*(1.-smoothstep(.12,.98,d));
   float star=1.-smoothstep(.05,.33,d+l*8.);
   color=mix(color,vec3(1.),star*.96);
   alpha*=clamp(s+exp(-13.*d*d)*.54,0.,1.);
  }else if(mode<2.5){
   float x=dot(q,q);
   color=mix(color,vec3(1.),.75*exp(-31.*x));
   alpha*=exp(-x*4.6)*(1.-smoothstep(.62,1.,x));
  }else if(mode<3.5){
   float r=length(q);
   float a=atan(q.y,q.x+1.e-7);
   float arm=abs(fract(a*1.27323954+.5)-.5);
   float tick=abs(fract(a*15.2788745+.5)-.5);
   float stroke=aa(r-.968,.0065)+.91*aa(r-.788,.004)+.86*aa(r-.292,.005);
   float star=aa(r*(.68+arm*.54)-.541,.007)+aa(r*(.95-arm*.54)-.541,.007);
   float marks=aa(tick,.054)*smoothstep(.837,.856,r)*(1.-smoothstep(.912,.927,r));
   float jewel=aa(abs(r-.861)+arm*.72-.086,.012);
   float detail=aa(r-.89,.004)*smoothstep(.1,.16,arm)*(1.-smoothstep(.42,.455,arm));
   float light=max(stroke,max(star*.95,max(jewel,detail+marks*.88)));
   color=mix(color,vec3(1.),.45*light);
   alpha*=min(1.,light+.3*exp(-14.*abs(r-.96))+.21*exp(-11.*abs(r-.788)));
  }else if(mode<4.5){
   float d=abs(length(q)-.89);
   alpha*=.99*(1.-smoothstep(.002,.016,d))+.42*exp(-33.*d);
   color=mix(color,vec3(1.),.77*exp(-126.*d));
  }else if(mode<5.5){
   // Gold and enamel, with a shifting highlight along the band
   float w=abs(q.y);
   color*=.74+.17*cos(11.*q.x)+.29*q.y;
   color+=.48*vec3(1.,.91,.65)*exp(-66.*(q.y-.43)*(q.y-.43));
   alpha*=1.-smoothstep(.77,1.,w);
  }
  gl_FragColor=vec4(color,clamp(alpha,0.,1.));
 }`
class Strokes {
 constructor(parent,size,held){
  const g=new T.BufferGeometry()
  this.data=new T.InterleavedBuffer(new Float32Array(size*10),10).setUsage(T.DynamicDrawUsage)
  for(const [name,n,k] of [['position',3,0],['uv',2,3],['paint',4,5],['style',1,9]])
    g.setAttribute(name,new T.InterleavedBufferAttribute(this.data,n,k))
  const shader=new T.ShaderMaterial({vertexShader:vtx,fragmentShader:frag,transparent:true,defines:held?{ORRERY:1}:{},
   depthWrite:false,side:T.DoubleSide,depthTest:!held})
  shader.forceSinglePass=true
  this.mesh=new T.Mesh(g,shader)
  this.mesh.renderOrder=held?704:703;this.mesh.frustumCulled=false;this.mesh.visible=false
  parent.add(this.mesh)
  this.cursor=0
  this.tmp=Array.from({length:12},()=>new V())
 }
 begin(a){this.eye=a.camera.position;this.r=a.right;this.u=a.up;this.f=a.forward;this.cursor=0}
 end(){
  this.mesh.visible=this.cursor>0
  this.mesh.geometry.setDrawRange(0,this.cursor/10)
  if(this.cursor){this.data.clearUpdateRanges();this.data.addUpdateRange(0,this.cursor);this.data.needsUpdate=true}
  this.cursor=0
 }
 dispose(){this.mesh.geometry.dispose();this.mesh.material.dispose()}
 v(p,x,y,c,a,k){
  const d=this.data.array,i=this.cursor
  d[i]=p.x;d[i+1]=p.y;d[i+2]=p.z;d[i+3]=x;d[i+4]=y;d[i+5]=c[0];d[i+6]=c[1];d[i+7]=c[2];d[i+8]=a;d[i+9]=k
  this.cursor+=10
 }
 tri(a,b,c,col,z){
  if(this.cursor+30>this.data.array.length)return
  this.v(a,0,0,col,z,6);this.v(b,0,0,col,z,6);this.v(c,0,0,col,z,6)
 }
 strip(a,b,c,d,x,y,col,op,op2,k){
  if(this.cursor+60>this.data.array.length)return
  this.v(a,x,-1,col,op,k);this.v(b,x,1,col,op,k);this.v(c,y,1,col,op2,k)
  this.v(a,x,-1,col,op,k);this.v(c,y,1,col,op2,k);this.v(d,y,-1,col,op2,k)
 }
 // Camera-facing quad or a plane in an arbitrary orthonormal frame
 disk(p,r,col,op,k=1,angle=0,x=this.r,y=this.u,h=r){
  if(r<.0001||op<.002)return
  const [a,b,c,d,R,U]=this.tmp
  R.copy(x).multiplyScalar(r*cos(angle)).addScaledVector(y,r*sin(angle))
  U.copy(y).multiplyScalar(h*cos(angle)).addScaledVector(x,-h*sin(angle))
  a.copy(p).sub(R).sub(U);b.copy(p).sub(R).add(U);c.copy(p).add(R).add(U);d.copy(p).add(R).sub(U)
  this.strip(a,b,c,d,-1,1,col,op,op,k)
 }
 line(A,B,w,col,op,k=0,w2=w,op2=op){
  const [a,b,c,d,R,U]=this.tmp
  R.subVectors(A,B).cross(U.subVectors(A,this.eye)).normalize()
  a.copy(A).addScaledVector(R,-w);b.copy(A).addScaledVector(R,w)
  c.copy(B).addScaledVector(R,w2);d.copy(B).addScaledVector(R,-w2)
  this.strip(a,b,c,d,0,1,col,op,op2,k)
 }
 ribbon(steps,fn,width,col,op,k=0,taper=false){
  if(op<.002)return
  const [a,b,c,d,R,U,P,Q,S]=this.tmp
  const w=t=>width*(taper?min(1,t*6,(1-t)*6):1) * (k===0 ? min(1, .32*(t===0?P:Q).distanceTo(this.eye)) : 1)
  fn(P,0,0)
  fn(Q,1/steps,1)
  R.subVectors(P,Q).cross(U.subVectors(P,this.eye)).normalize()
  a.copy(P).addScaledVector(R,-w(0));b.copy(P).addScaledVector(R,w(0))
  for(let i=1;i<=steps;i++){
   const t=i/steps
   if(i!==steps)fn(S,(i+1)/steps,i+1)
   else S.copy(Q)
   R.subVectors(P,S).cross(U.subVectors(Q,this.eye)).normalize()
   c.copy(Q).addScaledVector(R,w(t));d.copy(Q).addScaledVector(R,-w(t))
   this.strip(a,b,c,d,(i-1)/steps,t,col,op,op,k)
   a.copy(d);b.copy(c);P.copy(Q);Q.copy(S)
  }
 }
 circle(p,x,y,r,w,col,op,phase=0,sweep=TAU,k=0){
  this.ribbon(Math.ceil(8+8*sweep),(q,t)=>{
   const a=phase+t*sweep
   q.copy(p).addScaledVector(x,r*cos(a)).addScaledVector(y,r*sin(a))
  },w,col,op,k,sweep<TAU-.001)
 }
 gem(base,tip,width,col,shine,op){
  const [a,b,c,d,R,U,p]=this.tmp
  p.lerpVectors(base,tip,.37)
  R.subVectors(tip,base)
  U.copy(R).cross(this.f).normalize().multiplyScalar(width)
  a.copy(p).sub(U);b.copy(p).add(U)
  c.copy(p).addScaledVector(U,-.235).addScaledVector(this.f,-.69*width)
  d.copy(p).addScaledVector(U,.32)
  this.tri(a,c,tip,col,op);this.tri(c,b,tip,shine,op*.92)
  this.tri(base,a,c,shine,.86*op);this.tri(base,c,b,col,op)
  this.tri(c,d,tip,pale,op*.61)
 }
}


function relic(g,art){
 const p=art.origin(),[ink,glow]=paints[art.id]
 const u=art.unit*(1+.09*art.charge),t=art.clock,r=g.r,y=g.u
 g.disk(p,u*1.12,ink,.51,2)
 g.disk(p,u,glow,.39,3,-.18*t)
 const ring=(pitch,yaw)=>{
  const x=r.clone().multiplyScalar(cos(yaw)).addScaledVector(y,sin(yaw))
  const axis=y.clone().multiplyScalar(cos(yaw)).addScaledVector(r,-sin(yaw))
  axis.multiplyScalar(cos(pitch)).addScaledVector(g.f,sin(pitch))
  return [x,axis]
 }
 const [x,z]=ring(.89+.41*sin(t*.68),t*.43)
 g.circle(p,x,z,.94*u,.037*u,gold,1,0,TAU,5)
 for(let i=0;i<3;i++){
  const a=t*.41+i*TAU/3
  const p1=p.clone().addScaledVector(x,u*.94*cos(a)).addScaledVector(z,u*.94*sin(a))
  g.disk(p1,u*.23,glow,.97,1,a)
 }
 for(let i=0;i<4;i++){
  const a=-t*.267+i*PI/2,b=a+.733
  const axis=move(new V(),r,cos(b)).addScaledVector(y,sin(b))
  const at=s=>move(p,axis,u*s)
  g.circle(p,r,y,.737*u,.056*u,navy,1,a,1.44,5)
  g.circle(p,r,y,.793*u,.025*u,gold,1,a,1.42,5)
  g.circle(p,r,y,.701*u,.017*u,pale,.96,a+.07,1.23)
  g.gem(at(.584),at(1.027),u*.099,gold,pale,1)
  g.gem(at(.674),at(.928),u*.052,ink,glow,1)
 }
 const o=y.clone().multiplyScalar(cos(.18*sin(t))).addScaledVector(r,.18*sin(t))
 g.gem(move(p,o,-.595*u),move(p,o,.615*u),u*.311,navy,gold,1)
 g.gem(move(p,o,-.513*u),move(p,o,.54*u),u*.238,ink,glow,1)
 g.disk(p,.33*u,glow,.88,1,t)
 g.disk(p,u*(.68+art.charge),ink,.35+.52*art.charge,2)
}
function lightning(g,a,b,s,op,col,width){
 const dir=b.clone().sub(a),len=dir.length()
 if(len<.01)return
 const [x,y]=basis(dir.normalize())
 const steps=min(46,Math.ceil(9+len*1.8))
 function bolt(q,t,i){
  const j=min(.68,len*.075)*sin(PI*t)**.45
  q.lerpVectors(a,b,t).addScaledVector(x,j*(seed(i+s)-.5)).addScaledVector(y,j*(seed(i+7*s)-.5))
 }
 g.ribbon(steps,bolt,width*3.75,col,op*.235)
 g.ribbon(steps,bolt,width*1.22,col,op)
 for(let i=1;i<=4;i++){
  const j=Math.floor(i*steps/5)
  const root=new V()
  bolt(root,j/steps,j)
  const tip=move(root,dir,.09*len).addScaledVector(y,(seed(i+3*s)-.5)*min(3,len*.32)).addScaledVector(x,seed(i+s)-.5)
  g.ribbon(6,(q,t,n)=>q.lerpVectors(root,tip,t).addScaledVector(x,.23*sin(PI*t)*(seed(n+s)-.5)),width*.46,col,op*.72,0,true)
 }
}
function travelFX(g,e){
 const {id,a,b,t,dir,seed:s}=e
 const f=t/e.duration,[col,accent]=paints[id]
 const [x,y]=basis(dir)
 if(id===0){
  const k=clamp(t/e.travel),tail=clamp((t-.178)/e.travel),opacity=1-clamp((t-e.travel)/.18)
  const p=a.clone().lerp(b,k),q=a.clone().lerp(b,tail)
  const size=clamp(p.distanceTo(g.eye)*.32)
  g.line(q,p,.03,col,.01,0,.624*size,opacity)
  for(let i=0;i<4;i++){
   g.ribbon(36,(v,u)=>{
    const angle=TAU*(1.21*u+3.7*t)+i*PI*.5
    const rad=.35*size*sin(u*PI)
    v.lerpVectors(q,p,u).addScaledVector(x,rad*cos(angle)).addScaledVector(y,rad*sin(angle))
   },i%2?.032:.065,i%2?accent:col,opacity,0,true)
  }
  for(let i=0;i<26;i++){
   const r=(seed(i+s)+t*5)%1
   const v=offset(q.clone().lerp(p,1-r),r*cos(i)*.56,r*(seed(i)-.36),r*sin(i)*.52)
   g.disk(v,.031+.15*seed(i),accent,opacity*(1-r),1,i+t)
  }
  if(k<1){
   g.disk(p,.81*size,accent,.97,3,t*7,x,y)
   g.disk(p,1.11*size,col,1,2);g.disk(p,.69*size,accent,1,2);g.disk(p,.83*size,pale,1,1,t*4)
  }
 }else if(id===1){
  const pulse=(1-f)*(.89+.24*cos(48*t))
  let origin=a
  for(const [j,end] of [b,...e.chain].entries()){
   lightning(g,origin,end,s+j+Math.floor(16*t)*.723,pulse,col,j?.066:.105)
   g.disk(end,.68,accent,pulse,1,s)
   g.disk(end,1.03,col,pulse*.79,2)
   origin=end
  }
  if(t<.31){
   const skybolt=offset(b,1.86,9.35,-1.08)
   lightning(g,skybolt,b,s+8.92+Math.floor(22*t),pulse*.94,accent,.093)
  }
 }else if(id===4){
  for(let i=0;i<57;i++){
   const angle=TAU*seed(i+s)
   const radial=(.56+seed(i)*.78)
   const point=move(g.eye,g.r,radial*cos(angle)*1.58).addScaledVector(g.u,radial*sin(angle))
   const end=(1-f)*2.1+.14+seed(i+17.15)*.99
   const peak=move(point,g.f,end),tail=move(point,g.f,end+2.16)
   g.line(tail,peak,.004,i%4?col:accent,.035,0,.013+seed(i)*.025,.88*(1-f))
   g.line(peak,move(point,g.f,end-.21),.013+seed(i)*.025,i%4?col:accent,.88*(1-f),0,0,0)
   if(i%3===0)g.disk(peak,.063,accent,.77*(1-f),1,angle)
  }
 }else{
  for(let i=0;i<2;i++){
   g.ribbon(32,(q,u)=>{
    const m=u*ease(f*2.41)
    const angle=TAU*(u*1.64+t+(.5*i))
    const r=.29*sin(PI*m)
    q.lerpVectors(a,b,m).addScaledVector(x,r*cos(angle)).addScaledVector(y,r*sin(angle))
   },.063,i?col:accent,.88*(1-f),0,true)
  }
 }
}
function winds(g,e,p,col,accent,op){
 const t=e.t
 const h=7.1*op
 for(let i=0;i<12;i++){
  const start=i<4?0:seed(i)*.69
  const length=i<4?1:.41
  const a=t*(i%3+6)+i*1.54
  const strand=(q,s)=>{
   const z=start+s*length,angle=a-z*9.6
   const r=(.54+z*2.61)*(.87+.21*seed(i))*op
   q.copy(p);q.y+=z*h;q.x+=r*cos(angle)+.26*sin(t+z*7);q.z+=r*sin(angle)
  }
  if(i<4)g.ribbon(70,strand,.67,col,op*.17,0,true)
  g.ribbon(i<4?74:28,strand,i<4?.12:.04,i%4?col:accent,op*(i<4?.54:.92),0,true)
 }
 for(let i=0;i<68;i++){
  const u=(seed(71+i)+t*.739)%1,r=op*(1.2+2.4*u),a=t*6.1+i-u*3
  const p1=offset(p,cos(a)*r,h*u,sin(a)*r)
  g.disk(p1,.06+.178*seed(i),i%2?accent:col,.91*sin(PI*u),1,a)
 }
}
function frost(g,e,p,col,accent){
 const t=e.t,grow=ease(t*2.85),fade=smooth((e.duration-t)/.76)
 for(let i=0;i<20;i++){
  const s=seed(i+e.seed),a=TAU*i/20,r=(.55+2.25*s)*grow
  const d=new V(cos(a),0,sin(a)),u=clamp(grow*1.46-s*.48)*fade
  const base=move(p,d,r)
  const tip=move(base,d,(.42+.87*seed(i+17))*u)
  tip.y+=(.52+1.17*seed(i+41))*u
  g.gem(base,tip,(.092+.254*s)*u,col,accent,.77)
  g.line(tip,base,.015,accent,fade,0,.031,.13*fade)
  g.disk(tip,.21+.15*sin(i+t*6),snow,.87*fade,1,t)
 }
}
function blast(g,e){
 const {id,t,b,seed:s,combo}=e
 const [col,accent]=paints[id]
 const p=move(b,sky,.069)
 const d=t/e.duration,energy=combo?1.26:1,R=[4.6,3,3.61,3.57,2.76][id]*energy
 const op=smooth((1-d)*3.6),r=R*(.13+.87*ease(t*2.28)),shine=clamp(1-t*1.91)*smooth(p.distanceTo(g.eye)*.368)
 g.disk(p,r,col,.75*op,3,.37*t,east,south)
 g.disk(p,r*1.16,accent,shine,4,-t,east,south)
 if(combo)g.disk(p,r*1.38,gold,.86*op,3,-.61*t,east,south)
 if(id===2)winds(g,e,p,col,accent,ease(t*1.46)*smooth((3-t)/.63))
 if(id===3)frost(g,e,p,col,accent)
 if(shine){
  g.disk(p,2.6*energy,col,.94*shine,2)
  g.disk(p,2.27,accent,shine*.94,1,t*.98)
  g.disk(p,3.76,accent,shine*.84,2,0,g.r,g.u,.28)
  g.disk(p,r*.739,col,shine*.71,4)
 }
 if(id===0){
  for(let i=0;i<9;i++){
   const a=i*2.41+s,dir=new V(cos(a),0,sin(a))
   g.ribbon(19,(q,u)=>{
    const v=u*(1-d)+d*1.3
    q.copy(p).addScaledVector(dir,v*r*.8)
    q.y+=(4.1*seed(i)+1)*sin(PI*v*.69)*ease(t*3)
   },.115,col,shine*.94,0,true)
  }
 }
 if(id===0&&t<.88){
  for(let i=0;i<20;i++){
   const a=i*3.81+s,h=2.7+seed(i+87)*3.1
   const v=t/.88,r=R*(.34+seed(i+22)*.39)
   const path=(q,u)=>{
    const t1=v*(.61+.39*u)
    q.copy(p);q.y+=h*t1*(1.87-1.79*t1);q.x+=r*ease(t1)*cos(a);q.z+=r*ease(t1)*sin(a)
   }
   g.ribbon(8,path,.05,i%2?col:accent,(1-v)*.89,0,true)
   const pt=new V()
   path(pt,1)
   g.disk(pt,.13+.16*seed(i),accent,1-v*v,1,v*2+i)
  }
 }
 if(t>1.14)return
 for(let i=0;i<(id===0||combo?94:52);i++){
  const a=seed(i+s)*TAU,v=clamp(t/(.42+.72*seed(i+1.42)))
  if(v>=1)continue
  const spread=(.14+.984*seed(i+1.832))*R
  const h=(.52+seed(i+11.02)*3.2)*(id===0?1.31:.78)
  const spark=u=>offset(p,cos(a)*spread*ease(u),h*(1.77*u-u*u*(id===3?.92:1.8)),sin(a)*spread*ease(u))
  const pt=spark(v),c=combo&&i%3===0?gold:i%3?col:accent
  const size=(.084+.236*seed(i+.178))*(1-v*v)
  if(i%3)g.line(spark(max(0,v-.123)),pt,.004,c,.063,0,size*.25,1-v)
  g.disk(pt,size,c,.99-v,1,3*v+i)
 }
}

export {Strokes,blast,travelFX,relic,paints}

