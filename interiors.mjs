// Add removable dressing in the local frames of the three room studies.
// These are sample arrangements, not a survey of occupants' possessions.
import * as T from 'three'
import {Shape,Paint} from './models.mjs'
import {tile} from './street.mjs'
const {cos,sin,PI}=Math,TAU=2*PI
const covers=['a94836','496b76','8b9965','305470','d1954d','d5bf95','4b918c','943d29','384653','ced3c0']
const screen='1c2630',metal='455360',paper='f9f3df'
const frame=(x,y,z,yaw=0)=>new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z)
function base(campus,id,edge,offset,z){
 const [[x,y],[a,b]]=campus.metadata.map.bld[id].slice(edge,edge+2)
 const yaw=Math.atan2(b-y,a-x)
 return frame(x+offset*cos(yaw),z,-y-offset*sin(yaw),yaw)
}
function flask(s,x,y,z,n,scale=1){
 const r=.037*scale,h=(.191+.019*(n%3))*scale,c=covers[n%10]
 s.cylinder(c,[x,y+h*.48,z],r,r*.95,h*.96,null,10)
 s.cylinder('c7c2af',[x,y+h*.955,z],r*.89,r,.014,null,10)
 s.cylinder(c,[x,y+h+.016,z],r*.94,r*.94,.022,null,10)
 s.cylinder('e8e4d9',[x,y+h+.028,z],r*.711,r*.711,.005,null,10)
}
function stack(s,x,y,z,n,len=3){
 for(let j=0;j<len;j++){
  const color=covers[(n+3*j)%10],rot=[0,.13*sin(n*9+j*3),0]
  const t=.023+.008*sin(n+j*4),w=.153+.012*cos(n+9*j)
  s.box(color,[x,y+t/2,z],w,t,w*1.37,0,rot)
  s.box(paper,[x+.005,y+t/2,z],w-.006,t-.006,w*1.34,0,rot)
  y+=t
 }
}
function pages(s,x,y,z,id,side=1){
 const yaw=.13*sin(id*9),c=covers[id%10]
 s.box(c,[x,y+.005,z],.325,.01,.217,0,[0,yaw,0])
 for(const d of [-1,1]){
  const u=x+d*.08*cos(yaw),v=z-d*.08*sin(yaw)
  s.box(paper,[u,y+.012,v],.155,.011,.21,0,[0,yaw,d*.037])
  for(const j of [-2,-1,0,1]){
   const dz=.032*j
   s.box(j===-2?c:'a1a39c',[u+dz*sin(yaw),y+.019,v+dz*cos(yaw)],j===-2?.077:.113,.001,j===-2?.009:.003,0,[0,yaw,d*.037])
  }
 }
 s.rod('314956',[x+.08,y+.031,z+.078*side],[x+.18,y+.026,z-.024*side],.004,.004,6)
}
function shelf(s,x,y,z,n){
 let cursor=x-.22
 for(let j=0;j<9;j++){
  const w=.025+.018*Math.abs(sin(31*j+n)),h=.204+.091*Math.abs(cos(23*j+n*3))
  const u=cursor+w/2,d=.163+.031*sin(n+j)
  s.box(covers[(n+j*3)%10],[u,y+.5*h,z],w-.001,h,d)
  s.box(paper,[u,y+h*.647,z],w*.51,h*.515,d+.002)
  s.box('e3c38f',[u,y+h*.124,z],w+.0005,.011,d+.0025)
  cursor+=w
 }
 s.box(covers[(n+2)%10],[cursor+.058,y+.116,z],.041,.231,.148,0,[0,0,-.285])
}
function laptop(s,x,y,z,side,id){
 const silver=id%2?'747c83':'aba8a2'
 s.box(silver,[x,y+.01,z],.351,.018,.239)
 s.box(screen,[x,y+.02,z-.027*side],.316,.004,.137)
 for(let j=-2;j<3;j++)s.box('424953',[x,y+.023,z-.027*side+j*.026],.299,.002,.021)
 s.box('676966',[x,y+.019,z+.079*side],.117,.003,.06)
 const tilt=-.18*side
 const part=(c,u,h,w,t,d)=>{
  const v=.114+h
  s.box(c,[x+u,y+.016+v*cos(tilt)-side*d*sin(tilt),z-.114*side+v*sin(tilt)+side*d*cos(tilt)],w,t,.002,0,[tilt,0,0])
 }
 s.box(silver,[x,y+.129,z-.134*side],.349,.222,.011,0,[tilt,0,0])
 part(screen,0,0,.337,.21,.007)
 part(s.paint.get('365b73',1.26),0,0,.322,.193,.01)
 part('283546',-.077*side,0,.16,.192,.012)
 for(let j=0;j<6;j++)part(s.paint.get(j%2?'94d2bd':'e9c47a',1.7),-.086*side,.065-j*.024,.077+.04*cos(id+j*5),.006,.014)
 for(let j=0;j<5;j++){
  const h=.086+.043*sin(id+j*3)
  part(s.paint.get('69bfb0',1.8),(.032+j*.025)*side,h/2-.071,.016,h,.013)
 }
}
function smallPlant(s,x,y,z,id,r=.081){
 s.cylinder(id%2?'bf8061':'e5dccc',[x,y+r*.71,z],r,r*.714,1.42*r,null,10)
 s.cylinder('544032',[x,y+r*1.42,z],r*.91,r*.927,.015,null,10)
 for(let i=0;i<8;i++){
  const a=2.413*i+id,h=r*(2.1+.85*sin(i*1.063)),d=r*(.96+.51*cos(i*1.3))
  const from=new T.Vector3(x,y+r*1.41,z),to=new T.Vector3(x+d*cos(a),y+r*1.4+h,z+d*sin(a))
  const t=new T.Vector3().lerpVectors(from,to,.77),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),to.clone().sub(from).normalize())
  s.rod('496837',from.toArray(),t.toArray(),r*.028,r*.021,4)
  s.add(new T.SphereGeometry(1,6,4),['617e3d','7d9d48','386746','478558'][i%4],...t.toArray(),q,[r*.376,r*.855,r*.114])
 }
}

