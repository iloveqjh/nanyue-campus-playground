// A5. The two openings follow the existing storefront fascia and survey corridor.
// Merchandise, furniture and the shallow display-bay depth are illustrative.
import * as T from 'three'
import {Shape,Paint} from './models.mjs'
import {distances} from './packet.mjs'
import {modify} from './carve.mjs'
const V=T.Vector3
export function clearBox(campus,transform,offset,half){
 const center=new V(...offset).applyMatrix4(transform),planes=[],radius=Math.hypot(...half)+.012
 for(const [axis,extent] of half.entries()){
  for(const s of [-1,1]){
   const n=new V().setComponent(axis,s).transformDirection(transform)
   planes.push([...n.toArray(),n.dot(center)+extent])
  }
 }
 for(const c of campus.cells){
  if(c.type!==1||c.box.distanceToPoint(center)>radius)continue
  // No generated damage rim. Sills and jambs below provide the inside reveals.
  const result=modify(c,planes,center,radius,new V(),[],0)
  if(!result)continue
  c.geo.dispose()
  c.geo=c.mesh.geometry=result.after.geo
  c.box=c.geo.boundingBox;c.runs=campus.metadata.cells[c.id].runs=result.after.runs;c.dist=distances(c.runs)
 }
}
export function tile(campus,name,shape,transform,solid,material,type=1){
 const geo=shape.mesh().applyMatrix4(transform)
 const mesh=new T.Mesh(geo,material)
 mesh.matrixAutoUpdate=false;mesh.name=name
 const runs=[0,0,0,0,solid,geo.index.count-solid,0,0],id=campus.cells.length
 const cell={id,geo,mesh,box:geo.boundingBox,type,runs,dist:distances(runs),collider:null,dirty:false}
 campus.metadata.cells.push({type,bb:[...cell.box.min.toArray(),...cell.box.max.toArray()],runs})
 mesh.userData.cell=cell;campus.cells.push(cell);campus.solids.add(mesh)
}
function salon(s,P,wood,steel,bulb){
 const leather='41302c',brass=P.get('be9461',0,22),trim=P.get('54352c',0,8)
 for(let j=-1;j<=1;j++){
  const x=j*2.03
  s.box(trim,[x,1.014,-3.388],1.832,.734,.63)
  s.box(wood,[x,1.423,-3.331],1.924,.123,.722)
  s.box(brass,[x,2.237,-3.581],1.372,1.744,.133)
  s.box(P.get('769394',0,14),[x,2.239,-3.502],1.276,1.63,.038)
  for(const side of [-1,1]){
   s.box(bulb,[x+.581*side,2.232,-3.471],.034,1.523,.031)
   s.box('875542',[x+.451*side,1.193,-3.069],.868,.265,.021)
   s.box(brass,[x+.451*side,1.201,-3.047],.32,.028,.042)
   for(let k=0;k<3;k++){
    const xx=x+side*(.54+k*.121),h=.17+.107*Math.abs(Math.sin(j+k+side*.3))
    s.cylinder(['622d16','c49a53','eadfcb'][k],[xx,1.49+h*.5,-3.269],.042,.045,h,null,10)
    s.cylinder('22201f',[xx,1.519+h,-3.269],.022,.022,.064,null,8)
   }
  }
  const z=-2.038+(j%2)*.161
  s.cylinder(steel,[x,.702,z],.315,.345,.09)
  s.cylinder(steel,[x,.955,z],.092,.115,.469)
  s.box(leather,[x,1.181,z],.658,.157,.622,.062)
  s.box('342a26',[x,1.493,z+.273],.666,.625,.152,.071,[.116,0,0])
  s.box(leather,[x,1.847,z+.338],.356,.157,.133,.046)
  s.box(steel,[x,.99,z-.563],.448,.038,.229,.014)
  for(const sign of [-1,1]){
   const xx=x+sign*.343
   s.box(steel,[xx,1.291,z+.012],.041,.35,.403)
   s.box(leather,[xx,1.485,z+.01],.086,.079,.495,.028)
   s.rod(steel,[xx-sign*.117,1.129,z-.229],[xx-sign*.117,.99,z-.516],.019)
  }
 }
 // Waiting bench and tall timber screen.
 for(let j=0;j<20;j++)s.box(wood,[-3.233,2.033,-3.49+j*.175],.118,2.651,.079)
 s.box(trim,[-2.76,.863,-.405],.8,.397,1.79)
 s.box('876052',[-2.76,1.106,-.412],.797,.143,1.79,.062)
 s.box('674b41',[-3.111,1.42,-.412],.13,.688,1.8,.061)
}
function teashop(s,P,wood,steel,bulb){
 const jade=P.get('125c46',.12),lime=P.get('aace84',.4),white=P.get('efeee0',0,20)
 s.box(jade,[-.6,1.054,-3.394],6.402,.846,.698)
 s.box(steel,[-.6,1.517,-3.356],6.418,.095,.782)
 s.box(white,[-.623,1.111,-.604],5.53,.906,.745)
 s.box('ece5d8',[-.623,1.635,-.593],5.606,.138,.831,.018)
 for(let i=0;i<81;i++)s.box(wood,[-3.334+i*.068,1.102,-.221],.045,.803,.049)
 s.box(jade,[-.623,1.465,-.169],5.536,.127,.038)
 // Opaque illustrations stand in for menus. No copied price lists or personal data.
 for(let j=0;j<4;j++){
  const x=-2.846+j*1.446
  s.box('39382f',[x,2.516,-3.15],1.437,.888,.115)
  s.box(j===2?lime:P.get('fff7d7',.64),[x,2.516,-3.084],1.366,.809,.028)
  s.box(jade,[x-.034,2.811,-3.06],1.154,.067,.024)
  for(let k=0;k<5;k++){
   s.box(jade,[x-.234,2.664-k*.092,-3.055],.43+.244*Math.abs(Math.cos(j+1.24*k)),.025,.017)
   s.box('915d36',[x+.161,2.664-k*.092,-3.055],.074,.025,.017)
  }
  s.cylinder(['e5af5c','ca7b4d','368b6d','d68539'][j],[x+.441,2.439,-3.046],.16,.097,.353,null,12)
  s.cylinder('ffedd2',[x+.441,2.63,-3.046],.168,.168,.035,null,12)
  s.cylinder(steel,[x-.14,1.873,-3.309],.176,.176,.603)
  s.cylinder('244a3e',[x-.14,2.193,-3.309],.177,.177,.055)
  s.box('433f39',[x-.14,1.72,-3.117],.084,.05,.166)
 }
 for(let j=0;j<7;j++){
  const x=-2.892+j*.221,h=.164+.021*((j*7)%6)
  s.cylinder(j%2?'f9eadb':jade,[x,1.701+h*.5,-.561],.081,.057,h,null,10)
  s.cylinder('fdeddb',[x,1.716+h,-.561],.084,.084,.025,null,10)
 }
 for(const x of [.213,1.218]){
  s.box('30312e',[x,1.924,-.494],.425,.357,.079,.022,[-.16,0,0])
  s.box('81aea0',[x,1.936,-.445],.365,.286,.012,0,[-.16,0,0])
  s.box(steel,[x,1.738,-.552],.316,.071,.199)
 }
 // Backlit refrigerator with differently stocked shelves.
 s.box('2d3939',[3.092,1.857,-2.74],1.438,2.373,.839)
 s.box('c2cebc',[3.092,1.884,-2.307],1.332,2.149,.094)
 for(let step=0;step<5;step++){
  const y=.935+step*.385
  s.box(steel,[3.092,y,-2.186],1.32,.043,.325)
  for(let i=0;i<8;i++){
   if(i===3&&step%2)continue
   const x=2.561+i*.15,h=.197+(step%3)*.037
   s.cylinder(['9d4d2f','cdc370','519577','f8f1d8','d37b4b'][(step+Math.floor(i/4))%5],[x,y+.032+h*.5,-2.184],.045,.054,h,null,8)
   s.cylinder('eff3ee',[x,y+.05+h,-2.184],.026,.026,.036,null,8)
  }
 }
 for(const x of [2.476,3.708])s.box(bulb,[x,1.866,-2.059],.025,2.039,.035)
 s.box(steel,[3.092,1.88,-2.051],.044,2.106,.046)
}
function frontage(site,i){
 const [a,b]=site[i],[x,y]=site[i+1]
 return new T.Matrix4().makeRotationY(Math.atan2(b-y,a-x)).setPosition((a+x)*.5,0,-(b+y)*.5)
}
// The model packet kept the original louvers, handles and interior fittings
// but flattened the glass opacity. Move each pane into the transparent pass.
function reveal(campus,materials,P,name,mat,u,width,d,shop=false){
 const frame=mat.clone().multiply(new T.Matrix4().makeTranslation(u,0,0))
 const local=frame.clone().invert(),origin=new V(0,2,d).applyMatrix4(frame)
 const glassIDs=new Set(campus.metadata.materials.flatMap(([s],i)=>(
  shop?s==='公寓细部 · 磨砂膜':/^公寓细部 · (玻璃|侧窗)$/.test(s))?[i]:[]))
 const temp=new V()
 for(const c of campus.cells){
  if(c.type!==1||c.box.distanceToPoint(origin)>width*.6)continue
  const g=c.geo,matId=g.attributes.matId.array,src=g.index.array,out=[],runs=[]
  if(!matId.some(k=>glassIDs.has(k)))continue
  let start=0
  for(const count of c.runs){
   const offset=out.length
   for(let i=start;i<start+count;i+=3){
    const j=src[i]
    if(glassIDs.has(matId[j])){
     temp.fromBufferAttribute(g.attributes.position,j).applyMatrix4(local)
     if(Math.abs(temp.x)<width*.5+.051&&Math.abs(temp.z-d)<.041&&temp.y>.726&&temp.y<3.82)continue
    }
    out.push(j,src[i+1],src[i+2])
   }
   runs.push(out.length-offset);start+=count
  }
  if(out.length!==src.length){
   g.setIndex(new T.Uint32BufferAttribute(out,1))
   c.runs=campus.metadata.cells[c.id].runs=runs
   c.dist=distances(runs)
  }
 }
 const s=new Shape(P),h=shop?2.638:2.914
 if(shop)s.add(new T.PlaneGeometry(width,h),'dfebed',0,.823+h*.5,d)
 else for(const k of [-1,1]){
  const w=(width-4.42)/2
  s.add(new T.PlaneGeometry(w,h),'b9cbd3',k*(width-w)*.5,.823+h*.5,d)
 }
 tile(campus,name+' · 门窗',s,frame,s.i.length,materials.displayGlass)
}
export function dressArcade(campus,materials){
 const mat=frontage(campus.metadata.map.bld.A5,0),a1=frontage(campus.metadata.map.bld.A1,3)
 const P=new Paint(campus.metadata.materials),wood=P.get('b88456',0,8),steel=P.get('acaeac',0,22)
 const bulb=P.get('fff1d4',4.51)
 for(const u of [-2.445,1.653])seating(campus,materials,P,a1,u,1.566,false)
 for(const u of [9.935,14.567])seating(campus,materials,P,mat,u,2.114,true)
 clearBox(campus,mat,[12.251,1.241,1.52],[.411,.482,.237])
 stand(campus,materials,P,mat)
 reveal(campus,materials,P,'A1 便利店',a1,-.396,8.45,.492,true)
 reveal(campus,materials,P,'A1 入口',a1,11.686,6.835,.292)
 reveal(campus,materials,P,'A5 入口',mat,-11.284,7.92,.292)
 for(const [offset,width,tea] of [[-2.848,6.7,false],[12.251,8.01,true]]){
  const local=mat.clone().multiply(new T.Matrix4().makeTranslation(offset,0,0))
  const name='A5 · '+(tea?'饮品店':'理发店')
  clearBox(campus,local,[0,2.02,-1.55],[width*.5,1.389,2.322])
  const s=new Shape(P),w=width*.5
  const bone=P.get(tea?'eee9dd':'decabd',0,10)
  s.box(bone,[0,2.038,-3.746],width+.079,2.81,.197)
  s.box(P.get('dfd5c8',0,20),[0,.589,-1.522],width,.13,4.593)
  s.box(bone,[0,3.363,-1.542],width,.106,4.663)
  for(const side of [-1,1]){
   s.box(bone,[side*(w-.015),2.015,-1.531],.123,2.807,4.59)
   s.box('202d32',[side*(w-.046),2.016,.762],.116,2.759,.118)
  }
  const solid=s.i.length
  if(tea)teashop(s,P,wood,steel,bulb)
  else salon(s,P,wood,steel,bulb)
  for(const x of [-.65*w,0,.65*w]){
   s.box(bulb,[x,3.284,-2.089],1.52,.043,.139)
   s.rod('1f252b',[x,3.297,-.691],[x,2.912,-.691],.012,.012,8)
   s.cylinder(tea?'174837':'584437',[x,2.861,-.691],.071,.195,.168)
   s.oval(bulb,[x,2.795,-.691],[.133,.077,.133],null,10)
   const pos=new V(x,3.066,-1.129).applyMatrix4(local)
   campus.metadata.lights.push([name,pos.toArray(),tea?'fff8e6':'ffe4c2',172,'AREA',2.058,[0,-1,0]])
  }
  tile(campus,name,s,local,solid,materials.main)
  const glass=new Shape(P)
  glass.add(new T.PlaneGeometry(width,2.617),'97b1bf',0,1.963,.739)
  tile(campus,name+' · 玻璃',glass,local,glass.i.length,materials.displayGlass)
 }
}

