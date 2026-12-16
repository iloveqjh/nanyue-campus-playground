import * as T from 'three'
const materials=new Map()
export function mat(color){
  if(!materials.has(color)){
    const material=new T.MeshStandardMaterial({color,roughness:.86,side:T.DoubleSide})
    material.name='NY_'+color.toString(16).padStart(6,'0')
    materials.set(color,material)
  }
  return materials.get(color)
}
export function group(parent,name){
  const g=new T.Group();g.name=name;parent.add(g);return g
}
export function put(parent,geo,color,name=''){
  const m=new T.Mesh(geo,mat(color));m.name=name;m.receiveShadow=true;m.castShadow=true;parent.add(m);return m
}
export function solid(parent,poly,base,height,col,bevel=0){
  const shape=new T.Shape(poly.map(([x,z])=>new T.Vector2(x,-z)))
  const g=new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:!!bevel,bevelSegments:1,bevelThickness:bevel,bevelSize:bevel})
  g.rotateX(-Math.PI/2);g.translate(0,base,0)
  return put(parent,g,col)
}
// Repeated bays, railings and mullions share primitives until the final per-building bake.
const cube=new T.BoxGeometry(),cylinders=new Map()
export function rect(parent,x,z,w,d,y,h,c,r=0){
  const m=put(parent,cube,c)
  m.position.set(x,y+h/2,z);m.scale.set(w,h,d);m.rotation.y=r
  return m
}
export function pillar(g,x,z,r,y,h,c,n=12){
  if(!cylinders.has(n))cylinders.set(n,new T.CylinderGeometry(1,1,1,n))
  const m=put(g,cylinders.get(n),c)
  m.position.set(x,y+h/2,z);m.scale.set(r,h,r);return m
}
const axis=new T.Vector3(0,1,0)
export function beam(g,a,b,r,c){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),diff=end.clone().sub(start)
  const m=put(g,cube,c)
  m.position.lerpVectors(start,end,.5);m.scale.set(r,diff.length(),r)
  m.quaternion.setFromUnitVectors(axis,diff.normalize())
  return m
}
export function ellipse(x,z,w,d){
  return Array.from({length:56},(_,i)=>[x+w*Math.cos(i*Math.PI/28),z+d*Math.sin(i*Math.PI/28)])
}
export function center(p){return [0,1].map(i=>p.reduce((s,v)=>s+v[i],0)/p.length)}
export function batch(parent){
  const colors=new Map(),groups=[]
  for(const m of parent.children){
    if(!m.isMesh){groups.push(m);continue}
    if(!colors.has(m.material))colors.set(m.material,[])
    colors.get(m.material).push(m)
  }
  parent.clear();for(const o of groups)parent.add(o)
  const v=new T.Vector3(),norm=new T.Matrix3()
  for(const [material,meshes] of colors){
    const n=meshes.reduce((s,m)=>s+m.geometry.attributes.position.count,0)
    const pos=new Float32Array(n*3),nor=new Float32Array(n*3),ind=[]
    let k=0
    for(const m of meshes){
      m.updateMatrix();norm.getNormalMatrix(m.matrix)
      const {position,normal}=m.geometry.attributes
      if(m.geometry.index){for(const i of m.geometry.index.array)ind.push(i+k)}
      else for(let i=0;i<position.count;i++)ind.push(i+k)
      for(let i=0;i<position.count;i++,k++){
        v.fromBufferAttribute(position,i).applyMatrix4(m.matrix).toArray(pos,3*k)
        v.fromBufferAttribute(normal,i).applyNormalMatrix(norm).toArray(nor,3*k)
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(pos,3))
    geo.setAttribute('normal',new T.BufferAttribute(nor,3));geo.setIndex(ind)
    const mesh=new T.Mesh(geo,material);mesh.name=parent.name+' · '+material.name
    mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh)
  }
}
