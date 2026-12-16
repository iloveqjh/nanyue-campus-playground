// Separate toy exhibit on the track infield. Stacking and chain reactions are
// solved by the same rigid-body world as the user's other loose objects.
import * as T from 'three'
import {Shape} from './models.mjs'
import {xyz} from './packet.mjs'

export const exhibitName='积木塔与骨牌'
export const isTile=o=>!!o&&o.type.startsWith('pip')
export const isBeam=o=>!!o&&o.type.startsWith('toy')
export function toyModels(paint){
 const def={}
 const ivory=paint.get('fff1c9'),dark=paint.get('364255'),gold=paint.get('ffba51')
 for(const [i,c] of ['d78e46','ecc280','9e5033'].entries()){
  const s=new Shape(paint),wood=paint.get(c,0,8)
  s.box(wood,[0,0,0],1.275,.223,.415,.013)
  for(const side of [-1,1]){
   s.box(ivory,[side*.578,0,0],.014,.225,.417,.004)
   s.box(dark,[side*.632,0,0],.014,.085,.085,.002,[Math.PI*.25,0,0])
   s.box(gold,[side*.637,0,0],.006,.047,.047,.002,[Math.PI*.25,0,0])
  }
  def['toy'+i]={name:'木积木',mat:wood,g:s.mesh(),half:[.638,.112,.208],mass:1.47,bounce:.025,friction:.67}
 }
 for(const [k,color] of ['f69136','196669','347475','498485','569698','285b6a'].entries()){
  const s=new Shape(paint),mat=paint.get(color)
  s.box(mat,[0,0,0],.137,.789,.419,.019)
  for(const side of [-1,1]){
   s.box(ivory,[side*.069,0,0],.005,.012,.365)
   for(const section of [-1,1]){
    const count=1+((k+(section<0?1:0))%6)
    const spots=count%2?[[0,0]]:[]
    if(count>=2)spots.push([-1,-1],[1,1])
    if(count>=4)spots.push([-1,1],[1,-1])
    if(count===6)spots.push([-1,0],[1,0])
    for(const [dx,dy] of spots)s.cylinder(ivory,[side*.069,section*.188+dy*.09,dx*.1],.029,.029,.007,[0,0,Math.PI*.5],12)
   }
  }
  s.box(k===0?gold:ivory,[0,.028,.21],.014,.372,.004,.001)
  for(const dy of [-.25,.285])s.cylinder(ivory,[0,dy,.212],.032,.032,.006,[Math.PI*.5,0,0],10)
  def['pip'+k]={name:'骨牌',mat,g:s.mesh(),half:[.069,.395,.21],mass:.64,bounce:.085,friction:.62}
 }
 return def
}
export function tower(){
 const list=[]
 for(let y=0;y<10;y++){
  for(let j=0;j<3;j++){
   const offset=(j-1)*.426
   list.push(['toy'+((j+2*y)%3),.43+(y%2?offset:0),5.79+(y%2?0:offset),y*.225,y%2?Math.PI*.5:0])
  }
 }
 for(let k=0;k<12;k++)list.push(['pip'+(k===0?0:1+(k-1)%5),-2.31+k*.405,3.69+Math.sin(k*.35)*.13,0,.066*Math.sin(k)])
 return {base:xyz(141,215,1.72),list,done:false}
}
