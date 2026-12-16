import {found,covered,adminDetails} from './field-path.js'
import {apartment,dining,court} from './field-life.js'
import {activity} from './field-act.js'
import {publicSpace} from './public-space.js'
import * as T from 'three'

import {blocks,waters,streets,paths,bridges} from './plan.js'
import {smooth,strip} from './geo.js'
import {rect,group,solid,put,ellipse,batch,center} from './parts.js'
import {architecture} from './architecture.js'
import {entrance,bridge} from './entrance.js'
import {landscape} from './landscape.js'
export function make(){
 const root=new T.Group();root.name='南粤学院 · 一期 · 0.3'
 const site=group(root,'场地'),land=group(root,'地形'),water=group(root,'水系'),roads=group(root,'道路及广场')
 const buildings=group(root,'一期建筑'),extra=group(root,'参考层 · C区及体育场'),trees=group(root,'示意植被')
 // Ground, banks and the six water bodies
 const edge=[[262,150],[292,95],[553,67],[771,68],[900,162],[1123,291],[1165,440],[1166,751],[1120,778],[1033,782],[556,777],[334,713],[257,625]]
 solid(site,smooth(edge,true).slice(0,-1),-12,11.99,0xb4c693,.01)
 for(const [i,outline] of waters.entries()){
  const p=smooth(outline,true).slice(0,-1)
  solid(water,p,.025,.055,0x6da5ad).name=['教学区水面','A区水面','南溪','北侧水面','大观音山水库','山塘'][i]
  if(i!==2){
   put(water,strip([...p,p[0]],i===0?2.2:.81,()=>.108),0xd3ccb8)
   put(water,strip([...p,p[0]],.38,()=>.129),0xf5efe1)
  }
 }
 const lines=[]
 function road(p,w,y,c,curve=true,layer=roads){
  const pts=curve?smooth(p):p
  put(layer,strip(pts,w,()=>y),c)
  lines.push([pts,w])
 }
 for(const p of streets){
  const pts=smooth(p)
  put(roads,strip(pts,7.28,()=>.141),0xe6e2d6)
  road(pts,5.6,.18,0x818b8b,false)
  let start=1.4
  for(let i=1;i<pts.length;i++){
   const [x,z]=pts[i-1],dx=pts[i][0]-x,dz=pts[i][1]-z,len=Math.hypot(dx,dz)
   for(;start<len;start+=4.6){
    const a=x+start*dx/len,b=z+start*dz/len
    if(a>875&&a<897&&b>582)continue
    rect(roads,a,b,1.73,.095,.184,.009,0xe4ce86,-Math.atan2(dz,dx))
   }
   start-=len
  }
 }
 for(const p of paths)road(p,2.45,.21,0xfaf8ed)
 for(const p of [[[291,641],[382,709],[545,742],[740,747],[1075,747],[1147,747]],[[1068,762],[1080,574],[1095,365],[1100,319]],[[1082,525],[1114,484],[1132,475]]]){
  road(p,15,.12,0xf6f3e8);road(p,12,.145,0x7f898d);road(p,.45,.17,0xf4f1dc)
 }
 for(const [i,[a,b]] of bridges.entries())if(i!==2)bridge(i===5?extra:roads,a,b,i===2)
 for(const [x,z,w,d,rows] of [[935,701,56,30,3],[770,704,38,19,2],[742,734,16,16,0],[1068,626,15,10,0]]){
  rect(roads,x,z,w,d,.055,.161,0xebe5d7)
  if(!rows)continue
  rect(roads,x,z,w-2,d-2,.22,.035,0x747d82)
  for(let i=0;i<rows;i++){
   const bz=z+(i-(rows-1)*.5)*7.44
   for(let j=0;j<w-8;j+=1.83)rect(roads,x-w/2+4+j,bz,.063,4.8,.26,.024,0xf9f7ef)
   rect(roads,x,bz,w-7,.08,.26,.024,0xf9f7ef)
   if(rows===3){
    for(let j=-21;j<=21;j+=6)rect(roads,x+j,bz,.19,.22,.26,2.01,0x656f70)
    rect(roads,x,bz,w-9,4.73,2.26,.115,0xf3eee4)
    for(let j=-22;j<=22;j+=2)rect(roads,x+j,bz,.053,4.7,2.38,.026,0xc1c4c1)
   }
  }
 }
 const gallery=group(root,'自度桥')
 covered(gallery);batch(gallery)
 court(roads);found(roads)
 publicSpace(roads)
 entrance(buildings,roads)
 solid(roads,ellipse(889,544,8,7),.13,.2,0xf9f6ea)
 solid(roads,ellipse(889,544,4.8,4.4),.35,.13,0xc2d0bd)
 const labels=[]
 for(const b of blocks){
  const g=group(b.extra?extra:buildings,b.id+' '+b.name)
  const [x,z]=center(b.points),h=({A1:apartment,A5:apartment,AX:dining,ACT:activity}[b.id]??architecture)(g,b)
  if(b.id==='ADM')adminDetails(g)
  g.userData={id:b.id,estimatedFloors:b.floors,source:'diagram + visual approximation'}
  batch(g)
  g.position.set(x,0,z)
  g.children.forEach(o=>o.geometry.translate(-x,0,-z))
  labels.push({...b,x,z,h:h+3})
 }
 const oval=(w,d)=>Array.from({length:64},(_,i)=>{const t=i*Math.PI/32;return [946+w*Math.cos(t)-Math.sin(t)*2,425+w*Math.sin(t)+(i<32?d:-d)]})
 solid(extra,oval(27,19),.04,.18,0xcebaae)
 solid(extra,oval(21,19),.23,.12,0xb0c2a8)
 for(let k=22;k<=26;k+=1.5){const p=oval(k,19);put(extra,strip([...p,p[0]],.25,()=>.33),0xf7f2e8)}
 for(let i=0;i<5;i++)for(let j=0;j<3;j++)if(i<3||j<2){
  rect(extra,985+10*i,390+j*20,9,18,.12,.14,0xcbb9ac)
  rect(extra,985+10*i,390+j*20,8,.35,.27,.05,0xfffdf7)
 }
 landscape(land,trees,roads,lines)
 batch(land);batch(roads);batch(extra)
 root.position.set(-875,0,-570)
 return {root,extra,trees,labels,land}
}
