// Terrain-independent retarget layer for the upright human rig.
// The reference T-pose has plumb legs. The fitted avatars have different
// pelvis widths, splayed thighs, tibia offsets and shoe soles. Copying only
// the source rotations leaves the feet apart even while running.
import {Vector3 as V,Quaternion as Q,MathUtils} from 'three'
const {smoothstep:ss,lerp,clamp}=MathUtils
const {sin,cos,PI,hypot,sqrt}=Math
const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1),TAU=2*PI
const first=new Q(),next=new Q(),local=new Q(),aim=new Q(),basis=new Q(),rot=new Q(),zero=new Q()
const line=new V(),knee=new V(),pole=new V(),hip=new V(),ray=new V()
function orient(b,q,k){b.quaternion.slerp(q,k)}
function relative(b,parent,target,k){
 orient(b,local.copy(parent).invert().multiply(target),k)
}
function limb(n,tag,side){
 const joint=k=>n[k+'_'+tag]
 const shin=joint('calf'),heel=joint('foot'),toe=joint('ball')
 const a=shin.position.length(),b=heel.position.length()
 return {
  side,thigh:joint('thigh'),shin,heel,toe,
  shoulder:joint('clavicle'),upper:joint('upperarm'),elbow:joint('lowerarm'),wrist:joint('hand'),
  a,b,reach:a+b,top:shin.position.clone().normalize(),lower:heel.position.clone().normalize(),
  ground:new V(),pitch:0,amount:0
 }
}
function leg(d,root,k){
 const {thigh,shin,heel,toe,a,b,side,ground,pitch}=d
 hip.copy(thigh.position).applyQuaternion(root.quaternion).add(root.position)
 line.subVectors(ground,hip)
 const length=clamp(line.length(),Math.abs(a-b)+.001,d.reach*.9997)
 line.normalize()
 pole.set(.055*side,0,1).addScaledVector(line,-(.055*side*line.x+line.z)).normalize()
 const reach=(a*a-b*b+length*length)/(2*length)
 knee.copy(line).multiplyScalar(reach).addScaledVector(pole,sqrt(Math.max(0,a*a-reach*reach)))
 first.setFromUnitVectors(d.top,ray.copy(knee).normalize())
 next.setFromUnitVectors(d.lower,ray.copy(line).multiplyScalar(length).sub(knee).normalize())
 relative(thigh,root.quaternion,first,k)
 relative(shin,first,next,k)
 aim.setFromAxisAngle(Y,.052*side).multiply(rot.setFromAxisAngle(X,pitch))
 relative(heel,next,aim,k)
 orient(toe,rot.setFromAxisAngle(X,-Math.max(0,pitch)*d.amount),k)
}
function arms(d,rig,weight,stride,run,fast){
 const {upper,elbow,wrist,shoulder,side}=d
 // Opposite the supporting leg, in a narrow arc clear of the hip.
 const v=rig.speed
 const a=side*stride
 const swing=-(.145+.331*run)+(.317+.435*run+.195*fast)*a
 const bend=.27+1.015*run+.15*fast+.098*a
 const out=.19+.043*run+.038*Math.max(0,-a)
 orient(shoulder,zero,weight*.86)
 first.setFromAxisAngle(X,-swing).multiply(rot.setFromAxisAngle(Z,-side*(PI*.5-out)))
 next.setFromAxisAngle(X,-swing-bend).multiply(rot.setFromAxisAngle(Z,-side*(PI*.5-.029+.183*run+.054*a)))
 aim.copy(basis).multiply(shoulder.quaternion)
 relative(upper,aim,first,weight)
 relative(elbow,first,next,weight)
 orient(wrist,rot.setFromAxisAngle(X,-.053*side*Math.min(v,1)),weight*.91)
}
export class Stride{
 constructor(rig,parts){
  this.rig=rig
  // Effective sole offsets (m) measured on the weighted shoes in
  // test-gait. Boot toes extend farther past the last joint.
  const trainer=parts.some(p=>p.name==='shoes02')
  this.pad=trainer ? .0055 : parts.some(p=>p.name==='shoes01') ? .005 : 0
  this.toeRoll=parts.some(p=>p.name==='toigo_ankle_boots_male') ? .024 : trainer ? .004 : .009
  this.limbs=[limb(rig.nodes,'l',1),limb(rig.nodes,'r',-1)]
  this.scale=this.limbs[0].reach*rig.ratio/.857
 }
 cadence(speed){
  const v=speed/this.scale
  return (.79+.254*Math.min(v,1.65)+.132*Math.max(0,v-1.65))/Math.sqrt(this.scale)
 }
 apply(time){
  const r=this.rig,n=r.nodes,p=n.pelvis,ratio=r.ratio
  const v=r.speed,move=ss(v,.03,.96),run=ss(v,1.61,3.27),fast=ss(v,3.92,6.46)
  const k=1-ss(r.air,0,.854)
  if(k<.001)return
  const stride=v/this.cadence(v)/ratio
  // Phase zero is heel strike. During support the foot moves backwards
  // at the exact speed of the capsule. The pelvis drops in running stance.
  const stance=Math.min(.604-.299*run-.091*fast,(.786+.045*run)*this.limbs[0].reach/Math.max(stride,.01))
  const a=(r.phase-.5*stance)*TAU,twist=sin(a),wave=cos(2*a)
  const h=this.limbs[0].reach,sole=(r.sole+this.pad)/ratio
  const sway=(.037-.026*run)*h*move
  const idle=sin(time*1.925)*.0022
  const yaw=(.116+.043*run)*twist*move
  const tilt=-(.04+.015*run)*cos(a)*move
  const height=sole+h*(.989-.042*move-.074*run+.01*fast+wave*move*(.032-.088*run))
  const follow=Math.max(move,.862)*k
  const lean=.021+.022*move+.121*run+.087*fast
  p.position.x=lerp(p.position.x,cos(a)*sway,follow)
  p.position.z=lerp(p.position.z,r.center.z,follow)
  orient(p,first.setFromAxisAngle(Y,yaw).multiply(rot.setFromAxisAngle(Z,tilt)),follow)
  let floor=height-this.limbs[0].thigh.position.y+idle*(1-move)
  for(const d of this.limbs){
   const s=(r.phase+(d.side<0?.5:0))%1
   const swing=s>stance, u=swing?(s-stance)/(1-stance):s/stance
   const toe=.39+.43*run+.12*fast,heel=.173-.114*run
   const angle=swing?toe*(1-ss(u,.106,.71))-heel*ss(u,.62,.94):
    toe*ss(u,.6,1)-heel*(1-ss(u,0,.25))
   const push=move*angle
   const roll=Math.max(push,0)
   const rise=roll>0?(d.toe.position.z+this.toeRoll)*sin(roll)+d.toe.position.y*(1-cos(roll)):.057*Math.sin(-push)
   const flight=swing?move*h*(.084+.26*run+.13*fast)*sin(PI*u)**2*(1+.552*cos(PI*u)):0
   const slide=swing?(ss(u,0,1)-.5)*stance-u*(1-u)*(1-2*u)*(1-stance):(.5-u)*stance
   const wider=(.175-.084*move-.028*run)*h
   const x=d.side*wider,z=slide*stride+(.016-.009*run)*move+(1-move)*.054*d.side
   d.ground.set(x,sole+rise+flight,z)
   d.pitch=push
   d.amount=swing?.76*(1-ss(u,0,.14)):.76
   if(!swing||u<.22||u>.78){
    hip.copy(d.thigh.position).applyQuaternion(p.quaternion)
    const dx=x-hip.x-p.position.x,dz=z-hip.z-p.position.z
    const limit=d.ground.y-hip.y+sqrt(Math.max(.43*d.reach*d.reach,d.reach*d.reach*.996-dx*dx-dz*dz))
    const active=swing?ss(Math.abs(u-.5),.28,.5):1
    floor=lerp(floor,Math.min(floor,limit),active)
   }
  }
  p.position.y=lerp(p.position.y,floor,follow)
  // Counter-rotate the shoulders and stabilise the head relative to the
  // horizon. Hand poses from the equipped item are applied afterwards.
  for(const [bone,part] of [[n.spine_01,.28],[n.spine_02,.29],[n.spine_03,.43]]){
   first.setFromAxisAngle(X,part*lean)
    .multiply(rot.setFromAxisAngle(Y,-1.91*yaw*part))
    .multiply(rot.setFromAxisAngle(Z,-.79*tilt*part))
   orient(bone,first,k*move)
  }
  orient(n.neck_01,first.setFromAxisAngle(X,-lean*.5).multiply(rot.setFromAxisAngle(Y,.428*yaw)),k*move)
  orient(n.head,first.setFromAxisAngle(X,-lean*.29).multiply(rot.setFromAxisAngle(Y,.32*yaw)),k*move*.962)
  basis.copy(p.quaternion).multiply(n.spine_01.quaternion).multiply(n.spine_02.quaternion).multiply(n.spine_03.quaternion)
  for(const d of this.limbs){
   leg(d,p,k)
   arms(d,r,k*(.75+.25*move),twist*move,run,fast)
  }
 }
}