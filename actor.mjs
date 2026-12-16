import * as T from 'three'
import {Shape} from './models.mjs'
import {FOOT} from './physics.mjs'
import {clamp} from './packet.mjs'
import {upper,sleeve,hand} from './avatar-tailor.mjs'
const V=T.Vector3,PI=Math.PI,DOWN=new V(0,-1,0)
const sat=x=>clamp(x,0,1)
export class Student{
 constructor(paint,shader){
  const joint=(parent,x=0,y=0,z=0)=>{
   const g=new T.Group();if(parent)parent.add(g);g.position.set(x,y,z);return g
  }
  const draw=(g,fn)=>{const s=new Shape(paint);fn(s);const m=new T.Mesh(s.mesh(),shader);g.add(m);return m}
  this.group=joint(null);this.group.name='校园访客'
  this.yaw=0
  // Only close-up arms for the physics tools use this geometry. All third
  // person parts now live on the selected skinned rig.
  this.firstArms=joint(null)
  this.firstArms.visible=false
  this.sleeves=[-1,1].map(side=>{
   const arm=joint(this.firstArms,side*.208,0,.062),fore=joint(arm,0,-.293)
   draw(arm,s=>upper(s,side))
   draw(fore,s=>sleeve(s,side))
   const wrist=joint(fore,0,-.26)
   draw(wrist,s=>hand(s,side))
   return {side,arm,fore}
  })
  this.shadow=new T.Mesh(new T.PlaneGeometry(1.07,.791),new T.ShaderMaterial({
   transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,uniforms:{alpha:{value:.36}},
   vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 st;uniform float alpha;void main(){vec2 v=(st-.5)*2.;gl_FragColor=vec4(.015,.025,.032,alpha*(1.-smoothstep(.0,1.,dot(v,v))));}'
  }))
  this.shadow.rotation.x=-PI/2
 }
 holdBall(ball,cam,first){
  this.firstArms.visible=first&&!!ball
  if(!ball||!first)return
  const base=this.firstArms
  if(first){
   base.quaternion.copy(cam.quaternion)
   base.position.set(0,-.31,0).applyQuaternion(cam.quaternion).add(cam.position)
  }
  base.updateWorldMatrix(true,false)
  const target=base.worldToLocal(ball.clone())
  // Solve both arms against the live ball, with elbows kept below the hands.
  for(const {arm,fore,side} of this.sleeves){
   const reach=target.clone().add(new V(side*.154,-.043,.012)).sub(arm.position)
   const length=clamp(reach.length(),.072,.581)
   reach.normalize()
   const pole=new V(side*.45,-1,.04)
   pole.addScaledVector(reach,-pole.dot(reach)).normalize()
   const elbowDistance=(.293**2-.291**2+length**2)/(2*length)
   const mid=reach.clone().multiplyScalar(elbowDistance)
   mid.addScaledVector(pole,Math.sqrt(Math.max(0,.293**2-elbowDistance**2)))
   const tip=reach.clone().multiplyScalar(length).sub(mid)
   arm.quaternion.setFromUnitVectors(DOWN,mid.normalize())
   tip.normalize().applyQuaternion(arm.quaternion.clone().invert())
   fore.quaternion.setFromUnitVectors(DOWN,tip)
  }
 }
 followThrough(cam,first,elapsed){
  if(!first||elapsed<0||elapsed>.46)return
  const t=elapsed/.46,stretch=Math.sin(Math.min(1,t*2.51)*PI*.5),ease=sat((t-.41)/.59)
  if(first){
   this.firstArms.visible=true;this.firstArms.quaternion.copy(cam.quaternion)
   this.firstArms.position.set(.03,-.28-.49*ease,.025).applyQuaternion(cam.quaternion).add(cam.position)
  }
  for(const {arm,fore,side} of this.sleeves){
   arm.visible=true
   arm.rotation.set(.85+.86*stretch-1.83*ease,0,side*(.13+.11*t))
   fore.rotation.set(.96-.75*stretch,0,-.21*side)
  }
 }
 pose(sim,dt,heading,third){
  this.group.visible=third;this.shadow.visible=third&&!sim.swim
  if(!third)return
  this.yaw+=Math.atan2(Math.sin(heading-this.yaw),Math.cos(heading-this.yaw))*(1-Math.exp(-17*dt))
  this.group.position.copy(sim.pos);this.group.position.y-=FOOT+.018
  this.group.rotation.y=this.yaw
  if(sim.swim)return
  const ground=sim.ray(sim.pos,DOWN,3,true)
  if(ground){this.shadow.position.copy(ground.p);this.shadow.position.y+=.014;this.shadow.material.uniforms.alpha.value=.405*sat(1-(ground.distance-FOOT)*.66)}
  else this.shadow.visible=false
 }
}
