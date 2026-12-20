// Four illustrative classrooms in the existing south wing, not surveyed room numbers.
// Local X follows the entrance normal, Y is up. Each room starts at its teaching wall and runs along +Z.
import * as T from 'three'
import {Paint,Shape} from './models.mjs'
import {distances} from './packet.mjs'
import {tile,clearBox} from './street.mjs'

const floor=.76, bay=10.5, start=-34
const sides=[-1,1]
const paper='f8f5ec', steel='455963', aluminium='9ba8aa', dark='202f36'
const themes=['297678','ba5e40','316a98','79934d']
const sections=['普通教室','讨论教室','制图教室','研讨教室']

// Clip both the render and Rapier index ranges of the existing multi-layer facade.
// Keep the original columns outside the two reveals and the upper floors intact.
function entrance(campus,z){
 clearBox(campus,new T.Matrix4(),[2.065,2.445,z],[.785,1.735,1.58])
}

function digits(s,text,x,y,z,h,color){
 const segments=['abcdef','bc','abdeg','abcdg','bcfg']
 for(let j=0;j<text.length;j++){
  const mid=z-(j-(text.length-1)/2)*h*.68
  for(const key of segments[Number(text[j])]){
   const k='abcdefg'.indexOf(key)
   const v=[.45,.225,-.225,-.45,-.225,.225,0][k],u=[0,-.22,-.22,0,.22,.22,0][k]
   s.box(color,[x,y+h*v,mid+h*u],.016,h*(u?.42:.086),h*(u?.086:.456))
  }
 }
}

function passage(campus,P,materials){
 const s=new Shape(P),ash=P.get('d4a172',0,8),light=P.get('fff6e1',3.1)
 const centers=[start+2.3,start+2.3+2*bay]
 s.box('d4d1c8',[-4.795,-.049,-13],12.69,.098,42.26)
 s.box('f6f1e9',[-4.82,3.575,-13],12.85,.117,42.26)
 for(let i=0;i<=4;i++){
  const z=start+i*bay
  s.box('eeeae0',[-6.08,1.76,z],9.96,3.52,.173)
  if(i===0||i===4)s.box('e9e5d9',[.29,1.76,z],2.81,3.52,.173)
 }
 s.box('edece6',[-11.035,1.76,-13],.176,3.52,42)
 for(const z of centers){
  // Three equal risers from the existing paved promenade at Y=.19.
  s.box('dedacb',[2.09,-.286,z],1.12,.572,3.28)
  for(let j=1;j<3;j++)s.box('d0cfbf',[2.425+.45*j,-.285-.095*j,z],.45,.57-j*.19,3.28)
  for(const d of sides)s.box('f0ebdc',[1.937,1.71,z+1.529*d],1.024,3.42,.135)
  s.box('f3eee1',[1.937,3.353,z],1.024,.16,3.27)
 }
 const solid=s.i.length
 for(const z of centers){
  for(let j=0;j<3;j++)s.box('8b8c82',[2.594+.45*j,.003-.19*j,z],.055,.006,3.241)
  for(const d of sides){
   s.box('984935',[2.475,1.695,z+1.509*d],.164,3.403,.198)
   for(let j=-1;j<=1;j++)s.box(ash,[2.572,1.695,z+1.509*d+j*.056],.035,3.379,.023)
  }
  s.box('ebe5d9',[3.044,3.37,z],2.883,.196,4.13)
  s.box(steel,[4.488,3.351,z],.032,.087,4.099)
  s.box('184c55',[2.558,3.016,z],.134,.486,3.135)
  digits(s,'101',2.629,3.011,z+.627,.236,paper)
  digits(s,'104',2.629,3.011,z-.627,.236,paper)
  s.box(paper,[2.63,3.011,z],.016,.022,.413)
  s.box(light,[3.621,3.267,z],.124,.021,2.904)
  campus.metadata.lights.push(['南教学楼 · 门廊',[3.25,3.86,z],'ffe7c5',103,'AREA',2.4,[0,-1,0]])
 }
 for(let i=0;i<17;i++){
  const z=start+1.35+i*2.44
  s.box(steel,[.21,3.483,z],.348,.062,1.32)
  s.box(light,[.21,3.449,z],.308,.025,1.266)
  if(i%2===0)campus.metadata.lights.push(['南教学楼 · 走廊',[.21,4.06,z],'fff2d6',125,'AREA',2.8,[0,-1,0]])
 }
 for(let i=0;i<=45;i++)s.box('a7aaa5',[.212,.002,start+i*.93],2.438,.004,.009)
 for(const d of sides)s.box('617a76',[.211+d*1.063,.003,-13],.053,.007,41.79)
 tile(campus,'南教学楼 · 湖边入口与公共走廊',s,new T.Matrix4().makeTranslation(0,floor,0),solid,materials.main,0)
 // Keep the silhouette of the entrance and canopy at distant map views as well.
 const c=campus.cells.at(-1)
 c.runs[0]=c.runs[4];c.runs[1]=c.runs[5];c.runs[4]=c.runs[5]=0
 c.dist=distances(c.runs)
}