// Parametric fabric. Hang in folds around each sleeping berth, with a curved
// gathered edge and top tape. Shared vertices preserve soft normals in motion.
function cloth(s,color,nu,nv,evalP){
 const g=new T.PlaneGeometry(1,1,nu,nv),p=g.attributes.position
 for(let i=0;i<p.count;i++)p.setXYZ(i,...evalP(i%(nu+1)/nu,Math.floor(i/(nu+1))/nv))
 g.computeVertexNormals()
 s.add(g,color)
}
function berth(s,x,z,side,j,id){
 const color=['66868b','657898','c78a70','768567'][id]
 const light=['aec9bc','b6ccdf','e7c6ae','cccfb2'][id]
 const folds=[.457,.663,.802,.298][id]
 const edge=(t,v,d=0)=>{
  const u=t*folds*(1-.264*sin(v*PI))
  const a=11*PI*t+.597*sin(v*3.4+t*4)+id
  return [x-side*(.489+.031*sin(a)+.012*sin(a*2+v)+d),2.981-v*(.998+.011*cos(a)),z-j*(.965-u*1.95)]
 }
 for(const [a,b,c] of [[0,.047,light],[.047,.833,color],[.833,.849,light],[.849,.876,color],[.876,.926,light],[.926,1,color]]){
  cloth(s,c,36,b-a>.2?9:2,(t,v)=>edge(t,a+(b-a)*v))
 }
 for(let k=0;k<8;k++){
  const [u,y,v]=edge(k/7,0)
  s.rod('dad5c9',[u,y,v],[x-side*.55,3.008,v],.009,.009,6)
 }
 s.box('eee6cd',[x,1.893,z],1.041,.112,1.98,.037)
 s.box(light,[x,2.01,z-j*.721],.729,.168,.38,.082)
 s.box(color,[x,1.992,z+j*.203],.991,.092,1.41,.042)
 cloth(s,light,14,20,(u,v)=>{
  const b=.023*cos(u*26+v*3.5)+.014*sin(v*29.1+id+u*4.6)
  const hem=.056*sin(u*PI)*sin(v*PI)+.174*Math.pow(1-u,9)+.012*cos(v*6)
  return [x+side*(u-.5)*.976,2.038+b+.07*sin(u*PI)-hem*.46,z+j*(1.42*v-.519)]
 })
}
function dorm(campus,P,materials){
 const transform=base(campus,'A5',5,10.657,11.334)
 const s=new Shape(P)
 let n=0
 for(const side of [-1,1])for(const j of [-1,1]){
  const x=1.279*side,z=2.82-j*1.335,t=z-j*.623
  berth(s,x,z,side,j,n)
  // Wardrobe return has three low open cubbies.
  const q=z+j*.626,u=x-side*.148
  for(const [h,offset,tag] of [[.105,-.16,0],[.5,.151,1],[.937,-.156,2]]){
   if((n+tag)%4===1){
    for(let b=0;b<2;b++){
     const row=q+offset+b*.109
     s.box('465358',[u,h+.019,row],.253,.033,.098,.012)
     s.oval(tag?'b6bdc0':'899a7b',[u,h+.042,row],[.125,.039,.054],null,9)
    }
   }else{
    const col=tag===2?'e0d5bd':covers[(n+tag+4)%10]
    s.box(col,[u,h+.113,q+offset],.271,.215,.323,.018)
    s.box('696258',[u-side*.136,h+.144,q+offset],.004,.023,.098)
    s.box('ebdfc2',[u-side*.139,h+.1,q+offset],.005,.023,.068)
   }
  }
  // Half-open desk, with books above the integrated shelf.
  shelf(s,x-side*.246,1.27,t-j*.229,n+1)
  shelf(s,x+side*.253,.82,t-j*.22,10+n)
  if(n%2===0)smallPlant(s,x-side*.304,.821,t-j*.219,n,.067)
  else flask(s,x-side*.345,.825,t-j*.237,n+7,1.23)
  stack(s,x+side*.304,1.269,t-j*.211,8+n,4)
  if(n%3===0)laptop(s,x-side*.136,.763,t+j*.143,j,n)
  else pages(s,x-side*.124,.765,t+j*.192,n)
  flask(s,x-side*.431,.766,t+j*.041,n)
  // Articulated reading light and warm pool under the upper shelf.
  const dx=x+side*.318,v=t+j*.029
  s.cylinder(metal,[dx,.777,v],.071,.081,.021)
  s.rod(metal,[dx,.783,v],[dx+side*.065,1.047,v],.011,.011,7)
  s.rod(metal,[dx+side*.065,1.047,v],[dx-side*.119,1.161,v],.011,.011,7)
  s.cylinder(covers[n],[dx-side*.128,1.146,v],.034,.07,.074,null,12)
  s.cylinder(P.get('ffe6b8',5.74),[dx-side*.128,1.107,v],.062,.061,.008,null,12)
  const pos=new T.Vector3(dx-side*.128,1.092,v).applyMatrix4(transform)
  campus.metadata.lights.push(['四人间 · 台灯',pos.toArray(),'ffdcac',18,'AREA',.138,[0,-1,0]])
  if(n===1||n===3)smallPlant(s,x-side*.387,1.267,t-j*.226,n,.051)
  n++
 }
 // Textiles, a key hook and discreet switchplate by the door.
 s.box('868b84',[.09,.013,7.427],1.05,.021,.59)
 for(let j=-2;j<=2;j++)s.box('acac96',[.09,.025,7.426+j*.094],.986,.003,.012)
 s.box('f3eee2',[.838,1.281,7.976],.157,.122,.021)
 s.box('f4f1ea',[.835,1.28,7.959],.087,.087,.018)
 s.box('b9b1a0',[.082,1.658,7.832],.271,.165,.041)
 for(let j=0;j<3;j++)s.box('fff6dd',[.082,1.621+j*.038,7.81],j===2?.075:.158,.012,.008)
 tile(campus,'四人间 · 床帘、寝具与书桌',s,transform,0,materials.main)
}

