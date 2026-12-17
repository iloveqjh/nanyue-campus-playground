import * as T from 'three'

// Cosmetic weather only; no changes to geometry, collisions or game rules.
export function makeSnow(){
 const n=2500,g=new T.BufferGeometry(),seeds=new Float32Array(n*3)
 let state=91407
 for(let i=0;i<seeds.length;i++){
  state=(Math.imul(state,1664525)+1013904223)>>>0
  seeds[i]=state/4294967296
 }
 g.setAttribute('position',new T.BufferAttribute(seeds,3))
 const u={clock:{value:0},anchor:{value:new T.Vector3()},pixels:{value:1},darkness:{value:0}}
 const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthTest:true,depthWrite:false,
 vertexShader:`
 uniform float clock,pixels,darkness;
 uniform vec3 anchor;
 varying float alpha;
 void main(){
  vec3 s=position, box=vec3(42.,26.,42.);
  vec3 drift=vec3(clock*.64+sin(clock*.75+s.x*41.)*.85,-clock*(.64+s.z*.83),clock*.25+sin(clock*.49+s.z*53.)*.64);
  vec3 v=mod(s*box+drift-anchor+box*.5,box)-box*.5;
  vec4 p=viewMatrix*vec4(anchor+v,1.);
  float d=max(.1,-p.z);
  alpha=smoothstep(.38,1.6,d)*(1.-smoothstep(11.,24.,length(v)))*mix(.42,.72,s.y);
  gl_PointSize=clamp(.12*pixels*mix(.61,1.28,s.x)/d,1.,8.);
  gl_Position=projectionMatrix*p;
 }`,
 fragmentShader:`
 uniform float darkness;
 varying float alpha;
 void main(){
  vec2 q=gl_PointCoord-.5;
  float a=(1.-smoothstep(.08,.49,length(q)))*alpha;
  if(a<.013)discard;
  gl_FragColor=vec4(mix(vec3(.85,.94,1.),vec3(.71,.82,.98),darkness),a);
 }`
 })
 const points=new T.Points(g,m)
 points.visible=false;points.frustumCulled=false;points.renderOrder=560
 return {points,update(camera,t,pixelHeight,night){
  u.clock.value=t;u.anchor.value.copy(camera.position)
  u.pixels.value=pixelHeight*.5/Math.tan(camera.fov*Math.PI/360)
  u.darkness.value=night
 }}
}
