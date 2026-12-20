import {gameStop} from './tour-mode.mjs'
import {icon} from './icons.mjs'
import {clamp} from './packet.mjs'
const by=id=>document.getElementById(id),tau=Math.PI*2
const labels={S:'南教学楼',N:'北教学楼',LAB:'实验楼',LIB:'图书馆',ACT:'学生活动中心',ADM:'行政服务中心',AX:'A 区食堂',BX:'B 区食堂'}
const tourNotes={'A1 便利店':'沿街店招和宿舍外廊','学生活动中心':'架空球场与玻璃翼','自度桥':'桥名匾额和红色斜撑','行政服务中心':'入口门楣与檐灯','图书馆前':'从湖畔步道看图书实训楼','教学湖':'沿湖看立德树人标识'}
const zones=['全部','湖畔','宿舍','生活街','运动区','室内','周边']
const dist=(x,y,p)=>Math.hypot(x-p.x,y-p.z)
export class CampusMap{
 constructor(game,images){
  this.game=game;this.images=images
  this.data=game.world.campus.metadata.map;this.canvas=by('map')
  this.zone='全部';this.k=.77;this.where=[0,-75];this.pins=[];this.lastMini=-1
  for(const s of zones){
   const b=document.createElement('button');b.textContent=s
   b.onclick=()=>{this.zone=s;this.focus(s);this.list();this.paint()}
   by('filters').appendChild(b)
  }
  by('plus').onclick=()=>this.zoom(1.4);by('minus').onclick=()=>this.zoom(1/1.4);by('recenter').onclick=()=>{this.where=[game.sim.pos.x,game.sim.pos.z];this.k=1.8;this.paint()}
  const cv=this.canvas,drop=by('pinJump')
  drop.onclick=()=>{const [x,z]=this.target;drop.hidden=true;game.flyHere(x,z)}
  let last=null,moved=0
  cv.onwheel=e=>{e.preventDefault();this.zoom(Math.exp(-.001*e.deltaY),e.offsetX-cv.clientWidth/2,e.offsetY-cv.clientHeight/2)}
  cv.onpointerdown=e=>{drop.hidden=true;cv.setPointerCapture(e.pointerId);last=[e.clientX,e.clientY];moved=0;by('mapTip').hidden=true}
  const nearby=e=>this.pins.find(p=>Math.hypot(e.offsetX-p.x,e.offsetY-p.y)<13)
  cv.onpointermove=e=>{
   if(last){
    const x=e.clientX-last[0],y=e.clientY-last[1];moved+=Math.hypot(x,y)
    this.where[0]-=x/this.k;this.where[1]-=y/this.k;last=[e.clientX,e.clientY];this.paint();return
   }
   const pin=nearby(e),el=by('mapTip')
   el.hidden=!pin;cv.style.cursor=pin?'pointer':'grab'
   if(pin){el.textContent=pin.stop.name;el.style.top=clamp(pin.y-49,3,cv.clientHeight-40)+'px';el.style.left=clamp(pin.x-27,4,cv.clientWidth-134)+'px'}
  }
  cv.onpointercancel=()=>last=null
  cv.onpointerleave=()=>by('mapTip').hidden=true
  cv.onpointerup=e=>{
   last=null
   if(moved>6)return
   const pin=nearby(e)
   if(pin)game.go(pin.stop.id)
   else {
    this.target=[this.where[0]+(e.offsetX-cv.clientWidth/2)/this.k,this.where[1]+(e.offsetY-cv.clientHeight/2)/this.k]
    drop.style.left=clamp(e.offsetX-53,2,cv.clientWidth-120)+'px'
    drop.style.top=clamp(e.offsetY-49,2,cv.clientHeight-45)+'px'
    drop.hidden=false
   }
  }
  new ResizeObserver(()=>{if(game.modal==='book')this.paint()}).observe(cv)
 }
 list(){
  const root=by('destList')
  by('filters').querySelectorAll('button').forEach(b=>b.classList.toggle('active',this.zone===b.textContent))
  this.visible=this.game.stops.filter(item=>(!this.game.tourMode||!gameStop(item))&&(this.zone==='全部'||item.zone===this.zone))
  if(this.zone==='运动区'||this.zone==='全部'){
   const first=this.game.tourMode?['校园鸟瞰','湖心广场','主入口','图书馆前','A5 公寓入口','四人间样板','南教学楼教室','自度桥','A1 便利店','A5 穿廊','食堂扶梯','粉紫篮球场','田径场','B 区食堂']:['湖心广场','A5 公寓入口','四人间样板','南教学楼教室','物理练习区','物理实验台','积木塔与骨牌','A5 穿廊','粉紫篮球场','校园鸟瞰']
   const rank=s=>{const i=first.indexOf(s.name);return i<0?first.length:i}
   this.visible.sort((a,b)=>rank(a)-rank(b))
  }
  if(this.zone==='宿舍')this.visible.sort((a,b)=>(a.room??3)-(b.room??3))
  root.replaceChildren()
  for(const item of this.visible){
   const b=document.createElement('button');b.dataset.id=item.id
   if(item.id===this.game.location)b.className='here'
   b.innerHTML='<img alt="" src="'+this.images[item.preview]+'"><div><b>'+item.name+'</b><small>'+item.zone+' · '+(item.room!=null?'A5 四楼 · 示意':item.zone==='宿舍'?'E 开门 · 电梯选层':item.name==='教学湖'?'游泳':item.mode===2?'飞行':item.zone==='室内'?'示意空间':item.mode===1?'第一人称':'步行')+'</small></div>'+icon('next')
   const tourNote=tourNotes[item.name]
   if(tourNote&&this.game.tourMode){const caption=b.querySelector('small');caption.textContent+= ' · '+tourNote;b.title=tourNote}
   b.onclick=()=>this.game.go(item.id)
   root.append(b)
  }
  root.scrollTop=0
 }
 focus(s){
  const rects={'宿舍':[0,-228,720,826],'全部':[0,-66,877,969],'湖畔':[0,52,380,560],'生活街':[32,-57,612,375],'运动区':[189,-235,255,274],'室内':[74,-33,524,468],'周边':[-190,127,1710,1756]}
  const [x,z,w,h]=rects[s]
  this.where=[x,z];this.k=Math.min(this.canvas.clientWidth/w,this.canvas.clientHeight/h)
 }
 zoom(f,x=0,y=0){
  const next=clamp(this.k*f,.14,8.2)
  this.where[0]+=x/this.k-x/next;this.where[1]+=y/this.k-y/next
  this.k=next;this.paint()
 }
 show(){
  this.zone='全部';this.focus(this.zone);this.list();this.paint()
  by('mapTip').hidden=true
 }
 paint(mini=false){
  if(!mini)by('pinJump').hidden=true
  const cv=mini?by('mini'):this.canvas
  const w=cv.clientWidth,h=cv.clientHeight
  if(w<3||h<3)return
  const {game,data}=this
  const dp=mini?2:Math.min(devicePixelRatio,2)
  if(cv.width!==Math.round(w*dp)||cv.height!==Math.round(h*dp)){cv.width=Math.round(w*dp);cv.height=Math.round(h*dp)}
  const c=cv.getContext('2d')
  const player=game.sim.pos
  const [x,z]=mini?[player.x,player.z]:this.where
  const k=mini?clamp(1.4/(1+Math.max(0,player.y-5)*.012),.125,1.4):this.k
  const ox=w/2-x*k,oy=h/2-z*k
  const X=a=>ox+a*k,Y=a=>oy-a*k
  c.setTransform(dp,0,0,dp,0,0)
  if(mini&&game.residence?.level)return this.floorPlan(c,w,h)
  c.fillStyle='#cddfc8';c.fillRect(0,0,w,h)
  const line=(pts,width,color,closed=false,fill=null)=>{
   if(!pts.length)return
   c.beginPath()
   for(const a of pts)c.lineTo(X(a[0]),Y(a[1]))
   if(closed)c.closePath()
   if(fill){c.fillStyle=fill;c.fill()}
   if(width){c.lineWidth=Math.max(.5,width*k);c.strokeStyle=color;c.stroke()}
  }
  c.lineJoin=c.lineCap='round'
  for(const p of data.hills)line(p,0,'',true,'#9fc59e')
  for(const p of data.water)line(p,2,'#c6efde',true,'#74b6bd')
  line(data.canal,4.5,'#74b6bd')
  for(const [points,width] of data.roads)line(points,width+2,'#b5c2b8')
  for(const [points,width] of data.roads)line(points,width,'#f9f7ee')
  for(const p of data.streets)line(p,8,'#fffef9')
  for(const p of data.walks)line(p,3.3,'#e9f0e6')
  for(const p of data.rails)line(p,4.1,'#889997')
  for(let i=0;i<2;i++)line([[18+i*8,-305],[18+i*8,-327],[-74,-546],[-80,-676]],4,'#f5f5ed')
  c.fillStyle='#4e92bb';c.beginPath();c.roundRect(X(74),Y(338),96*k,182*k,46*k);c.fill()
  c.fillStyle='#87bea0';c.beginPath();c.roundRect(X(86),Y(328),72*k,162*k,35*k);c.fill()
  c.fillStyle='#acc5d1';c.fillRect(X(178),Y(319),57*k,108*k);c.fillStyle='#dcaaa8';c.fillRect(X(178),Y(247),57*k,36*k)
  c.fillStyle='#8ac1c8';c.fillRect(X(235),Y(312),38*k,75*k)
  line([[87,98],[112,125],[118,140],[163,156],[223,200]],4.4,'#74b6bd')
  line([[109,127],[122,134],[134,145],[146,148],[160,167]],2.6,'#edeee3')
  c.fillStyle='#ffffff';c.fillRect(X(-215),Y(-710),134*k,62*k)
  const names=[]
  for(const [id,poly] of Object.entries(data.bld)){
   const avg=poly.reduce(([a,b],[x,y])=>[a+x/poly.length,b+y/poly.length],[0,0])
   if(Math.abs(X(avg[0])-w/2)>w/2+100*k||Math.abs(Y(avg[1])-h/2)>h/2+100*k)continue
   line(poly.map(([a,b])=>[a+1.75,b-2.6]),0,'',true,'#91ac9e')
   const col=id[0]==='C'?'#d5dacf':id==='LIB'||id==='S'||id==='N'?'#ffe2c6':'#fff9ed'
   line(poly,.62,'#a8b7ac',true,col);names.push([labels[id]||id,...avg])
  }
  c.textAlign='center';c.textBaseline='middle'
  const tag=(x,y,t)=>{
   c.strokeStyle='#fffefaed';c.lineWidth=3;c.strokeText(t,x,y)
   c.fillStyle='#344f4e';c.fillText(t,x,y)
  }
  if(!mini&&k>.27)names.push(['田径场',122,265],['恩平站',-147,-738],['大观音水库',-566,270],['发展大道',-182,-302],['教学湖',4,73])
  const pins=[]
  if(!mini){
   for(const stop of this.visible){
    let [x,_,z]=stop.p
    if(stop.name==='校园鸟瞰'){x=-39;z=25}
    if(stop.name==='站校全景'){x=-80;z=544}
    if(stop.name==='大观音水库'){x=-552;z=-221}
    const a=X(x),b=oy+z*k
    if(a<6||a>w-6||b<6||b>h-6)continue
    if(pins.some(p=>Math.hypot(a-p.x,b-p.y)<19))continue
    pins.push({x:a,y:b,stop})
   }
   this.pins=pins
  }
  c.font='600 '+(mini?10:12)+'px "Segoe UI","Microsoft YaHei UI",sans-serif'
  const placed=[]
  for(const [text,px,py] of names){
   const u=X(px),v=Y(py),half=c.measureText(text).width/2+3
   if((k<.69&&text.length<3)||u<half||u>w-half||v<9||v>h-9)continue
   if(pins.some(b=>Math.abs(u-b.x)<half+9&&Math.abs(v-b.y)<18))continue
   if(placed.some(([a,b,t])=>Math.abs(u-a)<half+t+3&&Math.abs(v-b)<17))continue
   if(mini&&Math.hypot(u-w/2,v-h/2)<21)continue
   tag(u,v,text);placed.push([u,v,half])
  }
  for(const {x,y,stop} of pins){
   c.beginPath();c.arc(x,y,8.2,0,tau);c.fillStyle=(stop.name.startsWith('物理')||stop.name==='积木塔与骨牌')?'#ea773e':'#196953';c.fill()
   c.lineWidth=2;c.strokeStyle='white';c.stroke()
   c.beginPath();c.arc(x,y,2.55,0,tau);c.fillStyle='#f6f9f5';c.fill()
  }
  const a=X(player.x),b=oy+player.z*k
  c.save();c.translate(a,b);c.rotate(-game.yaw)
  c.beginPath();c.moveTo(0,0);c.arc(0,0,mini?42:36,-2.24,-.905);c.closePath()
  const grad=c.createRadialGradient(0,0,3,0,0,46);grad.addColorStop(0,'#f47734aa');grad.addColorStop(1,'#ef633700');c.fillStyle=grad;c.fill()
  c.shadowColor='#67321870';c.shadowBlur=4
  c.beginPath();c.moveTo(0,-12);c.lineTo(8,9);c.lineTo(0,6);c.lineTo(-8,9);c.closePath()
  c.fillStyle='#ef6424';c.strokeStyle='white';c.lineWidth=2.4;c.fill();c.stroke();c.restore()
  if(mini){
   c.save();c.translate(w-16,17);c.rotate(.63355)
   c.beginPath();c.moveTo(0,-9);c.lineTo(-5,6);c.lineTo(0,3);c.lineTo(5,6);c.closePath();c.fillStyle='#164d45';c.fill();c.strokeStyle='white';c.lineWidth=1.2;c.stroke();c.restore()
  }
 }
 floorPlan(c,w,h){
  const {residence:r,yaw,sim}=this.game
  const q=sim.pos.clone().applyMatrix4(r.b.inv)
  const s=w/24,mid=clamp(q.z,2,Math.ceil(r.b.count/2)*3.84-h/(2*s)+.7)
  const X=x=>w/2+x*s,Y=z=>h/2+(z-mid)*s
  const rect=(x,z,a,b,color)=>{
   c.fillStyle=color;c.fillRect(X(x),Y(z),a*s,b*s)
  }
  const text=(x,z,str,color)=>{
   c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
   c.font='600 '+Math.min(12,1.76*s)+'px "Microsoft YaHei",sans-serif';c.fillText(str,X(x),Y(z))
  }
  c.fillStyle='#264449';c.fillRect(0,0,w,h)
  rect(-1.42,-4.8,2.84,4.8+3.84*Math.ceil(r.b.count/2),'#bcd3c9')
  rect(-2.7,-7.85,5.4,3,'#59817d');text(0,-6.3,'电梯','#fff')
  rect(-7.1,-4.8,5.62,4.7,'#f9d8ae');text(-4.3,-2.45,'厨房','#624d2e')
  for(const a of r.rooms){
   const here=Math.abs(a.z-q.z)<1.92&&a.side*q.x>1.32
   rect(a.side>0?1.5:-10.38,a.z-1.83,8.88,3.67,here?'#f5c68f':a.beds===4?'#f6f3e8':'#cbe4ef')
   text(5.33*a.side,a.z,a.number,'#204543')
   rect(a.side>0?1.32:-1.63,a.z-.54,.31,1.08,'#bcd3c9')
  }
  c.save();c.translate(X(q.x),Y(q.z));c.rotate(r.b.yaw-yaw)
  c.beginPath();c.moveTo(0,-9);c.lineTo(6,6);c.lineTo(0,4);c.lineTo(-6,6);c.closePath()
  c.fillStyle='#e85c28';c.fill();c.strokeStyle='#fff';c.lineWidth=1.6;c.stroke();c.restore()
 }
 tick(t,force=false){
  if(!force&&t-this.lastMini<.132)return
  this.lastMini=t;this.paint(true)
  const current=this.game.sim.pos,stop=this.game.currentStop
  const r=this.game.residence
  if(r?.level){
   const q=current.clone().applyMatrix4(r.b.inv)
   const a=r.rooms.find(a=>Math.abs(a.z-q.z)<1.92&&a.side*q.x>1.32)
   by('place').textContent=r.b.id+' · '+(a?a.number+' 室':q.z< -4.8?'电梯':q.x< -1.42?'厨房':r.floor+' 楼')
   return
  }
  let name=stop.name
  if(Math.hypot(current.x-stop.p[0],current.z-stop.p[2])>18){
   let min=100000
   for(const p of this.game.stops){
    if(p.mode===2||this.game.tourMode&&gameStop(p))continue
    const d=Math.hypot(current.x-p.p[0],current.z-p.p[2],(current.y-p.p[1])*.45)
    if(d<min){name=p.name;min=d}
   }
   if(min>55)name=current.z>595?'站区周边':current.x< -402?'大观音山':current.z< -365?'校园北侧':'校园漫游'
  }
  by('place').textContent=name
 }
}
