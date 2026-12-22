import * as T from 'three'
import {detailPalms} from './palm-crown.mjs'

// Retain the authored trunks and crowns. Add a few irregular sprays at the
// distance where individual leaves disappear but a polygon silhouette is obvious.
const copies=new WeakMap()
function generator(seed){
 return ()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296}
}
function canopy(g,materials){
 if(copies.has(g))return copies.get(g)
 const src=g.attributes.position.array,attr=g.attributes.matId.array,tri=g.index.array
 const colors=materials.map(a=>a[0])
 const random=generator(541372+attr[0])
 const pos=Array.from(src),ix=Array.from(tri),mat=Array.from(attr)
 const a=new T.Vector3(),b=a.clone(),c=a.clone(),u=a.clone(),v=a.clone(),n=a.clone(),side=a.clone()
 g.computeVertexNormals()
 const norm=Array.from(g.attributes.normal.array)
 const uv=new Array(mat.length*2).fill(0)
 for(let k=0;k<tri.length;k+=3){
  const i=tri[k],j=tri[k+1],l=tri[k+2]
  const base=attr[i],label=colors[base]
  if(materials[base][2]!==5)continue
  const shades=[1,2,3,4].map(n=>colors.indexOf(label.replace(/· [1-4]$/,'· '+n)))
  a.fromArray(src,3*i);b.fromArray(src,3*j);c.fromArray(src,3*l)
  u.subVectors(b,a);v.subVectors(c,a);n.crossVectors(u,v)
  const area=n.length()*.5
  if(area<.005)continue
  n.normalize()
  // Normal orientation in the source depends on the winding of each sphere.
  if(n.x*(a.x+b.x+c.x)+n.z*(a.z+b.z+c.z)+n.y*(a.y+b.y+c.y-4.78)<0)n.negate()
  const count=Math.min(6,Math.floor(area*18+random()+.64))
  for(let t=0;t<count;t++){
   const p=Math.sqrt(random()),q=random()
   const center=a.clone().addScaledVector(u,p*q).addScaledVector(v,p*(1-q))
   const s=.085+random()*.119,theta=random()*6.283
   center.addScaledVector(n,s*(random()-.16))
   const dir=new T.Vector3(Math.cos(theta),1.3*random()-.52,Math.sin(theta)).addScaledVector(n,.72).normalize()
   side.crossVectors(dir,n).normalize()
   if(side.lengthSq()<.01)side.set(.55,.45,0)
   const id=pos.length/3
   const tone=shades[Math.max(0,Math.min(3,Math.floor((center.y-1.44)*1.14+random()*2.94)))]
   for(const [x,z] of [[-.94,0],[-.21,.59],[1.19,.02],[-.08,-.65]]){
    const point=center.clone().addScaledVector(dir,x*s).addScaledVector(side,z*s)
    pos.push(point.x,point.y+z*z*s*.34,point.z)
    norm.push(n.x,n.y,n.z)
    mat.push(tone>=0?tone:base)
    uv.push((x+1)*.5,-2)
   }
   ix.push(id,id+1,id+2,id,id+2,id+3)
  }
 }
 const mesh=new T.BufferGeometry()
 mesh.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 mesh.setAttribute('matId',new T.Uint16BufferAttribute(mat,1))
 mesh.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
 mesh.setAttribute('clothUV',new T.Float32BufferAttribute(uv,2))
 mesh.setIndex(ix);mesh.computeBoundingBox();mesh.computeBoundingSphere()
 copies.set(g,mesh)
 return mesh
}
export function crown(name,forms,materials){
 if(!/^(庭树|细叶|山林|林冠|山树)$/.test(name))return null
 const g=name==='山林'?forms[0]:forms.at(-1)
 const model=canopy(g,materials)
 return {model,range:/^(庭树|细叶)$/.test(name)?180:230}
}

