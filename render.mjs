import * as T from 'three'
import {makeSnow} from './snow-weather.mjs'
import {region} from './landscape.mjs'
import {loadCampus,clamp} from './packet.mjs'
import * as S from './surface.mjs'
import {sportPaint,surfaceType} from './natural.mjs'
import {Turf,leafSpray,detailTrees,Visitors} from './botany.mjs'
const V=T.Vector3,M=T.Matrix4
const uniforms=names=>Object.fromEntries(names.split(' ').map(k=>[k,{value:null}]))
const set=(u,table)=>{for(const [k,v] of Object.entries(table))u[k].value=v}
const rgb=hex=>new T.Color('#'+hex)
function table(data,w,h){
 const tex=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType)
 tex.magFilter=tex.minFilter=T.NearestFilter;tex.needsUpdate=true
 return tex
}
function lamps(data){
 // Keep the eight strongest local sources per 8 m cell. The shader tests height and light direction.
 const w=data.length+1,buffer=new Float32Array(w*12)
 const grid=new Float32Array(256*256*8),weights=new Float32Array(grid.length)
 const add=(i,j,value)=>{
  const k=(i>>2)*256*256*4+4*j+(i&3)
  return k
 }
 for(let i=0;i<data.length;i++){
  const [label,p,hex,power,type,size,dir]=data[i]
  const id=i+1
  const energy=Math.min(145,power*(type==='AREA'?.042:.053))
  const width=Math.min(56,Math.max(.42,size*size*.24))
  buffer.set([...p,energy],4*id);buffer.set([...rgb(hex),width],4*(w+id));buffer.set([...dir,type==='AREA'?.93:0],4*(w*2+id))
  const radius=Math.min(6,Math.max(2,Math.ceil(Math.sqrt(energy*45)/8)))
  for(let u=-radius;u<=radius;u++)for(let v=-radius;v<=radius;v++){
   const x=Math.floor(p[0]/8)+128+u,z=Math.floor(p[2]/8)+128+v
   if(x<0||x>255||z<0||z>255)continue
   const a=x+z*256
   const dx=p[0]-((x-128)*8+4),dz=p[2]-((z-128)*8+4)
   const score=energy/(dx*dx+dz*dz+width+1.7)
   for(let k=0;k<8;k++){
    const j=add(k,a)
    if(score<weights[j])continue
    for(let l=7;l>k;l--){
     const n=add(l,a),m=add(l-1,a)
     weights[n]=weights[m];grid[n]=grid[m]
    }
    weights[j]=score;grid[j]=id;break
   }
  }
 }
 return {lamps:table(buffer,w,3),lampGrid:table(grid,256,512)}
}
function target(w,h,depth,samples=0){
 const t=new T.WebGLRenderTarget(w,h,{samples,depthBuffer:true,stencilBuffer:false})
 if(depth){
  t.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType)
  t.depthTexture.magFilter=t.depthTexture.minFilter=T.NearestFilter
 }
 return t
}
const sizes=[[896,1536,.7,0,.54],[1536,2048,.91,2,.865],[2048,3072,1,4,1.06],[3072,4096,1.13,4,1.35]]
function cascade(size){
 const shadow=target(size,size,true)
 const cam=new T.OrthographicCamera(-1,1,1,-1,.7,3200)
 const mat=new M()
 return {shadow,cam,mat}
}
export class Studio{
 constructor(canvas,buffer,maps){
  const r=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false,stencil:false,preserveDrawingBuffer:false})
  this.r=r;r.autoClear=true;r.info.autoReset=false
  this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(62,1,.09,28400)
  this.u=uniforms('dark amber tick fidelity sun eye focus fieldSource fieldTint fieldBand ripples nearbyMap nearbyWeight palette shadowA shadowB sunA sunB lamps lampGrid mapSize bigSize mirror reflectMap reflectMatrix reflectOn')
  const u=this.u
  Object.assign(u,maps.irradiance(r.getContext()))
  u.weave={value:maps.weave};u.brushed={value:maps.brushed}
  u.surfaces={value:maps.surfaces};u.skies={value:maps.skies}
  u.skyYaw={value:maps.yaw};u.overcast={value:.18};u.wetGround={value:0};u.snowCover={value:0}
  this.snow=makeSnow(u);this.scene.add(this.snow.points);this.snowfall=false
  const land=new T.DataTexture(new Uint8Array(maps.land),512,512,T.RGFormat)
  land.magFilter=land.minFilter=T.LinearFilter
  land.needsUpdate=true
  u.land={value:land}
  const district=new T.DataTexture(new Uint8Array(maps.district),1024,1024,T.RGFormat)
  district.generateMipmaps=true;district.magFilter=T.LinearFilter;district.minFilter=T.LinearMipmapLinearFilter
  district.needsUpdate=true
  u.district={value:district}
  u.sprays={value:leafSpray()}
  u.netHit={value:new T.Vector4(0,0,0,-1e3)}
  u.island={value:0}
  this.shader=new T.ShaderMaterial({uniforms:u,vertexShader:S.vertex,fragmentShader:S.surface,side:T.DoubleSide})
  this.shader.defaultAttributeValues.normal=[0,0,0]
  this.shader.defaultAttributeValues.matId=[0];this.shader.defaultAttributeValues.clothUV=[0,0]
  this.shadowMaterial=new T.ShaderMaterial({vertexShader:S.depthV,fragmentShader:S.depthF,uniforms:{sprays:u.sprays},side:T.DoubleSide,colorWrite:false})
  this.shadowMaterial.defaultAttributeValues.clothUV=[0,0]
  this.sky=new T.Mesh(new T.SphereGeometry(1,42,20),new T.ShaderMaterial({vertexShader:S.skyV,fragmentShader:S.skyF,uniforms:u,depthWrite:false,side:T.BackSide,depthFunc:T.LessEqualDepth}))
  this.sky.frustumCulled=false;this.sky.renderOrder=500;this.scene.add(this.sky)
  const displayGlass=new T.ShaderMaterial({uniforms:u,vertexShader:S.showcaseV,fragmentShader:S.showcaseF,transparent:true,forceSinglePass:true,depthWrite:false,side:T.DoubleSide})
  this.campus=loadCampus(buffer,{main:this.shader,water:this.shader,displayGlass})
  u.groundId={value:this.campus.metadata.materials.findIndex(m=>m[0]==='05 · 山林与近郊')}
  this.outskirts=region(this.campus,this.shader,u.groundId.value,maps.outer)
  detailTrees(this.campus)
  this.scene.add(this.campus.group)
  this.sun=new V(-.54,.724,.433).normalize()
  this.aim=new V()
  this.skyTime=0;this.focus=new T.Vector4(0,0,0,-1)
  this.mirrorCam=new T.PerspectiveCamera();this.mirrorMat=new M()
  this.mirrorTarget=target(640,420,false)
  this.nearby=[0,1].map(()=>new T.WebGLCubeRenderTarget(384,{depthBuffer:true,minFilter:T.LinearFilter,magFilter:T.LinearFilter}))
  this.probe=new T.CubeCamera(.58,628,this.nearby[0])
  this.probe.coordinateSystem=r.coordinateSystem;this.probe.updateCoordinateSystem()
  this.probePos=new V(1e4,0,0);this.probeFace=-1;this.probeFront=0;this.probeLight=-2;this.probeEdits=-1
  this.colors=table(new Float32Array(1024*12),1024,3)
  set(u,{dark:0,amber:0,fieldSource:new T.Vector4(0,0,0,0),fieldTint:new T.Color(),fieldBand:new T.Vector2(),nearbyMap:null,nearbyWeight:0,tick:0,fidelity:1,sun:this.sun,focus:this.focus,palette:this.colors,
   mirror:0,reflectOn:0,reflectMatrix:this.mirrorMat,reflectMap:this.mirrorTarget.texture,eye:this.camera.position,...lamps([...this.campus.metadata.lights,
    ['积木塔 · 侧光',[137.9,6.2,-217.5],'ffdbb0',945,'AREA',3.5,[.42,-.89,-.16]],
    ['积木塔 · 轮廓',[144.5,4.5,-222.9],'abcdfc',617,'AREA',3.3,[-.34,-.83,.438]],
    ['实验台 · 天光',[130,6.2,-254],'fef3e0',872,'AREA',3.7,[.27,-.91,-.23]],
    ['练习区 • 场灯 A',[105,8.9,-239],'ffedcb',1600,'AREA',4.6,[.45,-.891,.059]],
    ['练习区 • 场灯 B',[119,7.9,-239],'ccdfff',1550,'AREA',4.1,[-.5,-.866,.07]]
   ])})
  this.frameCount=0;this.lastShadow=new V(1e4,0,0)
  this.lastEdits=-1;this.paletteLength=-1
  this.postScene=new T.Scene();this.flat=new T.Camera()
  this.pu=uniforms('sceneColor sceneDepth px clip dark amber fidelity shock shockTint')
  set(this.pu,{shock:new T.Vector4(0,0,0,0),shockTint:new T.Color()})
  this.pu.px.value=new T.Vector2(1,1);this.pu.clip.value=new T.Vector2(.09,28400)
  this.postScene.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:this.pu,vertexShader:S.postV,fragmentShader:S.postF,depthTest:false,depthWrite:false})))
  this.extras=[];this.turf=new Turf(this);this.visitors=new Visitors(this);this.setQuality(2)
 }
 palette(){
  const data=this.campus.metadata.materials
  if(this.paletteLength===data.length)return
  this.paletteLength=data.length
  if(data.length>1024)throw Error('材质超出调色板容量')
  const ar=this.colors.image.data
  for(let i=0;i<data.length;i++){
   const [name,s,type,day,e,glow,metal,rough]=data[i]
   const glass=type===0&&/^NY_/.test(name)&&rough<.2&&metal>.4&&glow>.2
   ar.set([...rgb(sportPaint.get(name)??s),glass?2:surfaceType(name,type,metal,rough)],i*4)
   ar.set([...rgb(e),glow],(1024+i)*4)
   // Some legacy glass panes use opaque shading. Keep their finish, skip snow.
   const flag=glass?-1:/玻璃|水面|雪檐|积雪/.test(name)?-.25:name==='互动'?1:0
   ar.set([day,metal,rough,flag],(2048+i)*4)
  }
  this.colors.needsUpdate=true
 }
 setQuality(level){
  this.quality=level
  const [a,b,ratio,samples,detail]=sizes[level]
  if(this.near){this.near.shadow.dispose();this.far.shadow.dispose();this.frame.dispose()}
  this.near=cascade(a);this.far=cascade(b)
  this.frame=target(16,16,true,samples)
  this.ratio=ratio;this.detail=detail
  set(this.u,{shadowA:this.near.shadow.depthTexture,shadowB:this.far.shadow.depthTexture,sunA:this.near.mat,sunB:this.far.mat,mapSize:a,bigSize:b,fidelity:detail})
  set(this.pu,{sceneColor:this.frame.texture,sceneDepth:this.frame.depthTexture,fidelity:detail})
  this.resize();this.invalidate()
 }
 resize(){
  const dims=this.r.domElement.getBoundingClientRect()
  if(!dims.width||!dims.height)return
  const scale=Math.min(1.5,window.devicePixelRatio,Math.sqrt((this.quality<2?1980000:3210000)/(dims.width*dims.height)))*this.ratio
  const w=Math.max(2,Math.round(dims.width*scale)),h=Math.max(2,Math.round(dims.height*scale))
  this.r.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
  this.pu.px.value.set(1/w,1/h)
  this.frame.setSize(w,h)
  const side=[.25,.34,.49,.61][this.quality]
  this.mirrorTarget.setSize(Math.round(w*side),Math.round(h*side))
  this.lastMirror=null
 }
 invalidate(){this.farDirty=true;this.lastShadow.x=1e5;this.lastMirror=null}
 time(amount){
  const dark=T.MathUtils.smoothstep(amount,.50,.993)
  const amber=(1-T.MathUtils.smoothstep(amount,.51,.98))*T.MathUtils.smoothstep(amount,.02,.5)
  const t=Math.min(1,amount*1.92)
  const lake=this.lakeSun&&amount>=.25&&amount<.75
  const sky=this.clearSnow
  const sun=sky&&this.u.snowCover.value>0&&Math.abs(amount-sky.time)<.04?sky.sun:null
  if(Math.abs(t-this.skyTime)>.025||lake!==this.wasLake||sun!==this.shotSun){
   this.skyTime=t;this.wasLake=lake;this.shotSun=sun
   // Match the direction of the sun and its reflection in the lake shot.
   if(sun)this.sun.fromArray(sun).normalize()
   else if(lake)this.sun.set(-.86,.149,-.49).normalize()
   else this.sun.set(-.54-t*.21,.724-.583*t,.433-.135*t).normalize()
   this.invalidate()
  }
  set(this.u,{dark,amber});set(this.pu,{dark,amber})
 }
 sunPass(pass,focus,extent,far){
  const {shadow,cam,mat}=pass
  const depth=far?1200:390
  cam.left=cam.bottom=-extent;cam.top=cam.right=extent;cam.far=depth*2
  cam.position.copy(focus).addScaledVector(this.sun,depth);cam.lookAt(focus);cam.updateMatrixWorld()
  // Lock orthographic shadow texels to the ground to avoid crawling edges during a walk.
  cam.updateProjectionMatrix()
  const origin=new V().project(cam).multiplyScalar(shadow.width/2)
  cam.projectionMatrix.elements[12]+=(Math.round(origin.x)-origin.x)*2/shadow.width
  cam.projectionMatrix.elements[13]+=(Math.round(origin.y)-origin.y)*2/shadow.height
  mat.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  this.scene.overrideMaterial=this.shadowMaterial;this.sky.visible=false;this.campus.water.visible=false
  if(!this.island){
   if(far)this.campus.arrange(this.camera,this.detail,true,false)
   else this.campus.arrange(this.camera,this.detail*.8,false,true,cam)
  }
  for(const x of this.extras)if(x!==this.island?.foes)x.visible=false
  this.r.setRenderTarget(shadow);this.r.render(this.scene,cam)
  this.scene.overrideMaterial=null;this.sky.visible=true;this.campus.water.visible=true
 }
 localGlass(t){
  // Update one direction per frame. Only publish a complete probe, never a partial cube.
  const {camera,u,probe,campus,scene,r}=this,eye=camera.position
  const lightKey=u.dark.value+.5*u.amber.value
  const dist=this.probePos.distanceTo(eye)
  if(eye.y>85||this.quality<2){
   u.nearbyWeight.value=0;this.probeFace=-1
   return
  }
  if(this.probeFace===-1&&(dist>13||Math.abs(this.probeLight-lightKey)>.13||this.probeEdits!==this.lastEdits)){
   this.probeFace=0;probe.position.copy(eye)
   this.nextLight=lightKey;this.nextChange=this.lastEdits
   probe.updateMatrixWorld()
  }
  if(this.probeFace!==-1){
   if(probe.position.distanceTo(eye)>28){
    this.probeFace=0;probe.position.copy(eye);probe.updateMatrixWorld()
    this.nextLight=lightKey;this.nextChange=this.lastEdits
   }
   const target=this.nearby[1-this.probeFront],index=this.probeFace,cam=probe.children[index]
   const hide=scene.children.filter(m=>m!==campus.group&&m!==this.sky&&m.visible)
   for(const m of hide)m.visible=false
   campus.arrange(camera,.35,false,true,cam)
   const keep=this.focus.w;this.focus.w=-1
   set(u,{nearbyWeight:0,nearbyMap:null,eye:probe.position,reflectOn:0})
   r.setRenderTarget(target,index);r.render(scene,cam)
   for(const m of hide)m.visible=true
   this.focus.w=keep
   this.probeFace++
   if(this.probeFace===6){
    this.probeFront=1-this.probeFront;this.probeFace=-1
    this.probePos.copy(probe.position);this.probeLight=this.nextLight;this.probeEdits=this.nextChange;this.freshAt=t
   }
   set(u,{nearbyMap:this.freshAt==null?null:this.nearby[this.probeFront].texture,eye:camera.position})
  }
  u.nearbyWeight.value=this.freshAt==null?0:
   (1-T.MathUtils.smoothstep(Math.abs(this.probeLight-lightKey),.18,.59))*(1-T.MathUtils.smoothstep(dist,16,37))
 }
 mirrorView(waterH){
  const camera=this.camera,p=camera.position,c=this.mirrorCam
  c.copy(camera,false);c.up.set(0,-1,0)
  c.position.y=2*waterH-p.y
  const dir=camera.getWorldDirection(new V());dir.y*=-1
  c.lookAt(c.position.clone().add(dir))
  c.updateMatrixWorld()
  this.mirrorMat.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
  return c
 }
 reflect(){
  const camera=this.camera,p=camera.position,c=this.mirrorView(.132)
  this.campus.water.visible=false
  this.campus.arrange(c,this.detail*.59,false,true)
  for(const e of this.extras)e.visible=false
  set(this.u,{mirror:1,reflectMap:null,eye:c.position})
  this.r.setRenderTarget(this.mirrorTarget);this.r.render(this.scene,c)
  set(this.u,{mirror:0,reflectMap:this.mirrorTarget.texture,eye:camera.position})
  this.campus.water.visible=true;this.lastMirror=p.clone()
 }
 // The floating stage has its own horizon. Do not render the city, water,
 // window cubemaps or vegetation through its opaque floor.
 setIsland(stage){
  this.island=stage
  this.u.island.value=stage?(stage.siege?2:1):0
  this.campus.group.visible=!stage
  if(stage){this.visitors.mesh.visible=false;this.turf.mesh.visible=false}
  this.invalidate()
 }
 islandPass(){
  const stage=this.island,{camera,r,u}=this,p=camera.position
  const saved=this.extras.map(e=>e.visible)
  stage.floor.visible=false
  stage.foes=stage.game.rift.horde?.group
  const near=this.near
  if(this.quality>0){
   this.sunPass(near,stage.base,53,false)
   for(const x of this.extras)if(x!==stage.foes)x.visible=false
   // The same reflection target is reused between the lake and the deck.
   // Only reflect world-space geometry, never the first-person overlay.
   if(!this.lastMirror||this.quality>=2||this.frameCount%2===0||this.lastMirror.distanceTo(p)>1.3){
    const c=this.mirrorView(stage.base.y)
    // A fading effect or the surface on a held prop can outlive the last
    // activity. Leave no shader sampling the texture currently being written.
    set(u,{reflectMap:null,eye:c.position})
    r.setRenderTarget(this.mirrorTarget);r.render(this.scene,c)
    set(u,{reflectMap:this.mirrorTarget.texture,eye:p})
    this.lastMirror??=new V()
    this.lastMirror.copy(p)
   }
  }
  stage.floor.visible=true
  u.reflectOn.value=this.quality>0?1:0
  for(let i=0;i<this.extras.length;i++)this.extras[i].visible=saved[i]
 }
 draw(t,edits=0,active=true){
  const {r,camera,u,campus}=this,p=camera.position
  camera.near=clamp(.073+Math.max(0,p.y-38)*.005,.073,5.2)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  this.pu.clip.value.set(camera.near,camera.far)
  this.palette()
  u.tick.value=t;r.info.reset()
  if(u.snowCover.value>.01&&!this.island)this.snow.capture(this,edits)
  if(this.island)this.islandPass()
  else if(this.indoor){
   this.turf.mesh.visible=this.visitors.mesh.visible=false
   u.reflectOn.value=0
  }else this.campusPass(t,edits,active)
  const flakes=this.snow.points
  flakes.visible=!this.island&&!this.indoor&&this.snowfall
  if(flakes.visible)this.snow.update(camera,t,r.domElement.height,u.dark.value,this.quality)
  r.setRenderTarget(this.frame)
  if(this.indoor&&!this.island)this.drawLevel()
  else r.render(this.scene,camera)
  flakes.visible=false
  r.setRenderTarget(null);r.render(this.postScene,this.flat)
  this.frameCount++
  return r.info.render
 }
 // Upper floors are modular studies. Render the intact campus through the
 // balcony from this building's facade, then depth-test the room on its own.
 drawLevel(){
  const {r,scene,camera,campus,windowHall:b,u}=this
  if(b){
   const exterior=this.exteriorCamera??=new T.PerspectiveCamera()
   exterior.copy(camera,false)
   const local=camera.position.clone().applyMatrix4(b.inv)
   const side=local.x>0?1:-1
   // Keep the virtual camera outside the uncut shell, with parallax toward the balcony.
   const distance=3.1+Math.abs(local.x)*.24
   if(b.courtyard){
    const along=clamp(10.657+(local.z-1.92)*side,4,22)
    exterior.position.set(along,local.y,-distance).applyMatrix4(b.courtyard.mat)
    exterior.rotateOnWorldAxis(new V(0,1,0),b.courtyard.angle-b.yaw+side*Math.PI/2)
   }else{
    exterior.position.copy(b.point(clamp((local.z-7)*-.48*side,-6,6),local.y,distance))
    exterior.rotateOnWorldAxis(new V(0,1,0),-side*Math.PI/2)
   }
   exterior.updateMatrixWorld()
   const hide=scene.children.filter(o=>o.visible&&o!==this.sky&&o!==campus.group)
   for(const o of hide)o.visible=false
   u.eye.value=exterior.position
   campus.arrange(exterior,this.detail,false,true)
   r.render(scene,exterior)
   u.eye.value=camera.position
   for(const o of hide)o.visible=true
   r.autoClear=false;r.clearDepth()
  }
  campus.group.visible=this.sky.visible=false
  const snow=u.snowCover.value
  u.snowCover.value=0
  r.render(scene,camera)
  u.snowCover.value=snow
  r.autoClear=true
  campus.group.visible=this.sky.visible=true
 }
 campusPass(t,edits,active){
  const {camera,u,campus}=this,p=camera.position
  this.turf.update();this.visitors.update(t)
  const saved=this.extras.map(e=>e.visible)
  if(edits!==this.lastEdits){this.lastEdits=edits;this.invalidate()}
  const flight=p.y>95
  if(this.farDirty&&u.dark.value<.985){
   this.sunPass(this.far,new V(0,0,113),896,true);this.farDirty=false
  }
  if(!flight&&u.dark.value<.985){
   const refresh=this.quality===0?4:this.quality===1?2:1
   if(this.lastShadow.distanceToSquared(p)>4||active&&this.frameCount%refresh===0){
    const aim=camera.getWorldDirection(this.aim).multiplyScalar(11).add(p)
    this.sunPass(this.near,aim,this.quality<2?31:42,false)
    this.lastShadow.copy(p)
   }
  }else if(flight)this.lastShadow.x=2e5
  this.localGlass(t)
  const pond=p.x> -206&&p.x<91&&p.z>730&&p.z<971
  const lake=p.y>.36&&p.y<63&&(pond||p.x> -157&&p.x<300&&p.z> -249&&p.z<306)
  const streets=u.wetGround.value>.5&&p.y>.36&&p.y<26&&Math.max(Math.abs(p.x),Math.abs(p.z))<600
  const reflected=(lake||streets)&&this.quality>0
  if(reflected&&(!this.lastMirror||this.frameCount%([4,4,2,1][this.quality])===0||this.lastMirror.distanceTo(p)>2))this.reflect()
  for(let i=0;i<this.extras.length;i++)this.extras[i].visible=saved[i]
  u.reflectOn.value=reflected?1:0
  campus.arrange(camera,this.detail,false,true)
 }
}