function bag(s,x,y,z,side,n){
 const color=['4c6565','324357','84513d','957552','79574e','384454'][n%6]
 s.box(color,[x,y+.224,z],.272,.412,.164,.072)
 s.box('35373b',[x,y+.096,z+side*.017],.281,.157,.162,.037)
 s.box(color,[x,y+.148,z+side*.087],.215,.168,.066,.027)
 s.box('ccb997',[x,y+.203,z+side*.121],.161,.009,.005)
 s.box('c9aa75',[x,y+.312,z+side*.083],.063,.031,.006)
 for(const d of [-1,1]){
  s.rod('242c30',[x+.081*d,y+.39,z],[x+.144*d,y+.265,z-side*.103],.014,.014,5)
  s.rod('242c30',[x+.144*d,y+.265,z-side*.103],[x+.109*d,y+.118,z-side*.052],.014,.014,5)
 }
 s.add(new T.TorusGeometry(.049,.008,4,12,PI),'2f3134',x,y+.411,z)
}
function desks(campus,P,materials,name,reading,pc=false){
 const s=new Shape(P),batch=campus.batches.find(x=>x.name===name),sections=[]
 for(let i=0;i<batch.count;i++){
  const j=i*7,transform=frame(...batch.poses.subarray(j,j+4))
  // Build the desktop in the same coordinates as its instanced base.
  const start=s.i.length,first=s.p.length,index=(i*43+Math.floor(i/7)*11)%97
  if(reading){
   for(const side of [-1,1]){
    const k=(index+(side>0?22:0))%17
    if(k<4)continue
    const x=.427*(i%2===0?1:-1)*side
    if(k%3===0)laptop(s,x,.779,.338*side,side,index)
    else if(k%3===1)stack(s,x,.78,.282*side,index,3)
    else pages(s,x,.78,.401*side,index,side)
    if(k%4!==0)flask(s,x-.232*side,.78,.189*side,index)
    if(k%5===1)pages(s,-x,.78,.415*side,i+2,side)
    if(k%6===1)smallPlant(s,-.056,.781,.186*side,index,.05)
   }
  }else if(pc){
   if(index%4===0)flask(s,-.391,.77,-.105,index)
   if(index%3===1)stack(s,-.323,.769,.072,index,1)
   if(index%5===4)bag(s,0,.476,-.45,-1,index)
   // Cable exit, hinge, vents, adhesive inventory tag and a pilot lamp on
   // the monitor back. The computer-room viewpoint faces the backs.
   s.box('2f3942',[0,1.061,.139],.224,.19,.029)
   for(let k=-2;k<=2;k++)s.box('303945',[k*.073,1.169,.133],.059,.016,.009)
   s.box('bdbdb3',[.172,.967,.132],.082,.034,.01)
   s.box('272b2d',[.176,.967,.139],.063,.013,.006)
   s.box(P.get('68e5b9',2.7),[-.198,.935,.131],.017,.005,.004)
   s.rod('202630',[.063,1.015,.149],[.094,.793,.221],.007,.007,5)
   s.rod('202630',[.094,.793,.221],[.122,.771,.353],.006,.006,5)
   if(index%4!==2){
    s.box(P.get('285d7b',1.8),[0,1.058,.064],.497,.269,.003)
    s.box(P.get('22333d',1.6),[-.072,1.053,.061],.313,.252,.003)
    for(let k=0;k<8;k++)s.box(P.get(k%3===1?'f7d78b':'83dad4',1.91),[-.108,1.147-.025*k,.058],.128+.065*cos(k+i),.006,.003)
   }
  }else{
   if(index%4===1)pages(s,-.01,.778,.221,index,-1)
   if(index%4===2)stack(s,.132,.778,.218,index,2)
   if(index%11===0)laptop(s,0,.778,.211,-1,index)
   if(index%3===0)flask(s,-.232,.779,.202,index)
   if(index%7===1)bag(s,.06,.461,-.164,-1,index)
  }
  sections.push({start,first:first/3,end:s.i.length,last:s.p.length/3,inverse:transform.clone().invert()})
  const pos=new T.Vector3(),normal=new T.Matrix3().getNormalMatrix(transform)
  for(let j=first;j<s.p.length;j+=3){
   pos.fromArray(s.p,j).applyMatrix4(transform).toArray(s.p,j)
   pos.fromArray(s.norm,j).applyMatrix3(normal).toArray(s.norm,j)
  }
 }
 // Keep one draw call per room. A moved or removed desk shouldn't leave
 // its books hanging in space. A hand-held desk carries its own local copy.
 const geo=s.mesh(),source=geo.index.array.slice(),idx=geo.index
 idx.setUsage(T.DynamicDrawUsage)
 const mesh=new T.Mesh(geo,materials.main)
 mesh.name=name+' · 课间';mesh.visible=false;mesh.matrixAutoUpdate=false
 campus.solids.add(mesh)
 const present=new Uint8Array(batch.count)
 const ordinary=batch.draw
 batch.draw=function(eye,quality,all,frustum){
  ordinary(eye,quality,all,frustum)
  if(all||!this.meshes.some(m=>m.count)){mesh.visible=false;return}
  let dirty=false
  const r=(pc?11:36)*quality
  for(let i=0,j=0;i<this.count;i++,j+=3){
   const d=(eye.x-this.points[j])**2+(eye.y-this.points[j+1])**2+(eye.z-this.points[j+2])**2
   const on=+(!this.hidden[i]&&d<r*r)
   if(present[i]!==on){present[i]=on;dirty=true}
  }
  if(dirty){
   let n=0
   for(let i=0;i<this.count;i++)if(present[i]){
    const {start,end}=sections[i]
    idx.array.set(source.subarray(start,end),n)
    n+=end-start
   }
   geo.setDrawRange(0,n)
   idx.clearUpdateRanges()
   if(n){idx.addUpdateRange(0,n);idx.needsUpdate=true}
  }
  mesh.visible=geo.drawRange.count>0&&geo.drawRange.count!==Infinity
 }
 batch.deskContents={mesh,present,part(i){
  const {start,end,first,last,inverse}=sections[i]
  if(start===end)return null
  const local=new T.BufferGeometry()
  for(const [key,a] of Object.entries(geo.attributes)){
   local.setAttribute(key,new T.BufferAttribute(a.array.slice(first*a.itemSize,last*a.itemSize),a.itemSize))
  }
  local.setIndex(new T.BufferAttribute(source.slice(start,end).map(x=>x-first),1))
  local.applyMatrix4(inverse)
  return new T.Mesh(local,materials.main)
 }}
}
function seminar(campus,P,materials,pc){
 const s=new Shape(P),local=base(campus,'LAB',1,23.611,9.874+4.5375*pc)
 const chalk=P.get('e7e3c8',.66),gold=P.get('f5c274',.73),cool=P.get('81c9cd',.73)
 // A small coordinate plot and a pair of polyhedral projections, drawn on
 // the blackboard. All shapes have depth, so side views are still readable.
 const line=(a,b,c,r=.005)=>s.rod(c,[...a,11.122],[...b,11.122],r,r,5)
 line([-.874,1.896],[.073,1.896],chalk)
 line([-.666,1.381],[-.666,2.493],chalk)
 for(let i=-1;i<5;i++)line([-.666+.137*i,1.872],[-.666+.137*i,1.919],chalk)
 const f=u=>[-.864+.925*u,1.912+.299*sin(u*7.75-.876)]
 for(let k=0;k<25;k++)line(f(k/25),f((k+1)/25),gold,.0065)
 const corners=[]
 for(let i=0;i<8;i++){
  const x=i&1,y=(i>>1)&1,z=i>>2
  corners.push([.215+.416*x+.212*z,1.687+.462*y+.159*z-.082*x])
  for(let j=1;j<=4;j*=2)if(i&j)line(corners[i],corners[i-j],j===4?gold:cool)
 }
 for(const d of [-1,1]){
  const center=d*2.114
  if(!pc){
   const teal='37677a'
   s.box(teal,[center,2.445,11.122],1.79,.214,.007)
   for(let j=0;j<5;j++){
    const h=.369+.23*sin(j*1.8+d*.5)+.08*j
    s.box(j%2?'c38a4b':'38807a',[center+.336-j*.243,1.36+h*.5,11.12],.156,h,.012)
   }
   s.box(teal,[center,1.322,11.121],1.721,.014,.009)
  }else for(let i=0;i<8;i++){
   const x=center+.754-.061*(i%3),v=2.445-i*.139
   line([x,v],[x-.611-.41*cos(i),v],i%3===0?gold:chalk,.008)
   line([x-1.176,v],[x-1.443,v],cool,.008)
  }
 }
 // Lectern and chalk rail.
 s.box('b66e54',[.153,1.191,11.057],.172,.046,.082,.011)
 for(let i=0;i<5;i++)s.rod(i%2?chalk:gold,[.326+i*.126,1.171,11.059],[.419+i*.126,1.171,11.068],.009,.008,6)
 laptop(s,2.756,1.038,9.948,1,3)
 stack(s,3.274,1.038,9.957,6,2)
 flask(s,2.398,1.04,10.071,2,1.29)
 s.rod(metal,[3.107,1.043,9.697],[3.098,1.343,9.766],.011)
 s.rod(metal,[3.098,1.343,9.766],[3.031,1.468,9.829],.009)
 s.oval(screen,[3.027,1.474,9.842],[.023,.041,.021],[.4,0,.11],10)
 tile(campus,pc?'机房 · 讲台和板书':'阶梯教室 · 讲台和板书',s,local,0,materials.main)
}