// The first shape contains furniture contact surfaces. Fine trim is visual only.
function layout(n){
 const desks=[],chairs=[]
 if(n===0){
  for(let row=0;row<5;row++)for(const x of [-9.25,-7.12,-5,-2.87]){
   const z=3.52+row*1.31
   desks.push([x,z,1.57,.53])
   for(const d of sides)chairs.push([x+d*.367,z+.51,1])
  }
 }else if(n===1){
  for(const z of [4.41,7.76])for(const x of [-8.24,-3.98]){
   desks.push([x,z,2.76,1.21])
   for(const d of sides)for(const dx of [-.89,0,.89])chairs.push([x+dx,z+.883*d,d])
  }
 }else if(n===2){
  for(const x of [-9.04,-6.07,-3.1])for(const z of [3.65,5.36,7.07,8.78]){
   desks.push([x,z,1.982,.79])
   chairs.push([x,z+.608,1])
  }
 }else{
  for(const x of [-9.214,-3.064])for(let i=0;i<3;i++){
   const z=4.18+i*1.714
   desks.push([x,z,.792,1.687])
   for(const d of sides)chairs.push([x+(x< -6?-.646:.646),z+.394*d,0,x< -6?-1:1])
  }
  for(let i=0;i<3;i++){
   const x=-8.32+i*2.167
   desks.push([x,8.91,2.133,.822])
   for(const d of sides)chairs.push([x+d*.492,9.591,1])
  }
 }
 return {desks,chairs}
}

function furniture(s,n,wood,theme,desks,chairs){
 for(const [x,z,w,d] of desks)s.box(wood,[x,.736,z],w,.059,d)
 for(const [x,z,d,u=0] of chairs){
  s.box(theme,[x,.467,z],.465,.059,.456)
  s.box(theme,[x+u*.209,.753,z+d*.213],d?.449:.041,.273,d?.041:.449)
 }
 const solid=s.i.length
 for(const [x,z,w,d] of desks){
  for(const du of sides){
   const x1=x+du*(w/2-.087)
   s.box(steel,[x1,.026,z],.053,.052,d*.921)
   for(const dv of sides)s.box(aluminium,[x1,.374,z+dv*d*.344],.032,.672,.046)
  }
  s.box(steel,[x,.669,z],w-.137,.062,.072)
  if(n===0)s.box('b68e63',[x,.568,z-.227],w-.209,.254,.032)
 }
 for(const [x,z,d,u=0] of chairs){
  for(const dx of sides)for(const dz of sides){
   const back=dz*d+dx*u>0
   s.box(steel,[x+.197*dx,back?.39:.22,z+.193*dz],.024,back?.78:.44,.024)
  }
 }
 return solid
}

function lesson(s,n,theme,wood){
 const ink='ddede3',chalk='234940',blue='367788'
 s.box(dark,[-6.119,1.792,.144],6.164,1.713,.115)
 s.box(chalk,[-6.119,1.792,.21],5.996,1.587,.04)
 s.box(aluminium,[-6.119,.969,.229],6.121,.063,.126)
 for(let j=0;j<4;j++)s.box(j%2?'ebd277':ink,[-4.776+j*.138,1.009,.264],.093,.017,.015)
 // A diagram on chalk and a framed projection, in a distinct palette for each lesson.
 const x=-7.915
 for(let j=0;j<20;j++){
  const y=i=>1.783+.374*Math.sin(i*.33+n)
  s.rod(ink,[x- .79+j*.079,y(j),.244],[x-.79+(j+1)*.079,y(j+1),.244],.01,.01,5)
 }
 s.box(ink,[x,1.42,.24],1.648,.018,.013)
 s.box(ink,[x-.692,1.794,.24],.017,1.154,.013)
 for(let i=0;i<5;i++)s.box(ink,[x+.91,1.422+i*.193,.241],.094,.026,.014)
 s.box(dark,[-5.428,1.78,.251],2.677,1.568,.074)
 s.box(s.paint.get('e3edec',.59),[-5.428,1.78,.292],2.581,1.459,.015)
 s.box(theme,[-5.427,2.402,.303],2.572,.193,.007)
 for(let j=0;j<7;j++){
  const h=.142+.72*Math.abs(Math.sin(j*.737+n*.83))
  s.box(j%2?theme:blue,[-6.378+j*.148,1.242+.5*h,.308],.103,h,.006)
  s.box(steel,[-4.88,2.13-.126*j,.309],.558+.259*Math.cos(j+n),.031,.008)
 }
 // Pinned samples at the rear and shelving.
 s.box(wood,[-6.253,1.856,10.348],6.184,1.218,.084)
 for(let j=0;j<9;j++){
  s.box(paper,[-8.911+.661*j,1.87,10.29],.533,.884,.04)
  const mid=-8.911+.661*j
  for(let k=0;k<4;k++){
   const col=[theme,blue,'c89e58','cf7758'][(k+j+n)%4]
   const height=.111+.314*Math.abs(Math.cos(j*2+k+n))
   s.box(col,[mid-.162+k*.105,1.881+.5*height,10.257],.093,height,.015)
   s.box(steel,[mid,1.815-.068*k,10.257],.319+.079*Math.sin(k+j),.015,.019)
  }
 }
}

