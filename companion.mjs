import * as T from 'three'
import {family} from './family-data.mjs'
import {Plumes} from './plumes.mjs'
import {localLights} from './surface.mjs'
import {indirect} from './light-field.mjs'
import {reach} from './implements.mjs'
const V=T.Vector3,Q=T.Quaternion,M=T.Matrix4,PI=Math.PI,TAU=2*PI
const {clamp,damp,lerp,smoothstep:ss}=T.MathUtils
const up=new V(0,1,0),fore=new V(0,0,1)
const vertex=`
#include <common>
#include <skinning_pars_vertex>
#include <morphtarget_pars_vertex>

attribute float glaze;
varying vec3 p,n,rgb,local;
varying float polish;
void main(){
 #include <beginnormal_vertex>
 #include <morphnormal_vertex>
 #include <begin_vertex>
 #include <morphtarget_vertex>
 
 mat4 skin=skinWeight.x*getBoneMatrix(skinIndex.x)+skinWeight.y*getBoneMatrix(skinIndex.y)+skinWeight.z*getBoneMatrix(skinIndex.z)+skinWeight.w*getBoneMatrix(skinIndex.w);
 mat4 wm=modelMatrix*bindMatrixInverse*skin*bindMatrix;
 p=(wm*vec4(transformed,1.)).xyz;
 n=normalize(mat3(wm)*objectNormal);
 rgb=color;polish=glaze;local=position;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
`
const fragment=`
varying vec3 p,n,rgb,local;
varying float polish;
uniform float dark,amber,overcast;
uniform vec3 sun,restHandA,restHandB;
#ifndef STUDIO
${indirect}
uniform mat4 sunA;
uniform highp sampler2D shadowA,lamps,lampGrid;
uniform vec4 fieldSource;
uniform vec3 fieldTint;
uniform float mapSize,island;
${localLights}
float directSun(vec3 N){
 vec3 a=(sunA*vec4(p+N*.028,1.)).xyz*.5+.5;
 if(max(abs(a.x-.5),abs(a.y-.5))>.482||a.z<.02||a.z>.99)return 1.;
 vec2 d=vec2(.605/mapSize,0.);
 return dot(step(vec4(a.z-.000152),vec4(
  textureLod(shadowA,a.xy+d,0.).r,textureLod(shadowA,a.xy-d,0.).r,
  textureLod(shadowA,a.xy+d.yx,0.).r,textureLod(shadowA,a.xy-d.yx,0.).r)),vec4(.25));
}
#endif
float grain(vec3 q){
 q=fract(q*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float micro(vec3 pos){
 vec3 d=floor(pos),f=fract(pos);
 f=f*f*(3.-2.*f);
 vec3 v=vec3(1.,0.,0.);
 return mix(mix(mix(grain(d),grain(d+v),f.x),mix(grain(d+v.yxz),grain(d+v+v.yxz),f.x),f.y),
            mix(mix(grain(d+v.yzx),grain(d+v+v.yzx),f.x),mix(grain(d+v.yxz+v.yzx),grain(d+1.),f.x),f.y),f.z);
}

float palmShadow(vec3 q,vec3 N){
 vec3 v=q-p;
 float d=max(.001,length(v));
 return (1.-smoothstep(.041,.161,d))*smoothstep(-.43,.64,dot(N,v)/d);
}
void main(){
 vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.),V=normalize(cameraPosition-p);
 vec3 L;
 float sunVis=1.,cover=1.,sky=.15;
 #ifdef STUDIO
 L=normalize(vec3(-.55,1.,.78));
 #else
 L=sun;
 sunVis=directSun(N);
 cover=.54+.46*openSky(p+N*.24+vec3(0.,.25,0.));
 sky=overcast*(1.-dark)*(1.-amber);
 #endif
 float texel=length(fwidth(local));
 float nap=0.,close=1.-smoothstep(.0007,.006,texel);
 if(close>.001&&polish<.31){
  // Stable skin-space microrelief, filtered out in the distance.
  vec3 cell=local*456.;
  nap=micro(cell)-.5;
  vec3 bump=vec3(nap,micro(cell.yzx+13.27)-.5,micro(cell.zxy-29.44)-.5);
  N=normalize(N+close*.071*(bump-N*dot(bump,N)));
 }
 float nh=max(0.,dot(normalize(L+V),N)),nv=clamp(dot(N,V),0.,1.);
 float fres=pow(1.-nv,3.3);
 float diffuse=max(0.,(dot(N,L)+.26)/1.26);
 vec3 bounce=mix(vec3(.379,.261,.17),vec3(.601,.691,.831),N.y*.5+.5);
 vec3 light=bounce*(.94+.18*sky)*cover;
 light+=mix(vec3(.814,.775,.673),vec3(1.035,.529,.299),amber)*diffuse*sunVis*(1.-.86*sky);
 light=mix(light,vec3(.153,.225,.351)*cover+vec3(.202,.176,.162)*diffuse+.102*nv,dark);
 #ifndef STUDIO
 if(island<.5&&(dark>.01||amber>.06)){
   vec3 lamp=artificial(p,N);
   light+=lamp/(1.+.86*lamp)*(.805*dark+.293*amber);
 }
 if(fieldSource.w>.01){
  vec3 d=fieldSource.xyz-p;
  light+=fieldTint*min(.729,fieldSource.w/(1.+dot(d,d)*1.19))*(.38+.5*max(0.,dot(N,normalize(d))));
 }
 #endif
 vec3 color=rgb*light;
 
 // Palm contact darkens the belly, never the fingers. Warm indirect
 // scatter in the terminator keeps highlights and shadow tint separate.
 if(abs(polish-.19)<.0005){
  color*=1.-.395*max(palmShadow(restHandA,N),palmShadow(restHandB,N));
 }
 if(polish<.29){
  float soft=max(0.,1.-abs(dot(N,L)+.146)*2.07);
  color+=rgb*vec3(.1,.054,.014)*soft*soft*(1.-dark)*sunVis;
 }
 float wax=pow(nh,mix(27.,113.,polish));
 color+=vec3(.978,.972,1.)*wax*(.031+.052*polish)*sunVis*(1.-.83*dark);
 float edge=pow(max(dot(N,normalize(vec3(.64,.63,-.58))),0.),2.38);
 color+=vec3(.947,.818,.493)*(.14*edge+.099*fres)*(1.-dark);
 color+=vec3(.22,.514,.861)*fres*.36*dark;
 if(polish>.6){
  float dotLight=max(dot(N,normalize(V+vec3(-.61,.87,.65))),0.);
  color+=vec3(.89,.942,1.)*(pow(dotLight,146.)*.411+.119*fres);
  vec3 reflected=reflect(-V,N);
  float glint=smoothstep(.953,.993,dot(reflected,normalize(vec3(-.78,.94,.52))));
  float strip=smoothstep(.983,.998,dot(reflected,normalize(vec3(.85,.37,.68))));
  color+=vec3(.798,.951,1.)*(.174*glint+.232*strip+.029*smoothstep(.27,.94,reflected.y))*(1.-.65*dark);
  if(polish>1.05)color+=vec3(.741,.79,.8)*smoothstep(1.05,1.2,polish);
 }else{
  color*=1.+(nap*.055+(grain(floor(local*1243.))-.5)*.054)*close;
  color+=vec3(1.,.826,.448)*fres*(.057+.061*nap*close)*(1.-dark);
 }
 color*=1.-.31*(1.-smoothstep(.007,.118,local.y));
 // Compress sunlit highlights without bleaching the lemon pigment.
 vec3 hot=max(vec3(0.),color-.747);
 color-=hot-hot/(1.+3.35*hot);
 color=pow(max(color,vec3(0.)),vec3(.455));
 #ifdef STUDIO
 gl_FragColor=vec4(color,1.);
 #else
 gl_FragColor=vec4(color,0.);
 #endif
}`

