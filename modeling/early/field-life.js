import * as T from 'three'
import {put,rect,solid,pillar} from './parts.js'
import {sign} from './lettering.js'
const brick=0x94513f,cream=0xe5d9bf,oak=0xb28c67,iron=0x353a40,glass=0x385065,lit=0xffedc9,
  white=0xeffaff,stone=0xe1dacf,shop=0xad292b
// x along the frontage from the viewer's left, d positive into the courtyard.
function facade(g,a,b){
  const [cx,cz]=[(a[0]+b[0])/2,(a[1]+b[1])/2],ang=-Math.atan2(b[1]-a[1],b[0]-a[0])
  const c=Math.cos(ang),s=Math.sin(ang)
  const at=(x,d)=>[cx+x*c+d*s,cz-x*s+d*c]
  const box=(x,d,w,depth,y,h,col)=>rect(g,...at(x,d),w,depth,y,h,col,ang)
  const text=(label,x,d,y,w,h,col)=>sign(g,label,...at(x,d),y,w,h,ang,col)
  return {at,box,text,l:Math.hypot(b[0]-a[0],b[1]-a[1]),ang}
}
function portal(g,f,x,w,one){
  const {box,text,at}=f
  for(let i=0;i<3;i++)box(x,1.97-i*.225,w+.66,.27,.11,.116*(i+1),i===0?0xaea79d:stone)
  box(x,.78,w+.71,1.47,.11,.36,stone)
  box(x,.06,w,.15,.45,1.88,0xe0d8be)
  box(x,.15,w,.036,1.94,.21,white)
  for(let j=-3;j<=3;j++)box(x+w*j/6,.19,.057,.12,.45,1.91,iron)
  box(x,.22,w,.14,2.02,.066,iron)
  box(x,.21,w,.15,.46,.05,iron)
  for(const s of [-1,1]){
    box(x+s*w*.5,.83,.45,1.75,.2,one?4.88:2.67,brick)
    box(x+s*w*.17,.27,.05,.065,1.01,.45,oak)
  }
  const title=one?'学生公寓A区1栋':'学生公寓A区5栋'
  if(one){
    for(let j=0;j<6;j++)box(x,.33,w,.18,2.15+j*.06,.035,iron)
    box(x,1.7,w,.18,2.41,.57,0x563e35)
    text(title,x,1.793,2.68,w*.84,.345,stone)
    box(x,1.77,w-.14,.11,2.39,.039,white)
    for(let k=-6;k<=6;k++)box(x+k*w/14,1.02,.106,1.66,4.76,.15,cream)
    for(let j=-14;j<=14;j++)box(x+w*j/29,.71,.04,.07,2.97,.49,iron)
    box(x,.71,w,.1,3.44,.05,iron)
  }else{
    box(x,.96,w+.73,1.89,2.36,.13,stone)
    for(let i=-3;i<=3;i++)box(x+i*w/7,.95,.062,1.43,2.308,.052,white)
    box(x,1.624,w+.14,.16,2.49,.49,iron);text(title,x,1.71,2.684,w*.82,.306,cream)
    for(let i=-1;i<=1;i++){
      box(x+i*w*.32,.14,w*.28,.1,3.12,1.38,lit)
      box(x+i*w*.32,.21,.052,.075,3.1,1.4,iron)
    }
  }
  for(let j of [-1,1])pillar(g,...at(x+j*(w/2+.55),1.5),.22,.17,.43,0x6c7856,10)
}
function convenience(g,f,x,w){
  const {box,text,at}=f
  box(x,.42,w,.34,2.18,.57,shop)
  text('京东便利店',x,.603,2.47,w*.69,.37,0xfffaf0)
  box(x,.23,w,.09,.45,1.72,0xa59081)
  for(let j=-3;j<=3;j++)box(x+w*j/6,.31,.068,.11,.45,1.69,shop)
  for(const y of [.48,1.38,1.98])box(x,.28,w,.13,y,.071,shop)
  for(const s of [-1,1]){
    const t=x+s*1.24
    pillar(g,...at(t,.97),.25,.87,.06,iron)
    pillar(g,...at(t,.97),.044,.46,.41,iron)
    for(const j of [-1,1]){
      box(t+j*.4,.99,.33,.3,.69,.044,iron)
      box(t+j*.54,.99,.064,.33,.45,.54,iron)
      box(t+j*.27,.99,.047,.26,.46,.26,iron)
    }
  }
}
function gallery(g,f,n,isOne){
  const {box,l}=f
  const w=l/5
  for(let j=0;j<=5;j++){
    const u=-l/2+j*w,entry=Math.abs(u-(isOne?l*.31:-l*.308))<2.4
    const base=entry?(isOne?4.97:3.03):.19
    box(u,.74,.34,1.58,base,2.94+(n-1)*2.06-base,brick)
  }
  // Recessed lit access galleries with exposed ceiling beams and solid brick spandrels.
  for(let k=1;k<n;k++){
    const y=2.8+(k-1)*2.06
    box(0,.75,l,1.54,y,.124,stone)
    box(0,1.464,l,.21,y,.66,brick)
    box(0,1.46,l,.24,y+.66,.052,0x693e33)
    box(0,1.44,l,.09,y+.738,.036,iron)
    box(0,.56,l,1.49,y+1.96,.1,stone)
    for(let j=0;j<5;j++){
      const mid=(j-2)*w
      if(!isOne&&j<2){
        box(mid,1.39,w-.14,.16,y+.07,1.9,brick)
        for(const s of [-1,1]){
          box(mid+s*.235*w,1.49,.32*w,.11,y+.36,1.21,(k+j)%3?lit:0x998d77)
          box(mid+s*.235*w,1.56,.32*w,.065,y+1.19,.053,iron)
        }
      }else{
        box(mid,.084,w-.22,.16,y+.13,1.8,0xa88569)
        box(mid+.03,.2,.73,.11,y+.12,1.54,0x62605a)
        box(mid-1,.18,.92,.085,y+.64,.89,(k+j)%3?0xb9ab94:glass)
        box(mid,.61,w-.34,.086,y+1.864,.07,lit)
        box(mid,1.15,w-.3,.15,y+1.79,.084,cream)
        for(const h of [-1,1])box(mid+h*.24*w,.87,.065,1.23,y+1.81,.15,stone)
      }
    }
  }
  box(0,.75,l+1,1.62,.14,.314,stone)
  box(0,1.65,l+.68,.26,.11,.18,stone)
  box(0,.051,l,.095,.45,1.78,glass)
  for(let i=0;i<=28;i++)box(-l/2+l*i/28,.12,.066,.09,.45,1.79,iron)
  box(0,.25,l,.23,2.17,.61,0x58413a)
  if(isOne)convenience(g,f,-.24,5.15)
  else{
    box(3,.42,3.58,.23,2.19,.53,0x355878)
    box(-.83,.38,3.7,.2,2.19,.52,0xbab29e)
  }
  portal(g,f,isOne?l*.31:-l*.308,isOne?4.18:4.82,isOne)
}
export function apartment(g,b){
  const p=b.points,one=b.id==='A1',h=2.8+(b.floors-1)*2.06
  solid(g,p,.1,h-.1,0xb69882)
  solid(g,p,h,.3,stone,.12)
  solid(g,p,h+.41,.047,0x959896)
  for(let i=0;i<p.length;i++){
    const a=p[i],q=p[(i+1)%p.length],f=facade(g,q,a),{box,l}=f
    box(0,0,l+.1,.18,h+.28,.56,cream)
    if(i===(one?3:0)){
      gallery(g,f,b.floors,one)
      box(0,.76,l+.56,1.64,h,.41,stone)
      continue
    }
    const n=Math.max(1,Math.floor(l/2.5))
    for(let k=0;k<b.floors;k++){
      const y=k?2.8+(k-1)*2.06:.28
      box(0,.04,l,.24,y,.14,cream)
      for(let j=0;j<n;j++){
        const x=(j+.5)*l/n-l/2
        box(x,.051,1.47,.154,y+.48,1.21,(j*7+k*3+i)%11<2?lit:glass)
        box(x,.175,1.63,.38,y+.41,.105,stone)
        box(x,.17,.076,.1,y+.48,1.21,iron)
        if(l>14&&k>0){
          box(x,.41,1.92,.92,y+.21,.105,cream)
          box(x,.82,1.87,.19,y+.3,.53,brick)
        }
      }
    }
  }
  const [x,z]=one?[960,538]:[1013,531]
  rect(g,x,z,3,3,h+.46,1.47,cream)
  rect(g,x,z,3.32,3.32,h+1.9,.12,stone)
  return h
}

