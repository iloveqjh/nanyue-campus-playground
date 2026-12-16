import {sign} from './lettering.js'
import {rect,solid,pillar} from './parts.js'

// IMG_6817, 03:18–04:48 and 06:08–08:12. The two storey wings enclose
// an open court. Distances and the hidden sides are approximate.
const brick=0xb9573f, terracotta=0xc95d43, reveal=0x874335, pale=0xeeeade
const granite=0xc8c5bb, concrete=0xb7b8b5, dark=0x344247, glass=0x445761
const strip=0xffe3a6, warm=0xffcc78, windowLight=0xffedc9
const deck=.43, soffit=3.57, eaves=8.08

function uplight(g,x,z){
  pillar(g,x,z,.134,deck,.023,dark,12)
  pillar(g,x,z,.099,deck+.023,.022,warm,12)
}
function solar(g,cx,cz,w,d,base,r=0){
  const c=Math.cos(r),s=Math.sin(r)
  const piece=(x,z,width,depth,y,h,color)=>rect(g,cx+c*x+s*z,cz-s*x+c*z,width,depth,y,h,color,r)
  const nx=Math.floor(w/2.07),nz=Math.floor(d/1.8)
  for(let j=0;j<nz;j++){
    const z=(j-(nz-1)*.5)*1.8
    piece(0,z,w,1.57,base,.14,0x566271)
    piece(0,z,w-.08,1.48,base+.14,.025,0x374858)
    for(let i=1;i<nx;i++)piece((i/nx-.5)*w,z,.032,1.5,base+.166,.025,0xa7afb5)
  }
}
function arc(radius){
  return Array.from({length:29},(_,i)=>{
    const t=i*Math.PI/56
    return [919.5-radius*Math.cos(t),654.5+radius*Math.sin(t)]
  })
}
function arcBand(g,r,width,y,h,c){
  solid(g,[...arc(r),...arc(r-width).reverse()],y,h,c)
}

function court(g){
  // The white markings and suspended net are visible at 04:08–04:28.
  const x=920.45,z=652.04
  rect(g,x,z,10.58,5.68,deck,.016,0x427367)
  for(const s of [-1,1]){
    for(const offset of [1.67,1.91])rect(g,x,z+s*offset,8.14,.035,deck+.017,.009,pale)
    for(const offset of [1.19,3.6,4.06])rect(g,x+s*offset,z,.036,3.85,deck+.017,.01,pale)
    rect(g,x+s*2.64,z,2.82,.038,deck+.018,.01,pale)
    rect(g,x,z+s*2.02,.36,.23,deck+.017,.079,dark)
    pillar(g,x,z+s*2.02,.032,deck+.085,.92,0x40536b,8)
  }
  for(let j=0;j<=8;j++)rect(g,x,z,.013,4.04,deck+.44+j*.066,.013,dark)
  for(let i=-17;i<=17;i++)rect(g,x,z+i*.115,.012,.011,deck+.44,.53,dark)
  rect(g,x,z,.033,4.06,deck+.965,.043,pale)
  // Grid soffit seen from the two entrances.
  for(let i=0;i<7;i++){
    rect(g,913+i*2.13,650,.144,10.9,soffit-.26,.26,granite)
    rect(g,919,645+i*1.74,14.6,.14,soffit-.248,.25,granite)
  }
  // Two stair flights flank the playing surface. They rise into the upper volume.
  for(let i=0;i<24;i++){
    const rise=(i+1)*(soffit-deck)/24
    rect(g,913.74,651.4-.264*i,1.95,.27,deck,rise,granite)
    rect(g,923.6-.264*i,658.37,.27,2.04,deck,rise,granite)
  }
  const slope=Math.atan((soffit-deck)/(24*.264))
  for(const s of [-1,1]){
    rect(g,913.74+s,648.37,.14,7.05,2.47,.25,pale).rotation.x=slope
    rect(g,920.56,658.37+s,7.05,.14,2.47,.25,pale).rotation.z=-slope
    for(let i=0;i<5;i++){
      rect(g,913.74+s,651.39-i*1.52,.07,.07,deck+.12+i*.75,.68,dark)
      rect(g,923.6-i*1.52,658.37+s,.07,.07,deck+.12+i*.75,.68,dark)
    }
  }
}