// A 1 m² clump pattern is instanced in a moving disc. Turf under the white
// markings of sport.py stays below the paint. No blades are generated on paths.
export class Turf{
 constructor(studio){
  this.studio=studio;this.center=new T.Vector3(Infinity,0,0)
  const table=studio.campus.metadata.materials
  const ids=['437541','4a8546','5d964e','699d50','76a659'].map(hex=>{
   const id=table.length
   table.push(['短草',hex,16,0,hex,0,0,.94])
   return id
  })
  const pos=[],color=[],uv=[],norm=[],random=generator(435712)
  const vert=(x,y,z,id,k)=>{pos.push(x,y,z);color.push(id);uv.push(k,-1);norm.push(0,1,0)}
  for(let i=0;i<105;i++){
   const x=.485*(random()*2-1),z=.485*(random()*2-1)
   for(let j=0;j<4;j++){
    const t=random()*6.283,dx=Math.cos(t),dz=Math.sin(t)
    const h=.016+random()*.0165,w=.0038+random()*.0043
    const c=ids[Math.floor(random()*ids.length)]
    vert(x+dz*w,-.0002,z-dx*w,c,0)
    vert(x-dz*w,-.0002,z+dx*w,c,0)
    vert(x+dx*h*.71,h,z+dz*h*.71,c,1)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  g.setAttribute('clothUV',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('matId',new T.Uint16BufferAttribute(color,1))
  const m=this.mesh=new T.InstancedMesh(g,studio.shader,620)
  m.name='田径场短草';m.frustumCulled=false;m.visible=false;m.count=0
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  studio.scene.add(m);studio.extras.push(m);this.meadow=new Meadow(studio,g)
 }
 update(){
  this.meadow.update()
  const s=this.studio,p=s.camera.position,mesh=this.mesh
  if(s.quality<2||p.x<74||p.x>170||p.z> -179||p.z< -317||p.y>13||p.y<.03){
   mesh.visible=false;this.center.x=Infinity;return
  }
  if(this.center.distanceToSquared(p)<.61&&this.q===s.quality)return
  this.center.copy(p);this.q=s.quality
  const r=this.q===3?13:10
  const mat=new T.Matrix4()
  let n=0
  for(let x=Math.max(87,Math.floor(p.x)-r);x<=Math.min(156,Math.ceil(p.x)+r);x++){
   for(let y=Math.max(192,Math.floor(-p.z)-r);y<=Math.min(303,Math.ceil(-p.z)+r);y++){
    if((x+.5-p.x)**2+(-y-.5-p.z)**2>r*r)continue
    const h=.134+Math.floor((y-192)/8)*.0001
    const seed=Math.imul(x,37386191)^Math.imul(y,538349)
    mat.makeRotationY((seed&3)*Math.PI*.5)
    mat.setPosition(x+.5,h,-y-.5)
    mesh.setMatrixAt(n++,mat)
   }
  }
  mesh.visible=n>0;mesh.count=n
  if(n){mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,n*16);mesh.instanceMatrix.needsUpdate=true}
 }
}
// A local cutout atlas shared by street trees and hedges. The premultiplied
// brightness stores veins and the bend along each side of the midrib.
export function leafSpray(){
 const random=generator(30287)
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=384
 const c=canvas.getContext('2d')
 c.scale(384,384)
 const tint=x=>'rgb('+Array(3).fill(Math.floor(255*x)).join(',')+')'
 function leaf(x,y,ang,len){
  const w=len*(.22+random()*.16),value=.56+random()*.4
  c.save();c.translate(x,y);c.rotate(ang)
  for(const side of [-1,1]){
   c.beginPath();c.moveTo(0,0)
   c.bezierCurveTo(len*.33,side*w,len*.57,side*w,len,0)
   c.lineTo(0,0);c.fillStyle=tint(value*(side>0?.73:1));c.fill()
  }
  c.strokeStyle=tint(value);c.beginPath();c.moveTo(-.031,0);c.lineTo(len*.77,0);c.lineWidth=.004;c.stroke()
  c.restore()
 }
 const twig=(x0,y0,x1,y1,n)=>{
  c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.strokeStyle=tint(.4);c.lineWidth=.009;c.stroke()
  const ang=Math.atan2(y1-y0,x1-x0)
  for(let i=1;i<=n;i++){
   const k=(i-.31*random())/n
   const x=x0+k*(x1-x0),y=y0+k*(y1-y0)
   leaf(x,y,ang+(i%2===0?1:-1)*(.54+random()*.95),.083+random()*.092)
  }
  leaf(x1,y1,ang,.12)
 }
 for(const [x,y] of [[.18,.713],[.8,.653],[.422,.634],[.533,.847],[.792,.378],[.241,.419],[.387,.89],[.493,.174],[.62,.59],[.505,.36],[.198,.567],[.637,.817]])twig(.485,.47,x,y,10)
 const t=new T.CanvasTexture(canvas)
 t.wrapS=t.wrapT=T.ClampToEdgeWrapping
 t.premultiplyAlpha=true
 return t
}

// Replace the faceted, solid crowns in the close LOD with clumps sampled on
// their authored surface. Trunks, branches, transforms and physics stay put.
function leafy(g,materials,hedge,variant){
 const src=g.attributes.position.array,keys=g.attributes.matId.array,tri=g.index.array
 const pos=[],ix=[],mat=[],norm=[],uv=[],random=generator(24675+keys[tri.at(-1)]+73*variant)
 const V=T.Vector3,a=new V(),b=new V(),c=new V(),p=new V(),q=new V(),n=new V(),side=new V(),up=new V()
 const target=hedge?.24:1.67,size=hedge?.28:.325
 let acc=.5
 for(let k=0;k<tri.length;k+=3){
  const i=tri[k],j=tri[k+1],l=tri[k+2],id=keys[i],key=materials[id][0]
  a.fromArray(src,i*3);b.fromArray(src,j*3);c.fromArray(src,l*3)
  if(!key.includes('叶片')){
   for(const v of [a,b,c]){
    ix.push(mat.length);mat.push(id);pos.push(...v);norm.push(0,0,0);uv.push(0,0)
   }
   continue
  }
  b.sub(a);c.sub(a)
  const area=n.crossVectors(b,c).length()*.5
  if(area<.00006)continue
  n.normalize()
  if(n.x*a.x+n.z*a.z+n.y*(a.y-target)<0)n.negate()
  acc+=area/(size*size)*(hedge?4.91:4.25)
  for(;acc>=1;acc--){
   const f=Math.sqrt(random()),t=random(),angle=random()*Math.PI*2
   p.copy(a).addScaledVector(b,f*t).addScaledVector(c,f*(1-t))
   const length=size*(.72+random()*.68)
   q.set(Math.cos(angle),random()*1.4-.5,Math.sin(angle)).addScaledVector(n,.53).normalize()
   side.set(-Math.sin(angle),.5-random(),Math.cos(angle)).normalize()
   up.crossVectors(q,side).normalize()
   if(up.y<0)up.negate()
   // Some sprays slope down, some reach upward to break the outline.
   up.addScaledVector(q,.58+random()*.82).normalize()
   const first=mat.length
   for(let j=0;j<4;j++){
    const x=j&1,y=j>>1
    const a=(x-.5)*length,b=(y-.5)*length
    pos.push(p.x+side.x*a+up.x*b,p.y+side.y*a+up.y*b,p.z+side.z*a+up.z*b)
    norm.push(n.x*.46+q.x*.54,n.y*.46+q.y*.54+.24,n.z*.46+q.z*.54)
    uv.push(x,y-6)
    mat.push(id)
   }
   ix.push(first,first+1,first+2,first+1,first+3,first+2)
  }
 }
 const m=new T.BufferGeometry()
 m.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 m.setAttribute('matId',new T.Uint16BufferAttribute(mat,1))
 m.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
 m.setAttribute('clothUV',new T.Float32BufferAttribute(uv,2))
 m.setIndex(ix);m.computeBoundingBox();m.computeBoundingSphere()
 return m
}
export function detailTrees(campus){
 detailPalms(campus,generator)
 hillsideGroves(campus)
 let variant=0
 for(const b of campus.batches){
  if(b.name==='花丛')b.meshes[0].geometry=blossom(b.forms[0],campus.metadata.materials)
  if(!['庭树','细叶','花篱','山树'].includes(b.name))continue
  b.meshes[0].geometry=leafy(b.forms[0],campus.metadata.materials,b.name==='花篱',++variant)
 }
}

// Only plant above grade on existing mountain soil. The film uses a dense
// forest here; use the far crowns and a sparser understory for free roam.
function hillsideGroves(campus){
 const soil=campus.metadata.materials.findIndex(m=>m[0]==='NY_92ab79')
 const forms=campus.batches.filter(b=>b.name==='林冠').map(b=>b.meshes.at(-1))
 if(soil<0||!forms.length)return
 const rng=generator(314213),a=new T.Vector3(),b=a.clone(),c=a.clone(),p=a.clone(),scale=a.clone()
 const poses=forms.map(()=>[])
 let carry=.38
 for(const {geo:g,box} of campus.cells){
  if(box.max.y<4.3)continue
  const ix=g.index.array,h=g.attributes.position,ids=g.attributes.matId.array
  if(!ids.includes(soil))continue
  for(let k=0;k<ix.length;k+=3){
   if(ids[ix[k]]!==soil)continue
   a.fromBufferAttribute(h,ix[k]);b.fromBufferAttribute(h,ix[k+1]).sub(a);c.fromBufferAttribute(h,ix[k+2]).sub(a)
   const area=.5*Math.abs(b.x*c.z-b.z*c.x)
   const growth=.58+.19*Math.cos(a.z*.11+a.x*.059)+.13*Math.sin(a.z*.08)
   carry+=area*growth/58
   for(;carry>=1;carry--){
    const f=Math.sqrt(rng()),t=rng()
    p.copy(a).addScaledVector(b,f*t).addScaledVector(c,f*(1-t))
    if(p.y<4.3)continue
    const width=1.16+1.62*rng()
    p.y-=.29
    scale.set(width,1.34+1.98*rng()*rng(),width*(.78+.41*rng()))
    poses[Math.floor(rng()*forms.length)].push(new T.Matrix4().makeRotationY(rng()*6.283).scale(scale).setPosition(p))
   }
  }
 }
 campus.groveCount=0
 for(const [i,list] of poses.entries()){
  if(!list.length)continue
  const o=new T.InstancedMesh(forms[i].geometry,forms[i].material,list.length)
  for(const [j,m] of list.entries())o.setMatrixAt(j,m)
  o.computeBoundingSphere();o.matrixAutoUpdate=false;o.name='近山次生林'
  campus.solids.add(o);campus.groveCount+=list.length
 }
}

// Rasterise the original lawns and the stream banks. Align each instance
// with the grade, avoiding curbs and the rocky construction bank.
class Meadow{
 constructor(s,clump){
  this.s=s;this.x=Infinity;this.z=0;this.quality=-1
  const size=1344
  const top=this.top=new Int16Array(size*size).fill(-32768)
  const grass=new Uint8Array(size*size)
  const mats=s.campus.metadata.materials
  for(const cell of s.campus.cells){
   if(cell.box.min.y>1.81||cell.box.max.y< -5.19||cell.box.min.x>336||cell.box.max.x< -336||cell.box.min.z>336||cell.box.max.z< -336)continue
   const g=cell.geo,I=g.index.array,P=g.attributes.position.array,A=g.attributes.matId.array
   for(let i=0;i<I.length;i+=3){
    const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,h=P[a+1]
    const shore=P[a]>75&&P[a]<232&&P[a+2]< -81&&P[a+2]> -227
    if(h>1.81||h<(shore?-5.19:0))continue
    const rise=P[b+1]-h,grade=P[c+1]-h
    if(!shore&&(rise||grade)||Math.max(Math.abs(rise),Math.abs(grade))>1.25)continue
    const x=P[a]*2+671.5,y=P[a+2]*2+671.5,dx=P[b]*2+671.5-x,dy=P[b+2]*2+671.5-y,u=P[c]*2+671.5-x,v=P[c+2]*2+671.5-y
    const det=dx*v-dy*u
    if(Math.abs(det)<.01)continue
    const x1=Math.max(0,Math.ceil(x+Math.min(0,dx,u))),x2=Math.min(size-1,Math.floor(x+Math.max(0,dx,u)))
    const y1=Math.max(0,Math.ceil(y+Math.min(0,dy,v))),y2=Math.min(size-1,Math.floor(y+Math.max(0,dy,v)))
    const material=mats[A[I[i]]]
    const valid=material[2]===4&&!material[0].includes('草坪 ')
    for(let j=y1;j<=y2;j++)for(let k=x1;k<=x2;k++){
     const index=k+j*size
     const f=((k-x)*v-(j-y)*u)/det,z=((j-y)*dx-(k-x)*dy)/det
     if(f>=-1e-5&&z>=-1e-5&&f+z<=1.00001){
      const elev=h+f*rise+z*grade
      const level=Math.round(elev*2048)
      if(level<top[index])continue
      const X=(k-671.5)*.5,Z=(j-671.5)*.5
      const bare=shore&&elev<-.135&&X>145&&Z+149.5+(X-147)*.676>0
      top[index]=level;grass[index]=Number(valid&&!bare&&elev> -5.13)
     }
    }
   }
  }
  for(let i=0;i<top.length;i++)if(!grass[i])top[i]=-32768
  const geo=clump.clone()
  const twig=geo.attributes.position
  for(let i=0;i<twig.count;i++){
   const a=twig.getX(i),b=twig.getY(i),c=twig.getZ(i)
   const mod=.33*Math.sin(a*9+c*12)+.83
   twig.setXYZ(i,a*.49,b*2.46*mod-.005,c*.49)
  }
  const m=this.mesh=new T.InstancedMesh(geo,s.shader,1750)
  m.name='湖畔与林下草甸';m.frustumCulled=false;m.count=0
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  s.scene.add(m);s.extras.push(m)
 }
 update(){
  const s=this.s,m=this.mesh,p=s.camera.position
  if(s.quality<1||p.y>12||p.y< -5.21||Math.abs(p.x)>345||Math.abs(p.z)>345){
   m.visible=false;this.x=Infinity;return
  }
  const X=Math.floor(p.x*2),Z=Math.floor(p.z*2)
  if(this.x===X&&this.z===Z&&this.quality===s.quality)return
  this.x=X;this.z=Z;this.quality=s.quality
  const r=[0,12,18,23][s.quality],mat=new T.Matrix4(),top=this.top
  let n=0
  for(let x=X-r;x<=X+r;x++)for(let z=Z-r;z<=Z+r;z++){
   if(Math.abs(x)>670||Math.abs(z)>670||(X-x)**2+(Z-z)**2>r*r)continue
   const i=(x+672)+(z+672)*1344,h=top[i]
   if(h===-32768||Math.abs(4*h-top[i-1]-top[i+1]-top[i-1344]-top[i+1344])>199)continue
   const dx=(top[i+1]-top[i-1])/2048,dz=(top[i+1344]-top[i-1344])/2048
   if(dx*dx+dz*dz>.93)continue
   const seed=Math.imul(x,111819)^Math.imul(z,48918235)
   mat.makeRotationY((seed&3)*1.570796)
   mat.elements[5]=(.57+((seed>>>12)&127)/158)*(h<0?.781:1)
   mat.elements[1]=mat.elements[0]*dx+mat.elements[2]*dz
   mat.elements[9]=mat.elements[8]*dx+mat.elements[10]*dz
   mat.setPosition(x*.5+.25,h/2048,z*.5+.25)
   m.setMatrixAt(n++,mat)
  }
  m.visible=n>0;m.count=n
  if(n){m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,n*16);m.instanceMatrix.needsUpdate=true}
 }
}

// Re-sweep the authored canna leaves around a curved midrib. Each floret
// keeps its original centre. The second UV channel drives venation and wind.
function blossom(g,palette){
 const p=g.attributes.position.array,k=g.attributes.matId.array
 const attr=[],mat=[],index=[],uv=[],random=generator(4853+k[0])
 const vertex=(x,y,z,key,u=0,v=0)=>{attr.push(x,y,z);mat.push(key);uv.push(u,v)}
 const patch=(cols,rows,f)=>{
  const start=mat.length,stride=cols+1
  for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){
   const a=start+c+r*stride
   f(c/cols,r/rows)
   if(r&&c)index.push(a-stride-1,a-stride,a,a-stride-1,a,a-1)
  }
 }
 let stalk
 for(let i=0;i<k.length;){
  const key=k[i]
  if(palette[key][0].includes('花穗')){
   let x=0,y=0,z=0
   for(let j=0;j<12;j++){
    x+=p[(i+j)*3]/12;y+=p[(i+j)*3+1]/12;z+=p[(i+j)*3+2]/12
   }
   if(stalk)patch(4,3,(u,v)=>{
    const theta=2*Math.PI*u,r=.0055+.008*v**4,joint=Math.min(stalk.y,y-.086)
    vertex(stalk.x+(x-stalk.x)*v+r*Math.cos(theta),
      joint+(y-.038-joint)*v-.009*Math.sin(Math.PI*v),
      stalk.z+(z-stalk.z)*v+r*Math.sin(theta),stalk.id,0,-1.9)
   })
   const theta=random()*6.283
   for(let j=0;j<6;j++){
    const a=theta+j*2.39996,dx=Math.cos(a),dz=Math.sin(a)
    const reach=.039+random()*.035,w=.024+random()*.011
    const lift=.069+random()*.063,fold=.017+random()*.021
    patch(3,5,(u,v)=>{
     const b=u*2-1
     const d=(.063*v+.937*v*v)*reach
     const width=w*b*Math.pow(Math.max(.0001,Math.sin(v*2.965)),.656)
     const tip=(v*v*v)*(fold*1.2+b*b*.011)
     vertex(x+dx*d-dz*width,y-.046+v*lift-tip+.014*b*b*v,z+dz*d+dx*width,key,u,-3.17-.68*v)
    })
   }
   i+=12
  }else if(i+8<k.length&&palette[k[i+8]][0].includes('花穗')&&k[i+7]===key){
   const l=mat.length
   stalk={x:0,y:0,z:0,id:key}
   for(let j=0;j<8;j++){
    const a=(i+j)*3
    vertex(p[a],p[a+1],p[a+2],key,0,-1.9)
    if(j>=4){stalk.x+=p[a]/4;stalk.y+=p[a+1]/4;stalk.z+=p[a+2]/4}
   }
   for(let j=0;j<4;j++){
    const a=l+j,b=l+(j+1)%4
    index.push(a,b,b+4,a,b+4,a+4)
   }
   i+=8
  }else{
   const ox=p[i*3],oy=p[i*3+1],oz=p[i*3+2]
   const dx=p[(i+3)*3]-ox,dz=p[(i+3)*3+2]-oz,h=p[(i+3)*3+1]-oy
   const span=Math.max(.05,Math.hypot(dx,dz)),curvature=.075+.124*random()
   const width=.052+.042*random(),roll=.175+random()*.329,skew=(random()-.5)*.13
   patch(4,9,(u,v)=>{
    const b=u*2-1,d=v*(.396+.604*v),taper=Math.pow(Math.max(.0001,Math.sin(v*3.14159)),.794)
    const edge=b*width*taper*(1.+.053*Math.sin(v*13.74+1.82*b))
    const side=edge+skew*v*(1.-v)
    const height=v*h+curvature*Math.sin(v*2.998)+roll*edge*b+.015*v*v*Math.cos(v*11.23+b)
    vertex(ox+dx*d-dz/span*side,oy+height,oz+dz*d+dx/span*side,key,u,-2.12-.711*v)
   })
   i+=7
  }
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(attr,3))
 geom.setAttribute('matId',new T.Uint16BufferAttribute(mat,1))
 geom.setAttribute('clothUV',new T.Float32BufferAttribute(uv,2))
 geom.setIndex(index);geom.computeVertexNormals();geom.computeBoundingSphere()
 return geom
}