// Retain the source silhouette for far shots and picking bounds. Only use
// round tubing, tyre profiles and moving parts within walking distance.
export function cityBicycle(simple,palette){
 const P=new Paint(palette),s=new Shape(P),pi=Math.PI
 const hue=[...new Set(simple.attributes.matId.array)].find(m=>['289494','b63427','ffb84b'].includes(palette[m][1]))
 const enamel=hue??P.get('9ba6b4',0,22),rubber='22242a',metal=P.get('bcc4c6',0,22),carbon='263230'
 const basket=hue!==undefined&&palette[hue][1]!=='b63427'
 const ring=(c,x,y,z,r,t,k=36)=>s.add(new T.TorusGeometry(r,t,6,k),c,x,y,z)
 const strut=(a,b,r,c=metal,n=6)=>s.rod(c,a,b,r,r,n)
 for(const x of [-.54,.54]){
  const h=.327
  ring(rubber,x,h,0,.307,.026,40)
  ring(metal,x,h,0,.284,.011)
  ring('565a5b',x,h,0,.297,.008)
  s.cylinder(carbon,[x,h,0],.036,.036,.122,[pi/2,0,0],10)
  for(let i=0;i<24;i++){
   const t=pi*i/12,side=i%2===1?-1:1
   strut([x+.025*Math.cos(t+.61*side),h+.025*Math.sin(t+.61*side),side*.027],[x+.283*Math.cos(t),h+.283*Math.sin(t),0],.0029,metal,4)
  }
  // Wheel reflectors and fenders.
  const angle=x>0?-.62:.82
  s.box('e88c23',[x+.209*Math.cos(angle),h+.209*Math.sin(angle),.008],.023,.077,.016,.005,[0,0,angle])
  const mud=new T.TorusGeometry(.349,.027,5,21,x>0?1.466:2.241)
  mud.rotateZ(x>0?pi*.34:pi*.19)
  s.add(mud,carbon,x,h,0,null,[1,1,1.32])
 }
 const crank=[-.047,.292,0]
 strut([-.224,.862,0],[-.167,.696,0],.016,metal)
 strut([-.185,.759,0],crank,.024,enamel,9)
 strut([.295,.834,0],[.391,.543,0],.032,enamel,9)
 strut([.367,.593,0],crank,.033,enamel,8)
 strut([.312,.765,0],[-.126,basket?.521:.719,0],.021,enamel)
 strut([.176,.519,0],[.327,.654,0],.037,'e4e6dc')
 for(const k of [-1,1]){
  strut([-.54,.327,k*.052],[-.179,.727,k*.029],.011,enamel)
  strut([-.54,.327,k*.052],[-.04,.287,k*.033],.014,enamel)
  strut([.54,.327,k*.048],[.363,.596,k*.052],.016,enamel)
  strut([.366,.592,k*.052],[.352,.616,0],.014,carbon)
  strut([.279,.968,k*.133],[.196,.928,k*.244],.022,rubber)
  strut([.253,.913,k*.093],[.194,.879,k*.203],.011,carbon)
  strut([.165,.953,k*.206],[.387,.676,k*.049],.0043,rubber,5)
  strut([-.047,.292,k*.082],[-.047+.112*k,.292+.098*k,k*.082],.014,metal)
  const x=-.047+.112*k,y=.292+.098*k
  s.box(carbon,[x,y,k*.124],.066,.025,.109,.005)
  s.box('f1a02b',[x+.034,y,k*.126],.004,.011,.076)
 }
 s.oval('232629',[-.236,.868,0],[.111,.044,.094],null,12)
 s.oval('262729',[-.156,.867,0],[.117,.024,.046],null,10)
 strut([.285,.965,0],[.317,.722,0],.015,metal)
 strut([.285,.963,-.174],[.285,.963,.174],.013,metal)
 s.oval('adb5b9',[.283,.987,.071],[.029,.027,.032],null,8)
 strut([-.047,.292,-.089],[-.047,.292,.089],.022,metal)
 ring(carbon,-.047,.292,.068,.089,.011,22)
 ring(carbon,-.54,.327,.068,.045,.008,14)
 for(let j=0;j<5;j++){
  const a=pi*.4*j
  strut([-.047,.292,.068],[-.047+.089*Math.cos(a),.292+.089*Math.sin(a),.068],.009,carbon)
 }
 for(const k of [-1,1])strut([-.047,.292+.089*k,.068],[-.54,.327+.045*k,.068],.006,carbon,5)
 s.box('e23d22',[-.342,.795,0],.02,.041,.073,.007)
 strut([-.221,.81,0],[-.345,.794,0],.011,carbon)
 strut([-.155,.302,-.046],[-.251,.006,-.173],.008,carbon)
 if(basket){
  s.box(carbon,[.555,.711,0],.238,.024,.296)
  for(const side of [-1,1]){
   strut([.548,.335,.056*side],[.62,.709,.103*side],.007,carbon)
   strut([.408,.907,.189*side],[.712,.907,.189*side],.011,carbon)
   strut([.56+.152*side,.907,-.19],[.56+.152*side,.907,.19],.011,carbon)
   for(let j=-4;j<=4;j++){
    strut([.56+.029*j,.712,.144*side],[.56+.037*j,.907,.189*side],.0045,carbon,4)
    strut([.56+.117*side,.712,.036*j],[.56+.151*side,.907,.047*j],.0045,carbon,4)
   }
  }
  s.box(enamel,[.71,.821,0],.016,.073,.189,0,[0,0,-.17])
  s.box('f9ead1',[.718,.831,0],.012,.02,.102,0,[0,0,-.17])
 }
 return s.mesh()
}

