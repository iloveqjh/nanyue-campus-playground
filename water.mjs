import {Vector4 as W,Vector3 as V} from 'three'
import {displaced} from './displacement.mjs'
import {clamp} from './packet.mjs'

const index=(x,z)=>Math.floor(x/12)*32768+Math.floor(z/12)
const buoyancy={ball:4.65,crate:2.2,block:.48,plank:1.94,cone:1.34,model:.73,fragment:.45}
// Intersect the exact top triangles exported by Blender. No raster thresholds on canals or bridges.
export class Water{
 constructor(campus){
  this.bins=new Map()
  const levels=new Set()
  for(const cell of campus.cells){
   if(cell.type!==2)continue
   const g=cell.geo,p=g.attributes.position.array,ix=g.index.array
   for(let i=0;i<ix.length;i+=3){
    const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3
    if(Math.abs(p[a+1]-p[b+1])>.036||Math.abs(p[a+1]-p[c+1])>.036)continue
    const x=p[a],z=p[a+2],y=p[a+1],ux=p[b]-x,uz=p[b+2]-z,vx=p[c]-x,vz=p[c+2]-z
    const det=ux*vz-vx*uz
    if(Math.abs(det)<.00001)continue
    levels.add(y)
    const tri={x,z,y,ux:ux/det,vx:vx/det,uz:uz/det,vz:vz/det}
    const l=Math.floor(Math.min(x,p[b],p[c])/12),r=Math.floor(Math.max(x,p[b],p[c])/12)
    const f=Math.floor(Math.min(z,p[b+2],p[c+2])/12),k=Math.floor(Math.max(z,p[b+2],p[c+2])/12)
    for(let j=l;j<=r;j++)for(let t=f;t<=k;t++){
     const key=j*32768+t
     if(!this.bins.has(key))this.bins.set(key,[])
     this.bins.get(key).push(tri)
    }
   }
  }
  this.levels=[...levels].sort((a,b)=>b-a)
  this.waves=Array.from({length:8},()=>new W(0,0,1e3,0))
  this.write=0;this.clock=0;this.signal=()=>{}
 }
 height(x,z){
  const work=this.bins.get(index(x,z))
  if(!work)return -Infinity
  let value=-Infinity
  for(const t of work){
   if(t.y<=value)continue
   const u=x-t.x,v=z-t.z
   const a=u*t.vz-v*t.vx
   if(a<-.00001||a>1.00001)continue
   const b=v*t.ux-u*t.uz
   if(b>=-.00001&&a+b<=1.00001)value=t.y
  }
  return value
 }
 surfaceHit(origin,ray,range){
  if(ray.y>=-.0001)return null
  for(const h of this.levels){
   const t=(h-origin.y)/ray.y
   if(t<0||t>=range)continue
   const x=origin.x+t*ray.x,z=origin.z+t*ray.z
   if(Math.abs(this.height(x,z)-h)<.001)return new V(x,h,z)
  }
  return null
 }
 splash(p,strength,sound=false){
  this.waves[this.write].set(p.x,p.z,0,strength)
  this.write=(this.write+1)%this.waves.length
  if(sound){
   // A Rapier translation is a plain vector. Put the rendered burst at the waterline.
   const level=this.height(p.x,p.z)
   this.signal('splash',new V(p.x,Number.isFinite(level)?level:p.y,p.z))
  }
 }
 update(dt){
  this.clock+=dt
  for(const w of this.waves)w.z+=dt
 }
 apply(o,dt){
  if(o.held||o.body.isSleeping())return
  const b=o.body,p=b.translation()
  if(p.y>5.85)return
  const h=this.height(p.x,p.z)
  if(!Number.isFinite(h)){o.wet=false;return}
  const q=b.rotation(),r=o.r
  const {fraction:sub,offset}=displaced(r,q,h-p.y,o.type==='ball')
  if(sub===0){o.wet=false;return}
  const v=b.linvel()
  if(!o.wet&&v.y<-.85)this.splash(p,Math.min(1.05,.15+Math.abs(v.y)*.093+r.y*.6),!o.fragment)
  o.wet=true
  const lift=buoyancy[o.type]||.7
  const drag=(1-Math.exp(-dt*sub*4.6))/dt
  const vert=(1-Math.exp(-dt*Math.sqrt(sub)*10.4))/dt
  const mass=b.mass()
  const force={x:0,y:mass*9.81*lift*sub,z:0}
  if(offset)b.addForceAtPoint(force,offset.add(p),false)
  else b.addForce(force,false)
  b.addForce({x:-v.x*drag*mass,y:-mass*v.y*vert,z:-v.z*drag*mass},false)
  o.hydro=true
  const w=b.angvel(),friction=Math.exp(-dt*Math.sqrt(sub)*6.81)
  if(Math.abs(w.x)+Math.abs(w.y)+Math.abs(w.z)>.001)b.setAngvel({x:w.x*friction,y:w.y*friction,z:w.z*friction},false)
  if(this.clock>(o.ripple||0)&&sub<.96&&Math.hypot(v.x,v.z)>.36){
   o.ripple=this.clock+.31;this.splash(p,.32)
  }
 }
}
