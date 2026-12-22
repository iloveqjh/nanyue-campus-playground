// Plan coordinates are Blender (x,y). The Three.js ground plane is (x,-y).
// The 3D packet supplies the actual building footprints, shorelines and roads.
const tau=2*Math.PI
const rects={全部:[-16,132,849,966],宿舍:[-1,256,735,720],湖畔:[6,-48,479,554],生活街:[36,65,666,314],运动区:[173,237,276,250],室内:[35,14,300,416],周边:[-202,-130,1504,1610]}
const aerial={30:[-40,-25],31:[-555,223],32:[-85,-532]}
export const pointOf=s=>aerial[s.id]||[s.p[0],-s.p[2]]
export function fitPlan(zone,width,height,results){
 let [x,y,w,h]=rects[zone]
 if(results?.length){
  const pts=results.map(pointOf),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
  const right=Math.max(...xs),top=Math.max(...ys),left=Math.min(...xs),bottom=Math.min(...ys)
  x=(left+right)/2;y=(top+bottom)/2;w=right-left+180;h=top-bottom+156
 }
 return {where:[x,-y],k:Math.min(Math.max(80,width-28)/w,Math.max(80,height-26)/h,5.4)}
}
const centroid=poly=>[0,1].map(i=>poly.reduce((s,p)=>s+p[i],0)/poly.length)
const palette={湖畔:'#126c66',室内:'#845191',宿舍:'#a8522d',生活街:'#9a5c12',运动区:'#1a5ea0',周边:'#445d64',向晚:'#a64625',冬至:'#425c91',雪景全景:'#146479',晴雪:'#99521f'}
const shade='#315e4938',blue='#247ab4',white='#fffef7',asphalt='#f9f8ec'
function base(ctx,data,k,mini,inside){
 const c=ctx
 const path=(p,fill,line,width=1)=>{
  c.beginPath();for(const [x,y] of p)c.lineTo(x,y)
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke()}
 }
 const poly=(p,col,rim,width)=>path(p,col,rim,width)
 const road=(p,s,col)=>path(p,null,col,s)
 const box=(x,y,w,h,col,r=0,edge,t=1)=>{
  c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r)
  if(col){c.fillStyle=col;c.fill()}
  if(edge){c.lineWidth=t;c.strokeStyle=edge;c.stroke()}
 }
 const disk=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
 c.lineCap='round';c.lineJoin='round'
 // Low-contrast relief, clipped by the same hill polygons as the model.
 let state=202606
 function random(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296}
 function grove(x,y,r){
  disk(x+1,y-1,r,'#74a687')
  disk(x,y,r,'#91bf8f');disk(x-r*.29,y+r*.31,r*.57,'#b0cf98')
 }
 if(!mini){
  // Sparse cartographic texture only. Keep roads, water and every footprint clear.
  const cluster=(x,y,n,rx,ry)=>{
   for(let j=0;j<n;j++){
    const angle=random()*tau,r=Math.sqrt(random())
    const a=x+Math.cos(angle)*rx*r,b=y+Math.sin(angle)*ry*r,size=2.9+random()*4.7
    if(inside(a,b,10))grove(a,b,size)
   }
  }
  c.save();c.globalAlpha=.64
  for(const [x,y,n,a,b] of [[-457,217,120,75,170],[-632,104,124,165,128],[-324,65,74,74,157],
   [-720,312,130,120,175],[-544,413,110,110,100],[-704,30,120,110,88],[-287,265,53,63,50],
   [-155,409,48,92,58],[-301,504,63,66,76],[60,324,32,15,68],[24,274,45,43,37],
   [106,385,42,146,26],[311,248,35,31,48],[307,14,38,14,114],[191,-103,38,65,43],
   [-97,-127,32,50,55],[-68,-225,33,95,20],[100,-213,27,49,24],[-140,56,23,23,45],
   [-220,-240,20,38,14],[264,-232,32,72,30]])cluster(x,y,n,a,b)
  c.restore()
 }
 for(const hill of data.hills){
  const [x,y]=centroid(hill)
  if(mini&&!inside(x,y,210))continue
  poly(hill,'#acd09d')
  if(mini)continue
  c.save();c.clip()
  for(let d=1;d<8;d++){
   const m=1-.106*d
   poly(hill.map(([a,b])=>[x+(a-x)*m,y+(b-y)*m]),'#62977424','#ffffff4d',1.1)
  }
  for(let i=0;i<64;i++)grove(x+random()*240-120,y+random()*240-120,3.3+random()*4.7)
  c.restore()
 }
 for(const p of data.water){
  poly(p,'#7cc8d1','#cdebd9',3)
  if(!mini){
   c.save();c.clip()
   poly(p,'#67b8c8','#95d6d3',12)
   const [x,y]=centroid(p)
   for(let t=0;t<95;t++){
    const i=x+(random()-.5)*(p.length>100?515:205),j=y+(random()-.5)*(p.length>100?545:179)
    road([[i,j],[i+4+random()*11,j]],1,'#e3fcf659')
   }
   c.restore()
  }
 }
 road(data.canal,5,'#77b8c5')
 road([[87,98],[112,125],[118,140],[163,156],[223,200]],4.4,'#74b6bd')
 for(const [p,w] of data.roads)road(p,w+2,'#b3bfb0')
 for(const [p,w] of data.roads){
  road(p,w,asphalt)
  if(w>14)road(p,2.3,'#b9cd95')
 }
 for(const p of data.streets)road(p,10,'#b4c6ae')
 for(const p of data.streets)road(p,8,white)
 for(const p of data.walks)road(p,3.1,'#fcf8e3')
 road([[109,127],[122,134],[134,145],[146,148],[160,167]],3,'#fffae9')
 for(let i=0;i<2;i++)road([[18+i*8,-305],[18+i*8,-327],[-74,-546],[-80,-676]],4,'#fbf9ee')
 for(const p of data.rails){road(p,4,'#728680');c.setLineDash([5,5]);road(p,1.7,white);c.setLineDash([])}
 if(inside(-139.6,-740,170)){
  box(-139.6,-706,136,46,'#e3dbbf',3)
  box(-139.6,-749,134,38,'#aabecd',1.5,'#526e82',1)
  box(-139.6,-749,122,27,'#e9eff1')
  for(const x of [-191,-90])box(x,-749,12,37,'#829fae')
 }
 if(inside(165,245,197)){
  // Match sport.py and courts.py rather than drawing the roofs as blank rectangles.
  const oval=(r,col)=>box(122,247,2*r,84.36+2*r,col,r)
  oval(50,'#b46550');oval(48.89,blue);oval(46.31,'#206aac')
  if(!mini)for(let i=0;i<9;i++){
   const r=36.53+1.22*i
   box(122,247,2*r,84.36+r*2,null,r,'#cfedffad',.33)
  }
  oval(36.53,'#61943b')
  for(let i=0;i<14;i++)box(122,192+i*8,70.3,8.1,i%2?'#569134':'#427622')
  box(122,247,68,105,null,0,white,.86)
  road([[88,247],[156,247]],.9,white);box(122,247,18.3,18.3,null,9.15,white,.76)
  for(const sign of [-1,1]){
   box(122,247+sign*44.25,40.32,16.5,null,0,white,.8)
   box(122,247+sign*49.75,18.32,5.5,null,0,white,.75)
  }
  box(66,247,11,82,'#f5f2e5',2,'#859f93')
  box(66,247,6,75,'#528dc3',1)
  box(206.5,265,58,109,'#217f9f',1);box(206.5,229,58,36,'#ca779c',1)
  box(254,274.5,38,75,'#45969e',1)
  const court=(x,y,tennis)=>{
   const w=tennis?10.97:15,h=tennis?23.77:28
   box(x,y,w,h,tennis?'#294c65':y===229?'#543578':'#23456d',0,'#fffef8',.7)
   road([[x-w/2,y],[x+w/2,y]],.66,white)
   if(tennis){
    box(x,y,8.23,h,null,0,white,.48);box(x,y,8.23,12.8,null,0,white,.48)
    road([[x,y-6.4],[x,y+6.4]],.48,white)
   }else{
    box(x,y,3.6,3.6,null,1.8,white,.48)
    for(const s of [-1,1]){
     box(x,y+11.1*s,5.1,5.8,'#94d0cb',0,white,.43)
     const arc=s===1?Math.PI:0
     c.beginPath();c.arc(x,y+12.4*s,6.55,arc,arc+Math.PI);c.stroke()
    }
   }
  }
  for(const x of [187.5,206.5,225.5])for(const y of [229,265,301])court(x,y,false)
  for(const x of [244.5,263.5])for(const y of [255.75,293.25])court(x,y,true)
 }
 // The promenade, gate and bridge have their own geometry, outside map.bld.
 if(inside(18,-120,235)){
  box(18.15,-132,13,220,'#bad394')
  for(const x of [9.6,26.7]){
   road([[x,-244],[x,-8]],4,asphalt)
   if(!mini)for(let y=-238;y<0;y+=12)if(Math.abs(y+180)>6)grove(x+(x<18?-5:5),y,3.25)
  }
  for(const y of [-8,-254.9])box(18.15,y,27,11,white,1)
  box(18.15,-254.9,25,6.2,'#be5437',1,'#8b4e37',.7)
  for(const x of [7.3,29])box(x,-254.9,5,9,'#f6dcb2',.7,'#965035',.9)
  disk(23.1,42.9,16,'#eee8d4');disk(23.1,42.9,11,'#8db780')
  disk(23.1,42.9,7,'#e7e1cb')
  road([[-31.35,-105.6],[9.6,-105.6]],5,'#f5e8cc')
  box(-15.8,-105.6,16.4,4.06,'#c45538',.35,'#913e28',.8)
  road([[-27.55,-137],[-27.55,-68]],3.5,asphalt)
  road([[-24,-105.6],[-7.6,-105.6]],1.05,'#ffa873')
 }
 for(const [id,p] of Object.entries(data.bld)){
  const [x,y]=centroid(p)
  if(!inside(x,y,150))continue
  const dorm=/^[ABC]\d/.test(id)
  const col=dorm?'#fae6c7':id.startsWith('J')?'#e9e6d9':id.endsWith('X')?'#f6c987':'#edab86'
  c.save();c.translate(2.4,-3.85);poly(p,shade,shade,2.4);c.restore()
  c.save();c.translate(.9,-1.8);poly(p,dorm?'#ceab86':'#b77e66');c.restore()
  poly(p,col,dorm?'#ad8f70':'#a5725e',.89)
  c.save();c.clip();poly(p,null,'#fff9eaad',3.9);c.restore()
 }
}

