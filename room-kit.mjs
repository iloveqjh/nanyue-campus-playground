// One immutable geometry/texture bank for every room. X across the entrance,
// Y up, -Z from the corridor towards the balcony. Mirroring belongs to the wing.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {unpack} from './packet.mjs'

function barriers(beds){
 const boxes=[]
 const span=(x0,x1,y0,y1,z0,z1)=>boxes.push([(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0])
 // Shell, jambs and lintels. No full-width door collider across a passage.
 span(-1.92,1.92,-.13,0,-7.44,.12)
 span(-1.92,1.92,-.15,-.025,-8.76,-7.44)
 span(-1.92,1.92,2.97,3.09,-8.76,.12)
 span(-1.8,.56,2.56,2.97,-2.45,0)
 span(.56,1.8,2.65,2.97,-2.33,0)
 span(-1.92,-1.8,0,2.97,-8.76,.12)
 span(1.8,1.92,0,2.97,-8.76,.12)
 span(-1.8,-.637,0,2.97,0,.12)
 span(.257,1.8,0,2.97,0,.12)
 span(-.637,.257,2.085,2.97,0,.12)
 // Vanity and bathroom.
 span(-1.8,-.84,0,1.04,-2.45,0)
 span(-1.8,-1.25,1.04,2.56,-2.45,0)
 span(.46,.57,0,2.56,-1.25,0)
 span(.46,.57,0,2.56,-2.33,-2.03)
 span(.46,.57,2.07,2.56,-2.03,-1.25)
 span(.46,1.8,0,2.97,-2.45,-2.33)
 // Loft bays include the ladders. The low-bed layout clears the gap between
 // bed and desk. The right-hand bay becomes a lounge in the two smaller rooms.
 if(beds===1){
  span(-1.78,-.79,0,1.67,-4.49,-2.48)
  span(-1.78,-.8,0,.51,-7.24,-5.21)
  span(-1.76,-1.19,0,.55,-5.095,-4.625)
 }else span(-1.78,-.79,0,2.83,-7.26,-2.48)
 if(beds===4)span(.79,1.78,0,2.83,-7.26,-2.48)
 else{
  span(1.03,1.78,0,.84,-5.68,-3.57)
  span(1.29,1.78,0,1.25,-3.43,-2.54)
  span(1.12,1.78,0,.72,-6.93,-6.01)
 }
 // The balcony railing is a non-vaultable boundary in an isolated floor.
 span(-1.8,.013,0,2.97,-7.44,-7.30)
 span(.828,1.8,0,2.97,-7.44,-7.30)
 span(.013,.828,2.136,2.97,-7.44,-7.30)
 span(-1.8,1.8,-.03,2.97,-8.76,-8.62)
 span(1.11,1.72,-.03,.91,-8.52,-7.91)
 span(1.35,1.66,-.03,.415,-7.83,-7.55)
 return boxes
}

// The right bay is free in one- and two-bed variants. Add a bookcase,
// upholstered bench and reading table there. Cache only four textile palettes.
function furnishing(paint,beds,style){
 const coords=[],normals=[],colours=[]
 const add=(g,c,x,y,z,angle=[0,0,0],lit=0)=>{
  if(g.index)g=g.toNonIndexed()
  g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...angle)))
  g.translate(x,y,z)
  const {position,normal}=g.attributes
  coords.push(...position.array);normals.push(...normal.array)
  for(let i=0;i<position.count;i++)colours.push(c>>16,(c>>8)&255,c&255,lit)
 }
 const box=(c,x,y,z,w,h,d,r=0,angle)=>add(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,x,y,z,angle)
 const cyl=(c,x,y,z,top,bottom,h,lit=0)=>add(new T.CylinderGeometry(top,bottom,h,20),c,x,y,z,undefined,lit)
 const oval=(c,x,y,z,a,b,d,angle)=>add(new T.SphereGeometry(1,10,7).scale(a,b,d),c,x,y,z,angle)
 const wood=0xd2ae86,trim=0xb59270,paper=0xefe6d2,metal=0x383d43,brass=0xb48248
 const accent=[0x477986,0x994c33,0x527260,0x4f6080][style]
 const warm=[0xd3884c,0x5a8290,0xd49a59,0xba765a][style]
 const weave=[0x97b7b3,0xd6ae96,0xa4b7a4,0xa5b1ca][style]
 const spines=[0xd99e61,0x446d80,0xc2533b,0x4e7571,0xe0d3b3,0x42556c,0xdfb055,0x84444b]
 const plant=(x,y,z,s)=>{
  cyl(paper,x,y+.073*s,z,.09*s,.063*s,.146*s)
  cyl(0x584337,x,y+.143*s,z,.082*s,.082*s,.009*s)
  for(let i=0;i<16;i++){
   const a=i*2.4,h=s*(.207+i*.0065),rad=s*(.022+i*.003)
   oval([0x47714c,0x628550,0x366a59][i%3],x+Math.sin(a)*rad,y+h,z+Math.cos(a)*rad,
    .034*s,.105*s,.017*s,[0,a,.45+i*.035])
  }
 }
 const print=(x,y,z,w,h,side)=>{
  const layer=(c,i,dy,dz,b,d)=>box(c,x+i*.005*side,y+dy,z+dz,.008,b,d)
  layer(trim,0,0,0,h,w)
  layer(paper,1,0,0,h-.035,w-.035)
  layer(weave,2,0,0,h*.81,w*.77)
  oval(warm,x+.014*side,y+h*.135,z-w*.14,.002,h*.103,h*.103)
  for(let j=0;j<6;j++){
   const high=.13+.075*(1+Math.cos(j*1.4+style))
   layer(j%2?accent:0x385769,4,(-.403+high*.5)*h,(j-2.5)*w*.128,h*high,w*.128)
  }
 }
 if(beds===0){
  // A lock and lever seen from the corridor, opposite the original inside set.
  box(0x303337,-.548,1.055,.06,.086,.34,.045,.011)
  box(0x161a20,-.548,1.106,.084,.071,.189,.01,.004)
  box(0x70b6c0,-.548,1.184,.09,.042,.007,.004)
  box(metal,-.548,1.01,.107,.03,.031,.05,.005)
  box(metal,-.485,1.01,.131,.158,.027,.021,.007)
  for(let i=0;i<12;i++)box(0xd4c9be,-.571+.023*(i%3),1.154-.023*Math.floor(i/3),.090,.006,.008,.004)
 }else{
  const dx=beds===4?-.04:.58,w=beds===4?.82:1.1,h=beds===4?1.38:2
  box(weave,dx,.005,-4.72,w,.01,h,.004)
  for(const sign of [-1,1])for(let j=0;j<3;j++){
   const off=sign*(h/2-.065-j*.042)
   box(j===1?paper:accent,dx,.011,-4.72+off,w-.037,.003,j===1?.015:.034)
  }
  if(beds===4){
   // Alternate print above the existing sink and a stripe rug in other rooms.
   print(-1.373,1.97,-1.19,.37,.4,1)
  }else{
   // Angled frame feet, slatted seat, piped cushions and two throw pillows.
   for(const x of [1.14,1.67])for(const z of [-3.71,-5.54])
    box(metal,x,.095,z,.05,.19,.05,.008)
   box(trim,1.41,.191,-4.625,.724,.076,2.096,.025)
   box(weave,1.43,.28,-4.625,.71,.128,2.098,.046)
   for(const s of [-1,1]){
    const z=-4.625+s*.457
    box(weave,1.34,.39,z,.6,.17,.908,.06)
    box(weave,1.665,.617,z,.189,.591,.917,.067,[0,0,-.13])
    box(weave,1.406,.441,-4.625+s*.981,.71,.386,.138,.05)
    box(s>0?warm:accent,1.43,.626,z+s*.213,.175,.402,.4,.078,[s*.15,s*.13,-.32])
   }
   print(1.775,1.59,-4.06,.715,.87,-1)
   print(1.775,1.59,-5.114,.93,.695,-1)
   for(const x of [1.35,1.72])for(const z of [-3.354,-2.616])
    box(trim,x,.092,z,.048,.184,.048)
   box(trim,1.756,.662,-2.985,.03,1.127,.865)
   for(const z of [-3.414,-2.556])box(wood,1.53,.661,z,.482,1.119,.032)
   for(let i=0;i<4;i++)box(wood,1.524,.149+i*.364,-2.985,.47,.032,.832)
   for(let row=0;row<3;row++){
    let z=-3.389
    for(let i=0;i<10+((row+style)%3);i++){
     const h=.17+.11*Math.abs(Math.cos(i+row*7+style)),w=.035+.013*Math.abs(Math.cos(i*5+row))
     const floor=.165+row*.364
     box(spines[(i+2*row+style)%8],1.5,floor+h/2,z+w/2,.257,h,w,.003)
     box(paper,1.37,floor+h*.67,z+w/2,.004,.012,w*.85)
     box(paper,1.511,floor+h,z+w/2,.219,.003,w*.77)
     z+=w+.004
    }
   }
   plant(1.52,1.257,-2.978+style*.074,1.18)
   // Round pedestal table, lamp and a small stack of books.
   cyl(metal,1.43,.021,-6.43,.212,.221,.04)
   cyl(brass,1.43,.34,-6.43,.032,.047,.626)
   cyl(wood,1.43,.653,-6.43,.329,.324,.037)
   cyl(brass,1.51,.688,-6.34,.099,.108,.033)
   cyl(brass,1.51,.864,-6.34,.013,.013,.338)
   cyl(0xffdfa4,1.51,1.076,-6.34,.089,.159,.228,117)
   for(let i=0;i<3;i++){
    const rot=[0,.071*(style-i),0]
    box(spines[(i+style)%8],1.371,.687+.03*i,-6.56,.239,.03,.156,.003,rot)
    box(paper,1.366,.687+.03*i,-6.56,.235,.021,.152,0,rot)
   }
   if(beds===1){
    // Original mattress and quilt sit at +.378 m on this storage platform.
    box(0x64513d,-1.29,.088,-6.22,.826,.174,1.892)
    box(trim,-1.29,.221,-6.22,.947,.243,2,.01)
    box(wood,-1.29,.357,-6.22,.973,.042,2.025,.008)
    for(let i=0;i<3;i++){
     box(wood,-.806,.221,-6.883+i*.663,.031,.206,.649,.006)
     box(brass,-.779,.244,-6.883+i*.663,.028,.023,.176,.008)
    }
    print(-1.78,1.59,-6.179,1.25,.848,1)
    box(trim,-1.48,.262,-4.86,.532,.522,.443,.023)
    box(wood,-1.48,.532,-4.86,.553,.026,.47,.009)
    for(const y of [.173,.382]){
     box(wood,-1.204,y,-4.86,.022,.188,.403,.005)
     box(brass,-1.184,y,-4.86,.023,.019,.132,.006)
    }
    plant(-1.46,.545,-4.86,1.12)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 g.setAttribute('pigment',new T.Uint8BufferAttribute(colours,4,true))
 return new T.Mesh(g,paint())
}

function doorSet(entry,bath,slide){
 // Move the original GLB panels and their hardware together. The same pivot
 // and angle drive the local Rapier box, including intermediate frames.
 const hinge=(label,mesh,x,z,w,h,d,start,end,rest=end)=>{
  const panel=new T.Group()
  panel.position.set(x,0,z)
  panel.add(mesh)
  mesh.position.set(-x,0,-z)
  function pose(t){
   const yaw=start+(end-start)*t
   panel.rotation.y=yaw-rest
   return [x+Math.cos(yaw)*w/2,h/2,z-Math.sin(yaw)*w/2,w,h,d,yaw]
  }
  return {panel,label,pose,center:pose(0).slice(0,3)}
 }
 // The front panel extends in local -X and swings towards -Z. Its original
 // geometry is closed; the bathroom mesh was modelled already swung open.
 const front=hinge('宿舍门',entry,.253,.015,.886,2.082,.05,Math.PI,Math.PI/2,Math.PI)
 const wc=hinge('卫生间门',bath,.59,-2.001,.757,2.066,.04,-Math.PI/2,0)
 const balcony={panel:slide,label:'阳台推拉门',center:[.42,1.07,-7.338],pose(t){
  slide.position.x=.761*(1-t)
  return [slide.position.x-.362,1.07,-7.338,.851,2.136,.05,0]
 }}
 balcony.pose(0)
 return [front,wc,balcony]
}

// The campus compositor expects display colours. Keep local lighting tied
// to the room axes even in a mirrored wing; the warm lamps stay on at night.
const vert=`
attribute vec4 pigment;
varying vec4 base;
varying vec3 p,n;
varying vec2 st;
void main(){
 p=position;
 n=normal;
 base=pigment;
 st=uv;
 #ifdef PRINT
 // A mirrored floor plan should not reverse the window paper-cut or labels.
 if(determinant(mat3(modelMatrix))<0.)st.x=1.-st.x;
 #endif
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const frag=`
uniform float dark,amber,alpha;
uniform vec3 textile;
#ifdef PRINT
uniform sampler2D printMap;
#endif
varying vec4 base;
varying vec3 p,n;
varying vec2 st;
float lamp(vec3 point,vec3 normal){
 vec3 delta=point-p;
 return max(0.,dot(normal,normalize(delta)))/(1.+.22*dot(delta,delta));
}
void main(){
 vec4 ink=vec4(base.rgb,alpha);
 #ifdef PRINT
 ink*=texture2D(printMap,st);
 if(ink.a<.4)discard;
 #endif
 // Local bedroom accents can vary, while the source room uses the original colours.
 if(textile.x>0. && p.z<-2.45 && p.z>-7.29 && abs(p.x)>.675){
  float key=smoothstep(.22,.42,ink.g-ink.b)*smoothstep(.03,.134,ink.g-ink.r);
  ink.rgb=mix(ink.rgb,textile,key);
 }
 vec3 normal=normalize(n)*(gl_FrontFacing?1.:-1.);
 float outside=1.-smoothstep(-7.7,-7.23,p.z);
 float cold=(1.-dark)*(1.-.33*amber);
 float endLight=lamp(vec3(.3,1.83,-7.85),normal);
 float desk=lamp(vec3(0.,2.77,-4.84),normal);
 float lobby=lamp(vec3(-.28,2.43,-1.34),normal);
 float wc=lamp(vec3(1.15,2.52,-1.1),normal);
 float side=p.x>.5&&p.z>-2.4?wc:lobby;
 float inside=mix(side,desk,smoothstep(2.13,2.78,-p.z));
 float edge=max(0.,1.-smoothstep(0.,.42,1.8-abs(p.x)));
 float baseboard=(1.-smoothstep(0.,.26,p.y))*(1.-abs(normal.y));
 float interiorShade=1.-.21*edge*abs(normal.y)-.27*baseboard;
 // Broad contact underneath the bed platforms, bath threshold and cabinets.
 float rail=1.-smoothstep(.0,.44,abs(abs(p.x)-1.282));
 float bay=smoothstep(2.45,2.58,-p.z)*(1.-smoothstep(7.12,7.3,-p.z));
 interiorShade*=1.-.23*rail*(1.-smoothstep(.04,.19,p.y))*bay;
 interiorShade*=1.-.085*smoothstep(.9,1.63,abs(p.x))*(1.-smoothstep(1.27,1.99,p.y))*bay;
 vec3 ambient=mix(vec3(.50,.488,.477),vec3(.665,.684,.717),cold);
 vec3 light=ambient+vec3(.495,.445,.382)*inside;
 light+=.105*normal.y+vec3(.245,.283,.32)*endLight*cold;
 light=mix(light,mix(vec3(.30,.34,.41),vec3(.92,.94,.95),cold),outside*.85);
 vec3 lit=ink.rgb*light*interiorShade;
 lit=mix(lit,ink.rgb*1.27,base.a);
 gl_FragColor=vec4(lit,alpha);
}`

export async function loadRoomKit(encoded,lighting){
 const buffer=await unpack(encoded)
 const decoder=new TextDecoder()
 if(decoder.decode(new Uint8Array(buffer,0,4))!=='NYR1')throw Error('宿舍组件版本错误')
 const length=new DataView(buffer).getUint32(4,true),start=8+length
 const {parts,images}=JSON.parse(decoder.decode(new Uint8Array(buffer,8,length)))
 const textures=await Promise.all(images.map(async([offset,size,type])=>{
  const stream=new Blob([new Uint8Array(buffer,start+offset,size)],{type})
  const bitmap=await createImageBitmap(stream,{premultiplyAlpha:'none',colorSpaceConversion:'none'})
  const t=new T.Texture(bitmap)
  t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.needsUpdate=true
  return t
 }))
 const materials=new Map()
 let lights=lighting
 const textiles=[0x000000,0x6ca5ad,0x86ae97,0xb37b59,0x6d91ae]
 function paint(image=-1,alpha=1,accent=0){
  const key=image+'/'+alpha+'/'+accent
  if(!materials.has(key)){
   const glass=alpha<1
   materials.set(key,new T.ShaderMaterial({
    vertexShader:vert,fragmentShader:frag,defines:image<0?{}:{PRINT:1},
    side:T.DoubleSide,transparent:glass,depthWrite:!glass,forceSinglePass:true,
    uniforms:{dark:lights?.dark||{value:0},amber:lights?.amber||{value:0},
     textile:{value:new T.Color(textiles[accent]).convertLinearToSRGB()},alpha:{value:glass?.16:1},printMap:{value:textures[image]||null}}
   }))
  }
  return materials.get(key)
 }
 const bank=parts.map(([id,mask,image,opacity,offset,count,indices])=>{
  let cursor=start+offset
  const read=(Type,n)=>{
   const data=new Type(buffer,cursor,n)
   cursor+=(data.byteLength+3)&~3
   return data
  }
  const g=new T.BufferGeometry()
  const xyz=Float32Array.from(read(Int16Array,count*3),(v,i)=>v/5000-(i%3===2?4.25:0))
  g.setAttribute('position',new T.BufferAttribute(xyz,3))
  g.setAttribute('normal',new T.BufferAttribute(read(Int8Array,count*3),3,true))
  g.setAttribute('pigment',new T.BufferAttribute(read(Uint8Array,count*4),4,true))
  if(image>=0)g.setAttribute('uv',new T.BufferAttribute(read(Float32Array,count*2),2))
  g.setIndex(new T.BufferAttribute(read(count>65535?Uint32Array:Uint16Array,indices),1))
  g.computeBoundingSphere()
  return {id,mask,image,mesh:new T.Mesh(g,paint(image,opacity))}
 })
 const props=new Map()
 const furnishingFor=(beds,style)=>{
  const key=4*beds+style
  if(!props.has(key))props.set(key,furnishing(paint,beds,style))
  return props.get(key).clone()
 }
 function makeRoom({beds,seed=0}){
  if(![1,2,4].includes(beds))throw RangeError('不支持的床位数')
  const group=new T.Group(),chunks={fixed:group,entry:new T.Group(),bath:new T.Group(),slide:new T.Group(),quilt:new T.Group()}
  const style=(seed^(seed>>3))&3
  for(const {id,mask,image,mesh} of bank)if(mask&beds){
   const part=mesh.clone()
   if(seed!==0){
    if(id==='fixed'&&image===-1&&!part.material.transparent)part.material=paint(-1,1,1+style)
    if(image>=9&&image<=11)part.material=paint(9+(image-9+style)%3)
   }
   chunks[id].add(part)
  }
  chunks.entry.add(furnishingFor(0,0))
  if(beds!==4||seed!==0)group.add(furnishingFor(beds,style))
  if(beds===1)chunks.quilt.position.y=-1.4
  group.add(chunks.quilt)
  const doors=doorSet(chunks.entry,chunks.bath,chunks.slide)
  for(const d of doors)group.add(d.panel)
  return {group,boxes:barriers(beds),doors}
 }
 makeRoom.setLighting=u=>{
  lights=u
  for(const m of materials.values()){
   m.uniforms.dark=u.dark
   m.uniforms.amber=u.amber
  }
 }
 if(lighting)makeRoom.setLighting(lighting)
 return makeRoom
}