function details(s,n,theme,wood){
 // Slatted wall treatment, a real clock face and a few shared class supplies.
 for(const x of [-10.101,-2.214]){
  for(let j=-5;j<=5;j++)s.box(wood,[x+j*.125,1.79,.118],.071,2.422,.056)
 }
 for(const z of [2.147,5.349,8.551]){
  const offset=.085*Math.sin(z+n)
  for(let j=-2;j<=2;j++){
   const h=1.18+.498*Math.cos(j*.63+n+z)
   const col=[theme,'969c94','ceb68e','e1d8c1','839494'][j+2]
   s.box(col,[-10.91,2.085+offset,z+j*.46],.101,h,.411)
  }
 }
 const cx=-6.11,cy=3.015
 s.cylinder(steel,[cx,cy,.158],.227,.227,.088,[Math.PI/2,0,0],28)
 s.cylinder(paper,[cx,cy,.211],.209,.209,.026,[Math.PI/2,0,0],28)
 for(let j=0;j<12;j++){
  const theta=j*Math.PI/6
  s.box(steel,[cx+Math.sin(theta)*.179,cy+Math.cos(theta)*.179,.229],.011,j%3?.019:.039,.011,0,[0,0,-theta])
 }
 for(const [theta,l] of [[-1,.111],[1.09,.159]]){
  s.box(dark,[cx+Math.sin(theta)*l/2,cy+Math.cos(theta)*l/2,.239],.013,l,.011,0,[0,0,-theta])
 }
 for(const z of [3.39,9.249]){
  s.cylinder('bc7651',[-10.648,1.094,z],.123,.084,.231,null,12)
  s.cylinder('554838',[-10.648,1.206,z],.111,.111,.011,null,12)
  for(let j=0;j<10;j++){
   const theta=1.84*j,dr=.089+.047*Math.cos(j)
   const dx=dr*Math.cos(theta),dz=dr*Math.sin(theta)
   s.oval(j%2?'4e8454':'658540',[-10.648+dx,1.309+dr*.63,z+dz],[.047,.218,.066],[dz*5,0,-dx*5],6)
  }
 }
 for(let i=0;i<4;i++){
  const z=4.475+i*1.204
  for(let j=0;j<7;j++){
   const h=.255+.047*Math.sin(j+n+i)
   const col=[steel,theme,'bc7651','839494'][(i+j)%4]
   s.box(col,[-10.613,.981+h*.5,z+j*.064],.178,h,.06)
   s.box(paper,[-10.52,1.051,z+j*.064],.015,.069,.041)
  }
 }
}

