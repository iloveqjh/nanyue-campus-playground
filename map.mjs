import {gameStop} from './tour-mode.mjs'
import {clamp} from './packet.mjs'
import {enterView} from './film-views.mjs'
import {MapSheet} from './map-sheet.mjs'
const by=id=>document.getElementById(id)

export class CampusMap extends MapSheet{
 constructor(game,images){
  super(game.world.campus.metadata.map,images,{
   tour:()=>game.tourMode,stops:()=>game.stops.filter(s=>!game.tourMode||!gameStop(s)),
   current:()=>game.currentStop?.viewId??game.location,player:()=>game.sim.pos,yaw:()=>game.yaw,
   go:s=>s.film?enterView(game,s):game.go(s.id),fly:(x,z)=>game.flyHere(x,z)
  })
  this.game=game;this.lastMini=-1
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