// Names are placed on features; jump targets are the camera's walking positions.
// Keep the two separate, particularly for indoor visits and aerial views.
const buildings={N:'北教学楼',S:'南教学楼',LAB:'实验楼',LIB:'图书馆',ADM:'行政服务中心',ACT:'学生活动中心',AX:'A 区食堂',BX:'B 区食堂'}
const named=[
 ['一号门',18,-255],['自度桥',-15.8,-105.6],['田径场',122,247],['网球场',254,295],['篮球场',206,251],
 ['教学湖',9,73],['大观音水库',-563,248],['湖心广场',23,38],['教师公寓',-251,-124],
 ['恩平站',-140,-747],['发展大道',-121,-302],['二号门',-221,-288],['三号门',337,-94],['四号门',363,344],
 ['A 区宿舍',261,126],['B 区宿舍',-205,56],['C 区宿舍',-212,416],['溪上步桥',119,133],
 ['站前广场',-140,-695],['粉紫篮球场',206,226],['蓝色篮球场',206,288],['A1 便利店',171,58],
 ['校园服务站',306,-19],['校园水站',286,-2],['北侧施工区',-435,391]
]
const primary=[7,5,1,26,25,24,23,0,8,38,37,19,47,13,28,31,67,17,9,20,40,33,32,30]
const fonts='"Microsoft YaHei UI","PingFang SC",sans-serif'
const intersects=(a,b)=>Math.abs(a.x-b.x)<a.u+b.u+2&&Math.abs(a.y-b.y)<a.v+b.v+2
export function plan(c,data,view){
 const {w,h,k,where,mini=false,stops=[],zone='全部',selected,player,print=false,query=false}=view
 const ox=w*.5-where[0]*k,oy=h*.5-where[1]*k
 const x=a=>ox+a*k,y=b=>oy-b*k
 const inside=(a,b,r)=>x(a)>-k*r&&x(a)<w+k*r&&y(b)>-k*r&&y(b)<h+k*r
 c.save()
 c.fillStyle='#dbe9ce';c.fillRect(0,0,w,h)
 c.save();c.translate(ox,oy);c.scale(k,-k);base(c,data,k,mini,inside);c.restore()
 const pins=[],taken=[...(view.reserve||[])],labels=[]
 c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
 const small=w<515||h<375
 const visible=q=>q.x-q.u>2&&q.x+q.u<w-2&&q.y-q.v>2&&q.y+q.v<h-2
 const fits=q=>visible(q)&&!taken.some(a=>intersects(a,q))
 if(player)taken.push({x:x(player.x),y:y(-player.z),u:12,v:14})
 const overview=zone==='全部'&&k<1.24&&!query
 const order=s=>s.id===selected?-1:primary.includes(s.id)?primary.indexOf(s.id):100
 if(!print&&!mini){
  for(const s of [...stops].sort((a,b)=>order(a)-order(b))){
   if(overview&&order(s)>(small?12:22)&&s.zone!=='宿舍'&&s.id!==16)continue
   const [a,b]=pointOf(s)
   const q={x:x(a),y:y(b),stop:s,items:[s],u:8,v:8}
   if(!visible(q)||view.reserve?.some(r=>intersects(q,r)))continue
   const near=pins.find(p=>Math.hypot(q.x-p.x,q.y-p.y)<(small?23:19))
   if(near){near.items.push(s);continue}
   pins.push(q);taken.push(q)
  }
 }
 function tag(text,px,py,size,col,style='halo',pin=null){
  c.font=(style==='zone'?750:650)+' '+size+'px '+fonts
  const pill=style==='zone'||style==='major',r=c.measureText(text).width/2+(pill?8:2)
  const v=size*.5+(pill?5:2)
  const offsets=pin?[[0,-v-11],[r+11,0],[-r-11,0],[0,v+11]]:[[0,0],[0,-v*1.72],[0,v*1.72]]
  for(const [dx,dy] of offsets){
   const q={x:px+dx,y:py+dy,u:r,v}
   if(!fits(q))continue
   taken.push(q);labels.push({...q,text,pin})
   if(pill){
    c.fillStyle='#173d3628';c.beginPath();c.roundRect(q.x-r,q.y-v+2,2*r,2*v,6);c.fill()
    c.fillStyle=style==='zone'?col:'#fffff9f5'
    c.beginPath();c.roundRect(q.x-r,q.y-v,2*r,2*v,6);c.fill()
   }else{
    c.lineWidth=mini?2.6:3.9;c.strokeStyle='#fffef1ed';c.strokeText(text,q.x,q.y+.5)
   }
   c.fillStyle=style==='zone'?white:col;c.fillText(text,q.x,q.y+.5)
   if(pin)pin.label=q
   return
  }
 }
 for(const p of pins){
  const s=p.stop
  const active=s.id===selected
  const sameBuilding=p.items.length>1&&p.items.every(a=>a.p[0]===s.p[0]&&a.p[2]===s.p[2])
  const txt=sameBuilding&&!active?'A5 公寓':s.name.replace(' 公寓入口','').replace('主入口','一号门').replace('图书馆前','图书馆')
  if(!active&&overview&&s.zone==='宿舍'&&k<.56)continue
  tag(txt,p.x,p.y,active?14:small?11:12.5,palette[s.zone],active?'zone':overview&&s.zone!=='宿舍'&&order(s)<13&&!small?'major':'halo',p)
 }
 const names=new Set(labels.map(q=>q.text))
 if(names.has('A5 公寓'))names.add('A5')
 const features=[...Object.keys(buildings).map(id=>[buildings[id],...centroid(data.bld[id])]),...named]
 for(const [label,a,b] of features){
  if(!inside(a,b,0)||names.has(label))continue
  if(print&&label==='自度桥'){
   tag(label,x(a)+22,y(b)-32,16,'#9a3d25','major')
   continue
  }
  if(label==='篮球场'&&[...names].some(s=>s.includes('篮球场')))continue
  if((label==='蓝色篮球场'||label==='粉紫篮球场')&&k<2)continue
  if(!print&&k<.47&&!['恩平站','一号门','大观音水库','图书馆','A 区宿舍','C 区宿舍','B 区宿舍','田径场'].includes(label))continue
  if(label.endsWith('区宿舍')&&!print&&k>.8)continue
  const water=['教学湖','大观音水库'].includes(label)
  const special=print&&['A 区宿舍','B 区宿舍','C 区宿舍','一号门','恩平站'].includes(label)
  const col=water?'#12637a':label==='自度桥'||label.endsWith('号门')?'#9a3d25':'#224e46'
  tag(label,x(a),y(b),print?(special?19:water?18:16):mini?10:small?11:12.5,col,special?'zone':print&&Object.values(buildings).includes(label)?'major':'halo')
 }
 for(const [id,p] of Object.entries(data.bld)){
  if(!/^[ABC]\d/.test(id)||names.has(id)||(!mini&&!print&&k<.89))continue
  const [a,b]=centroid(p)
  tag(id,x(a),y(b),print?14:mini?10:12,'#793e27')
 }
 for(const p of pins){
  const active=selected===p.stop.id,many=p.items.length>1
  const col=palette[p.stop.zone]
  const disk=(r,fill)=>{c.fillStyle=fill;c.beginPath();c.arc(p.x,p.y,r,0,tau);c.fill()}
  if(active)disk(15,col+'4a')
  const r=active||many?8:6
  disk(r+1.9,white);disk(r,col)
  if(many){
   c.fillStyle=white;c.font='700 11px "Segoe UI", sans-serif';c.fillText(String(p.items.length),p.x,p.y)
  }else disk(2.1,white)
 }
 if(player){
  c.save();c.translate(x(player.x),y(-player.z));c.rotate(-view.yaw)
  const grad=c.createRadialGradient(0,0,4,0,0,43)
  grad.addColorStop(0,'#f47734aa');grad.addColorStop(1,'#ef633700')
  c.beginPath();c.moveTo(0,0);c.arc(0,0,42,-2.24,-.905);c.closePath();c.fillStyle=grad;c.fill()
  c.beginPath();c.moveTo(0,-12);c.lineTo(8,9);c.lineTo(0,6);c.lineTo(-8,9);c.closePath()
  c.fillStyle='#ef6424';c.strokeStyle='white';c.lineWidth=2.4;c.fill();c.stroke();c.restore()
 }
 if(mini){
  c.save();c.translate(w-16,17);c.rotate(.63355)
  c.beginPath();c.moveTo(0,-9);c.lineTo(-5,6);c.lineTo(0,3);c.lineTo(5,6);c.closePath();c.fillStyle='#164d45';c.fill();c.strokeStyle='white';c.lineWidth=1.2;c.stroke();c.restore()
 }
 c.restore()
 return {pins,labels}
}
