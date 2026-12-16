import * as T from 'three'
import {gloves,attachHand,supportHand,harness} from './held-art.mjs'
import {Forge,lacquer,graphite as ink,slate,ivory,brass,amber,ice,violet} from './alloy.mjs'
const PI=Math.PI,HALF=PI/2,WHITE=0xfffce0
const kits=[blaster,comet,oracle]
function blaster(base,spin){
 base.box([0,.028,-.11],[.146,.149,.438],ink,.025)
 base.box([0,-.026,.026],[.087,.223,.108],slate,.018,[-.29,0,0])
 base.box([0,.113,-.069],[.071,.027,.29],0x314056,.006)
 for(const side of [-1,1]){
  base.box([side*.079,.061,-.09],[.031,.085,.342],ivory,.012)
  base.box([side*.097,.061,-.11],[.009,.021,.209],ink,.003)
  base.box([side*.102,.061,-.092],[.006,.008,.151],ice,.001,null,1)
  base.box([side*.056,.062,-.446],[.04,.063,.31],slate,.012,[0,-side*.052,0])
  base.box([side*.058,.105,-.423],[.031,.021,.226],0x68c8ba,.006)
  base.line([[side*.07,.033,.061],[side*.093,.017,-.17],[side*.082,.023,-.34],[side*.05,.037,-.57]],.009,ice,.75)
  for(let i=0;i<4;i++)base.box([side*.098,.087,-.223-i*.016],[.008,.023,.007],ink,.002,[-.45,0,0])
 }
 base.bar([0,.06,-.18],[0,.06,-.641],.049,0x316172,.24,.025)
 base.bar([0,.06,-.51],[0,.06,-.67],.026,ice,1,.019)
 for(let j=0;j<3;j++)base.ring([0,.059,-.576-j*.038],.067-j*.011,.008,j===1?ice:ivory,j===1?.86:0)
 base.box([0,.053,.109],[.111,.084,.017],ivory,.006)
 base.box([0,.053,.12],[.089,.05,.019],ink,.003)
 base.gem([0,.055,.135],[.021,.017,.01],ice,1)
 base.ring([0,.139,-.073],.038,.009,ink,0,null,null,PI)
 for(let i=0;i<3;i++){
  const a=i*PI*2/3
  spin.gem([.09*Math.cos(a),.09*Math.sin(a),0],[.014,.026,.079],ice,.8,[0,0,a])
 }
 spin.ring([0,0,0],.082,.006,brass,.21)
 return {spin:[0,.06,-.405],tip:[0,.06,-.665]}
}
function comet(base,spin){
 // A comet surrounded by a segmented shell and floating alignment rings.
 const y=.096
 base.bar([0,y,.34],[0,y,-.63],.139,ink,0,.118,24)
 base.bar([0,y,.324],[0,y,.389],.156,slate,0,.128,20)
 base.bar([0,y,.392],[0,y,.396],.106,0x321f24,.27,.103)
 base.ring([0,y,.396],.091,.012,amber,.92)
 base.ring([0,y,.397],.065,.006,amber,1)
 base.gem([0,y,.398],[.045,.045,.018],WHITE,1)
 for(const [i,z] of [.28,.163,-.184,-.32,-.571,-.655].entries()){
  base.bar([0,y,z+.032],[0,y,z-.012],.157,i%2?0xcf5728:slate,0,.157,16)
  base.ring([0,y,z-.018],.152,.009,i%2?brass:amber,i%2?.18:1)
 }
 for(let i=0;i<8;i++){
  const a=PI*i/4,x=.136*Math.cos(a),v=.136*Math.sin(a)
  base.box([x,y+v,.008],[.041,.095,.315],i%2?0xd35f32:ivory,.009,[0,0,a])
  base.box([x*1.17,y+v*1.17,.008],[.01,.034,.228],ink,.004,[0,0,a])
  base.box([x*1.21,y+v*1.21,.008],[.009,.013,.19],amber,.003,[0,0,a],1)
  base.box([x*.91,y+v*.91,-.441],[.044,.075,.217],slate,.009,[0,0,a])
  if(i%2===0){
   spin.gem([x*1.39,v*1.39,.011],[.02,.038,.125],0xf27b31,.45,[0,0,a])
   spin.gem([x*1.44,v*1.44,-.026],[.013,.016,.083],0xffe792,1,[0,0,a])
  }
 }
 base.bar([0,y,-.672],[0,y,-.762],.146,0x8a402e,0,.182,16)
 base.ring([0,y,-.766],.17,.016,amber,.96)
 base.ring([0,y,-.788],.132,.007,WHITE,1)
 base.box([0,-.072,.02],[.086,.163,.128],ink,.018)
 base.box([-.141,.22,-.126],[.118,.082,.162],ink,.015)
 base.box([-.14,.219,-.036],[.097,.062,.018],0x43202e,.003)
 for(let i=0;i<3;i++)base.box([-.164+i*.024,.218,-.023],[.015,.032,.007],amber,.002,null,1)
 spin.ring([0,0,0],.18,.006,amber,.75)
 return {spin:[0,y,-.474],tip:[0,y,-.793]}
}
function oracle(base,spin){
 const Y=.821
 base.bar([0,-.712,0],[0,.574,0],.019,ink,.04,.025,12)
 base.bar([0,-.128,0],[0,.183,0],.029,0x4e357a,0,.028)
 for(const y of [-.681,-.538,-.118,.169,.308,.485,.538])base.ring([0,y,0],.029,.009,brass,.15,[HALF,0,0])
 base.gem([0,-.72,0],[.037,.089,.037],violet,.87)
 for(const side of [-1,1]){
  base.line([[0,.421,0],[.039*side,.558,0],[.184*side,.669,0],[.209*side,.834,0],[.106*side,1.017,0]],.016,brass,.15)
  base.line([[.016*side,.132,0],[.036*side,.423,0],[.044*side,.607,0],[.126*side,.708,0],[.149*side,.812,0]],.007,violet,1)
  base.gem([side*.108,1.009,0],[.022,.085,.019],WHITE,.86,[0,0,side*.58])
  base.gem([side*.212,.81,0],[.044,.081,.028],0xb98dff,.67)
 }
 base.gem([0,Y,0],[.067,.146,.068],0xb486ff,.88)
 base.ring([0,Y,0],.132,.005,0xffe49c,.8,[0,.32,0])
 for(let i=0;i<6;i++){
  const a=i*PI/3
  spin.gem([Math.cos(a)*.167,Math.sin(a)*.167,0],[.011,.036,.018],0xe9c8ff,.98,[0,0,a-HALF])
 }
 spin.ring([0,0,0],.167,.003,violet,1)
 return {spin:[0,Y,0],tip:[0,Y,0]}
}
export class Arsenal {
 constructor(game){
  this.g=game
  this.group=new T.Group();game.scene.add(this.group)
  game.world.extras.push(this.group)
  this.models=kits.map((kit,i)=>{
   const base=new Forge(),spin=new Forge(),mat=lacquer(game.world)
   const cfg=kit(base,spin),shell=base.mesh(mat,this.group),halo=spin.mesh(mat,shell)
   halo.position.set(...cfg.spin)
   const tip=new T.Object3D()
   tip.position.set(...cfg.tip);shell.add(tip)
   const hand=gloves(mat,shell,i)
   return {shell,halo,tip,hand,mat}
  })
  this.carrier=harness(this.group,this.models[0].mat)
  this.group.visible=false;this.swap=0;this.last=-1
 }
 mount(i,dt,t,kick,slash,focus){
  const g=this.g,fp=!g.student.group.visible
  this.group.visible=i>=0&&!g.trials.rolling&&!g.cast.active&&!g.walkers?.conversing
  if(!this.group.visible)return
  if(i!==this.last){this.swap=1;this.last=i}
  this.swap=T.MathUtils.damp(this.swap,0,18,dt)
  const {shell,halo,tip,mat,hand}=this.models[i],c=g.camera
  for(const m of this.models)m.shell.visible=m.shell===shell
  const wand=i===2,heavy=i===1
  const slice=wand&&slash<.72?Math.sin(PI*slash/.72):0
  if(wand)halo.rotation.set(.36+Math.sin(2*t)*.55,t*1.8,t*2.7)
  else halo.rotation.z+=dt*(3.6+17*kick)*(heavy?.81:1.3)
  mat.uniforms.energy.value=.676+.061*Math.sin(t*3.24)+kick*.84
  this.carrier.frame.visible=false
  hand.visible=fp
  const bob=Math.min(1,(g.speed||0)*.25)
  if(fp){
   const at=heavy?[.245,-.167,-.554]:wand?[.212,-.185,-.507]:[.176,-.108,-.466]
   const scale=heavy?.463:wand?.459:.651
   shell.position.set(at[0]*(1-.24*focus)+bob*Math.cos(t*9)*.006-slice*.195,
    at[1]+Math.sin(t*2)*.003+Math.sin(t*17)*.008*bob-.28*this.swap+.018*kick,
    at[2]+kick*.045-.025*focus)
   const fit=Math.min(1,Math.tan(c.fov*Math.PI/360)/.61)
   shell.position.x*=Math.min(1,c.aspect/1.35)*fit
   shell.position.y*=fit
   const clearance=Math.max(1,c.near/.142)
   shell.position.multiplyScalar(clearance).applyQuaternion(c.quaternion).add(c.position)
   shell.quaternion.copy(c.quaternion)
   shell.rotateY((heavy?.245:.176)-focus*.065);shell.rotateX((wand?-.31:.11)+kick*.099-this.swap*.72-slice*1.24)
   shell.rotateZ((wand?-.155:-.091)+slice*.8+this.swap*.44)
   shell.scale.setScalar(scale*clearance*Math.min(1,.625+c.aspect*.29))
  }else{
   const actor=g.cast.actor
   const facing=g.student.yaw
   const yaw=facing+T.MathUtils.clamp(Math.atan2(Math.sin(g.yaw-facing),Math.cos(g.yaw-facing)),-.38,.38)
   const pitch=T.MathUtils.clamp(g.pitch,-.82,.88)
   const frame=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,0,'YXZ'))
   shell.quaternion.copy(frame)
   if(wand){
    shell.quaternion.setFromEuler(new T.Euler(-.18+pitch*.42-slice*1.46,yaw,-.33+slice*.74,'YXZ'))
   }else{
    shell.rotateX(kick*.102-.19*this.swap);shell.rotateZ(-.064)
   }
   if(actor.airMount)this.carrier.fit(actor,shell,i)
   else{
    const frog=!!actor.pet
    const center=actor.nodes.upperarm_r.getWorldPosition(new V()).lerp(actor.nodes.upperarm_l.getWorldPosition(new V()),.5)
    // The rounded companion has a deep belly and shorter arms. Keep its
    // compact prop to the outside of its right shoulder during turns.
    if(frog){
     const size=actor.nodes.upperarm_r.getWorldPosition(new V()).distanceTo(center)/.264
     const offset=wand?new V(.431-.097*slice,-.161+.144*slice,-.246-.128*slice):
      new V(heavy?.417:.341,-.083-this.swap*.055,-.333+kick*.029)
     const pose=new T.Quaternion().setFromEuler(new T.Euler(pitch*.53,facing,0,'YXZ'))
     reach(actor,'r',center.add(offset.multiplyScalar(size).applyQuaternion(pose)))
     shell.scale.setScalar(size*(heavy?.552:wand?.739:.692))
    }else{
     const offset=wand?new V(.341-.38*slice,-.222+.107*slice,-.26-.15*slice):
      new V(heavy?.19:.146,(heavy?-.128:-.102)-this.swap*.068,-.267+kick*.029)
     reach(actor,'r',center.add(offset.applyQuaternion(frame)))
     shell.scale.setScalar(heavy?.786:wand?.898:.887)
    }
    attachHand(actor,shell,i)
    if(!wand&&!frog)supportHand(actor,shell,i,reach)
   }
  }
  tip.updateWorldMatrix(true,false);this.tip=tip
 }
}


