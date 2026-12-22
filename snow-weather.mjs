import * as T from 'three'

// Rain shadows are vertical. The directional sun shadow is unrelated and
// also disappears at night. Share one stable plan across the ground and flakes.
const projection=`
uniform highp sampler2D snowDepth;
uniform mat4 snowTop;
float overhead(vec3 world,float clearance){
 vec3 q=(snowTop*vec4(world,1.)).xyz*.5+.5;
 if(any(greaterThan(abs(q.xy-.5),vec2(.499))))return 1.;
 float roof=textureLod(snowDepth,q.xy,0.).r;
 return 1.-smoothstep(clearance,clearance+.22,(q.z-roof)*400.);
}
`

// World-space drift, softened as the crystal size falls below one pixel.
// Roads take less powder, turf retains a light dusting and the track collects
// a lip of snow along its two shoulders. Dimensions are from sport.py.
export const snowLayer=projection+`
float snowLayer(vec3 p,vec3 n,int kind,float sky,float dist,vec2 leaf){
 float slope=smoothstep(.32,.93,n.y);
 float open=overhead(p,.34);
 float shelter=smoothstep(.13,.65,sky)*open;
 vec2 q=p.xz*mat2(.86,.51,-.51,.86);
 float drift=noise(q*vec2(.051,.183))*.57+noise(q*.179)*.43;
 float patchiness=drift*.38+noise(q*.376)*.30+noise(q*.94)*.21+noise(q*2.6)*.11;
 float detail=1.-smoothstep(18.,94.,dist);
 if(detail>0.)patchiness+=detail*(noise(q*7.1)-.5)*.12;
 float amount=0.;
 if(kind==5){
  float tips=leaf.y>=2.&&leaf.y<=3.01?leaf.y-2.:0.;
  float fleck=noise(p.xz*2.41+p.y*.67);
  amount=mix(.24,.92,open)*smoothstep(.14,.76,n.y)
      *smoothstep(.28,.66,patchiness*.57+fleck*.43-.14*tips);
 }else if(kind==23){
  amount=slope*shelter*(.065+.26*smoothstep(.33,.77,patchiness));
 }else if(kind==11){
  vec2 delta=abs(p.xz-vec2(122.,-247.));
  float ring=length(vec2(delta.x,max(0.,delta.y-42.18)));
  float edge=smoothstep(45.,49.,ring+2.*patchiness-1.)+1.-smoothstep(34.,37.,ring);
  float trail=noise(vec2(ring*.46,p.x*.061+p.z*.008))*.55+patchiness*.45;
  amount=slope*shelter*(.023+edge*.32+smoothstep(.48,.79,trail)*.245);
 }else{
  bool paving=kind==6||kind==7||kind==10||kind==18||kind==20||kind==21;
  float hold=kind==6?-.037:paving?.026:.116;
  if(p.y>5.88)hold=.225;
  if(kind==4||kind==16||kind==19)hold=.17;
  if(kind==4)shelter=mix(.41,1.,open)*smoothstep(.1,.59,sky);
  if(materialKey==groundId&&p.y>1.33)slope*=.34+.47*drift;
  if(kind==8||kind==22)shelter*=.52;
  // A pair of wheel ruts on the approach road.
  if(kind==6&&abs(p.x-18.1)<15.&&p.z>133.&&p.z<300.){
    float marks=abs(fract((p.x-18.1)*.25+.018*sin(p.z*.31))-.5);
    hold-=.11*(1.-smoothstep(.022,.086,marks));
  }
  float margin=.108-.047*detail;
  amount=slope*shelter*smoothstep(.475-margin,.53+margin,patchiness+hold);
 }
 return amount;
}
`

