// Articulated ornamental wings. The player capsule and jump remain identical
// for every outfit. One shared mesh contains both banks of feather vanes.
import * as T from 'three'
export const finishes=['无','碧潮','流金','紫电']
export function unlocked(book){
 return [0,1,...(book.parkour>0?[2]:[]),...(book.incursionWin||book.survived>=5?[3]:[])]
}
const colors=[
 null,[[.08,.47,.67],[.41,1,.95]],
 [[.94,.325,.069],[1,.882,.438]],
 [[.457,.125,.918],[1,.506,.94]]
]
let plumes
function fan(){
 const p=[],emboss=[]
 const v=(a,kind,u)=>{p.push(...a);emboss.push(kind,u)}
 function vane(side,A,B,width,bend,depth,glow=0){
  const [x,y,z]=A,dx=B[0]-x,dy=B[1]-y,dz=B[2]-z
  const len=Math.hypot(dx,dy)
  const at=(t,f=0,raised=0)=>{
   const d=Math.sin(Math.PI*t)*bend+f
   return [side*(x+t*dx-dy/len*d),y+t*dy+dx/len*d,z+t*dz+raised]
  }
  const curve=[[0,.06],[.26,.84],[.59,1],[.81,.52],[1,.011]]
  for(let i=1;i<curve.length;i++){
   const [lo,a]=curve[i-1],[hi,b]=curve[i]
   for(const l of [-1,1]){
    const edge=at(lo,l*width*a),end=at(hi,l*width*b)
    for(const back of [-1,1]){
     const m=at(lo,0,a*depth*back),n=at(hi,0,b*depth*back)
     const shade=glow||(.21+.32*(l===1)+.11*(back===1))
     v(edge,shade,lo);v(m,shade,lo);v(n,shade,hi)
     v(n,shade,hi);v(end,shade,hi);v(edge,shade,lo)
    }
    if(!glow&&l===1){
     const m=at(lo,l*(width-.006)*a),n=at(hi,l*(width-.006)*b)
     m[2]+=a*.005;n[2]+=b*.005
     v(m,1,lo);v(n,1,hi);v(edge,1,lo)
     v(n,1,hi);v(end,1,hi);v(edge,1,lo)
    }
   }
  }
 }
 for(const s of [-1,1]){
  // Primary, secondary and leading edge arcs. Sweep the tips backwards so
  // they stay clear of the hands even while the character is running.
  for(let i=0;i<8;i++){
   const t=i/7
   const a=[.158+.092*Math.sin(t*3.14),.109-.173*t,-.037]
   const b=[.913+.098*Math.sin(t*3.7)-.379*t,.582-1.054*t,-.154-.174*t]
   vane(s,a,b,.055-.009*t,.024+.051*t,.024)
   const c=[.281+.053*Math.sin(t*3.14),.16-.251*t,-.119]
   const d=[b[0]*.82,b[1]*.762,-.198-.126*t]
   vane(s,c,d,.012,.025,.006,1)
  }
  for(let i=0;i<6;i++){
   const t=i/5
   vane(s,[.027,.017,-.059],[.598-.252*t,.31-.604*t,-.202],.044,.057,.019)
  }
  vane(s,[.028,.012,-.146],[.494,.298,-.25],.034,.037,.028,.83)
  vane(s,[.056,.008,-.172],[.398,.254,-.274],.011,.03,.005,1)
  vane(s,[.028,-.076,-.153],[.172,.019,-.196],.026,-.008,.024,.89)
 }
 for(const s of [-1,1])vane(s,[.01,-.088,-.23],[.012,.098,-.218],.031,.014,.034,1)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('emboss',new T.Float32BufferAttribute(emboss,2))
 return geo
}
const vertexShader=`
attribute vec2 emboss;
uniform float time,lift,spread;
varying vec2 surface;
varying vec3 wp;
void main(){
 vec3 p=position;
 float a=abs(p.x);
 float t=time*2.37-a*2.;
 float beat=sin(t)*.084+lift*.152;
 p.y+=beat*a;
 p.z-=a*(.18-beat*.94+lift*.07);
 p.x*=.95+beat*.32;
 p*=spread;
 wp=(modelMatrix*vec4(p,1.)).xyz;
 surface=emboss;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`
const fragmentShader=`
varying vec2 surface;
varying vec3 wp;
uniform float time,portrait;
uniform vec3 enamel,light;
void main(){
 vec3 N=normalize(cross(dFdx(wp),dFdy(wp)));
 float f=surface.x,u=surface.y;
 float rim=pow(1.-abs(dot(N,normalize(cameraPosition-wp))),2.);
 float line=pow(max(0.,cos((u-time*.74)*6.283)),18.);
 vec3 c=mix(vec3(.046,.106,.18),enamel,f)*(.67+.33*u)+rim*.16;
 c=mix(c,vec3(1.,.79,.41),smoothstep(.74,.84,f));
 c=mix(c,light*(.8+.2*u),smoothstep(.91,.99,f));
 c+=light*(line*.32+.18*u*u+.34*pow(u,8.)+.029);
 gl_FragColor=vec4(c,portrait>.5?1.:smoothstep(.88,1.,f)*.77+line*.11);
}`
export class Plumes{
 constructor(rig,portrait){
  const uniforms=this.u={enamel:{value:new T.Vector3()},light:{value:new T.Vector3()},time:{value:0},lift:{value:0},spread:{value:1},portrait:{value:+portrait}}
  const mat=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide})
  this.mesh=new T.Mesh(plumes??=fan(),mat)
  this.mesh.position.set(0,rig.nodes.clavicle_l.position.y-.052,-.136)
  rig.nodes.spine_03.add(this.mesh)
 }
 select(n){
  this.mesh.visible=!!n
  if(n){
   this.u.enamel.value.fromArray(colors[n][0])
   this.u.light.value.fromArray(colors[n][1])
  }
 }
 tick(t,lift,spread){
  this.u.time.value=t
  this.u.lift.value=lift
  this.u.spread.value=spread
 }
 dispose(){this.mesh.material.dispose();this.mesh.removeFromParent()}
}

