import * as T from 'three'
import {hallZ as Z} from './residence-plan.mjs'
const white='ece9dc',mist='c4d7cc',dark='273c40',metal='94a2a4',teal='1d5c58',oak='cd9868',brass='d8b36c'
const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry()
// Instance the joinery by group. The campus post pass expects display-space colours.
const shade=new T.ShaderMaterial({
 uniforms:{night:{value:0}},
 vertexShader:`
 varying vec3 tone; varying vec3 xyz; varying vec3 norm;
 void main(){
  vec4 p=instanceMatrix*vec4(position,1.);
  norm=normalize(mat3(instanceMatrix)*normal);
  xyz=p.xyz;tone=instanceColor;
  gl_Position=projectionMatrix*modelViewMatrix*p;
 }`,
 fragmentShader:`
 varying vec3 tone;varying vec3 xyz;varying vec3 norm;uniform float night;
 void main(){
  float wood=float(tone.r-tone.b>.24);
  float grain=sin(260.*dot(xyz.xz,vec2(.703,1.004))+1.7*sin(xyz.y*5.))*.013*wood;
  float bounce=.923+.091*norm.y-.043*norm.z+.04*norm.x;
  float ao=.81+.19*smoothstep(.01,.52,xyz.y);
  if(norm.y>.5)ao=.99;
  float light=1.-.09*abs(sin(xyz.z*.818))-.072*min(1.,abs(xyz.x)*.74);
  vec3 rgb=tone*bounce*light*ao+grain;
  if(tone.r>.995&&tone.g>.92)rgb=tone;
  gl_FragColor=vec4(rgb*mix(vec3(1.),vec3(.91,.843,.756),night),1.);
 }`
})
export function lighting(u){shade.uniforms.night=u.dark}
export function mount(parent,x=0,y=0,z=0,yaw=0){
 const g=new T.Group()
 g.position.set(x,y,z);g.rotation.y=yaw;parent.add(g);return g
}
export function release(g){
 g.removeFromParent()
 g.traverse(o=>{
  if(o.isInstancedMesh)o.dispose()
  if(o.userData.plate){o.material.map.dispose();o.material.dispose()}
 })
}
export function board(g,str,x,y,z,w,h,yaw=0,bg='#184e4e',fg='#fff4dd'){
 if(typeof document==='undefined')return
 const cv=document.createElement('canvas'),c=cv.getContext('2d')
 cv.width=Math.round(Math.min(1024,160*w/h));cv.height=160
 c.fillStyle=bg;c.fillRect(0,0,cv.width,160)
 c.textAlign='center';c.textBaseline='middle';c.fillStyle=fg
 c.font='600 94px "Microsoft YaHei",sans-serif'
 c.fillText(str,cv.width/2,88,cv.width*.88)
 const map=new T.CanvasTexture(cv);map.anisotropy=4
 const m=new T.Mesh(plane,new T.MeshBasicMaterial({map}))
 m.userData.plate=true
 m.scale.set(w,h,1);m.position.set(x,y,z);m.rotation.y=yaw;g.add(m)
 return m
}
const can=new T.CylinderGeometry(.5,.5,1,24)
function blocks(g,geometry=cube){
 const rows=[]
 const put=(...row)=>rows.push(row)
 put.finish=()=>{
  const m=new T.InstancedMesh(geometry,shade,rows.length)
  const mat=new T.Matrix4()
  rows.forEach(([color,x,y,z,w,h,d],i)=>{
   m.setMatrixAt(i,mat.makeScale(w,h,d).setPosition(x,y,z))
   m.setColorAt(i,new T.Color('#'+color).convertLinearToSRGB())
  })
  g.add(m)
 }
 return put
}
export function leaf(g,w,h,type){
 const p=blocks(g),glass=type==='entry',lift=type==='lift'
 p(lift?'a5adae':glass?'476370':'d6b18a',0,h/2,0,w,h,.052)
 for(const s of [-1,1]){
  p(lift?'657377':dark,s*(w*.5-.025),h/2,0,.049,h,.065)
  if(!lift){
   p(dark,0,h/2+s*(h/2-.04),0,w,.08,.07)
   p(brass,(w*.5-.132),1.047,s*.056,.045,glass?.59:.112,.075)
   if(glass)p('90afae',0,1.46,s*.033,w-.09,.093,.012)
   else p(dark,w*.5-.194,1.071,s*.082,.162,.037,.03)
  }else for(let j=1;j<8;j++)p('9ca7aa',w*(j/8-.5),h/2,s*.027,.007,h,.002)
 }
 if(type==='class')p('426070',-.28,1.64,0,.24,.69,.069)
 p.finish()
}
export function cabin(g,b){
 const p=blocks(g)
 p('bcc0bb',0,-.065,-1.1,2.22,.13,2.2)
 p('bbbdb7',0,2.48,-1.08,2.21,.11,2.2)
 p('858f90',0,1.23,-2.17,2.23,2.5,.12)
 for(const k of [-1,1]){
  p('9da8a7',1.05*k,1.23,-1.1,.11,2.5,2.2)
  p('596869',k*.97,.91,-1.18,.057,.05,1.69)
  p('fff6db',k*.641,2.403,-1.1,.232,.04,1.89)
  p('66716f',k*.956,1.21,-.05,.25,2.42,.105)
  p('455055',k*.901,.007,-1.103,.018,.011,2.01)
  for(let j=0;j<6;j++)p('788585',k*.992,1.231,-.312-j*.326,.012,2.458,.008)
 }
 p('344649',0,1.48,-2.091,.82,.896,.045)
 for(let n=0;n<6;n++){
  const x=(n%3-1)*.218,y=1.44-Math.floor(n/3)*.223
  p('c0bfab',x,y,-2.056,.164,.161,.024)
  board(g,String(n+1),x,y,-2.038,.132,.133,0,'#273f41')
 }
 board(g,b.id+'   /   1 – 6',0,1.766,-2.056,.739,.169)
 p('596869',0,.918,-2.016,1.78,.055,.074)
 p.finish()
}
export function floorArt(g,b,n,boxes){
 const p=blocks(g),solid=(c,...a)=>{p(c,...a);boxes.push(a)}
 const length=3.84*Math.ceil(b.count/2),c=length/2+Z/2
 const accent=[teal,'39657a','945b48','406351','856341','486080'][n-1]
 solid('e4e0d4',0,-.075,c,2.95,.15,length-Z)
 solid(white,0,3.06,c,2.96,.15,length-Z)
 solid(white,0,1.5,length+.047,2.94,3.06,.094)
 board(g,b.id+'  /  '+n+'F',0,1.68,length-.022,1.55,.53,Math.PI)
 for(let j=0;j<(length-Z)/.64;j++)p('b7b4a7',0,.001,Z+j*.64,2.69,.002,.009)
 for(const side of [-1,1]){
  p(accent,1.163*side,.004,c,.066,.005,length-Z)
  p(brass,1.069*side,.004,c,.012,.005,length-Z)
  p('c7c4b5',.426*side,.003,c,.007,.003,length-Z)
  solid('cbc4b4',1.154*side,1.5,Z,.612,3,.163)
  p(metal,.883*side,1.146,Z+.092,.081,2.292,.09)
 }
 solid(white,0,2.686,Z,1.711,.727,.16)
 board(g,n+'F',0,2.649,Z+.089,.549,.25)
 solid(white,1.43,1.5,Z*.5,.16,3,-Z)
 board(g,'← 共享厨房',1.336,1.734,-2.75,1.309,.31,-Math.PI/2,'#994e37')
 board(g,b.id+'   /   '+n+'F',1.336,1.646,-1.2,1.45,.65,-Math.PI/2)
 board(g,'01 四人间   02 双人间   03 单人间',1.336,1.165,-1.2,1.684,.196,-Math.PI/2,'#e3ddcc','#164746')
 for(let j=0;j<length+4;j+=1.92){
  p('b1b6ae',0,2.947,j+Z+.9,1.419,.08,.277)
  p('fff7db',0,2.903,j+Z+.9,1.333,.02,.196)
 }
 if(b.count%2)solid(white,-1.42,1.52,length-1.92,.16,3.04,3.84)
 // Common kitchen opens on the side of the lift hall.
 for(const z of [-4.08,-.72])solid(white,-1.394,1.5,z,.16,3,1.44)
 solid(white,-1.394,2.67,-2.4,.16,.66,1.92)
 board(g,'共享厨房',-1.304,2.627,-2.4,1.39,.31,Math.PI/2)
 solid('d6d3c4',-3.799,-.075,-2.4,4.8,.15,4.8)
 solid(white,-3.799,3.046,-2.4,4.8,.12,4.8)
 solid(white,-6.18,1.5,-2.4,.16,3,4.8)
 for(const z of [-4.8,-.071])solid(white,-3.82,1.5,z,4.92,3,.15)
 for(const z of [-1.37,-3.438])p('fff5df',-3.86,2.957,z,2.12,.06,.312)
 solid(teal,-5.758,.427,-2.926,.656,.854,3.458)
 p(white,-5.734,.891,-2.926,.745,.073,3.508)
 p(mist,-6.085,1.421,-2.926,.063,1.02,3.53)
 for(let j=0;j<6;j++){
  const z=-1.511-j*.565
  p('508381',-5.419,.469,z,.047,.749,.549)
  p(brass,-5.382,.745,z,.05,.036,.224)
  p(oak,-5.901,2.068,z,.394,.641,.558)
  p(railColor,-5.697,1.863,z,.04,.026,.187)
 }
 for(let j=0;j<2;j++){
  const z=-3.479-j*.596
  p(dark,-5.71,1.108,z,.42,.36,.568)
  p('566673',-5.488,1.11,z-.038,.031,.242,.381)
  p('bfbbb1',-5.462,1.116,z+.112,.028,.216,.022)
  p('adfff1',-5.493,1.189,z+.214,.021,.046,.062)
 }
 p(metal,-5.709,.933,-1.928,.508,.026,.802)
 p(dark,-5.709,.947,-1.928,.411,.01,.724)
 p(metal,-5.972,1.114,-1.928,.038,.369,.038)
 p(metal,-5.875,1.292,-1.928,.23,.043,.049)
 boxes.push([-5.632,.983,-.688,.891,1.967,.926])
 p('d7e6ea',-6.02,.983,-.688,.104,1.967,.926)
 for(const z of [-1.12,-.256])p('c6cfd1',-5.632,.983,z,.891,1.967,.065)
 for(const y of [.063,.411,.711,1.011,1.243,1.611,1.933])p('e4eff2',-5.632,y,-.688,.891,.049,.926)
 // Containers are in one batch per shape, recessed clear of the door sweep.
 const round=blocks(g,can),colors=['5eaaa0','e8a14c','497fa5','c7513d']
 for(const y of [.411,.711,1.011,1.243,1.611])p('a4c4c8',-5.184,y,-.688,.024,.035,.795)
 for(let j=0;j<2;j++)for(let i=0;i<(j?3:5);i++){
  const y=(j?.711:.411)+.0245,z=-.994+.139*i,x=-5.405-(i%2)*.043
  const ink=colors[(n+i+j)%4],h=.157+.024*(i%3)
  const ring=(color,base,height,d)=>round(color,x,y+base+height/2,z,d,height,d)
  ring('edf4ef',0,h,.098);ring(ink,.028,h-.061,.099)
  ring('c3d1cb',h,.01,.091);ring(j?'f2dfbc':'cadfe4',h+.01,.019,.049)
  ring(ink,h+.029,.017,.054)
  p('f5eee1',x+.049,y+.069,z,.003,.015,.038)
  p('f5eee1',x+.049,y+.049,z,.003,.006,.023)
 }
 for(const [z,y,ink] of [[-.903,1.036,'dfad70'],[-.533,1.036,'60a18e'],[-.887,1.268,'b97251'],[-.887,1.404,'bf915d'],[-.55,.736,'627f99']]){
  p('dae1db',-5.5,y+.052,z,.386,.104,.267)
  p(ink,-5.5,y+.117,z,.395,.026,.281)
  p('f9f2dd',-5.305,y+.05,z,.01,.044,.117)
  p(ink,-5.299,y+.05,z,.004,.011,.074)
 }
 for(let i=0;i<3;i++){
  const z=-.678+i*.132
  round('f0e9d7',-5.47,1.326,z,.113,.116,.113)
  round(colors[i],-5.47,1.383,z,.122,.019,.122)
 }
 p('fff8de',-5.498,1.891,-.68,.185,.034,.56)
 const hinge=mount(g,-5.151,0,-1.139),panel=blocks(hinge)
 for(const [y,h] of [[1.61,.659],[.649,1.212]]){
  panel('e5eaeb',0,y,.451,.081,h,.902)
  panel(dark,.071,y,.757,.054,h*.45,.037)
  panel('c0d6dc',-.042,y,.451,.016,h-.1,.817)
 }
 panel('303c42',.054,1.593,.395,.022,.283,.243)
 board(hinge,'4°C',.069,1.637,.401,.159,.098,Math.PI/2)
 panel.finish()
 solid(oak,-3.518,.777,-2.38,1.051,.087,1.984)
 for(const j of [-1,1])for(const k of [-1,1]){
  p(dark,-3.518+j*.437,.388,-2.38+k*.878,.054,.768,.054)
  const x=-3.518+j*.811,z=-2.38+k*.52
  solid(j===1?'c08057':'468788',x,.449,z,.408,.072,.439)
  p(dark,x,.219,z,.069,.44,.069)
  p(oak,x+j*.186,.683,z,.043,.43,.433)
 }
 for(let i=0;i<3;i++){
  round([teal,'e5d9a6','bf6d4f'][i],-3.538+i*.157,.896,-2.247,.117,.156,.117)
  round(white,-3.538+i*.157,.977,-2.247,.108,.007,.108)
 }
 round.finish()
 board(g,'共享厨房   /   '+n+'F',-3.647,1.77,-4.715,1.75,.396)
 p.finish()
 return hinge
}
const railColor='6e6355'
export function roomFront(g,r){
 const p=blocks(g),x=-.19
 p('efeadd',0,1.51,0,3.84,3.02,.24)
 p('c8a071',x,1.071,.129,1.027,2.15,.062)
 p('e1c7a0',x,1.037,.171,.89,2.074,.035)
 p(dark,x-.337,1.048,.204,.072,.288,.051)
 p(brass,x-.312,1.061,.231,.126,.034,.04)
 p.finish()
}
export function plate(g,r){
 const p=blocks(g)
 p(teal,0,2.626,.153,3.831,.071,.044)
 for(const k of [-1,1]){
  const limit=1.916*k,edge=-.19*r.mirror+k*.503
  p('7c786e',(edge+limit)*.5,.054,.134,Math.abs(limit-edge),.1,.018)
 }
 p.finish()
 board(g,r.number+'   '+['','单人','双人','','四人'][r.beds],r.mirror>0?.743:-.743,1.618,.163,.701,.215,0,r.beds===4?'#245953':'#945438')
}