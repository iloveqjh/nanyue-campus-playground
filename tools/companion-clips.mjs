// Frame sampling is shared by the animation export and the pose regression test.
// Bones are local. Capsule translation is deliberately left to the game / DCC.
import {MathUtils} from 'three'
const {smoothstep:ss}=MathUtils
const tau=2*Math.PI
export const clips=[
 ['01_Idle',120,0,0,0],['02_Walk',30,1,.36,0],['03_Run',20,1,1,0],
 ['04_Laugh',96,0,0,0],['05_LieDown',27,0,0,0],['06_Prone',90,0,0,1],
 ['07_Crawl',32,1,.75,1],['08_Chuckle',96,0,0,1],
 ['09_GetUp',27,0,0,1],['10_Jump',34,0,0,0],['11_Swim',68,2,.98,0],['12_Cradle',90,0,0,0]
]
export const fps=30
export function sample(actor,spec,frame){
 const [name,count,cycles,stride,prone]=spec
 const f=frame/count,t=f*count/fps
 const phase=f*tau*cycles
 let low=prone,air=0,swim=0,laugh=0
 const e=t-.092
 if(name.endsWith('Laugh')||name.endsWith('Chuckle'))laugh=ss(e,0,.231)*(1-ss(e,2.28,2.94))
 if(name.endsWith('LieDown'))low=ss(f,.02,.99)
 if(name.endsWith('GetUp'))low=1-ss(f,.02,.99)
 if(name.endsWith('Jump'))air=ss(f,.065,.333)*(1-ss(f,.696,.952))
 if(name.endsWith('Swim'))swim=1
 const blink=(count>=85||name.endsWith('Swim'))?Math.max(0,1-Math.abs(f*count-count*.625)/2.75):0
 // Use a periodic clock for secondary movement, so a looping step never pops.
 const timecode=name.endsWith('Swim')?tau*2*f/5.54:1.1+.149*Math.sin(f*tau)+.58*(1-Math.cos(f*tau))*Math.min(1,count/84)
 const root=actor.nodes.root
 root.position.set(0,0,0)
 actor.animate(timecode,phase,stride,low,laugh,e,air,swim,blink,name.endsWith("Cradle")?0:null)
 if(name.endsWith('Jump')){
  const x=MathUtils.clamp((f-.139)/.723,0,1)
  root.position.y=4*x*(1-x)*.492
 }
 if(name.endsWith('Swim')){
  // Repeat the hand stroke exactly, including the secondary head and tail sway.
  const fade=ss(f,.858,1)
  if(fade>0){
   const before=actor.bones.map(b=>[b.position.clone(),b.quaternion.clone(),b.scale.clone()])
   const weights=actor.mesh.morphTargetInfluences.slice()
   actor.animate(0,0,stride,low,laugh,0,air,swim,0)
   actor.bones.forEach((b,i)=>{
    b.position.lerp(before[i][0],1-fade)
    b.quaternion.slerp(before[i][1],1-fade)
    b.scale.lerp(before[i][2],1-fade)
   })
   actor.mesh.morphTargetInfluences.forEach((w,i,a)=>a[i]=MathUtils.lerp(weights[i],w,fade))
  }
 }
 actor.g.updateMatrixWorld(true)
}