export function makeSnow(sceneUniforms){
 const seeds=new Float32Array(12000*3),g=new T.BufferGeometry()
 let state=91407
 for(let i=0;i<seeds.length;i++){
  state=(Math.imul(state,1664525)+1013904223)>>>0
  seeds[i]=state/4294967296
 }
 g.setAttribute('position',new T.BufferAttribute(seeds,3))
 const snowDepth={value:null},snowTop={value:new T.Matrix4()}
 Object.assign(sceneUniforms,{snowDepth,snowTop})
 const u={clock:{value:0},anchor:{value:new T.Vector3()},pixels:{value:1},darkness:{value:0},
  snowDepth,snowTop,lamps:sceneUniforms.lamps,lampGrid:sceneUniforms.lampGrid}
 const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthTest:true,depthWrite:false,
 vertexShader:projection+`
 uniform highp sampler2D lamps,lampGrid;
 uniform float clock,pixels,darkness;
 uniform vec3 anchor;
 varying float alpha;
 varying vec3 tint;
 void main(){
  vec3 s=position;
  float size=gl_VertexID<900?10.:(gl_VertexID<4300?23.:44.);
  float phase=41.*s.y+24.*s.x, r=fract(39.817*s.x+1.372*s.y);
  float breeze=clock*.49+sin(.63*clock)*.267;
  vec3 drift=vec3(breeze+.244*sin(.97*clock+phase),-clock*(.32+.81*r)+.082*sin(1.71*clock+phase),clock*.156+.283*cos(.71*clock+phase));
  vec3 v=mod(s*size+drift-anchor+.5*size,size)-.5*size;
  vec3 world=anchor+v;
  vec4 p=viewMatrix*vec4(world,1.);
  float d=-p.z;
  alpha=smoothstep(.38,1.5,d)*(1.-smoothstep(.34,.49,length(v)/size));
  if(alpha<.001||overhead(world,.018)<.6){
   gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;
  }
  float diameter=pixels*(.008+.024*r*r)*(.92+.17*cos((2.47+r*4.11)*clock+phase))/d;
  gl_PointSize=clamp(1.+diameter,1.,10.);
  alpha*=min(.74,diameter*.61)*mix(.66,1.,darkness);
  tint=mix(vec3(.97,.99,1.),vec3(.78,.87,1.),darkness);
  ivec2 tile=ivec2(floor(world.xz*.125))+ivec2(128);
  if(darkness>.05&&all(greaterThanEqual(tile,ivec2(0)))&&all(lessThan(tile,ivec2(256)))){
   vec2 ids=texelFetch(lampGrid,tile,0).rg;
   float light=0.;
   for(int i=0;i<2;i++){
    int id=int(ids[i]+.5);
    if(id==0)break;
    vec4 bulb=texelFetch(lamps,ivec2(id,0),0);
    vec3 l=bulb.xyz-world;
    light+=bulb.w/(2.+dot(l,l))*.29;
   }
   tint=mix(tint,vec3(1.,.889,.714),min(1.,light)*darkness);
   alpha*=min(1.3,1.+light*.38);
  }
  gl_Position=projectionMatrix*p;
 }`,
 fragmentShader:`
 varying float alpha;
 varying vec3 tint;
 void main(){
  float a=(1.-smoothstep(.08,.49,length(gl_PointCoord-.5)))*alpha;
  if(a<.013)discard;
  gl_FragColor=vec4(tint,a);
 }`
 })
 const points=new T.Points(g,m)
 points.visible=false;points.frustumCulled=false;points.renderOrder=560
 let roof,revision
 function capture(studio,edits){
  if(roof&&revision===edits)return
  const {r,campus,scene,shadowMaterial,quality}=studio
  if(!roof){
   // Include the station canopy at z=809 without reducing campus precision.
   const size=quality<2?1024:1536,height=Math.min(size*13/8,r.capabilities.maxTextureSize)
   roof=new T.WebGLRenderTarget(size,height,{format:T.RedFormat,depthTexture:new T.DepthTexture(size,height,T.UnsignedIntType)})
   snowDepth.value=roof.depthTexture
  }
  const cam=new T.OrthographicCamera(-512,512,832,-832,.1,400.1)
  cam.position.set(0,240,192);cam.up.set(0,0,-1);cam.lookAt(0,0,192);cam.updateMatrixWorld()
  snowTop.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  const hide=scene.children.filter(o=>o!==campus.group&&o.visible)
  if(campus.water.visible)hide.push(campus.water)
  const previous=scene.overrideMaterial,pass=r.getRenderTarget()
  try{
   for(const o of hide)o.visible=false
   campus.arrange(cam,1,true,true)
   scene.overrideMaterial=shadowMaterial
   r.setRenderTarget(roof);r.render(scene,cam)
   revision=edits
  }finally{
   r.setRenderTarget(pass);scene.overrideMaterial=previous
   for(const o of hide)o.visible=true
  }
 }
 return {points,capture,update(camera,t,pixelHeight,night,quality){
  g.setDrawRange(0,quality<2?5500:seeds.length/3)
  u.clock.value=t;u.anchor.value.copy(camera.position)
  u.pixels.value=pixelHeight*.5/Math.tan(camera.fov*Math.PI/360)
  u.darkness.value=night
 }}
}