function rotunda(g){
  // A shaped skirt leaves the ground floor open below the curved brick wall.
  for(const [i,offset] of [1.28,.91,.54].entries()){
    const r=9.5+offset
    solid(g,[[919.5-r,644],...arc(r),[928.5,654.5+r],[928.5,644]],
      0,.21+i*.11,i===2?0xdcd8ce:granite)
  }
  arcBand(g,9.5,2.5,soffit,eaves-soffit,terracotta)
  arcBand(g,9.52,.25,eaves,.105,brick)
  arcBand(g,9.22,.095,soffit-.045,.054,strip)
  for(let j=0;j<5;j++){
    const r=-Math.PI/2+j*Math.PI/8
    const at=(d)=>[919.5+d*Math.sin(r),654.5+d*Math.cos(r)]
    rect(g,...at(8.65),.59,1.43,deck,soffit-deck,brick,r)
    rect(g,...at(8.65),.66,1.49,deck,.09,pale,r)
    uplight(g,...at(9.59))
  }
  // Recessed flat roof, central skylight and open beam screens on the edges.
  const roof=[[910,644],...arc(9.5),[928.25,664],[928.25,644]]
  solid(g,roof,soffit,.24,pale)
  solid(g,[[912.42,644.06],...arc(7.08),[928.26,661.58],[928.26,644.06]],
    soffit+.24,eaves-soffit-.57,brick)
  solid(g,[[912.7,644.28],...arc(6.8),[928.08,661.3],[928.08,644.28]],eaves-.33,.04,granite)
  pillar(g,919.2,653.8,2.51,eaves-.29,1.16,brick,32)
  rect(g,919.2,653.8,5.47,5.17,eaves+.84,.21,dark).rotation.x=.065
  rect(g,910.21,649.26,.42,10.66,soffit,eaves-soffit,terracotta)
  rect(g,912.4,647.8,.34,7.65,deck,soffit-deck,concrete)
  for(const z of [645.1,648.71,652.17]){
    pillar(g,910.74,z,.285,deck,soffit-deck,pale,20)
    uplight(g,910.3,z)
  }
  for(let j=0;j<10;j++)rect(g,911.38,644.56+j*1.03,2.25,.21,eaves-.71,.31,pale)
  // Two-box opening on the side facing the forecourt.
  rect(g,923.92,663.7,8.96,.56,soffit,.48,brick)
  rect(g,923.92,663.7,8.96,.56,eaves-.47,.47,terracotta)
  for(const x of [919.7,923.71,927.94]){
    rect(g,x,663.42,.38,1.05,soffit+.45,eaves-soffit-.88,terracotta)
    rect(g,x,662.96,.53,1.32,deck,soffit-deck,brick)
    uplight(g,x,663.85)
  }
  for(let j=0;j<9;j++)rect(g,919.93+j*.94,662.58,.13,2.39,eaves-.42,.23,brick)
  for(const z of [656.4,660])rect(g,920.7,z,8.98,.14,soffit-.15,.15,pale)
  court(g)
}

function northWing(g){
  rect(g,918.21,634.55,13.65,19.14,.11,.32,granite)
  rect(g,918.76,634.6,12.51,18.88,deck,6.21,brick)
  rect(g,910.87,634.5,1.24,19.37,.14,.07,granite)
  rect(g,911.12,634.5,1.13,19.37,.21,.11,granite)
  for(let j=0;j<5;j++){
    const z=627.13+j*3.7
    for(const x of [912.47,925.06]){
      rect(g,x,z,.13,3.37,deck,2.44,glass)
      rect(g,x,z,.19,3.05,3.55,2.62,dark)
      rect(g,x,z,.21,.07,deck,2.45,dark)
    }
    rect(g,911.37,z-1.77,.84,.49,deck,6.14,brick)
    rect(g,911.37,z-1.77,.91,.57,deck,.13,pale)
    rect(g,911.85,z,1.44,3.52,2.84,.24,concrete)
    rect(g,911.36,z,.92,3.66,3.08,.39,terracotta)
    rect(g,911.36,z,.95,3.66,6.14,.43,brick)
  }
  rect(g,917.9,625.13,12.5,.16,.7,2.19,glass)
  rect(g,917.9,625.04,12.6,.16,2.89,.25,pale)
  for(let i=0;i<5;i++)rect(g,912.16+i*2.89,624.99,.12,.16,deck,2.48,dark)
  rect(g,918.05,634.59,14.41,19.44,6.59,.22,pale)
  rect(g,918.12,634.58,13.87,19.03,6.81,.16,concrete)
  solar(g,918.04,634.55,11.55,15.04,6.97)
}

