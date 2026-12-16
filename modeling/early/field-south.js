import {solid,rect,pillar,beam} from './parts.js'
import {sign} from './lettering.js'

const sand=0xdedbd1, ivory=0xf5f3e9, brick=0xb85437, frame=0x34383c
const wash=0xffe3a6, spot=0xffcc78, darkGlass=0x334859

// IMG_6818 02:28, 03:32, 04:04. B, C and D are encountered in that order
// walking with the lake on the right. Bay widths are inferred from the footprint.
export function southFront(f,letter){
  const {g,l,at,panel,theta}=f
  const mid=l/2
  panel(mid,.025,l,.08,.28,5.48,darkGlass)
  panel(mid,.09,l,.12,2.09,.08,frame)
  panel(mid,.09,l,.12,4.87,.08,frame)
  const n=Math.ceil(l/1.31)
  for(let i=0;i<=n;i++)panel(i*l/n,.09,.056,.14,.33,5.38,frame)
  // The upper edge of the recess is a balcony with a dark fascia.
  panel(mid,.56,l+.025,1.28,2.75,.26,ivory)
  panel(mid,1.16,l+.04,.15,2.73,.54,frame)
  panel(mid,1.12,l,.05,3.26,.31,0x53626b)
  panel(mid,1.12,l,.07,3.57,.055,frame)
  for(let i=.2;i<l;i+=1.3)panel(i,1.12,.04,.08,3.26,.34,frame)
  // Two shallow entrance steps and staggered brick fins with recessed toe lights.
  panel(mid,.75,l,1.62,.10,.25,sand)
  panel(mid,1.67,l,.25,.08,.17,sand)
  const door=letter?l*.53:-10
  const count=Math.round(l/1.37), pitch=l/count
  for(let i=0;i<count;i++){
    const t=(i+.5)*pitch
    if(Math.abs(door-t)<2.12)continue
    panel(t,.51,.254,1.03,.35,2.41,brick,-.38)
    panel(t,.59,.27,.78,.36,.055,wash,-.38)
    panel(t-.11,.995,.22,.065,.38,.063,spot,-.38)
  }
  if(!letter)return
  panel(door,.19,3.58,.084,.35,2.4,0x263842)
  for(let j=-2;j<=2;j++)panel(door+.858*j,.25,.066,.08,.35,2.41,frame)
  panel(door,.25,3.52,.08,2.26,.067,frame)
  for(const d of [-1,1]){
    panel(door+d*.092,.322,.039,.068,1.05,.46,sand)
    panel(door+d*1.84,.57,.2,1.12,.35,2.42,brick)
    panel(door+d*1.73,.76,.082,.63,.36,.053,wash)
    panel(door+d*1.1,.61,.21,.21,2.70,.052,spot)
  }
  sign(g,'明德楼'+letter+'座',...at(door,1.242),3,3.57,.39,theta+Math.PI,ivory)
}

// IMG_6818 04:08–05:30. Leave the opening all the way through to the court.
// fit the ceiling grid to the trapezoid instead of filling the void with glazing.
function arcade(g,left,right,backRight,backLeft){
  const u=right[0]-left[0],v=right[1]-left[1],w=Math.hypot(u,v)
  const r=-Math.atan2(v,u)
  const at=(x,d)=>[left[0]+(u*x-v*d)/w,left[1]+(v*x+u*d)/w]
  const pt=(x,d,y)=>{const [a,b]=at(x,d);return [a,y,b]}
  const box=(x,d,width,depth,y,h,c)=>rect(g,...at(x,d),width,depth,y,h,c,r)
  const quad=[left,right,backRight,backLeft]
  solid(g,quad,.075,.116,sand)
  solid(g,quad,5.64,.59,ivory)
  for(const [a,b] of [[left,right],[backLeft,backRight]]){
    const angle=-Math.atan2(b[1]-a[1],b[0]-a[0])
    rect(g,(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(b[0]-a[0],b[1]-a[1])+.12,.34,5.55,.71,sand,angle)
  }
  const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,5.54,a[1]+(b[1]-a[1])*t]
  for(let j=0;j<=6;j++){
    beam(g,lerp(left,right,j/6),lerp(backLeft,backRight,j/6),.24,sand)
    beam(g,lerp(left,backLeft,j/6),lerp(right,backRight,j/6),.24,sand)
  }
  for(const x of [1.17,w*.5,w-1.11])for(const d of [3.85,8.36]){
    pillar(g,...at(x,d),.29,.19,5.45,ivory,24)
    pillar(g,...at(x,d),.39,5.29,.22,sand,24)
  }
  // Stair flights return on a shared landing. Steps rise from grade to the podium.
  const start=w-4.9,len=3.62,end=start+len
  box(end+.63,1.64,1.26,3.24,.19,1.42,sand)
  for(let j=0;j<2;j++){
    const d=j?2.48:.82,base=.19+j*1.42
    const run=t=>j?end-t*len:start+t*len
    for(let i=0;i<14;i++)box(run((i+.5)/14),d,len/14+.002,1.54,.19,base-.19+(i+1)*1.42/14,sand)
    for(const s of [-1,1]){
      const edge=d+s*.74
      beam(g,pt(run(0),edge,base+.75),pt(run(1),edge,base+2.17),.072,ivory)
      for(let k=0;k<=22;k++)box(run(k/22),edge,.034,.034,base+1.42*k/22,.75,ivory)
    }
  }
  box(end+1.22,1.64,.06,3.22,2.32,.07,ivory)
  for(let k=0;k<=16;k++)box(end+1.22,.04+k*.2,.04,.04,1.61,.74,ivory)
  for(const d of [.08,3.2])box(end+.63,d,1.26,.06,2.32,.07,ivory)
  box(start/2,2.47,start,1.6,2.83,.20,ivory)
  pillar(g,...at(1.25,2.45),.18,.19,2.65,sand)
}

export function southBase(g,b,shell){
  const p=b.points.slice()
  // Pull the glazed podium behind the upper volumes along the lake.
  for(const [i,x,z] of [[2,-.52,.91],[3,-.92,.76],[4,-.71,.98],[5,-.32,1.16],[6,0,1.16]])p[i]=[p[i][0]+x,p[i][1]+z]
  const mix=(a,b,t)=>p[a].map((v,i)=>v+(p[b][i]-v)*t)
  const left=mix(3,4,.12),right=mix(3,4,.535)
  const backLeft=mix(21,20,.12),backRight=mix(21,20,.69)
  shell(g,{...b,floors:2,podium:{2:'',3:''},points:[...p.slice(0,4),left,backLeft,...p.slice(21)]})
  shell(g,{...b,floors:2,podium:{0:'D',1:'C',2:'B'},points:[right,...p.slice(4,21),backRight]})
  arcade(g,left,right,backRight,backLeft)
}