function room(campus,materials,P,n){
 const z=start+n*bay,Tm=new T.Matrix4().makeTranslation(0,floor,z)
 const s=new Shape(P),glass=new Shape(P)
 const wood=P.get('d6ad7d',0,8),theme=themes[n],light=P.get('f8f5df',3.84)
 // Doorway at +X. Keeping a clear strip in front of every teaching station
 // allows the inward-swinging leaf to open without striking a desk.
 const doorZ=2.3
 campus.classDoors.push({center:[-1.1,floor+1.17,z+doorZ],yaw:Math.PI/2,width:1.28,height:2.34,label:(101+n)+' · '+sections[n]})
 s.box('f3eee2',[-1.1,1.76,.803],.173,3.52,1.606)
 s.box('f3eee2',[-1.1,2.959,2.3],.173,1.136,1.411)
 s.box('f3eee2',[-1.1,1.76,3.387],.173,3.52,.786)
 s.box('f3eee2',[-1.1,.506,6.76],.173,1.012,6.061)
 s.box('f3eee2',[-1.1,3.113,6.76],.173,.814,6.061)
 s.box('f3eee2',[-1.1,1.76,10.141],.173,3.52,.711)
 for(const d of sides)s.box(steel,[-1.1,1.191,doorZ+d*.684],.246,2.39,.076)
 s.box(steel,[-1.1,2.379,doorZ],.241,.073,1.425)
 glass.add(new T.PlaneGeometry(6.047,1.708),'8bb3be',-1.1,1.857,6.765,[0,Math.PI/2,0])
 s.box(theme,[-7.864,.474,1.07],1.613,.948,.694)
 s.box(wood,[-7.864,.981,1.07],1.712,.078,.787)
 s.box('c1c9c5',[-10.68,.463,6.38],.467,.926,6.892)
 s.box(wood,[-10.68,.951,6.38],.491,.06,6.941)
 const {desks,chairs}=layout(n)
 const solid=furniture(s,n,wood,theme,desks,chairs)
 for(let j=0;j<=6;j++)s.box(steel,[-1.1,1.849,3.775+.998*j],.137,1.752,.049)
 for(const y of [1.017,2.347,2.696])s.box(steel,[-1.1,y,6.767],.139,.049,6.057)
 s.box(wood,[-1.115,1.045,6.767],.288,.08,6.172)
 s.box(theme,[-.948,1.767,1.036],.166,.466,.794)
 digits(s,String(n+101),-.855,1.769,1.036,.279,paper)
 s.box(theme,[-1.001,.233,6.729],.035,.125,7.407)
 s.box('839595',[-10.87,.064,5.206],.158,.12,10.214)
 for(let j=0;j<11;j++){
  s.box('acb4b0',[-10.437,.474,3.297+j*.614],.027,.811,.586)
  s.box(steel,[-10.412,.797,3.527+j*.614],.033,.055,.067)
 }
 for(const [k,[x,v]] of desks.entries()){
  const a=.244*Math.sin(k*58)
  if(n===2){
   s.box(paper,[x,.776,v],.992,.015,.637,0,[0,a,0])
   for(let i=0;i<5;i++){
    const h=.089+.119*Math.abs(Math.sin(k*12+i))
    const u=x-.247+i*.124,b=v+Math.sin(i+k)*.119
    s.box(i===0?theme:'c5b69b',[u,.785+h/2,b],.113,h,.171)
    for(let j=0;j<3;j++)s.box('ede2d1',[u,.785+(j+.5)*h/3,b],.118,.009,.176)
   }
  }else if(k%3!==2){
   s.box(k%2?theme:'974b46',[x,.787,v],.231,.037,.297,0,[0,a,0])
   s.box(paper,[x,.787,v+.003],.226,.024,.298,0,[0,a,0])
   s.box(steel,[x+.196,.772,v],.014,.014,.161,0,[0,-.24,0])
  }
  if((k+n)%4===0){
   const dx=n===2?.661:.297
   s.cylinder(theme,[x+dx,.891,v+.036],.043,.043,.25,null,8)
   s.cylinder(aluminium,[x+dx,1.029,v+.036],.045,.045,.029,null,8)
  }
 }
 s.box(dark,[-8.116,1.049,1.055],.512,.042,.326)
 s.box(steel,[-8.116,1.207,1.222],.504,.306,.024,0,[.203,0,0])
 for(let i=0;i<12;i++){
  const u=-10.687+i*.853
  s.box('bdbeb8',[u,.001,5.251],.005,.002,10.315)
  s.box('bdbeb8',[-6.044,.001,.558+i*.853],9.731,.002,.005)
 }
 for(let i=0;i<5;i++){
  const v=1.311+1.959*i
  for(const x of [-9.531,-6.068,-2.813]){
   s.box(steel,[x,3.296,v],1.791,.057,.242)
   for(const d of sides){
    s.box(aluminium,[x+d*.719,3.401,v],.013,.193,.013)
    s.box(light,[x,3.259,v+.057*d],1.738,.02,.058)
   }
  }
  if(i%2===0)campus.metadata.lights.push([sections[n],[-6.102,3.935,z+v],'fffaed',155,'AREA',3.867,[0,-1,0]])
 }
 for(const v of [2.325,8.171]){
  s.box('dadfdc',[-6.065,3.449,v],1.137,.181,.904)
  for(let k=0;k<9;k++)s.box(steel,[-6.065,3.352,v-.274+.068*k],.796,.024,.045)
 }
 lesson(s,n,theme,wood)
 details(s,n,theme,wood)
 tile(campus,'南教学楼 · '+(101+n)+sections[n],s,Tm,solid,materials.main,0)
 tile(campus,'南教学楼 · '+(101+n)+'走廊窗',glass,Tm,glass.i.length,materials.displayGlass,0)
}

export function addClassrooms(campus,materials={}){
 if(campus.classDoors)return
 campus.classDoors=[]
 const P=new Paint(campus.metadata.materials)
 entrance(campus,start+2.3)
 entrance(campus,start+2.3+bay*2)
 passage(campus,P,materials)
 for(let i=0;i<4;i++)room(campus,materials,P,i)
}
