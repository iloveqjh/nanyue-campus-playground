import * as T from 'three'

// Replace only the visible leaves. Keep packed geometry intact for physics,
// and share its LOD range so a neighbouring cell never disappears early.
function stripLeaves(mesh,geo,leaves,minHeight){
 const ids=geo.attributes.matId.array,p=geo.attributes.position.array,ix=geo.index.array
 let index
 for(let k=0;k<ix.length;k+=3){
  const j=ix[k]
  if(p[3*j+1]<=minHeight||!leaves.has(ids[j]))continue
  index??=geo.index.clone()
  index.array[k+1]=index.array[k+2]=j
 }
 if(!index)return
 const g=new T.BufferGeometry()
 for(const [key,a] of Object.entries(geo.attributes))g.setAttribute(key,a)
 g.setIndex(index);g.drawRange=geo.drawRange
 g.boundingSphere=geo.boundingSphere;g.boundingBox=geo.boundingBox
 mesh.geometry=g
}

function planting(campus){
 const labels=campus.metadata.materials.map(m=>m[0])
 const stem=labels.indexOf('绿植 · 树干')
 const leaves=new Set(['苍绿','冬青','春梢'].map(n=>labels.indexOf('绿植 · '+n)))
 const roots=[]
 for(const {geo,mesh,type} of campus.cells){
  if(type!==0)continue
  const ids=geo.attributes.matId.array,p=geo.attributes.position.array
  for(let j=0;j<ids.length;j++){
   if(ids[j]!==stem)continue
   const x=p[3*j],y=p[3*j+1],z=p[3*j+2]
   let root=roots.find(a=>(x-a.x)**2+(z-a.z)**2<.65**2)
   if(!root)roots.push(root={x,z,low:Infinity,top:-Infinity,ring:new Map()})
   root.top=Math.max(root.top,y)
   if(y<root.low){root.low=y;root.ring.clear()}
   if(y===root.low)root.ring.set(x+'/'+z,[x,z])
  }
  stripLeaves(mesh,geo,leaves,2.5)
 }
 for(const root of roots){
  // A trunk may span two cells. Average the unique base ring only once.
  root.x=root.z=0
  for(const [x,z] of root.ring.values()){root.x+=x/root.ring.size;root.z+=z/root.ring.size}
 }
 for(const batch of campus.batches){
  if(batch.name!=='广场棕榈')continue
  const ids=new Set(labels.flatMap((name,i)=>name.includes('叶片')?[i]:[]))
  for(const mesh of batch.meshes)stripLeaves(mesh,mesh.geometry,ids,5.8)
  for(let i=0;i<batch.count;i++){
   const [x,low,z,,,scale]=batch.poses.subarray(7*i,7*i+7)
   roots.push({x,z,low,top:low+6.427*scale})
  }
 }
 return roots
}

// A spiralling crown with curved ribs and drooping pinnate blades. Each
// blade needs three triangles; the UV carries two independent wind weights.
function crown(random,greens){
 const {sin,cos,PI}=Math
 const pos=[],uv=[],ids=[],ix=[],vary=(a,b)=>a+(b-a)*random()
 const arms=20
 for(let j=0;j<arms;j++){
  const age=j/(arms-1),theta=2.39996*j+vary(-.13,.13),dx=cos(theta),dz=sin(theta)
  const length=(2.86+1.46*sin(age*2.09))*vary(.89,1.08)
  const start=1.54-1.18*age+vary(-.16,.16),curve=(.62+1.42*Math.sqrt(age))*vary(.89,1.12)
  function rib(t){
   const angle=start-curve*t
   const span=(sin(start)-sin(angle))*length/curve
   const rise=.06-.37*age+(cos(angle)-cos(start))*length/curve-.11*t*t
   return [dx*span,rise,dz*span]
  }
  for(let k=0;k<=9;k++){
   const t=k/9,w=.048-.042*t,[x,y,z]=rib(t),a=ids.length
   for(const sign of [-1,1]){
    pos.push(x-dz*w*sign,y,z+dx*w*sign)
    ids.push(greens[4]);uv.push(t,2)
   }
   if(k)ix.push(a-2,a-1,a,a-1,a+1,a)
  }
  for(const side of [-1,1])for(let k=0;k<19;k++){
   const t=.104+.875*(k+random()*.71)/19
   const reach=(.14+.69*sin(PI*t)**.76)*vary(.81,1.13)
   const sweep=vary(.17,.52),droop=vary(.23,.69),w=vary(.049,.084)
   const [x,y,z]=rib(t),a=ids.length
   const id=greens[Math.floor(2.22*(1-age)+random()*4.74)]
   function tip(f,edge){
    const along=reach*sweep*f+edge*w,across=reach*f*side
    pos.push(x+dx*along-dz*across,y+reach*(.18*sin(PI*f)-droop*f*f)-edge*.025,z+dz*along+dx*across)
    ids.push(id);uv.push(t,2+f)
   }
   tip(0,-.68);tip(0,.68);tip(.52,-1);tip(.52,1);tip(1,0)
   ix.push(a,a+1,a+2,a+1,a+3,a+2,a+2,a+3,a+4)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('matId',new T.Uint16BufferAttribute(ids,1))
 g.setAttribute('clothUV',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ix)
 return g
}

export function detailPalms(campus,generator){
 const roots=planting(campus),table=campus.metadata.materials
 campus.palmCount=roots.length
 if(!roots.length)return
 const greens=['264634','2e513b','385f3c','40673c','507542','688449','778d49']
   .map((c,i)=>table.push(['棕榈叶 · '+i,c,5,0,c,0,0,.53])-1)
 const rand=generator(167549),m=new T.Matrix4(),s=new T.Vector3()
 for(let i=0;i<3;i++){
  const batch=roots.filter((_,j)=>j%3===i)
  const o=new T.InstancedMesh(crown(rand,greens),campus.batches[0].meshes[0].material,batch.length)
  for(const [j,{x,top,z}] of batch.entries()){
   s.set(.87+.21*rand(),.75+.24*rand(),.88+.19*rand())
   o.setMatrixAt(j,m.makeRotationY(rand()*6.283).scale(s).setPosition(x,top,z))
  }
  o.name='棕榈 · 羽状树冠';o.computeBoundingSphere();o.matrixAutoUpdate=false
  campus.solids.add(o)
 }
}