// One rig for game, wardrobe and the portable model. Bone axes are aligned
// in the bind pose, so each end effector can use the same two-link solve.
export class Companion{
 constructor(world=null,{portrait=false,id,model}={}){
  const {geo,bones,nodes,bind}=model
  this.id=id;this.pet=family[id];this.height=this.pet.height;this.portrait=portrait
  this.nodes=nodes;this.bones=bones;this.bind=bind
  this.g=new T.Group();this.g.name=this.pet.name
  const u=world?.u
  const material=!world?new T.MeshStandardMaterial({vertexColors:true,roughness:.572,metalness:0,side:T.DoubleSide}):
   new T.ShaderMaterial({defines:portrait?{STUDIO:1}:{},vertexColors:true,side:T.DoubleSide,
    uniforms:{restHandA:{value:new V(0,300,0)},restHandB:{value:new V(0,300,0)},sun:u.sun,dark:portrait?{value:0}:u.dark,amber:portrait?{value:0}:u.amber,overcast:u.overcast,skyField:u.skyField,skyBounds:u.skyBounds,
    island:u.island,sunA:u.sunA,mapSize:u.mapSize,shadowA:u.shadowA,lamps:u.lamps,lampGrid:u.lampGrid,fieldSource:u.fieldSource,fieldTint:u.fieldTint},
    vertexShader:vertex,fragmentShader:fragment})
  material.name=this.pet.name+' · 柔光'
  this.mesh=new T.SkinnedMesh(geo,material)
  this.mesh.name=id[0].toUpperCase()+id.slice(1);this.mesh.frustumCulled=false
  this.g.add(this.mesh);this.mesh.add(nodes.root)
  this.mesh.bind(new T.Skeleton(bones))
  this.u={blink:{value:0}}
  this.time=0;this.speed=0;this.phase=0;this.air=0;this.crouch=0;this.laughAt=-100;this.laughing=0
  this.crawl=false;this.swim=0;this.finish=0;this.step=0
 }
 equip(finish,portrait=false){
  this.finish=finish
  if(finish&&!this.wings){
   this.wings=new Plumes(this,portrait)
   this.wings.mesh.position.set(0,.012,-.228)
  }
  this.wings?.select(finish)
 }
 mix(kind,time,weight=1){
  if(kind==='carry')this.nodes.spine_03.rotateY(-.092*weight)
 }
 laugh(){this.laughAt=this.time;this.laughing=1}
 motion(dt,t,speed,air=false,swim=false,stepDir=1,armed=false){
  this.time=t
  this.speed=damp(this.speed,speed,13,dt)
  this.air=damp(this.air,+air,17,dt)
  this.swim=damp(this.swim,+swim,13,dt)
  this.crouch=damp(this.crouch,+(this.crawl&&!armed&&!air&&!swim),10,dt)
  const stride=clamp(this.speed/4.82,0,1)
  this.phase=(this.phase+stepDir*dt*clamp(.54+.269*this.speed,.54,2.74)*(1-.231*this.crouch))%1
  const e=t-this.laughAt
  const laugh=armed||e<0?0:ss(e,0,.231)*(1-ss(e,2.28,2.94))
  this.laughing=laugh
  const blink=Math.max(0,1-Math.abs((t+1.143)%4.76-.114)/.079)
  this.u.blink.value=blink
  this.animate(t,this.phase*TAU,stride,this.crouch,laugh,e,this.air,this.swim,blink)
 }
 pose(g,dt){
  const t=g.sceneTime,s=g.sim,gear=g.gear,armed=gear?.active&&!g.walkers?.conversing
  const busy=armed||g.inHand||g.arcana.active||g.items.held||g.throwing||!!g.trials.kind
  const backward=armed&&s.vel.x*Math.sin(g.yaw)+s.vel.z*Math.cos(g.yaw)>.7
  this.g.rotation.y=PI

  this.motion(dt,t,g.speed||0,!s.grounded,s.swim,backward?-1:1,!!busy)
  const show=this.laughing*(1-ss(this.speed,.035,.869))
  if(show>.001){
   const turn=g.yaw-g.student.group.rotation.y
   this.g.rotation.y+=show*(PI+Math.atan2(Math.sin(turn),Math.cos(turn)))
  }
  if(this.wings){
   this.wings.mesh.visible=!!this.finish&&!g.tourMode
   this.wings.tick(t,this.air+.15*this.speed,s.swim?.34:armed?.704:1)
  }
  if(busy&&!s.swim){
   const wand=armed&&gear.index===2,dip=wand&&gear.slashAge<.72?Math.sin(PI*gear.slashAge/.72):0
   this.nodes.head.rotateX(-g.pitch*.264)
   this.nodes.spine_03.rotateY(dip*.617)
   const hand=(side,x,y,z)=>reach(this,side,this.g.localToWorld(new V(x,y,z)))
   if(wand)hand('r',-.455+.31*dip,1.016+.158*Math.sin(dip*PI)-.213*dip,.322+dip*.119)
   else if(!g.trials.kind||g.arcana.active)hand('r',-.252,1.044,.456)
   if(g.inHand){
    for(const k of [-1,1]){
     const goal=new V(k*.153,-.027,.029).applyAxisAngle(up,g.yaw).add(g.handBall)
     reach(this,k===1?'r':'l',goal)
    }
   }
  }
 }
 dispose(){
  this.wings?.dispose();this.mesh.skeleton.dispose()
  this.mesh.geometry.dispose();this.mesh.material.dispose();this.g.removeFromParent()
 }
}
