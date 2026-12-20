import {residences,hallZ} from './residence-plan.mjs'
import {Shape,Paint} from './models.mjs'
import {tile,clearBox} from './street.mjs'

export function openHalls(campus,materials){
 const paint=new Paint(campus.metadata.materials)
 const glow=paint.get('fff4d4',1.25),teal='215955',stone='d9d3c7',rail='625955',gold='cca876'
 campus.halls=residences(campus.metadata)
 for(const b of campus.halls){
  // Replace the fixed lobby infill in both collision AND draw buffers. Preserve upper signs.
  clearBox(campus,b.mat,[0,1.837,-1.44],[2.19,1.705,5.86])
  const s=new Shape(paint),box=(c,x,y,z,w,h,d)=>s.box(c,[x,y,z],w,h,d)
  box(stone,0,.57,-2.327,4.39,.42,4.95)
  for(let j=0;j<5;j++){
   const h=.78-j*.141
   box('bbb5aa',0,h-.189,.36+j*.49,4.37,.378,.52)
  }
  box('b2aea3',0,.047,3.78,4.4,.275,2.6)
  for(const k of [-1,1]){
   box('e1daca',k*2.095,2.02,-3.52,.21,3.03,7.2)
   box('946450',k*1.988,2.03,.049,.4,3.026,.81)
   box('a4c2be',k*1.408,1.985,.04,.866,2.45,.092)
   box('a48c72',k*1.445,2.03,hallZ,1.093,2.85,.18)
  }
  box('ad9173',0,3.344,hallZ,1.84,.398,.18)
  box('ece5d9',0,3.485,-3.47,4.48,.128,7.36)
  box(teal,0,3.322,.145,3.903,.416,.376)
  // The cabin (floor and walls) is independent. No fixed slab crosses its threshold.
  const solid=s.i.length
  for(const k of [-1,1]){
   box(gold,k*.967,1.968,.083,.072,2.399,.117)
   box(teal,k*1.402,1.787,.1,.845,.093,.021)
   box(rail,k*.894,1.956,hallZ+.09,.082,2.399,.12)
   box('9b826a',k*1.979,.865,-2.418,.04,.149,4.75)
   box(rail,k*1.984,2.821,-2.418,.03,.028,4.75)
   for(let j=0;j<9;j++)box('c1ab87',k*1.971,2,-.53-j*.061,.032,2.22,.033)
   for(let j=0;j<5;j++)box('635c53',k*1.88,.783-j*.141,.585+j*.49,.33,.009,.03)
  }
  for(let i=0;i<6;i++)box('9d9589',0,.782,-.7-i*.78,4,.004,.009)
  for(let i=-2;i<=2;i++)box('aea59a',i*.78,.782,-2.39,.009,.004,4.76)
  for(const z of [-.73,-2.32,-3.9]){
   box(rail,0,3.389,z,2.247,.073,.26)
   box(glow,0,3.347,z,2.09,.027,.19)
  }
  box('383f41',1.165,2.097,hallZ+.112,.215,.674,.056)
  box(glow,1.165,2.07,hallZ+.151,.068,.068,.026)
  box(rail,0,3.139,hallZ+.119,1.87,.13,.084)
  tile(campus,b.id+' · 通行门厅',s,b.mat,solid,materials.main,0)
 }
}