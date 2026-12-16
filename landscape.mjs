import * as T from 'three'

// Far field only. Keep the original non-uniform survey vertex spacing on
// the four shared edges, then fan out into regularly spaced radial strips.
export function region(campus,material,groundId,data){
 const header=new DataView(data),size=header.getUint16(0,true),rings=header.getUint16(2,true)
 const far=header.getUint32(4,true)
 const axis=new Int16Array(data,8,size+1),h=new Int16Array(data,8+axis.byteLength)
 const n=size*4,r=axis[size],p=new Float32Array(3*h.length)
 if(h.length!==n*(rings+1))throw Error('远景高程数据不完整')
 const indices=new Uint32Array(rings*n*6)
 let t=0
 for(let i=0;i<n;i++){
  const side=Math.floor(i/size),q=axis[i%size]
  const x=[q,r,-q,-r][side],y=[-r,q,r,-q][side]
  const step=(far/Math.hypot(x,y)-1)/rings
  for(let j=0;j<=rings;j++){
   const k=j*n+i,a=k*3,v=1+step*j
   p[a]=x*v;p[a+1]=h[k]*.25;p[a+2]=-y*v
   if(j<rings){
    const next=j*n+(i+1)%n
    indices[t++]=k;indices[t++]=k+n;indices[t++]=next
    indices[t++]=next;indices[t++]=k+n;indices[t++]=next+n
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setIndex(new T.BufferAttribute(indices,1))
 g.setAttribute('position',new T.BufferAttribute(p,3))
 g.setAttribute('matId',new T.BufferAttribute(new Uint16Array(h.length).fill(groundId),1))
 g.computeVertexNormals()
 const mesh=new T.Mesh(g,material)
 mesh.name='远山 · 恩平外围高程'
 mesh.renderOrder=499
 campus.group.add(mesh)
 return mesh
}