function hall(g){
  // Long front seen on both the outbound and return parts of the walk.
  rect(g,941.83,653.1,27.72,18.24,.12,.31,granite)
  rect(g,942.1,652.11,27.65,16.31,deck,7.34,brick)
  rect(g,941.74,661.07,27.56,2.54,soffit,.16,concrete)
  rect(g,941.74,662.25,27.54,.083,soffit-.036,.05,strip)
  for(let j=0;j<14;j++){
    const x=929+j*1.92
    rect(g,x,660.31,1.91,.14,.57,2.59,j===6?0x586672:dark)
    rect(g,x,660.4,.062,.08,.57,2.59,glass)
    rect(g,x,660.39,1.9,.11,2.63,.09,glass)
    rect(g,x,660.41,1.86,.19,3.39,4.13,dark)
    rect(g,x,661.65,1.52,.88,soffit+.16,4.33,terracotta)
    rect(g,x,661.18,1.36,1.25,soffit+.16,4.13,reveal)
    rect(g,x,661.53,.41,.67,deck,soffit-deck,brick)
    rect(g,x,661.53,.48,.73,deck,.078,pale)
    uplight(g,x,662.03)
    rect(g,x,643.94,1.4,.23,1.31,1.12,glass)
  }
  rect(g,928.26,662.05,1.26,1.16,deck,9.62,brick)
  rect(g,928.13,662.73,.63,.39,deck,7.71,granite)
  rect(g,941.83,653.09,27.67,18.23,7.77,.29,concrete)
  // Taller grey equipment enclosure behind red blades, as in the overhead photos.
  rect(g,941.94,652.16,25.82,14.48,eaves-.02,1.83,granite)
  for(let j=0;j<15;j++)rect(g,929.32+j*1.8,659.49,.16,.45,8.05,1.85,concrete)
  rect(g,941.94,652.16,25.98,14.64,9.89,.15,pale)
  solar(g,941.82,652.04,22.47,11.3,10.04)
  rect(g,949.07,646.11,4.58,1.45,10.04,.68,concrete)
}

function eastWing(g,p){
  // Glazed, subtly angled eastern return and its shorter white link.
  const polygon=p.slice(3,7)
  rect(g,956.68,653,4.25,10.11,.12,3.13,pale)
  rect(g,956.68,658.12,3.95,.19,.42,2.49,glass)
  solid(g,polygon,.2,7.81,brick)
  for(let j=0;j<polygon.length;j++){
    const [a,b]=polygon[j],[x,z]=polygon[(j+1)%polygon.length]
    const l=Math.hypot(x-a,z-b),r=-Math.atan2(z-b,x-a)
    const at=(t,d)=>[a+((x-a)*t+(z-b)*d)/l,b+((z-b)*t-(x-a)*d)/l]
    const n=Math.max(1,Math.round(l/1.74))
    for(let k=0;k<3;k++){
      const y=.46+2.49*k
      rect(g,...at(l*.5,.034),l,.11,y,2.21,glass,r)
      rect(g,...at(l*.5,.135),l,.36,y+2.21,.23,pale,r)
      for(let i=0;i<n;i++){
        const t=(i+.5)*l/n
        if(!k&&j===2&&i>=3&&i<=6)rect(g,...at(t,.108),l/n-.04,.05,y+.09,1.89,windowLight,r)
        rect(g,...at(t,.167),.081,.14,y,2.26,dark,r)
        if(k)rect(g,...at(t,.32),.19,.55,y,2.24,brick,r)
      }
    }
  }
  solid(g,polygon,8,.31,pale,.07)
  solar(g,967.66,654.77,17.95,8.32,8.39,-.25)
}

export function activity(g,b){
  rect(g,928.36,663.64,.85,1.01,.1,8.19,0x8a5c48)
  Array.from('学生活动中心').forEach((c,i)=>sign(g,c,928.36,664.15,7.45-i*.665,.61,.512,0,pale))
  northWing(g)
  rotunda(g)
  hall(g)
  eastWing(g,b.points)
  return 10.72
}
