import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {buildGeometry} from './packet.mjs'
const PI=Math.PI,TAU=PI*2,X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1),v=new T.Vector3()
export class Paint{
 constructor(materials){this.table=materials;this.colors=new Map()}
 get(hex,shine=0,texture=0){
  const key=hex+'-'+shine+'-'+texture
  if(!this.colors.has(key)){
   this.colors.set(key,this.table.length)
   this.table.push(['互动',hex,texture,shine*.2,hex,shine,.02,.55])
  }
  return this.colors.get(key)
 }
}
export class Shape{
 constructor(paint){this.paint=paint;this.p=[];this.m=[];this.i=[];this.norm=[]}
 add(g,mat,x=0,y=0,z=0,rot=null,sc=null,smooth=true){
  const a=g.attributes.position,n=g.attributes.normal,idx=g.index
  const start=this.p.length/3
  const color=typeof mat==='number'?mat:this.paint.get(mat)
  const m=new T.Matrix4().compose(new T.Vector3(x,y,z),rot instanceof T.Quaternion?rot:new T.Quaternion().setFromEuler(new T.Euler(...(rot||[0,0,0]))),new T.Vector3(...(sc||[1,1,1])))
  const normal=new T.Matrix3().getNormalMatrix(m)
  for(let j=0;j<a.count;j++){
   v.fromBufferAttribute(a,j).applyMatrix4(m)
   this.p.push(v.x,v.y,v.z);this.m.push(color)
   if(n&&smooth){
    v.fromBufferAttribute(n,j).applyMatrix3(normal).normalize()
    this.norm.push(v.x,v.y,v.z)
   }else this.norm.push(0,0,0)
  }
  if(idx){for(const i of idx.array)this.i.push(start+i)}
  else for(let j=0;j<a.count;j++)this.i.push(start+j)
  g.dispose()
  return this
 }
 box(color,p,w,h,d,r=0,rot=null){
  const g=r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d)
  return this.add(g,color,...p,rot)
 }
 oval(color,p,r,rot=null,n=18){return this.add(new T.SphereGeometry(1,n,Math.max(8,n*.7|0)),color,...p,rot,r)}
 cylinder(color,p,r,s,h,rot=null,segments=16){
  return this.add(new T.CylinderGeometry(r,s,h,segments),color,...p,rot)
 }
 rod(color,a,b,r,r2=r,n=12){
  const u=new T.Vector3(...a),v=new T.Vector3(...b),d=u.distanceTo(v)
  const q=new T.Quaternion().setFromUnitVectors(Y,v.clone().sub(u).normalize())
  return this.cylinder(color,u.lerp(v,.5).toArray(),r2,r,d,q,n)
 }
 mesh(){
  const g=buildGeometry(new Float32Array(this.p),new Uint16Array(this.m),new Uint32Array(this.i))
  g.setAttribute('normal',new T.Float32BufferAttribute(this.norm,3))
  return g
 }
}
export function createProps(paint){
 const wood=paint.get('b57c49',0,8),oak=paint.get('dfac73',0,8)
 const dark=paint.get('644237'),blue=paint.get('2b605d'),orange=paint.get('ec661e'),cream=paint.get('fff4d2')
 const out={}
 let s=new Shape(paint)
 s.oval(paint.get('ec6a1b',0,13),[0,0,0],[.134,.134,.134],null,44)
 for(const rot of [[0,0,0],[0,PI*.5,0],[PI*.5,0,0]])s.add(new T.TorusGeometry(.133,.0029,6,42),'342c29',0,0,0,rot)
 for(const side of [-1,1]){
  const pts=[]
  for(let j=0;j<=40;j++){
   let a=j*TAU/40
   const x=(.053-.026*Math.cos(2*a))*side,y=Math.sqrt(.1338**2-x*x)
   pts.push(new T.Vector3(x,y*Math.cos(a),y*Math.sin(a)))
  }
  s.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),40,.0025,5,true),'342c29')
 }
 const radius=.12
 out.ball={name:'篮球',mat:orange,g:s.mesh().scale(radius/.135,radius/.135,radius/.135),half:[radius,radius,radius],mass:.61,bounce:.793,friction:.54}
 s=new Shape(paint)
 s.box(dark,[0,0,0],.555,.552,.55,.012)
 for(let side of [-1,1]){
  for(let j=-2;j<=2;j++){
   s.box(wood,[j*.107,0,side*.28],.103,.538,.016,.004)
   s.box(oak,[side*.28,0,j*.107],.016,.538,.103,.004)
   s.box(wood,[j*.107,side*.28,0],.103,.016,.538,.004)
  }
  for(let k of [-1,1]){
   s.box(oak,[0,k*.269,side*.285],.606,.059,.045,.007)
   s.box(oak,[side*.285,k*.269,0],.045,.059,.55,.007)
   s.box(oak,[side*.269,0,k*.285],.058,.487,.045,.007)
   s.box(oak,[side*.285,0,k*.257],.045,.487,.043,.007)
   s.box(blue,[k*.187,side*.294,0],.025,.012,.563)
   s.box(blue,[k*.187,0,side*.305],.025,.605,.009)
  }
  s.box(oak,[side*.294,0,0],.022,.067,.603,.005,[side*.785,0,0])
  s.box(cream,[0,.04,side*.291],.234,.125,.006)
  s.box(blue,[0,.06,side*.297],.16,.019,.006)
  for(let a=-4;a<=4;a++)s.box(dark,[.015*a,.016,side*.297],.005+.001*(a&3),.04,.005)
 }
 out.crate={name:'木箱',mat:oak,g:s.mesh(),half:[.309,.305,.311],mass:6.5,bounce:.16,friction:.77}
 s=new Shape(paint)
 const brick=paint.get('b6543d',0,10)
 s.box(brick,[0,0,0],.629,.292,.332,.019)
 s.box('eaa77d',[0,.132,0],.63,.008,.334,.003)
 out.block={name:'陶土砖',mat:brick,g:s.mesh(),half:[.315,.147,.167],mass:4,bounce:.13,friction:.9}
 s=new Shape(paint)
 s.box(oak,[0,0,0],1.578,.102,.421,.01)
 for(let k of [-1,1]){
  s.box(dark,[0,k*.051,0],1.486,.003,.008)
  for(let j of [-1,1])s.cylinder('69594b',[j*.715,k*.052,.146],.014,.014,.006)
 }
 out.plank={name:'木板',mat:wood,g:s.mesh(),half:[.79,.054,.211],mass:3.4,bounce:.18,friction:.82}
 s=new Shape(paint)
 s.box('323a44',[0,-.242,0],.38,.05,.38,.016)
 s.cylinder(orange,[0,-.137,0],.11,.148,.167)
 s.cylinder(cream,[0,-.006,0],.089,.11,.097)
 s.cylinder(orange,[0,.092,0],.064,.089,.101)
 s.cylinder(cream,[0,.175,0],.047,.064,.065)
 s.cylinder(orange,[0,.236,0],.029,.047,.058)
 out.cone={name:'路锥',mat:orange,g:s.mesh(),half:[.19,.267,.19],mass:1.35,bounce:.13,friction:.81}
 for(const [key,name,hex,r,mass] of [['pendulum','摆球','2c808a',.239,1.23],['spring','弹簧球','eba350',.293,1.55]]){
  s=new Shape(paint)
  const tone=paint.get(hex,0,14)
  s.oval(tone,[0,0,0],[r,r,r],null,31)
  for(const y of [-.061,.061])s.add(new T.TorusGeometry(Math.sqrt(r*r-y*y),.0075,6,40),paint.get('f4ffe8',.42),0,y,0,[Math.PI/2,0,0])
  s.add(new T.TorusGeometry(r,.016,7,40),paint.get('163948',0,14),0,0,0,[Math.PI/2,0,0])
  s.cylinder('223f46',[0,r-.012,0],.06,.082,.052)
  out[key]={name,mat:tone,g:s.mesh(),half:[r,r,r],mass,bounce:.94,friction:.12,round:true}
 }
 return out
}
export function splinter(paint,mat,r,seed,kind){
 const s=new Shape(paint),a=r.x,b=r.y,c=r.z
 if(kind==='wire'){
  // Diamond mesh scraps keep their openings and a slightly bent selvage.
  const at=(i,j)=>[(i-j)*a*.5,(i+j-2)*b*.5,Math.sin(.98*i+seed+j)*c*.75]
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   if(i<2)s.rod(mat,at(i,j),at(i+1,j),.009,.008,5)
   if(j<2)s.rod(mat,at(i,j),at(i,j+1),.009,.008,5)
  }
  s.rod(mat,at(2,2),[.34*a,.88*b,c],.008,.006,5)
  return s.mesh()
 }
 if(kind==='wood'){
  const g=new T.BoxGeometry(2*a,2*b,2*c)
  const p=g.attributes.position
  for(let j=0;j<p.count;j++){
   const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
   p.setX(j,x*(.845+.15*Math.sin(seed+28*y+37*z)))
  }
  g.computeVertexNormals();s.add(g,mat)
  const line=paint.get('905930',0,8)
  for(let sign of [-1,1])s.box(line,[0,b*.21,sign*c],a*1.42,.003,.002)
  return s.mesh()
 }
 // Uneven extruded facets with an exposed rim. The contact volume uses these same vertices.
 const glass=kind==='glass',tile=kind==='tile'
 const n=glass?3:4+Math.floor(1.5+1.35*Math.sin(seed*.513))
 const rim=glass?paint.get('ace0e6',.19,14):tile?paint.get('a44a35',0,10):paint.get('977d68',0,10)
 const p=[],q=[]
 for(let i=0;i<n;i++){
  const angle=TAU*(i+.11*Math.sin(i*9.11+seed))/n
  const x=a*Math.cos(angle),y=b*Math.sin(angle)
  p.push([x,y,c*(.79+.18*Math.sin(seed+2.7*i))])
  q.push([x*.88,y*(.853+.112*Math.sin(i+seed)),-c*(.8+.17*Math.cos(i+seed))])
 }
 const facet=(a,b,c,color)=>{
  const k=s.p.length/3;s.p.push(...a,...b,...c);s.m.push(color,color,color)
  s.i.push(k,k+1,k+2);s.norm.push(0,0,0,0,0,0,0,0,0)
 }
 for(let i=1;i<n-1;i++){
  facet(p[0],p[i],p[i+1],mat);facet(q[0],q[i+1],q[i],mat)
 }
 for(let i=0;i<n;i++){
  const next=(i+1)%n
  facet(p[i],q[i],q[next],rim);facet(p[i],q[next],p[next],rim)
 }
 return s.mesh()
}
