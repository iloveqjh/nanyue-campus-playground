import * as T from 'three'
import {rect,put,pillar,beam,batch,group} from './parts.js'

const brick=0xc65c3a,trim=0xfaf6ed,base=0xd7d2c7,steel=0x525b59,asphalt=0x757e81
export function entrance(buildings,roads){
  const g=group(buildings,'一号门 · 砖拱与柱廊')
  const x=886,z=722,r=3.15,y=2.86,half=6.72
  // Every arch is cut through the mesh. Trim also runs along the intrados.
  function arch(path,depth,offset,color){
    const geo=new T.ExtrudeGeometry(path,{depth,steps:1,curveSegments:32,bevelEnabled:false})
    geo.translate(x,0,z+offset-depth/2);put(g,geo,color)
  }
  const body=new T.Shape()
  body.moveTo(-half,.26);body.lineTo(-r,.26)
  body.absarc(0,y,r,Math.PI,0,true)
  body.lineTo(r,.26);body.lineTo(half,.26);body.lineTo(half,6.68);body.lineTo(-half,6.68)
  body.closePath();arch(body,4.5,0,brick)
  function frame(a,b,d,p,c){
    const q=new T.Shape()
    q.moveTo(-b,.28);q.lineTo(-a,.28)
    q.absarc(0,y,a,Math.PI,0,true);q.lineTo(a,.28);q.lineTo(b,.28)
    q.absarc(0,y,b,0,Math.PI,false);q.closePath();arch(q,d,p,c)
  }
  frame(3,3.21,.37,0,base)
  for(const side of [-1,1]){
    for(let j=0;j<29;j++){
      const y0=.63+j*.197
      const opening=y0<y?3.43:Math.sqrt(Math.max(0,3.43**2-(y0-y)**2))
      const w=half-opening
      for(const s of [-1,1])rect(g,x+s*(half-w/2),z+side*2.251,w,.009,y0,.009,0xcc7354)
    }
    frame(3.03,3.47,.18,side*2.26,trim)
    frame(3.06,3.17,.07,side*2.36,base)
    frame(3.33,3.43,.08,side*2.365,trim)
    for(const s of [-1,1]){
      const a=x+s*4.68,b=z+side*2.33
      for(const [rad,bottom,height] of [[.47,.48,.2],[.4,.68,.1],[.31,.78,5.28],[.36,6.06,.13],[.4,6.19,.2],[.47,6.39,.14]]){
        pillar(g,a,b,rad,bottom,height,trim,24)
      }
      for(let k=0;k<16;k++){
        const t=k*Math.PI/8
        pillar(g,a+.31*Math.sin(t),b+.31*Math.cos(t),.026,.78,5.27,base,6)
      }
      rect(g,a,b,1.02,.94,.27,.27,trim)
      rect(g,x+s*3.25,z+side*2.28,.58,.35,.29,.37,base)
    }
    for(const a of [-5.1,-3.35,0,3.35,5.1]){
      const w=a===0?3.87:.89
      rect(g,x+a,z+side*2.43,w,.09,7.12,.44,0xb7b3a9)
      rect(g,x+a,z+side*2.47,w-.1,.08,7.13,.36,trim)
    }
  }
  for(const [w,d,b,h,c] of [[13.97,5.54,6.5,.15,base],[13.85,5.33,6.65,.12,trim],[13.69,4.81,6.77,.9,trim],
    [13.86,5,7.67,.11,base],[14,5.24,7.78,.15,trim],[14.14,5.33,7.93,.08,base],[14.22,5.48,8.01,.17,trim],
    [8.62,4.28,8.18,.23,base],[8.85,4.4,8.41,.085,trim],[8.49,4.18,8.495,.035,0xa4a19c]]){
    rect(g,x,z,w,d,b,h,c)
  }
  for(const s of [-1,1])rect(g,x+s*5,z,3.68,4.93,.24,.38,trim)
  batch(g)
  // Split entrance avenue, island and planted pedestrian median.
  rect(roads,x,710,29,64,.11,.12,asphalt)
  rect(roads,x,712,16.7,60,.23,.045,base)
  rect(roads,x,734,13.2,13,.28,.095,0x8f9f62)
  rect(roads,x,698,13.2,30,.28,.095,0x94ae74)
  // The lawn facing the gate is unbroken in the walking footage.
  rect(roads,x,631,20,89,.04,.195,asphalt)
  rect(roads,x,631,11,89,.24,.1,0x9bb476)
  rect(roads,x,631,2.6,89,.34,.04,trim)
  for(const s of [-1,1]){
    rect(roads,x+s*15,710,1.3,64,.115,.145,base)
    rect(roads,x+s*10.55,631,1.3,89,.1,.18,trim)
    for(let i=0;i<8;i++){
      rect(roads,x+s*(8.55+i*.73),685,.33,2.37,.24,.03,trim)
      rect(roads,x+s*(5.55+i*.62),673,.28,2.34,.25,.03,trim)
    }
    for(let i=0;i<14;i++)rect(roads,x+s*11.67,688+i*3.9,.072,1.38,.24,.02,base)
    for(let i=0;i<12;i++){
      const a=x+s*(16+i*5.4)
      rect(roads,a,736,.58,.58,0,1.62,brick)
      rect(roads,a,736,.68,.68,1.62,.11,trim)
      if(i===11)continue
      for(const y of [.17,1.16])rect(roads,a+s*2.7,736,5.4,.09,y,.09,steel)
      for(let j=1;j<15;j++)rect(roads,a+s*j*.36,736,.055,.055,.21,1.12,steel)
    }
  }
  for(const [a,b] of [[741,729],[1068,626]]){
    const side=a>1000
    for(const s of [-1,1])rect(roads,a+(side?0:s*6),b+(side?s*6:0),1.3,1.3,0,3.56,brick)
    rect(roads,a,b,side?3:15,side?15:3,3.56,.51,trim)
  }
}
export function bridge(g,a,b,truss){
  const [x,z]=a,dx=b[0]-x,dz=b[1]-z,l=Math.hypot(dx,dz),r=-Math.atan2(dz,dx)
  const point=(t,d,h)=>[x+dx*t-dz*d/l,h,z+dz*t+dx*d/l]
  const top=truss?.86:.48
  rect(g,x+dx*.5,z+dz*.5,l,4.1,top-.31,.31,truss?brick:base,r)
  rect(g,x+dx*.5,z+dz*.5,l,3.8,top,.045,trim,r)
  for(const s of [-1,1]){
    const d=s*1.93,n=Math.ceil(l/4.85)
    const line=(y,w,c)=>beam(g,point(0,d,y),point(1,d,y),w,c)
    line(top+.79,.083,steel);line(top+.39,.046,steel)
    for(let i=0;i<=n*2;i++)beam(g,point(i/(n*2),d,top),point(i/(n*2),d,top+.8),.067,steel)
    if(truss){
      line(top+2.43,.23,brick);line(top,.24,brick)
      for(let i=0;i<n;i++)beam(g,point(i/n,d,top+2.43*(i%2)),point((i+1)/n,d,top+2.43*(1-i%2)),.19,brick)
    }
  }
  for(const t of [0,1]){
    const [a,,b]=point(t,0,0)
    rect(g,a,b,1.22,4.35,0,top,base,r)
    for(let i=0;i<4;i++){
      const [u,,v]=point(t+(t?1:-1)*(.81+.38*i)/l,0,0)
      rect(g,u,v,.39,4,0,top*(4-i)/5+.05,base,r)
    }
  }
}
