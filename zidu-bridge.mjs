// Detail pass on the existing crossing. All anchors are in the 0.5 local frame.
// Night walk ①, 12:51–13:36. No measured span or height is implied.
import * as T from 'three'
import {Shape,Paint} from './models.mjs'
import {tile} from './street.mjs'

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
   const x1=Math.max(-half,cx-.495),x2=Math.min(half,cx+.495)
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
  s.box(railTrim,[0,2.806,z],31.52,.054,.193,.016)
  s.box(steel,[0,2.646,z-k*.061],31.52,.026,.027)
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