import * as T from 'three'

const down=new T.Vector3(0,-1,0),normal=new T.Vector3(0,0,1)
// At night the directional sun is off. Ground contact remains readable under area lights.
export class Contacts {
 constructor(limit=128){
  const geometry=new T.PlaneGeometry(1,1),opacity=new T.InstancedBufferAttribute(new Float32Array(limit),1)
  geometry.setAttribute('weight',opacity)
  const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
   vertexShader:`attribute float weight;varying float alpha;varying vec2 st;
   void main(){alpha=weight;st=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 st;varying float alpha;
   void main(){vec2 q=st*2.-1.;float d=dot(q,q);
   float density=(1.-smoothstep(.015,1.,d))*.73+(1.-smoothstep(0.,.22,d))*.27;
   gl_FragColor=vec4(.014,.027,.039,density*alpha);}`
  })
  this.mesh=new T.InstancedMesh(geometry,mat,limit)
  this.mesh.count=0;this.mesh.frustumCulled=false;this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  this.weight=opacity;this.object=new T.Object3D()
 }
 update(items,eye){
  const mesh=this.mesh,o=this.object,sim=items.sim
  let k=0
  for(const rec of items.records){
   const p=rec.visual.position
   if(p.distanceToSquared(eye)>1320||!rec.live)continue
   if(!rec.cacheShade||!rec.body.isSleeping()||rec.cacheShade.edits!==items.edits.changed){
    const hit=sim.ray(p,down,3.2,true)
    rec.cacheShade={hit,edits:items.edits.changed}
   }
   const h=rec.cacheShade.hit
   if(!h||h.n.y<.49)continue
   const radius=rec.r
   const fly=Math.max(0,h.distance-radius.y)
   const strength=.413*(1-T.MathUtils.smoothstep(fly,.065,.94))
   if(strength<.012)continue
   const q=rec.visual.quaternion
   const theta=Math.atan2(2*(q.w*q.y+q.x*q.z),1-2*(q.x*q.x+q.y*q.y))
   o.position.copy(h.p).addScaledVector(h.n,.007)
   o.quaternion.setFromUnitVectors(normal,h.n);o.rotateZ(theta)
   o.scale.set(radius.x*3.87+fly*.54,radius.z*3.95+fly*.54,1)
   o.updateMatrix()
   this.weight.setX(k,strength)
   mesh.setMatrixAt(k++,o.matrix)
  }
  mesh.count=k;mesh.visible=k>0
  mesh.instanceMatrix.needsUpdate=true;this.weight.needsUpdate=true
 }
}
