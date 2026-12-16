import * as T from 'three'
// Placement and toss previews are view helpers. They do not enter the physics simulation or saved photos.
export class Guide{
 constructor(items){
  this.items=items
  this.group=new T.Group()
  this.ghost=new T.Mesh(items.prototypes.crate.g,new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   uniforms:{valid:{value:1}},
   vertexShader:`varying vec3 n;varying vec3 towards;
   void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;
    towards=-p.xyz;gl_Position=projectionMatrix*p;}`,
   fragmentShader:`varying vec3 n;varying vec3 towards;uniform float valid;
   void main(){vec3 v=normalize(n);float e=abs(dot(v,normalize(towards)));
   float rim=(1.-e)*(1.-e);
   vec3 c=mix(vec3(1.,.32,.19),vec3(.17,.92,.74),valid);
   gl_FragColor=vec4(c*(.89+v.y*.22)+vec3(.32,.42,.48)*rim,.31+.48*rim);}`
  }))
  this.dots=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({color:0xc7fff1,opacity:.86,transparent:true,depthWrite:false}),19)
  this.dots.frustumCulled=false;this.dots.instanceMatrix.setUsage(T.DynamicDrawUsage)
  this.group.add(this.ghost,this.dots)
  this.dummy=new T.Object3D();this.clear()
 }
 clear(){this.ghost.visible=this.dots.visible=false}
 place({p,q,blocking,def}){
  this.ghost.geometry=def.g;this.ghost.position.copy(p);this.ghost.quaternion.copy(q)
  this.ghost.material.uniforms.valid.value=blocking?0:1
  this.ghost.visible=true
 }
 path(origin,impulse){
  const {dots,dummy,items}=this
  let k=0
  const p=origin.clone(),v=impulse.clone()
  // Trace a centreline with the same gravity as Rapier. Objects have size, so contact can be earlier.
  const damping=items.held.type==='ball'?.08:.16,dt=.055
  for(let j=0;j<19;j++){
   v.y-=dt*9.81
   v.multiplyScalar(1/(1+dt*damping))
   const d=v.clone().normalize()
   const hit=items.sim.ray(p,d,v.length()*dt,false,c=>c.handle!==items.held.collider.handle)
   if(hit)p.copy(hit.p)
   else p.addScaledVector(v,dt)
   dummy.position.copy(p)
   dummy.scale.setScalar(hit?.047:.014+j*.00088)
   dummy.updateMatrix();dots.setMatrixAt(k++,dummy.matrix)
   if(hit)break
  }
  dots.visible=true;dots.count=k;dots.instanceMatrix.needsUpdate=true
 }
}
