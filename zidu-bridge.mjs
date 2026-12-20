// Detail pass on the existing crossing. All anchors are in the 0.5 local frame.
// Night walk ①, 12:51–13:36. No measured span or height is implied.
import * as T from 'three'
import {Shape,Paint} from './models.mjs'
import {tile,clearBox} from './street.mjs'
import {distances} from './packet.mjs'

const X=-15.675,Z=105.6,half=15.675,rail=3.036
const sides=[-1,1]

function plaque(s,gold,side){
 // Retain the original three raised glyphs and leave the illegible line blank.
 const x=side*16.172,y=5.37
 s.box('56221b',[x-side*.16,y,0],.293,.783,3.116,.038)
 s.box('78341e',[x-side*.31,y,0],.078,.837,3.154,.02)
 s.box('7e3c27',[side*16.322,5.865,0],.083,.25,7.907)
 s.box('a25036',[side*16.357,5.984,0],.096,.063,8.015)
 s.box(gold,[side*16.365,5.816,0],.031,.05,7.914)
 for(const k of sides){
  s.box('64291d',[x-side*.078,y,k*1.518],.128,.55,.55,.024,[Math.PI/4,0,0])
  for(const t of sides){
   const curl=[]
   for(let i=0;i<=24;i++){
    const a=i/24*Math.PI*1.61,r=.15-.094*i/24
    curl.push(new T.Vector3(x,y+t*(.213+r*Math.cos(a)),k*(1.329+r*Math.sin(a))))
   }
   s.add(new T.TubeGeometry(new T.CatmullRomCurve3(curl),28,.017,7),gold)
   s.oval(gold,curl.at(-1).toArray(),[.023,.023,.023],null,10)
   s.rod(gold,[x,y,k*1.899],[x,y+t*.355,k*1.527],.015)
   s.rod(gold,[x,y+t*.355,k*1.527],[x,y+t*.363,k*1.329],.015)
  }
  s.box(gold,[x,y+k*.363,0],.025,.026,2.666)
 }
}
function net(s,steel,z){
 // Weave in the spaces between the old coarse diagonal bars. Clip both ends.
 for(const dir of sides){
  const slope=dir*.99/1.114
  for(let i=-6;i<264;i++){
   if(i%3===0)continue
   const cx=-half+.5082+i*.35475/3
   const x1=Math.max(-half+3.31,cx-.495),x2=Math.min(half,cx+.495)
   if(x2-x1<.01)continue
   const y1=2.116+(x1-cx)/slope,y2=2.116+(x2-cx)/slope
   const edge=z+dir*.005
   const j=s.m.length
   for(const [x,y] of [[x1,y1],[x2,y2]]){
    for(const d of [-.006,.006]){
     s.p.push(x+d,y,edge);s.m.push(steel);s.norm.push(0,0,0)
    }
   }
   s.i.push(j,j+1,j+2,j+1,j+3,j+2,j+2,j+1,j,j+2,j+3,j+1)
  }
 }
}
export function dressBridge(campus,materials){
 openLanding(campus,materials)
 const table=campus.metadata.materials,P=new Paint(table),s=new Shape(P)
 const gold=P.get('edc37a',.24,22),steel=P.get('b5b6ac',0,22)
 const railTrim=P.get('71503c',0,8),rim=P.get('dfc18e',.04,22)
 // Limit finish changes to bridge vertices. Preserve source mesh and collision runs.
 const finish=new Map([
  ['NY_54585b',steel],['NY_98533c',P.get('a75439',0,22)],
  ['NY_692e1b',P.get('57201b')],['NY_f0cd87',gold],
  ['NY_bc855d',P.get('bb956b',0,8)],['NY_b67d52',P.get('b79066',0,8)]
 ])
 for(const {geo,box} of campus.cells){
  if(box.min.x>X+17||box.max.x<X-17||box.min.z>Z+4.2||box.max.z<Z-4.2)continue
  const {position:p,matId:m}=geo.attributes
  for(let i=0;i<m.count;i++){
   const id=finish.get(table[m.getX(i)][0])
   if(id==null||Math.abs(p.getX(i)-X)>16.55||Math.abs(p.getZ(i)-Z)>4.12)continue
   if(p.getY(i)<=1.3||p.getY(i)>=6.1)continue
   if(table[m.getX(i)][0]==='NY_f0cd87'){
    // Bring the original lettering onto the projecting face, clear of the roof ribs.
    p.setX(i,p.getX(i)+Math.sign(p.getX(i)-X)*.306)
    p.setY(i,5.37+(p.getY(i)-5.445)*.81)
   }
   m.setX(i,id)
  }
 }
 for(const k of sides){
  plaque(s,gold,k)
  const z=k*rail
  net(s,steel,z)
  s.box(railTrim,[1.695,2.806,z],28.13,.054,.193,.016)
  s.box(steel,[1.695,2.646,z-k*.061],28.13,.026,.027)
  s.box(rim,[0,5.832,k*4.046],32.94,.088,.028)
  for(let i=0;i<4;i++){
   const x=-half+(i*2+1)*half/4
   s.box('883d2a',[x,1.462,z],.727,.096,.559)
   for(const t of sides){
    s.box('a95034',[x+t*.312,1.623,z],.086,.293,.436)
    s.cylinder(steel,[x+t*.312,1.598,z-k*.224],.03,.03,.025,[Math.PI/2,0,0],8)
   }
  }
 }
 // Light soffit returns and narrow bays match the ribbed canopy in the approach.
 for(let i=0;i<50;i++)s.box('e3dcc9',[-half+(i+.5)*.627,5.689,0],.056,.144,5.724)
 // Short breaks in the centre joint follow the board layout.
 for(let i=0;i<76;i++){
  const x=-half+(i+.5)*.4125
  s.box('74543a',[x,1.413,0],.352,.004,.013)
 }
 // Type 0 keeps the added trim out of the edit tools. No collision hulls added.
 tile(campus,'自度桥 · 匾额卷草、桥栏与檐口',s,new T.Matrix4().makeTranslation(X,0,Z),0,materials.main,0)
}
// The old ADM facade and columns occupied the landing. This is an illustrative
// outdoor arcade, with branch stairs to the existing paths on the creek side.
function openLanding(campus,materials){
 const base=new T.Matrix4().makeTranslation(0,0,Z)
 const cut=(x0,x1,y0,y1,z0,z1)=>clearBox(campus,base,
  [(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],[(x1-x0)/2,(y1-y0)/2,(z1-z0)/2])
 cut(-51.18,-31.35,.67,4.14,-2.84,2.84)
 cut(-31.36,-29.77,1.414,4.29,-2.85,2.85)
 for(const k of sides){
  cut(-31.41,-28.04,1.414,5.42,3.4*k-.78,3.4*k+.78)
  // Retire the old projecting portico posts at the two stair flights.
  cut(-31.51,-29.27,.177,4.315,5.864*k-2.18,5.864*k+2.18)
 }
 const P=new Paint(campus.metadata.materials),s=new Shape(P)
 const shell='e2daca',stone='c0b6a6',charcoal='3a4445',brick='934731',steel=P.get('b6aea1',0,22)
 const timber=P.get('a06342',0,8),light=P.get('fff0cb',3.6),gold=P.get('d9b37b',.12,22)
 const block=(c,x,y,z,w,h,d)=>s.box(c,[x,y,z],w,h,d)
 const h=x=>.76+Math.max(0,Math.min(.65,(x+41.35)*.065)),tilt=Math.atan(.065)
 const grade=(c,z,d,t,dy=0)=>{
  s.box(c,[-36.35,1.085+dy-t/2,z],10.04,t,d,0,[0,0,tilt])
  block(c,-45.925,.76+dy-t/2,z,9.17,t,d)
 }
 grade('d6cdbb',0,5.7,.2)
 block('e9e4d9',-40.94,4.102,0,19.41,.158,5.79)
 for(const k of sides){
  block(shell,-40.99,2.35,k*2.78,19.55,3.53,.208)
  block(brick,-31.36,2.749,k*2.709,.47,2.83,.312)
  block(stone,-50.48,2.352,k*2.748,.55,3.35,.364)
 }
 // Rear forecourt and steps down to the existing paved apron.
 for(let i=0;i<4;i++){
  const top=.76-.143*i
  block(stone,-50.73-.46*i,top/2,0,.474,top,5.68)
 }
 block('c8c6b9',-54.23,.082,0,3.808,.196,8.28)
 const x=-29.68
 for(const k of sides){
  block('beafa0',x,.789,3.6*k,3.287,1.243,1.324)
  for(let j=0;j<8;j++){
   const top=1.41-(j+1)*.155
   block(stone,x,top/2,k*(4.46+j*.43),3.286,top,.438)
  }
  for(const a of [-1,1]){
   block(brick,x+a*1.566,2.735,k*3.047,.174,2.72,.247)
   block(charcoal,x+a*1.554,1.848,k*3.703,.083,.923,1.095)
  }
  const end=k<0?-36.75:30.5
  block('c9c6b8',x+.479,.073,(end+7.63*k)*.5,2.66,.19,Math.abs(end)-7.63)
  block(shell,x,4.164,k*5.826,3.29,.359,4.441)
  for(const a of sides){
   const xx=x+a*1.553
   block(brick,xx,2.185,k*7.697,.17,3.998,.21)
   s.box(charcoal,[xx,1.205,k*5.96],.058,.351,3.686,0,[k*.346,0,0])
  }
 }
 for(const k of sides){
  block('c9bfaa',-57.25,.372,k*2.69,2.18,.744,2.045)
  block(timber,-55.926,.616,k*2.69,.519,.12,2.07)
 }
 const solid=s.i.length
 // Use the same tree and shrub meshes as the campus, outside the walking lanes.
 const trees=campus.batches.filter(q=>q.name==='庭树'),plants=campus.batches.filter(q=>q.name==='花丛')
 function plant(batch,px,py,pz,scale){
  const geo=batch.forms[0].clone(),start=s.m.length
  s.add(geo,stone,px,py,pz,null,[scale,scale,scale],false)
  geo.attributes.matId.array.forEach((id,i)=>{s.m[start+i]=id})
 }
 for(const k of sides){
  plant(trees[k<0?1:0],-57.25,.74,k*2.69,k<0?1.48:1.19)
  for(let i=0;i<3;i++)plant(plants[i],-56.695,.733,k*2.69+(i-1)*.61,.466)
  block('67523b',-57.25,.751,k*2.69,2.04,.03,1.932)
  for(const j of sides)block(charcoal,-55.93,.351,k*2.69+j*.82,.312,.404,.084)
  for(let j=0;j<4;j++)block('e3b382',-56.124+j*.121,.679,k*2.69,.095,.026,2.041)
  for(let j=0;j<6;j++){
   const x=-31.034+j*.539
   block('795345',x,4.199,k*3.058,.162,.663,.211)
  }
  block(brick,-29.68,3.997,k*3.058,3.425,.241,.299)
  block(brick,-29.68,4.619,k*3.058,3.425,.16,.299)
  block(brick,-28.114,4.636,k*3.058,.207,1.693,.276)
  block(brick,-31.246,4.739,k*3.058,.241,1.731,.28)
  block(light,-29.68,3.861,k*3.058,2.558,.049,.075)
 }
 // Cap the old projecting columns below the existing cornice.
 block(shell,-30.697,4.36,0,1.31,.438,5.973)
 block(charcoal,-30.696,4.13,0,1.326,.042,5.989)
 for(let j=-8;j<=8;j++)block(timber,-30.696,4.092,j*.325,1.309,.054,.083)
 // Shared lintels, recessed wall panels, handrails and alternating lights.
 for(const a of [-31.24,-50.56]){
  block(shell,a,4.208,0,.553,.463,5.86)
  block(charcoal,a,3.99,0,.569,.069,5.29)
  block(light,a,3.94,0,.091,.026,4.79)
 }
 for(const k of sides){
  grade(charcoal,k*2.469,.072,.022,.008)
  grade('a39a87',k*2.621,.1,.215,.202)
  for(let i=0;i<8;i++){
   const px=-32.57-i*2.373
   block('c2b5a0',px,2.514,k*2.669,2.281,2.648,.033)
   block(i%2?'ddcbb1':'ede1ce',px,2.565,k*2.635,2.243,2.492,.042)
   if(i%2===0)for(let j=-6;j<=6;j++)
    block(timber,px+j*.165,3.029,k*2.56,.057,1.495,.113)
   block(charcoal,px-1.159,2.489,k*2.564,.074,2.845,.185)
   block(light,px-1.159,2.889,k*2.465,.036,1.321,.04)
   block(steel,px,h(px)+.858,k*2.486,.054,.177,.34)
   block(timber,px,3.973,k*2.4,2.336,.105,.248)
  }
  for(const [l,r] of [[-31.52,-41.35],[-41.35,-50.36]])
   s.rod(steel,[l,h(l)+.952,k*2.348],[r,h(r)+.952,k*2.348],.044)
  for(const a of [-1,1]){
   const xx=x+a*1.55
   for(let i=0;i<4;i++){
    const z=4.24+i*1.004,y=1.41-.362*(z-4.24)
    block(charcoal,xx,y+.35,k*z,.055,1.147,.055)
   }
   s.rod(timber,[xx,2.34,k*3.072],[xx,2.34,k*4.24],.048)
   s.rod(timber,[xx,2.34,k*4.24],[xx,1.10,k*7.67],.048)
   block(gold,xx,3.848,k*3.045,.211,.066,.315)
  }
  block(light,x,3.975,k*5.826,.102,.028,3.618)
  for(let i=0;i<8;i++)block('827569',x,1.414-(i+1)*.155,k*(4.65+i*.43),3.096,.009,.04)
  for(let i=0;i<4;i++)block('827569',-50.924-i*.46,.764-.143*i,k*1.344,.042,.008,2.678)
  for(let i=0;i<21;i++){
   const z=k*(8.15+i*1.264)
   if(z>30.45)break
   block('a6a291',x+.479,.169,z,2.577,.004,.016)
  }
 }
 for(let i=0;i<15;i++){
  const px=-31.967-i*1.264
  block(charcoal,px,3.959,0,.129,.146,5.14)
  block(i%2?light:timber,px,3.876,0,.086,.035,4.63)
 }
 for(let i=0;i<24;i++){
  const px=-31.747-i*.79
  block('a49d90',px,h(px)+.002,0,.012,.005,4.89)
 }
 for(let j=-2;j<=2;j++)grade('b3ab99',j*.808,.009,.009,.003)
 tile(campus,'自度桥 · 双侧下桥步道与架空廊',s,base,solid,materials.main,0)
 const c=campus.cells.at(-1)
 c.runs[0]=c.runs[4];c.runs[1]=c.runs[5];c.runs[4]=c.runs[5]=0
 c.dist=distances(c.runs)
}