function seating(campus,materials,P,front,u,d,tea){
 const local=front.clone().multiply(new T.Matrix4().makeTranslation(u,.749,d))
 clearBox(campus,local,[0,.558,0],[1.007,.553,.454])
 const s=new Shape(P),black=P.get('293033',0,22)
 const plank=P.get(tea?'ac7342':'806043',0,8)
 s.cylinder(black,[0,.026,0],.222,.246,.048,null,18)
 s.cylinder(black,[0,.373,0],.041,.049,.714)
 s.cylinder(black,[0,.715,0],.331,.312,.051,null,36)
 s.cylinder(tea?plank:'515254',[0,.758,0],.334,.332,.038,null,36)
 for(const k of [-1,1]){
  const x=.68*k
  for(const a of [-1,1])for(const b of [-1,1]){
   s.rod(black,[x+a*.194,.005,b*.187],[x+a*.157,.447,b*.163],.012,.018,8)
   s.cylinder(black,[x+a*.194,.012,b*.187],.014,.015,.02,null,8)
  }
  s.box(black,[x,.409,0],.385,.045,.389)
  for(const sign of [-1,1])s.rod(black,[x+k*.157,.373,sign*.163],[x+k*.236,.86,sign*.187],.016,.016,8)
 }
 const solid=s.i.length
 for(let k of [-1,1]){
  const x=.68*k
  for(let j=-2;j<=2;j++)s.box(plank,[x+.081*j,.449,0],.074,.035,.417,.008)
  for(let j=0;j<3;j++)s.box(plank,[x+k*(.188+.012*j),.673+j*.071,0],.032,.06,.409,.008,[0,0,-k*.154])
 }
 const cx=tea?-.09:.071
 s.cylinder(tea?'e2ce9c':'f4eadb',[cx,.858,-.036],.051,.035,.167)
 s.cylinder(tea?'2b674b':'8a5836',[cx,.864,-.036],.049,.043,.067)
 s.cylinder('f0ece6',[cx,.952,-.036],.052,.056,.021)
 if(tea)s.rod('f6eee1',[cx,.947,-.036],[cx-.029,1.062,-.021],.0065)
 tile(campus,(tea?'A5':'A1')+' · 外摆桌椅',s,local,solid,materials.main)
}
function stand(campus,materials,P,mat){
 const local=mat.clone().multiply(new T.Matrix4().makeTranslation(12.251,.749,1.54)).multiply(new T.Matrix4().makeRotationY(.21))
 const s=new Shape(P),frame=P.get('c5965f',0,8)
 for(const k of [-1,1])for(const z of [-1,1])s.rod(frame,[.29*k,0,.185*z],[.29*k,1.176,0],.022)
 s.box('f1efe2',[0,.65,.088],.56,1,.044,0,[-.153,0,0])
 const solid=s.i.length
 s.box('2c8053',[0,.65,.115],.51,.94,.018,0,[-.153,0,0])
 s.box('ffecc1',[0,.99,.074],.294,.026,.012,0,[-.153,0,0])
 s.box('e2e8b7',[0,.913,.081],.237,.015,.012,0,[-.153,0,0])
 s.cylinder('f7da95',[0,.622,.139],.119,.089,.301,[-.153,0,0],14)
 s.cylinder('e46b31',[0,.645,.144],.112,.102,.102,[-.153,0,0],14)
 s.cylinder('fff8e5',[0,.779,.117],.129,.123,.029,[-.153,0,0],14)
 s.rod('fffbe5',[.032,.788,.123],[.072,.87,.119],.012)
 for(const x of [-.113,0,.113])s.box('e2e8b7',[x,.329,.187],.086,.019,.013,0,[-.153,0,0])
 tile(campus,'A5 · 外摆画板',s,local,solid,materials.main)
}
