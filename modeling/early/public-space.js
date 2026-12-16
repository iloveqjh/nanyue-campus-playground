import {blocks} from './plan.js'
import {rect,put,ellipse,solid,pillar} from './parts.js'
import {smooth,strip} from './geo.js'

const limestone=0xe6dfd1,paver=0xc8c6b9,grass=0x9bb477,brick=0xab6948
export function publicSpace(g){
  const walk=(points,w,y,c)=>put(g,strip(smooth(points),w,()=>y),c)
  for(const b of blocks){
    if(b.extra)continue
    const p=b.points
    put(g,strip([...p,p[0],p[1]],b.zone==='T'?5.5:3.4,()=>.116),paver)
    put(g,strip([...p,p[0],p[1]],1.15,()=>.127),0x9e9e91)
  }
  // Courtyard paving, planted beds and low seats. Locations are illustrative.
  solid(g,[[830,491],[852,452],[871,464],[888,478],[906,499],[883,508],[847,501]],.08,.06,limestone)
  for(const [x,z,w,d,r] of [[859,474,3.2,8,-.42],[851,490,4,2,-.47],[847,553,9,2,-.22],[804,544,4,2,.2],[863,604,3,7,0],[919,668,8,2,0]]){
    rect(g,x,z,w,d,.115,.37,brick,r)
    rect(g,x,z,w-.48,d-.48,.48,.16,grass,r)
  }
  walk([[792,498],[823,497],[843,498],[864,505],[879,508],[897,510],[918,506],[937,492]],2.35,.157,limestone)
  walk([[878,500],[878,509],[877,514]],6.95,.166,paver)
  walk([[846,556],[829,544],[810,544],[805,547]],2,.167,limestone)
  // Amphitheatre-like curved seating and paths along the teaching lake.
  for(let k=0;k<4;k++){
    const d=k*1.76
    const p=[[805-d,486],[807-d,471],[813-d,455],[809-d,440]]
    walk(p,1.53,.11+k*.102,grass)
    walk(p,.69,.16+k*.102,limestone)
    walk([[899,550+d],[911+d*.36,542+d],[922+d*.63,534+d],[929+d,520]],1.05,.135+.091*k,limestone)
  }
  walk([[889,545],[890,581],[886,591]],3.2,.223,paver)
  walk([[819,504],[826,515],[843,532],[866,544],[889,545]],1.46,.158,limestone)
  walk([[880,591],[876,607],[872,633],[865,656],[859,676]],1.88,.16,limestone)
  walk([[865,684],[852,707],[823,721],[807,734]],1.9,.153,limestone)
  for(const [x,z,r] of [[863,508,-.35],[890,511,-.08],[906,510,.09],[842,529,-.61],[860,538,-.28],[970,561,-.32],[870,624,-1.46]]){
    rect(g,x,z,2.58,.61,.31,.12,brick,r)
    for(const i of [-.94,.94])rect(g,x+i*Math.cos(r),z-i*Math.sin(r),.16,.47,.01,.31,paver,r)
  }
  // Tree pits on either side of the front square and the courtyard.
  for(const [x,z] of [[852,474],[855,482],[804,544],[916,670],[948,669]]){
    solid(g,ellipse(x,z,1.47,1.47),.18,.19,limestone)
    pillar(g,x,z,1.26,.37,.03,grass,16)
  }
  // Lay out the forecourt paving on both flanks of the gate.
  for(const s of [-1,1]){
    rect(g,886+s*8.13,712,.24,60,.275,.09,limestone)
    rect(g,886+s*6.59,734,.18,13.32,.36,.05,limestone)
    rect(g,886+s*7.36,733.54,.05,15.84,.275,.015,paver)
    for(let i=0;i<17;i++)rect(g,886+s*7.28,725.8+.95*i,1.35,.026,.276,.01,paver)
    for(let i=0;i<9;i++)rect(g,886+s*(.6+i*.85),720,.025,14.52,.276,.008,paver)
    for(let i=0;i<6;i++)rect(g,886+s*18.2,689+i*8,2.3,5.4,.04,.57,0x71925a)
  }
  for(let j=0;j<15;j++)rect(g,886,713+j*1.025,15.95,.025,.276,.012,paver)
  // Walkway from the library steps to the waterside and the circular overlook.
  for(let i=0;i<4;i++)pillar(g,889,544,4.02-i*.65,.48+i*.09,.09,i===3?grass:limestone,40)
}
