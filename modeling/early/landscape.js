import * as T from 'three'
import {inside,smooth} from './geo.js'
import {blocks,hills,waters} from './plan.js'
import {mat,put,rect,pillar,beam,batch} from './parts.js'
function distance(x,z,p){
  let best=Infinity
  for(let i=0;i<p.length;i++){
    const [a,b]=p[i],[u,v]=p.at(i-1),l=(u-a)**2+(v-b)**2
    const t=Math.max(0,Math.min(1,((x-a)*(u-a)+(z-b)*(v-b))/(l||1)))
    best=Math.min(best,(x-a-t*(u-a))**2+(z-b-t*(v-b))**2)
  }
  return Math.sqrt(best)
}
// A height field avoids the self-crossing rings of the old stepped, concave hills.
function terrain(g,outline,h,rand,plant){
  const p=smooth(outline,true).slice(0,-1)
  const xs=p.map(a=>a[0]),zs=p.map(a=>a[1]),step=h>40?5:3
  const minX=Math.floor(Math.min(...xs))-step,minZ=Math.floor(Math.min(...zs))-step
  const nx=Math.ceil((Math.max(...xs)-minX)/step)+2,nz=Math.ceil((Math.max(...zs)-minZ)/step)+2
  const pos=[],idx=[]
  let peak=0
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const x=minX+step*i,z=minZ+step*j
    const d=inside([x,z],p)?distance(x,z,p):0
    const v=d*(1+.105*Math.cos(x/14+z/19)+.07*Math.cos(z/7-x/13))
    peak=Math.max(peak,v);pos.push(x,v,z)
  }
  for(let k=1;k<pos.length;k+=3)pos[k]=h*Math.sin(Math.PI/2*pos[k]/peak)-.2
  for(let i=0;i<nx-1;i++)for(let j=0;j<nz-1;j++){
    const k=j*nx+i
    for(const tri of [[k,k+nx,k+1],[k+1,k+nx,k+nx+1]]){
      if(tri.every(n=>pos[3*n+1]<0))continue
      idx.push(...tri)
      if(rand()>(h>40?.32:.21))continue
      const a=rand(),b=(1-a)*rand(),c=1-a-b
      const [x,y,z]=[0,1,2].map(i=>a*pos[3*tri[0]+i]+b*pos[3*tri[1]+i]+c*pos[3*tri[2]+i])
      if(y>1.5)plant(x,z,y,1.65+rand()*1.75,true)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals()
  put(g,geo,0x92ab79)
}
function palm(g,x,z,h,t){
  pillar(g,x,z,.128,0,h,0x98846c,8)
  const verts=[],ind=[]
  for(let i=0;i<11;i++){
    const a=t+i*2.4,dx=Math.cos(a),dz=Math.sin(a),span=i%2?1.53:2.22
    const k=verts.length/3
    for(let j=0;j<5;j++){
      const f=j/4,w=.24*Math.sin(Math.PI*f)+.01
      for(const s of [-1,1])verts.push(x+dx*f*span-s*dz*w,h+3.4*f*(1-f)+(i%2?.39:-.57)*f,z+dz*f*span+s*dx*w)
      if(j>0){const n=k+2*j;ind.push(n-2,n-1,n,n,n-1,n+1)}
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(ind);geo.computeVertexNormals()
  put(g,geo,0x618457)
}
export function landscape(land,trees,roads,lines){
  let seed=31415
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const shorelines=waters.map(p=>smooth(p,true))
  const dry=(x,z)=>!shorelines.some(p=>inside([x,z],p))&&!blocks.some(b=>inside([x,z],b.points))
  const crowns=[[],[],[]],trunks=[]
  function plant(x,z,y,r,forest=false){
    if(!forest&&!dry(x,z))return
    const color=Math.floor(rand()*3)
    crowns[color].push([x,y+(forest?.86:1.58)+r*.82,z,r,(forest?1.4:1.1)*r])
    if(!forest)trunks.push([x,y+1.2,z,.14,2.4])
  }
  for(const [h,p] of hills)terrain(land,p,h,rand,plant)
  const forbidden=(x,z)=>x>956&&x<1014&&z>514&&z<546||x>1086||z>737||z<422||x<680||x>869&&x<905&&z>580||
    x>898&&x<969&&z>676||x>738&&x<807&&z>685||
    waters.some(p=>inside([x,z],p))||blocks.some(o=>inside([x,z],o.points)||distance(x,z,o.points)<2.2)||
    hills.some(([,p])=>inside([x,z],p))
  for(const [pts,w] of lines){
    if(w<5)continue
    let left=0
    for(let i=1;i<pts.length;i++){
      const [a,b]=pts[i-1],dx=pts[i][0]-a,dz=pts[i][1]-b,l=Math.hypot(dx,dz)
      for(;left<l;left+=5.45+rand()*1.3)for(const s of [-1,1]){
        const x=a+(left*dx+s*(w/2+2.2)*dz)/l,z=b+(left*dz-s*(w/2+2.2)*dx)/l
        if(rand()<.19||forbidden(x,z))continue
        if(lines.some(([q,r])=>q.some(([u,v])=>(u-x)**2+(v-z)**2<(r/2+1.1)**2)))continue
        plant(x,z,.05,1.12+rand()*.92)
      }
      left-=l
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<12;i++){
      const z=593+7.04*i
      plant(886+s*3.45,z,.28,1.22+rand()*.52)
      if(Math.abs(z-634)>4&&dry(886+s*12,z))palm(trees,886+s*12,z,3.92+rand()*1.07,rand())
    }
    for(let i=0;i<5;i++)palm(trees,886+s*5.01,688+5.96*i,4.7+rand()*.37,rand())
    for(let i=0;i<5;i++)palm(trees,886+s*17.6,690+i*10,4.1+rand()*1.12,rand())
    for(let i=0;i<9;i++){
      const z=595+i*16.7,x=886+s*(z<680?10.21:15.06)
      pillar(roads,x,z,.071,.16,3.68,0x475150,8)
      beam(roads,[x,3.8,z],[x-s*.83,4.05,z],.082,0x475150)
      rect(roads,x-s*.79,z,.58,.21,3.96,.11,0xeffaff)
    }
  }
  for(const [x,z] of [[839,495],[846,499],[853,503],[860,506],[867,509],[886,511],[894,512],[903,511],[912,509],[920,506],[854,719],[847,723],[835,728],[817,730]]){
    if(dry(x,z))palm(trees,x,z,3.2+rand()*1.05,rand())
  }
  for(const [x,z] of [[852,474],[855,482],[804,544],[916,670],[948,669],[824,510],[830,517],[844,532],[854,538],[865,543],[873,545]]){
    if(dry(x,z))palm(trees,x,z,3.2+rand()*1.65,rand())
  }
  for(const [x,z] of [[825,511],[839,524],[845,532],[856,539],[870,544],[879,545],[854,504],[860,507],[870,511],[899,513],[909,511],[916,510],[921,505]]){
    for(let i=-3;i<=3;i++){
      const a=x+i*.63,b=z+rand()*.51
      if(dry(a,b))crowns[i%2?0:1].push([a,.48,b,.55+rand()*.22,.46+rand()*.32])
    }
  }
  // Broadleaf belts in the otherwise unmodelled verges, with gaps for access.
  const groves=[[731,694,8],[811,694,9],[823,688,5],[863,699,6],[850,719,6],[905,727,5],[921,728,6],[943,730,5],[975,701,9],[1001,702,13],[1034,701,12],[721,711,6],[760,722,5],[699,703,7],[881,423,7],[854,414,5],[809,408,4],[1005,612,5],[912,575,4],[814,582,4],[912,556,3],[947,496,4],[865,657,3],[866,611,3]]
  for(const [a,b,r] of groves)for(let i=0;i<r*2;i++){
    const x=a+rand()*2*r-r,z=b+rand()*2*r-r
    if(forbidden(x,z)||lines.some(([q,w])=>q.some(([u,v])=>(u-x)**2+(v-z)**2<(w/2+2)**2)))continue
    plant(x,z,0,1.18+rand()*1.2)
  }
  for(let i=0;i<19;i++){
    const x=805+i*11.2,z=376+11*Math.sin(i*.4)
    if(x<907||x>983)for(let k=0;k<4;k++)plant(x+rand()*9,z+rand()*8,0,2+rand()*1.5)
  }
  batch(trees)
  function instances(points,geometry,material){
    const m=new T.InstancedMesh(geometry,mat(material),points.length)
    const matrix=new T.Matrix4()
    points.forEach(([x,y,z,r,h],i)=>{
      matrix.makeScale(r,h,r).setPosition(x,y,z)
      m.setMatrixAt(i,matrix)
    })
    m.castShadow=m.receiveShadow=true;trees.add(m)
  }
  crowns.forEach((points,i)=>instances(points,new T.IcosahedronGeometry(1,0),[0x658767,0x829e68,0x547960][i]))
  instances(trunks,new T.CylinderGeometry(.76,1,1,6),0x756858)
}
