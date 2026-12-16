import {rect,beam,pillar} from './parts.js'
import {sign} from './lettering.js'
import {smooth,strip} from './geo.js'
import {put} from './parts.js'

const pale=0xf1e8d9,red=0x98533c,bronze=0x4f403b,iron=0x54585b,white=0xeffaff
export function covered(g){
  // The crossing spans the creek from the administration entrance towards the avenue.
  const x=865.5,z=634,w=19,deck=.81
  rect(g,x,z,w,3.89,.47,.34,bronze)
  for(let k=0;k<76;k++)rect(g,856+(k+.5)*.25,z,.244,3.69,deck,.045,k%3?0xbc855d:0xb67d52)
  rect(g,x,z,19.75,4.78,3.49,.138,pale)
  for(let i=0;i<=50;i++)rect(g,856+i*.38,z,.105,4.53,3.395,.102,0xd7cebe)
  for(const side of [-1,1]){
    const bz=z+side*1.84
    rect(g,x,bz,19.52,.225,3.235,.224,red)
    rect(g,x,z+side*2.39,19.97,.09,3.48,.18,red)
    rect(g,x,bz,19.12,.094,1.61,.084,bronze)
    rect(g,x,bz,19.12,.055,.94,.053,iron)
    for(let i=0;i<8;i++){
      const a=856+i*w/8,b=a+w/8
      beam(g,[a,i%2?.81:3.345,bz],[b,i%2?3.345:.81,bz],.202,red)
      if(i%2===0)rect(g,a,z,.17,4.92,3.22,.23,red)
    }
    // Cross-hatched handrail infill.
    for(let k=0;k<18.37;k+=.215)for(const dir of [-1,1]){
      const a=856.308+k
      beam(g,[a-.3*dir,.945,bz],[a+.3*dir,1.62,bz],.016,iron)
    }
    for(let i=0;i<=16;i++)rect(g,856+i*19/16,bz,.068,.1,.84,.81,bronze)
    rect(g,x+side*9.42,z,.214,4.78,3.111,.329,red)
    rect(g,x+side*9.54,z,.115,1.91,3.05,.5,0x692e1b)
    for(const y of [3.068,3.51])rect(g,x+side*9.602,z,.021,1.88,y,.027,0xe1b374)
    sign(g,'自度桥',x+side*9.614,z,3.3,1.24,.32,side*Math.PI/2,0xf0cd87)
    for(const j of [-1,1])rect(g,x+side*9.42,z+j*1.84,.208,.21,.74,2.66,red)
    rect(g,x+side*9.02,z,.55,3.66,.02,.52,0x9e9a8e)
    rect(g,x+side*9.48,z,.45,3.67,.06,.76,0xb1a997)
  }
  for(let i=0;i<4;i++)rect(g,875.14+i*.304,z,.32,3.87,.08,.65-.15*i,0xc8bfae)
}
export function adminDetails(g){
  // Glazed entrance and cantilever, above the two low steps.
  const r=.91,x=845,z=654.83
  const f=(u,d,w,b,y,h,col)=>rect(g,x+u*Math.cos(r)+d*Math.sin(r),z-u*Math.sin(r)+d*Math.cos(r),w,b,y,h,col,r)
  f(0,.33,11,2.01,0,.315,0xc4c1b9);f(0,1.61,11,.61,.01,.22,pale)
  f(0,.23,9.44,.2,.3,2.19,0x38515c)
  for(let j=-5;j<=5;j++)f(j*.905,.38,.075,.13,.31,2.25,iron)
  f(0,1.02,10.5,2.84,2.45,.32,pale)
  for(const s of [-1,1])f(s*4.68,1.86,.42,.58,.31,2.26,pale)
  f(0,2.31,9.8,.14,2.77,.755,0x43545d)
  sign(g,'行政服务中心',x+2.396*Math.sin(r),z+2.396*Math.cos(r),3.13,6.26,.6,r,pale)
}
function street(g,x,z,a){
  const c=Math.cos(a),s=Math.sin(a)
  pillar(g,x,z,.088,.14,3.89,iron,10)
  pillar(g,x,z,.16,.11,.45,iron,10)
  rect(g,x+c*.46,z-s*.46,1.22,.24,4,.095,iron,a)
  rect(g,x+c*.81,z-s*.81,.54,.201,3.951,.055,white,a)
}
export function found(g){
  for(let i=0;i<4;i++)for(let s of [-1,1]){
    rect(g,886+s*6,693+i*6,.16,.16,.18,.59,iron)
    rect(g,886+s*6,693+i*6,.18,.18,.77,.1,white)
  }
  sign(g,'明德行知',886,719.48,7.309,3.25,.355,Math.PI,0x952f27)
  sign(g,'立德树人',889,545.79,1.52,6.3,1.12,0,0xab3431)
  for(let i=0;i<4;i++)for(const s of [-1,1])pillar(g,889+(i-1.5)*1.575+s*.31,545.79,.027,.49,.75,iron,6)
  // Creek railing following the eastern bank.
  const line=smooth([[872.2,631.9],[874.63,620],[876.1,611],[879.4,598],[881.1,588]])
  put(g,strip(line.map(([x,z])=>[x+1.13,z]),2.27,()=>.295),0xd5ccba)
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],[a,b]=line[i]
    beam(g,[x,1.072,z],[a,1.072,b],.071,iron)
    for(let j=0;j<8;j++)rect(g,x+(a-x)*j/8,z+(b-z)*j/8,.029,.029,.185,.894,iron)
  }
  for(let i=0;i<7;i++)for(const s of [-1,1])rect(g,906+.64*i,540-.41*i+s*.44,.49,.5,.12,.12,pale,-.45)
  // A1 approach and the road junction on IMG_6817.
  for(let i=0;i<12;i++){
    const t=i-5.5
    rect(g,948+.55*t,532+.436*t,.265,2.65,.201,.022,pale,-.67)
    rect(g,901+.65*t,587,.34,2.54,.215,.022,pale)
  }
  for(let i=0;i<8;i++){
    const x=916+i*3.43,z=568-(x-917)*1.21
    rect(g,x,z,.31,.31,.184,.058,iron)
    for(let k=0;k<5;k++)pillar(g,x,z,.136-.021*k,.235+k*.092,.094,k%2?pale:0xb3412c,8)
  }
  for(let i=0;i<5;i++){
    const x=911+6.83*i,z=584-(x-911)*1.197
    street(g,x,z,2.445)
    rect(g,x+1.14,z+1.37,8.55,1.09,.05,.54,0x5b764e,.875)
    for(let j=0;j<3;j++){
      const a=j*2*Math.PI/3
      beam(g,[x+1.01+.89*Math.cos(a),.1,z+1.16+.89*Math.sin(a)],[x+1.01,1.83,z+1.16],.074,0x795837)
    }
  }
  for(const [x,z,r] of [[960,526,.2],[982,541,1],[997,535,-.3],[1007,517,1],[907,640,-1],[904,661,1.3],[840,666,1],[854,654,.65],[871,650,1],[877,569,.06],[798,499,1]])street(g,x,z,r)
  const x=906,z=587
  rect(g,x,z,1.07,.3,.138,.17,iron)
  rect(g,x,z,.93,.17,.302,1.95,0x304764)
  rect(g,x,z+.092,.87,.032,.33,1.87,pale)
  for(let [t,y] of [['南粤学院',2.03],['1号门',1.688],['明德楼',1.36],['行知楼',1.145],['体育场',.76]])sign(g,t,x,z+.113,y,.632,.124,0,iron)
}