function atrium(campus,P,materials){
 const local=frame(32.175,.787,-130.35,-.245)
 const wood=P.get('b78c61',0,8),edge=P.get('795538',0,8),brass=P.get('be9858',0,22)
 // Keep the central circulation aisle and the existing pedestrian lane clear.
 for(const [x,z,side] of [[-7.233,-5.603,1],[.02,-5.603,1],[7.22,-5.603,1],[7.241,5.603,-1]]){
  const s=new Shape(P)
  for(const d of [-1,1]){
   s.cylinder('ded7c7',[x+d*2.313,.326,z],.433,.339,.647,null,14)
   s.box(wood,[x+d*1.081,.338,z],1.949,.113,.946)
   s.box('343d42',[x+d*1.158,.207,z],1.837,.25,.806)
   s.box(wood,[x+d*1.078,.581,z-side*.367],2.036,.446,.155)
  }
  const solid=s.i.length
  for(const d of [-1,1]){
   const c=side>0?'3b6c70':'9c573a'
   smallPlant(s,x+d*2.313,.158,z,2,.392)
   smallPlant(s,x+d*2.481,.52,z+.218,7,.177)
   for(const k of [0,1]){
    s.box(c,[x+d*(.552+.826*k),.463,z+.076*side],.817,.144,.744,.051)
    s.box(c,[x+d*(.552+.826*k),.699,z-.302*side],.817,.427,.176,.058,[-.15*side,0,0])
   }
   s.box(edge,[x+d*1.067,.825,z-.386*side],2.041,.068,.206,.018)
   s.cylinder(brass,[x+d*2.313,.567,z],.437,.433,.027,null,16)
  }
  s.cylinder(metal,[x,.29,z+.661*side],.056,.076,.538)
  s.cylinder(metal,[x,.029,z+.661*side],.194,.244,.047)
  s.cylinder(wood,[x,.562,z+.661*side],.427,.427,.051,null,24)
  stack(s,x-.106,.591,z+.706*side,8,2)
  smallPlant(s,x+.131,.591,z+.651*side,1,.069)
  tile(campus,'中庭 · 靠柱休息区',s,local,solid,materials.main)
 }
 const s=new Shape(P)
 for(const side of [-1,1]){
  const z=side*2.643
  for(const k of [-1,1])s.box(brass,[0,.003,z+k*.048],20.36,.003,k>0?.017:.008)
  for(let j=-4;j<5;j++){
   s.box('af995e',[j*2.4,.006,z],.149,.002,.149,0,[0,PI/4,0])
   s.box('3a635d',[j*2.4,.008,z],.109,.002,.109,0,[0,PI/4,0])
  }
 }
 // Leafy accents on the gallery near existing columns.
 for(const floor of [1,2,3])for(const side of [-1,1])for(const x of [-8.775,8.775]){
  smallPlant(s,x,4.5375*floor,side*5.08,floor,.269)
 }
 tile(campus,'中庭 · 镶边和回廊',s,local,0,materials.main)
}
export function dressRooms(campus,materials){
 const P=new Paint(campus.metadata.materials)
 dorm(campus,P,materials)
 desks(campus,P,materials,'阅览桌',true)
 desks(campus,P,materials,'电脑工位',false,true)
 desks(campus,P,materials,'学生桌椅',false)
 seminar(campus,P,materials,0);seminar(campus,P,materials,1)
 atrium(campus,P,materials)
}