export function dining(g,b){
  const p=b.points,h=8.49
  // IMG_6818 10:38–11:15. Two horizontal window strips above an inset base.
  solid(g,p,.12,h-.12,0xd9b787)
  for(let i=0;i<4;i++){
    const f=facade(g,p[(i+1)%4],p[i]),{box,l,text}=f
    box(0,.13,l,.32,.23,2.44,glass)
    box(0,.61,l+1.62,1.63,2.75,h-2.72,0xddbb89)
    for(let j=-2;j<=2;j++)box(j*l/5,1,.45,.59,.12,2.72,cream)
    for(let j=0;j<20;j++)box(-l*.5+l*j/20,.37,.052,.16,.22,2.46,iron)
    box(0,1,l,1.4,2.68,.13,stone)
    for(const y of [3.47,6.08]){
      box(0,1.425,l-1.2,.07,y,1.56,glass)
      for(let j=0;j<16;j++)box(-l/2+.64+j*(l-1.28)/16,1.47,.048,.08,y,1.57,iron)
      box(0,1.49,l-1,.065,y+1.12,.045,iron)
    }
    box(0,.55,l+2.76,1.8,h,.38,0xdac6a5)
    if(i===3){
      Array.from('A区餐厅').forEach((ch,j)=>text(ch,l/2-.04,1.47,7.85-.55*j,.52,.438,cream))
      box(l*.21,.52,6,.72,.19,.79,0x8e9594)
      box(l*.21,.56,6.2,.88,.98,.091,0xc1c5c5)
      text('餐具回收区',l*.21,.42,2.01,2.88,.39,stone)
      box(l*.21,.72,6.5,1.45,2.36,.12,cream)
    }
  }
  solid(g,p,h,.3,0xb6b4a6)
  rect(g,984,517,4.73,4,h+.29,1.55,cream,-.58)
  for(let i=-2;i<=2;i++)rect(g,986+i*2.29,520+i*1.5,1.85,12,h+.33,.2,0x46546a,-.58)
  return h
}
export function court(g){
  const f=facade(g,[984,550],[963,541]),{box,at}=f
  box(0,4.34,23.2,6.24,.056,.121,0xb8b2a8)
  for(let j=-12;j<=12;j++)box(j*.91,4.54,.027,5.72,.18,.011,0x99958f)
  for(let j=0;j<8;j++)box(0,1.88+j*.78,23,.031,.18,.013,0x99958f)
  for(const d of [2.18,2.26])box(0,d,22.8,.048,.189,.01,0x5e6261)
  for(const x of [8.5,9.8,11,12.35,13.66,15.02,16.4]){
    const [u,v]=at(x,2.3+(x-8.5)*.31)
    pillar(g,u,v,.224,.13,.12,0xbdb6ac)
    const geo=new T.SphereGeometry(.225,14,10)
    geo.translate(u,.46,v)
    put(g,geo,0xcdc9be)
  }
  const [a,c]=at(11.66,3.48)
  pillar(g,a,c,.103,.14,.58,shop)
  pillar(g,a,c,.143,.7,.079,shop)
  box(11.66,3.48,.42,.15,.51,.159,shop)
  for(let k=0;k<10;k++)box(10.23+k*.45,6.17,.078,2.07,.179,.012,stone)
  // Shallow rectangular light bollards in the grass.
  for(const [x,z] of [[969,531],[974,534],[981,537],[986,538],[992,538],[999,530],[1010,520]]){
    rect(g,x,z,.21,.21,.14,.61,iron);rect(g,x,z,.23,.23,.75,.07,white)
  }
}