// A handful of birds over the teaching lake and small seasonal visitors to
// the planting beds. One dynamic buffer for the visible silhouettes.
export class Visitors{
 constructor(studio){
  this.studio=studio
  const places=[]
  for(const b of studio.campus.batches)if(b.name==='花丛'||b.name==='花篱'){
   const stride=b.name==='花丛'?4:17
   for(let i=0;i<b.count;i+=stride)places.push([b,i])
  }
  this.places=places
  const g=new T.BufferGeometry()
  this.pos=new T.BufferAttribute(new Float32Array(4096*3),3).setUsage(T.DynamicDrawUsage)
  this.col=new T.BufferAttribute(new Float32Array(4096*3),3).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',this.pos);g.setAttribute('color',this.col)
  this.mesh=new T.Mesh(g,new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:`attribute vec3 color;varying vec3 shade;
      void main(){shade=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 shade;void main(){gl_FragColor=vec4(shade,shade.g>.9?.76:0.);}`
  }))
  this.mesh.frustumCulled=false;this.mesh.name='湖上飞鸟与花间蝶影'
  studio.scene.add(this.mesh);studio.extras.push(this.mesh)
 }
 update(t){
  const {mesh,studio:s,places}=this,c=s.camera.position,dark=s.u.dark.value
  if(s.quality===0||c.y>112){mesh.visible=false;return}
  let n=0
  const tri=(x,y,z,hue)=>{this.pos.setXYZ(n,x,y,z);this.col.setXYZ(n++,...hue)}
  const sin=Math.sin,cos=Math.cos
  function flight(x,y,z,a,span,flap,hue,bird){
   const dx=cos(a),dz=sin(a)
   const point=(width,advance,rise)=>tri(x+span*(dz*width+dx*advance),y+rise*span,z+span*(-dx*width+dz*advance),hue)
   for(const sign of [-1,1]){
    point(0,.33,0);point(0,-.51,0);point(.6*sign,.06,.19+.31*flap)
    point(.6*sign,.06,.19+.31*flap);point(0,-.51,0)
    point(sign*(bird?1.:.84-.33*flap),bird?-.32:.55,.12+.64*flap)
    if(bird){point(0,.22,0);point(0,-.39,0);point(.18*sign,-.74,.029)}
   }
  }
  if(dark<.68&&(c.x-25)**2+(c.y-20)**2+(c.z+62)**2<210**2){
   for(let i=0;i<11;i++){
    const a=.135*t-.064*i+.05*sin(i*14.73+t*.42)
    const r=49+i*.76+7*sin(i*11.63)
    const y=25+3*sin(i*.45+t*.38)+2*cos(i*2.16)
    flight(28+cos(a)*r,y,-62+sin(a)*r*.64,a+1.5708,.31+.093*sin(i*8.32),sin(t*16+i*3.21)*(.36+.35*sin(t*1.62+i)),[.172,.179,.22],true)
   }
  }
  for(let j=0;j<places.length;j++){
   const [b,i]=places[j]
   if(b.hidden[i])continue
   const x=b.points[i*3],z=b.points[i*3+2],y=b.points[i*3+1]+1.04
   if((x-c.x)**2+(y-c.y)**2+(z-c.z)**2>24**2)continue
   const a=t*1.43+17*j
   const u=x+.44*cos(a),v=y+.167*cos(a*1.62),w=z+.24*sin(a*1.81)
   if(dark<.51){
    flight(u,v,w,a+1.571,.062,sin(44*t+j),j%2?[1,.73,.19]:[.82,.886,.98],false)
   }else if(sin(a)>.0){
    const r=.026*sin(a)
    for(let k=0;k<3;k++){
     const a=k*2.094
     tri(u+cos(a)*r,v+sin(a)*r,w+cos(a)*r,[.94,1.,.48])
    }
   }
  }
  mesh.visible=n>0
  mesh.geometry.setDrawRange(0,n)
  if(n)for(const attr of [this.col,this.pos]){
   attr.clearUpdateRanges();attr.addUpdateRange(0,n*3);attr.needsUpdate=true
  }
 }
}

