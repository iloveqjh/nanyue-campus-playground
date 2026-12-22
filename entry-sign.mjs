// Outside face of gate 1. The vertical space in the existing stone panel
// is only 0.594 local units. Match the four letterboxes from the film rig.
import * as T from 'three'
import outlines from './modeling/early/signs.json' with {type:'json'}
import {Paint,Shape} from './models.mjs'
import {tile} from './street.mjs'

export function dressEntry(campus,materials){
 const paint=new Paint(campus.metadata.materials),letters=new Shape(paint)
 const red=paint.get('c81d19',.23)
 const sizes=[[.534,.558],[.539,.565],[.539,.571],[.55,.575]]
 for(const [i,ch] of Array.from('南粤学院').entries()){
  const path=new T.ShapePath()
  for(const [first,...stroke] of outlines[ch]){
   path.moveTo(...first)
   for(const point of stroke)path.lineTo(...point)
  }
  const g=new T.ExtrudeGeometry(path.toShapes(false),{
   depth:75,bevelThickness:4,bevelSize:5,bevelSegments:1
  })
  g.center()
  const size=g.boundingBox.getSize(new T.Vector3())
  const [w,h]=sizes[i]
  letters.add(g,red,(i-1.5)*1.325,0,0,null,[w/size.x,h/size.y,.052/size.z])
 }
 // +Z faces the road. Seat the back of the lettering on the lintel at z=254.941.
 const frame=new T.Matrix4().makeTranslation(18.15,12.061,254.967)
 tile(campus,'一号门 · 南粤学院',letters,frame,0,materials.main,0)
 const P=paint,steel=P.get('626365',0,22)
 const g=new Shape(P),grate=P.get('393e41',0,22)
 // Thin drift on the front cornices, surveyed on the actual gate mesh.
 // The rounded edge overhangs the stone a few centimetres, in full 3-D.
 const snow=P.get('e3e9ec')
 campus.metadata.materials[snow][0]='一号门 · 雪檐'
 const drift=new Shape(P)
 for(const [left,right,h,f,t,d] of [[6.417,29.882,13.497,255.321,.129,2.39],
    [10.849,25.451,14.017,254.431,.125,1.11],[6.625,29.675,10.973,255.371,.083,.183],
    [6.724,29.576,11.17,255.198,.065,.41]]){
  const N=Math.ceil((right-left)/.122)
  const geo=new T.PlaneGeometry(1,1,N,6),a=geo.attributes.position
  for(let i=0;i<=N;i++){
   const u=i/N,x=left+(right-left)*u
   const slope=Math.min(1.,u*42,(1.-u)*42)
   const uneven=(.5+.21*Math.sin(x*1.56-h)+.134*Math.sin(x*5.7)+.095*Math.sin(x*17.3+h)+.074*Math.sin(x*56.33))
   const thick=t*(.49+uneven*.83)*(.43+.57*slope)
   for(let k=0;k<7;k++){
    const depth=[d,d*.72,d*.27,.041,-thick*.31,-thick*.39,.01][k]
    const off=[.0,.74,.99,.89,.64,.21,-.09][k]
    a.setXYZ(i+k*(N+1),x,h+thick*off,f-depth)
   }
  }
  geo.computeVertexNormals()
  drift.add(geo,snow)
 }
 for(const x of [13.685,22.605]){
  for(let j=0;j<32;j++){
   let z=246.04-j*.653
   g.box(P.get(j%2?'857f77':'787775',0,10),[x,.463,z],.215,.059,.645,.007)
  }
  for(const z of [245.2,257.18]){
   g.box(grate,[x,.463,z],.267,.061,.79,.014)
   for(let i=0;i<13;i++)g.box(steel,[x,.496,z-.348+i*.058],.24,.014,.022)
  }
 }
 tile(campus,'一号门 · 路缘和格栅',g,new T.Matrix4(),0,materials.main,0)
 const cap=new T.Mesh(drift.mesh(),materials.main)
 cap.visible=false;cap.name='一号门 · 积雪'
 campus.gateSnow=cap;campus.group.add(cap)
}
