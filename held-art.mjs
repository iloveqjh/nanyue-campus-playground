// Visible hand and body attachments shared by the portrait and gameplay models.
import * as T from 'three'
import {Forge,graphite,slate,ice,violet,ivory,brass,amber} from './alloy.mjs'
const V=T.Vector3,Q=T.Quaternion,up=new V(0,1,0)
const gloveBlack=0x141920,pad=0x303947
const localTouch=[new V(.038,-.084,.042),new V(.038,-.112,.027),new V(.016,0,0)]
const leftTouch=[new V(-.017,-.055,-.255),new V(-.025,-.08,-.278)]
const basis=(x,y,z)=>new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(new V(...x),new V(...y),new V(...z)))
const humanR=basis([0,0,1],[1,0,0],[0,1,0]),humanL=basis([1,0,0],[0,-1,0],[0,0,-1])
const frogR=basis([-1,0,0],[0,0,1],[0,1,0]),frogL=basis([0,1,0],[-1,0,0],[0,0,1])

// The authored joints are at the wrist. Get the centre of the palm from
// this actor's finger lengths, including the scale of the imported mesh.
export function palmPoint(rig,side){
 const h=rig.nodes['hand_'+side]
 if(rig.airMount)return h.getWorldPosition(new V())
 const finger=rig.nodes['middle_01_'+side]
 const offset=finger?finger.position.clone().multiplyScalar(.715):new V(0,-.058,0)
 return h.localToWorld(offset)
}
function turnHand(rig,side,rotation){
 const right=side==='r',h=rig.nodes['hand_'+side]
 const rel=rig.pet?(right?frogR:frogL):(right?humanR:humanL)
 h.quaternion.copy(h.parent.getWorldQuaternion(new Q()).invert()).multiply(rotation).multiply(rel)
 if(!rig.pet){
  const sign=right?1:-1
  for(const name of ['index','middle','ring','pinky']){
   for(let j=1;j<=3;j++){
    const bone=rig.nodes[name+'_0'+j+'_'+side]
    if(bone)bone.rotation.set(0,0,sign*(j===1?.44:j===2?.88:.52)*(right?1:.82))
   }
  }
 }
}
export function attachHand(rig,shell,id){
 turnHand(rig,'r',shell.quaternion)
 const touch=localTouch[id].clone().multiply(shell.scale).applyQuaternion(shell.quaternion)
 shell.position.copy(palmPoint(rig,'r')).sub(touch)
}
export function supportHand(rig,shell,id,reach){
 const l=rig.nodes.hand_l
 turnHand(rig,'l',shell.quaternion)
 const wrist=l.getWorldPosition(new V()),shift=palmPoint(rig,'l').sub(wrist)
 const root=rig.nodes.upperarm_l.getWorldPosition(new V())
 const mid=rig.nodes.lowerarm_l.getWorldPosition(new V())
 const reachLength=root.distanceTo(mid)+wrist.distanceTo(mid)-.004
 let target=leftTouch[id].clone().multiply(shell.scale).applyQuaternion(shell.quaternion).add(shell.position).sub(shift)
 // Slide along the prop if a shorter forearm cannot reach the nominal rest.
 const axis=new V(0,0,1).applyQuaternion(shell.quaternion)
 const gap=root.clone().sub(target),along=gap.dot(axis)
 const available=Math.sqrt(Math.max(0,reachLength**2-gap.lengthSq()+along**2))
 target.addScaledVector(axis,T.MathUtils.clamp(along-available,0,.162*shell.scale.x))
 // Find a shared pose for both arms. With wide shoulders or short limbs,
 // correcting just the off hand can leave it reaching into empty space.
 if(root.distanceTo(target)>reachLength){
  const right=rig.nodes.hand_r.getWorldPosition(new V()),midR=rig.nodes.lowerarm_r.getWorldPosition(new V())
  const pivot=rig.nodes.upperarm_r.getWorldPosition(new V())
  const span=pivot.distanceTo(midR)+midR.distanceTo(right)-.004
  const offset=target.clone().sub(right),center=root.clone().sub(offset)
  for(let pass=0;pass<6;pass++){
   right.sub(center).clampLength(0,reachLength).add(center)
   right.sub(pivot).clampLength(0,span).add(pivot)
   if(right.distanceTo(center)<=reachLength+.0001)break
  }
  reach(rig,'r',right)
  attachHand(rig,shell,id)
  target=rig.nodes.hand_r.getWorldPosition(new V()).add(offset)
 }
 reach(rig,'l',target)
 turnHand(rig,'l',shell.quaternion)
}

