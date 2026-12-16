import {southBase,southFront} from './field-south.js'
import * as T from 'three'
import {rect,solid,pillar,center,beam,put} from './parts.js'
import {inside} from './geo.js'
const chalk=0xf7f3e8,stone=0xd7d5cb,roof=0xb3b5b0,red=0xb6543d,tile=0xcd6849,
  warm=0x975444,glass=0x455d6c,light=0x62808c,metal=0x363f48,pv=0x394c62
function rounded(poly,r){
  if(!r)return poly
  return poly.flatMap(([x,z],i)=>{
    const toward=([a,b])=>{
      const s=Math.min(.37,r/Math.hypot(a-x,b-z))
      return [(a-x)*s,(b-z)*s]
    }
    const [ax,az]=toward(poly.at(i-1)),[bx,bz]=toward(poly[(i+1)%poly.length])
    return Array.from({length:7},(_,j)=>{
      const t=j/6,u=(1-t)**2
      return [x+ax*u+bx*t*t,z+az*u+bz*t*t]
    })
  })
}
function faces(g,p){
  const sign=Math.sign(p.reduce((v,[x,z],i)=>v+x*p.at(i-1)[1]-z*p.at(i-1)[0],0))
  return p.map(([x,z],i)=>{
    const [x1,z1]=p[(i+1)%p.length],l=Math.hypot(x1-x,z1-z)
    const u=(x1-x)/l,v=(z1-z)/l,theta=-Math.atan2(v,u)
    const at=(t,d)=>[x+u*t-sign*v*d,z+v*t+sign*u*d]
    function panel(t,d,w,b,y,h,c,turn=0){return rect(g,...at(t,d),w,b,y,h,c,theta+turn)}
    return {g,l,at,panel,theta}
  })
}
// Keep clipped solar rows inside concave footprints. u and v lie along and across the main wing.
function rooftop(g,p,h,b){
  const {theta}=faces(g,p).sort((a,b)=>b.l-a.l)[0]
  const [x,z]=center(b.points),c=Math.cos(theta),s=Math.sin(theta)
  const at=(u,v)=>[x+u*c+v*s,z+v*c-u*s]
  const fits=(u,v,w,d)=>[-1,0,1].every(i=>[-1,0,1].every(j=>inside(at(u+i*w,v+j*d),p)))
  const extent=Math.max(...p.map(([a,q])=>Math.hypot(a-x,q-z)))
  const dorm=/^[ABJ]\d/.test(b.id)
  let cabin=false
  for(let v=-Math.ceil(extent/3)*3;v<=extent;v+=3){
    for(let u=-Math.ceil(extent/4)*4;u<=extent;u+=4){
      if(!fits(u,v,2.05,1.46))continue
      const pos=at(u,v)
      if(!cabin){
        rect(g,...pos,3.4,2.35,h,1.45,stone,theta)
        rect(g,...pos,3.72,2.6,h+1.45,.16,chalk,theta)
        rect(g,...at(u,v+1.18),1.6,.08,h+.62,.52,metal,theta)
        cabin=true;continue
      }
      if(dorm){
        if((u/4)%3===0){
          rect(g,...pos,2,1.25,h,.48,stone,theta)
          for(const k of [-.45,.45])pillar(g,...at(u+k,v),.34,h+.48,.06,metal,10)
        }
        continue
      }
      if(b.id==='ACT'&&Math.hypot(pos[0]-918,pos[1]-656)<10)continue
      if(b.id==='LIB'&&Math.hypot(pos[0]-895,pos[1]-491)<9)continue
      rect(g,...pos,3.94,2.35,h,.18,pv,theta)
      rect(g,...pos,3.93,.035,h+.18,.025,0x91a1ad,theta)
      rect(g,...pos,.04,2.35,h+.18,.028,0x91a1ad,theta)
    }
  }
}
function residential(f,count,step,col,front){
  const {l,panel}=f
  if(l<3.5)return
  const n=Math.max(1,Math.round((l-1)/2.75)),w=(l-.92)/n
  for(let j=0;j<n;j++){
    const t=.46+(j+.5)*w
    if(front&&j===Math.floor(n/2)){
      panel(t,.04,w*.76,.22,.28,step*count-.32,stone)
      panel(t,.17,w*.46,.08,.32,step*count-.38,glass)
      for(let k=1;k<count;k++)panel(t,.22,w*.52,.12,k*step,.28,chalk)
      panel(t,1.07,w+1,2.2,step-.18,.18,chalk)
      continue
    }
    for(let k=0;k<count;k++){
      const y=k*step+.28,balcony=front&&k>0
      panel(t,.029,w*.76,.1,y+.18,step-.59,(j+k)%4?glass:light)
      panel(t+.1,.111,.072,.093,y+.18,step-.58,stone)
      if(balcony){
        panel(t,.43,w+.01,.91,y-.07,.15,chalk)
        panel(t-w*.46,.37,.17,.86,y,step-.12,col)
        panel(t,.83,w,.12,y+.07,.47,k%2?tile:col)
        panel(t,.83,w,.09,y+.63,.065,metal)
      }else panel(t,.1,w*.81,.27,y+.12,.084,chalk)
    }
  }
}
function glazed(f,b,step,col){
  const {l,panel,at}=f
  const hall=b.id==='ACT',south=b.id==='S',cafe=b.id.endsWith('X')
  const n=Math.max(1,Math.round(l/(south?2.05:hall?2.4:1.48))),pitch=l/n
  for(let k=0;k<b.floors;k++){
    const y=.26+step*k,open=!b.upper&&(k===0||south&&k===1)
    // Keep short returns solid, and let the glass turn around the reading room.
    if(!open&&l<5&&b.id!=='LIB')continue
    if(!open&&b.id==='LIB'&&l>5&&at(l/2,0)[1]<488){
      for(let j=1;j<n;j+=3)panel(j*pitch,.06,.52,.17,y+.1,step-.24,glass)
      continue
    }
    panel(l/2,.04,l+.025,.1,y+.05,step-.15,open?light:glass)
    if(l<1.65)continue
    panel(l/2,.11,l,.06,y+step*.74,.052,metal)
    panel(l/2,.12,l,.07,y+.16,.055,metal)
    panel(l/2,.097,l,.04,y+step*.77,step*.16,open?0x759199:0x536e7d)
    for(let j=0;j<n;j++){
      const t=pitch*(j+.5)
      if((j+2*k)%4===0)panel(t,.097,pitch*.78,.022,y+.21,step*.74-.24,open?0x506e78:0x546d7c)
      if(open){
        if(j%2===0)pillar(f.g,...at(t,.43),.19,y,step,chalk,8)
        panel(t,.13,.07,.14,y,step-.05,metal)
      }else{
        const fin=hall?.88:cafe?.29:south?.28:.22
        if(!south||j%6!==4)panel(t,.29,fin,south?1.06:.59,y,step-.05,cafe?stone:col,south?.5:0)
        if(!hall)panel(t+pitch*.43,.122,.06,.08,y,step-.1,0xa3adb1)
      }
    }
    if(open&&l>4)panel(l/2,.26,l+.25,.87,y+step-.16,.18,chalk)
    if(south&&b.upper&&l>4&&at(l/2,1)[1]<at(l/2,0)[1]){
      panel(l/2,.49,l-.08,.24,y+step-.34,.11,0xffe3a6)
      panel(l/2,.39,l-.08,.11,y+.27,.068,0xffcc78)
    }
    if(b.upper&&l>4)for(const t of [.23,l-.23])panel(t,.34,.42,.91,y,step,chalk)
  }
}
function signature(g,b,h,step){
  if(b.id==='LIB'){
    pillar(g,887,502.5,3.05,0,h+.95,stone,36)
    pillar(g,887,502.5,3.19,h+.32,.7,chalk,36)
    rect(g,884,501.3,.55,6.35,0,h+1.45,chalk,.25)
    for(let i=0;i<15;i++)rect(g,877.7,505-i*.41,6.85,.44,.1,.33+(step-.15)*i/14,chalk)
    for(const x of [874.4,877.7,881])beam(g,[x,1,505],[x,step+1,499],.085,metal)
    const skylight=rounded([[887,486],[903,490],[902,496],[886,492]],3)
    solid(g,skylight,h,.65,chalk,.08)
    solid(g,skylight,h+.65,.09,light)
    for(let i=0;i<8;i++)rect(g,888.4+i*1.83,489.45+i*.46,.13,5.9,h+.74,.12,chalk,-.245)
  }
  if(b.id==='S'){
    for(const [x,z] of [[858.5,575],[800,509]]){
      rect(g,x,z,4.9,4.6,.24,h+1.44,red)
      rect(g,x,z,5.24,4.98,h+1.68,.19,chalk)
      for(let k=0;k<b.floors;k++)rect(g,x+.98,z+2.3,1.04,.1,1+step*k,1.19,glass)
    }
    // Cross-court links between upper teaching wings.
    for(const k of [2,4]){
      rect(g,831,553.2,3.6,13,k*step,.29,chalk)
      for(const x of [829.32,832.68]){
        rect(g,x,553.2,.1,13,k*step+.29,.63,light)
        rect(g,x,553.2,.13,13,k*step+.92,.06,metal)
      }
    }
  }
  if(b.id==='ACT'){
    pillar(g,918.5,656,8.27,.2,h+.19,tile,36)
    pillar(g,918.5,656,8.42,h+.37,.28,chalk,36)
    pillar(g,918.5,656,7.82,h+.65,.1,roof,36)
    rect(g,920.6,663.86,9.6,1,.27,step*2,glass)
    for(const x of [915.8,925.4])rect(g,x,664.05,.71,1.84,.25,step*2.19,tile)
    rect(g,920.6,664.05,10.23,1.84,step*2.16,.7,tile)
    for(let i=0;i<5;i++)rect(g,917+i*1.8,664,.18,1.34,step,step*1.12,tile)
    rect(g,921,664.25,10,2.45,step,.32,red)
  }
  if(b.id==='ADM'){
    rect(g,856,629,1.6,12,step+.05,.37,chalk)
    for(let i=0;i<4;i++)pillar(g,856.6,624+i*3.4,.2,.2,step,stone)
  }
}
// The lake façade has four projecting wings above a continuous lower level.
// Tie each wing to the survey polyline, so moving one corner moves the volume too.
function teachingSouth(g,b){
  const p=b.points,step=2.75,base=.26+step*2,high=b.floors-2
  const mix=(i,j,t)=>p[i].map((x,d)=>x+(p[j][d]-x)*t)
  const wings=[
    [[p[0],p[1],p[2],p[3],p[22],p[23],p[24]],high],
    [[mix(3,4,.1),mix(3,4,.92),p[20],p[21],mix(22,21,.11)],high-1],
    [[mix(4,5,.08),p[5],mix(5,6,.09),mix(19,18,.15),mix(20,19,.19)],high],
    [[mix(5,6,.26),p[6],p[7],p[8],p[9],p[17],p[18],mix(19,18,.68)],high-1],
    [[p[10],p[11],p[12],p[13],p[14],p[15]],high]
  ]
  southBase(g,b,shell)
  for(const [points,floors] of wings){
    const first=g.children.length
    shell(g,{...b,floors,points,upper:true})
    for(let i=first;i<g.children.length;i++)g.children[i].position.y+=base+.27
  }
  const h=base+.53+step*high
  signature(g,b,h,step)
  return h
}
export function architecture(g,b){
  return b.id==='S'?teachingSouth(g,b):shell(g,b)
}
function shell(g,b){
  const dorm=/^[ABJ]\d/.test(b.id),lib=b.id==='LIB',s=b.id==='S'
  const step=dorm?2.16:b.zone==='T'?2.75:2.57,h=step*b.floors+.26
  const p=rounded(b.points,lib?6:b.id==='LAB'||b.id==='N'?2.25:b.id==='ADM'?1.65:0)
  if(b.extra){
    solid(g,p,.04,h,0xb6bfbc)
    solid(g,p,h,.38,0xd9ddd7,.13);return h
  }
  const col=b.zone==='J'?0xccb6a2:b.zone==='B'?warm:b.id==='ACT'?tile:red
  solid(g,p,.09,h-.09,dorm?col:b.id.endsWith('X')?0xd6b08c:col)
  solid(g,p,.12,.21,stone,.12)
  const fs=faces(g,p)
  for(const [i,f] of fs.entries()){
    if(s&&b.podium&&i in b.podium){
      southFront(f,b.podium[i])
      continue
    }
    if(dorm){
      if(f.l<9)f.panel(f.l/2,.01,f.l,.08,.23,h-.22,0xb3aca3)
      else residential(f,b.floors,step,tile,f.l>15.5)
    }
    else glazed(f,b,step,col)
    // Parapet, ribbed fascia and floor slabs follow the actual perimeter.
    f.panel(f.l/2,0,f.l+.14,.26,h+.08,.56,stone)
    f.panel(f.l/2,0,f.l+.16,.3,h+.64,.072,chalk)
    if(!dorm&&f.l>6)f.panel(f.l/2,.21,f.l,.42,h-.2,.35,chalk)
  }
  for(let k=1;k<=b.floors;k++){
    const top=k===b.floors
    const deep=top||s&&k===2
    if(!top&&dorm&&k!==1)continue
    const y=.26+step*k
    if(!dorm&&!b.podium&&k>1)for(const f of fs)f.panel(f.l/2,.35,f.l+.04,.14,y-.337,.08,0xffe3a6)
    solid(g,p,y-.115,top?.24:.135,chalk,deep?.36:dorm?.1:.21)
  }
  solid(g,p,h+.48,.026,roof)
  if(!b.podium)rooftop(g,p,h+.51,b)
  if(!s)signature(g,b,h,step)
  return h
}