// Two-bone IK keeps the hands on the presentation prop across human and mascot body sizes.
const V=T.Vector3,negZ=new V(0,0,-1)
export function reach(rig,side,goal){
 const n=rig.nodes,arm=n['upperarm_'+side],elbow=n['lowerarm_'+side],hand=n['hand_'+side]
 if(rig.airMount){
  hand.position.copy(goal);hand.parent.worldToLocal(hand.position)
  return
 }
 const root=arm.getWorldPosition(new V()),mid=elbow.getWorldPosition(new V()),tip=hand.getWorldPosition(new V())
 const a=root.distanceTo(mid),b=mid.distanceTo(tip),line=goal.clone().sub(root)
 const length=T.MathUtils.clamp(line.length(),Math.abs(a-b)+.001,a+b-.001)
 line.normalize()
 const down=new V(side==='l'?.58:-.58,-1,-.21).applyQuaternion(rig.g.getWorldQuaternion(new T.Quaternion()))
 down.addScaledVector(line,-line.dot(down)).normalize()
 const x=(length*length+a*a-b*b)/(2*length)
 const bend=root.clone().addScaledVector(line,x).addScaledVector(down,Math.sqrt(Math.max(0,a*a-x*x)))
 function face(joint,end,want){
  const now=joint.getWorldPosition(new V()),q=joint.parent.getWorldQuaternion(new T.Quaternion()).invert()
  const v=end.getWorldPosition(new V()).sub(now).applyQuaternion(q).normalize()
  const w=want.clone().sub(now).applyQuaternion(q).normalize()
  joint.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(v,w))
 }
 face(arm,elbow,bend);face(elbow,hand,goal)
}
// Portrait models share the exact same equipment meshes as play.
export function displaySet(scene,world){
 const mat=lacquer(world,true),carrier=harness(scene,mat)
 const items=kits.map(kit=>{
  const base=new Forge(),spin=new Forge()
  const cfg=kit(base,spin),shell=base.mesh(mat,scene),halo=spin.mesh(mat,shell)
  halo.position.set(...cfg.spin)
  return {shell,halo}
 })
 const iris=new Forge(),rim=new Forge()
 for(const [r,w,c] of [[.516,.003,ice],[.551,.0018,ivory],[.659,.0013,brass]])iris.ring([0,0,0],r,w,c,.73)
 for(let j=0;j<48;j++){
  const a=PI*j/24,v=[Math.cos(a),Math.sin(a)]
  const major=j%4===0
  rim.bar([v[0]*.562,v[1]*.562,0],[v[0]*(major?.635:.579),v[1]*(major?.635:.579),0],major?.0036:.0013,major?ice:ivory,.8)
  if(major)rim.gem([v[0]*.644,v[1]*.644,0],[.012,.025,.006],ivory,.82,[0,0,a+HALF])
 }
 for(let j=0;j<6;j++){
  const a=j*PI/3
  iris.ring([0,0,0],.732,.005,ice,.53,[0,0,a],null,.368)
  iris.ring([0,0,0],.739,.002,brass,.84,[0,0,a+.19],null,.718)
 }
 const ring=iris.mesh(mat,scene),dials=rim.mesh(mat,scene)
 const lights=new T.BufferGeometry()
 const values=[]
 for(let j=0;j<129;j++)values.push(Math.sin(j*4.2)*(.57+.59*(j%5)/5),Math.cos(j*2.71)*1.21,-.21+.29*Math.sin(j))
 lights.setAttribute('position',new T.Float32BufferAttribute(values,3))
 const dust=new T.Points(lights,new T.PointsMaterial({color:0xa9fff3,size:.0054,opacity:.74,transparent:true,depthWrite:false}))
 scene.add(dust)
 return (rig,t,home,intro)=>{
  ring.visible=dials.visible=dust.visible=home&&intro===2
  carrier.frame.visible=false
  for(const m of items)m.shell.visible=false
  if(!home)return
  if(intro<0){rig.nodes.head.rotateY(.198);return}
  const j=intro
  const {shell,halo}=items[j]
  shell.visible=true
  const h=rig.height
  ring.position.set(.014,h*.731,-.398);dials.position.copy(ring.position)
  ring.rotation.set(.09,-.29,t*.051)
  dials.rotation.set(.09,-.29,-t*.085)
  dust.position.y=h*.697;dust.rotation.z=t*.071
  halo.rotation.z=t*1.221
  rig.mix('carry',t,.57,true)
  rig.nodes.head.rotateY(.255)
  const at=(x,y,z)=>new V(x,h*y+.012*Math.sin(t*2),z).applyQuaternion(rig.g.quaternion)
  const wand=j===2,heavy=j===1
  const wrist=rig.pet?at(-.368,.633,.344):wand?at(-.286,.62,.193):at(-.102,.637,heavy?.31:.284)
  reach(rig,'r',wrist)
  if(wand){
   shell.quaternion.copy(rig.g.quaternion)
   shell.rotateZ(.096);shell.rotateX(.075);shell.scale.setScalar(.808)
  }else{
   const dir=new V(1,heavy?.39:.475,.078).normalize().applyQuaternion(rig.g.quaternion)
   shell.quaternion.setFromUnitVectors(negZ,dir)
   shell.scale.setScalar(heavy?.68:.91)
  }
  if(rig.airMount){
   shell.quaternion.copy(rig.g.quaternion);shell.rotateY(Math.PI)
   shell.rotateX(wand?-.15:.12)
   carrier.fit(rig,shell,j)
  }else{
   if(rig.pet)shell.scale.multiplyScalar(.81)
   attachHand(rig,shell,j)
   if(!rig.pet){
    if(wand)reach(rig,'l',at(.235,.561,.143))
    else supportHand(rig,shell,j,reach)
   }
  }
 }
}