// Characters with paws/fins have no skinned human wrists. Strap a compact
// articulated carrier into the animated torso, with a visible hub at each end.
export function harness(parent,mat){
 const frame=new T.Group();parent.add(frame);frame.visible=false
 const arm=new Forge()
 arm.bar([0,0,0],[0,1,0],.04,graphite,0,.034)
 arm.bar([0,.14,0],[0,.76,0],.049,slate,0,.043)
 arm.bar([0,.21,0],[0,.26,0],.05,brass)
 arm.bar([0,.69,0],[0,.74,0],.046,ice,.54)
 const link=arm.mesh(mat,frame)
 const cap=new Forge()
 cap.orb([0,0,0],[.061,.061,.061],graphite)
 cap.bar([-.025,0,0],[.06,0,0],.053,brass)
 cap.bar([.06,0,0],[.065,0,0],.035,gloveBlack)
 cap.bar([.065,0,0],[.067,0,0],.023,ice,.83)
 const clasp=cap.mesh(mat,frame)
 const belt=new Forge()
 belt.orb([0,0,0],[.16,.117,.145],pad,0,.04)
 belt.orb([.039,.014,0],[.136,.099,.123],slate)
 const base=belt.mesh(mat,frame)
 return {frame,link,base,clasp,fit(rig,shell,i){
  frame.visible=true
  const p=rig.nodes.pelvis,quad=!!rig.nodes.paw_forel
  const fish=['whale','fish'].includes(rig.pet.shape)
  const root=p.localToWorld(new V(quad?-.246:-.219,quad?.082:.038,quad?-.085:0))
  const offset=new V(quad?-.506:fish?-.561:-.527,quad?.17:.10,quad?-.016:.098)
  if(rig.pet.shape==='snake'){offset.y+=.121;offset.x-=.085}
  const anchor=p.localToWorld(offset)
  const scale=i===1?.575:i===2?.541:.646
  shell.scale.setScalar(scale)
  shell.position.copy(anchor).sub(localTouch[i].clone().multiplyScalar(scale).applyQuaternion(shell.quaternion))
  base.position.copy(root);base.quaternion.copy(p.getWorldQuaternion(new Q())).multiply(flip)
  clasp.position.copy(anchor);clasp.quaternion.copy(base.quaternion)
  link.position.copy(root)
  const delta=anchor.clone().sub(root)
  link.scale.y=delta.length();link.quaternion.setFromUnitVectors(up,delta.normalize())
  rig.nodes.hand_r.position.copy(rig.nodes.hand_r.parent.worldToLocal(anchor))
 }}
}
const flip=new Q().setFromAxisAngle(up,Math.PI)

// Model the full sleeves up to the bottom of the first-person viewport.
export function gloves(mat,shell,i){
 const kit=new Forge(),trim=[ice,amber,violet][i],wand=i===2,heavy=i===1
 function sleeve(a,b){
  const at=k=>a.map((u,i)=>u+(b[i]-u)*k)
  kit.bar(a,b,.047,gloveBlack,0,.097,18,.035)
  kit.bar(at(.18),b,.068,slate,0,.106,20,.06)
  kit.bar(at(.17),at(.27),.071,graphite,0,.075)
  kit.bar(at(.238),at(.257),.076,trim,.62)
  kit.bar(at(.33),at(.367),.078,gloveBlack)
  kit.bar(at(.515),at(.544),.088,graphite)
  kit.bar(at(.548),at(.584),.088,ivory)
 }
 const [,y,z]=localTouch[i].toArray(),x=wand?.038:.054
 kit.orb([x,y,z+.006],[.049,.064,.067],gloveBlack,0,.03)
 kit.orb([x+.026,y+.018,z+.018],[.031,.054,.05],pad,0,.09)
 for(let n=0;n<4;n++){
  const row=y+.038-n*.024
  kit.bar([x+.009,row,z-.027],[x-.055,row,z-.056],.0142,pad,0,.0131,10,.04)
  kit.orb([x-.055,row,z-.056],[.015,.0138,.015],pad,0,.05)
  kit.bar([x-.055,row,z-.056],[x-.076,row,z-.025],.0134,gloveBlack,0,.0125)
 }
 kit.bar([x+.003,y+.01,z+.039],[-.013,y+.048,z+.041],.021,pad,0,.018)
 kit.orb([-.014,y+.048,z+.041],[.019,.019,.02],pad)
 sleeve([x+.008,y-.019,z+.024],[.237,y-.328,.264])
 if(!wand){
  const [,h,d]=leftTouch[i].toArray(),w=heavy?.136:.075
  kit.orb([-.021,h,d],[.083,.04,.076],gloveBlack,0,.03)
  sleeve([-.055,h-.013,d+.036],[-.43,-.438,.116])
  for(let n=0;n<4;n++){
   const s=d+.047-n*.029
   kit.bar([.004,h,s],[w,h+.042,s-.009],.017,pad,0,.015,12,.08)
   kit.bar([w,h+.042,s-.009],[w+.006,h+.082,s-.013],.016,gloveBlack,0,.014)
   kit.orb([w+.006,h+.082,s-.013],[.014,.017,.014],gloveBlack)
  }
  kit.bar([-.054,h,d+.047],[-w-.019,h+.082,d+.035],.026,pad,0,.019,14,.05)
  kit.orb([-w-.019,h+.082,d+.035],[.019,.024,.018],gloveBlack)
 }
 return kit.mesh(mat,shell)
}