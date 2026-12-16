import * as T from 'three'
import {Companion} from './companion.mjs'
import {family} from './family-data.mjs'
import {makeKin,fours} from './kin-shape.mjs'
import {side,signs} from './creature-kit.mjs'
const pi=Math.PI,tau=pi*2
const {smoothstep:ss,lerp}=T.MathUtils
const {sin,cos,abs,max,min}=Math
// Different forms share an interface with the student rig, not its leg count.
export class Kin extends Companion {
 constructor(world,opt){
  const spec=family[opt.id]
  super(world,{...opt,model:makeKin(spec)})
  this.airMount=true
  this.focus=spec.shape==='egg'?.613:this.bind.head.y
  this.animate(0,0,0,0,0,0,0,0,0)
 }
 equip(finish,portrait=false){
  super.equip(finish,portrait)
  if(this.wings)this.wings.mesh.position.set(0,.104,-.195)
 }
 animate(t,phase,stride,low,active,e,air,swim,blink){
  const n=this.nodes,p=n.pelvis,h=n.head,b=this.bind,kind=this.pet.shape
  const step=ss(stride,.013,.529),down=low*(1-air)*(1-swim)
  const move=sin(phase),bob=.013*sin(3.69*t),toss=sin(7.74*e),tick=sin(14.143*e)
  const four=fours[kind],aquatic=kind==='fish'||kind==='whale',snake=kind==='snake'
  const smallFrog=kind==='bunny',egg=kind==='egg',bird=kind==='bird',mouse=kind==='mouse'
  const bow=active*(.63+.37*toss)
  const close=max(blink,active*ss(cos(6*e-.659),.46,.986))
  this.u.blink.value=close
  n.root.rotation.set(0,0,0);n.root.position.set(0,0,0)
  p.position.copy(b.pelvis);h.position.copy(b.head).sub(b.pelvis)
  p.rotation.set(.027*step,.076*step*move,.012*sin(t*2)+step*.047*move)
  p.scale.set(1,1,1);n.spine_03.rotation.set(0,0,0)
  h.rotation.set(.038*sin(t*2.41)-.059+.041*move*step,.168*sin(t*.87)-.053*move*step,.053*sin(t*1.71))
  for(const k of signs){
   const id=side(k),eye=n['eye_'+id],lid=n['lid_'+id]
   eye.rotation.y=.124*sin(t*1.621)+.061*cos(t*.961)
   eye.scale.set(1-close*.64,max(.002,1-close),1-close*.942)
   eye.position.copy(b['eye_'+id]).sub(b.head);eye.position.z-=.059*close
   lid.scale.setScalar(max(.001,close))
   lid.position.copy(b['lid_'+id]).sub(b.head);lid.position.z-=.073*(1-close)
   const ear=n['ear_'+id]
   if(ear){
    const soft=kind==='pup'||smallFrog||kind==='elephant'
    ear.rotation.set((soft?.222:.085)*step*sin(phase+.49)+active*.184*sin(e*9.344+k*.334),
     k*.056*sin(t*2.333)+.111*step*move,
     k*(.041*sin(4.79*t+k*.7)+.039*step+(soft?.216:.069)*bow+.164*down)*(kind==='pup'?1:-1))
   }
  }
  if(n.tail)n.tail.rotation.set(.088*sin(4.1*t),(.26+.288*step+.6*active)*sin(6.3*t+active*e*6.35),.065*move)
  if(four){
   const pup=kind==='pup',cat=kind==='cat',pony=kind==='pony'
   const rest=cat?.118:kind==='elephant'?.147:pony?.156:pup?.123:.116
   const pace=step*(.76+.18*stride)*(1-.683*down),bounce=.026*pace*(cos(phase*2)-.3)
   const rear=pony?active*ss(-cos(e*5.13),-.71,.713)*(1-.32*down):0
   p.position.y+=bounce-down*rest+rear*.152+swim*.325
   p.rotation.x+=.043*pace*cos(2*phase)-rear*.62+down*.08-.193*swim
   p.rotation.y+=.13*bow*sin(e*4)
   if(pony||kind==='cow'||kind==='elephant')n.tail.rotation.x+=.479*down+.809*rear
   h.rotation.x+=bob*2.3+active*(pup?.293*tick:kind==='pig'?.397*toss:-.146*toss)+.13*down+.24*rear
   h.rotation.y+=active*(cat?.174:.317)*toss
   h.rotation.z+=bow*(pup?.411:cat?-.225:.19)
   h.position.y+=bob-.028*down-.074*swim
   for(const k of signs)for(const front of [true,false]){
    const code=(front?'fore':'rear')+side(k),limb=n['leg_'+code],foot=n['paw_'+code]
    const u=phase+(front?0:pi)+(k>0?0:pi)+(front?-.33:.355)
    const a=sin(u),lift=Math.max(0,cos(u))
    const show=cat&&k<0&&front?active*(.8+.2*tick):0
    const anchor=limb.getWorldPosition(new T.Vector3())
    this.g.worldToLocal(anchor)
    const hover=front?rear*.275+show*.411:0
    const extend=down*(front?.233:-.19)+air*(front?.17:-.151)+swim*(front?.108:-.23)
    const contact=b['paw_'+code].y
    const y0=contact+.132*lift*pace+air*.112+hover+swim*(.165+.115*a)
    const fz=extend+a*pace*.224+show*.185+swim*.166*sin(u*1.34)
    const target=new T.Vector3(b['paw_'+code].x+show*.113*sin(e*8.38),y0,b['paw_'+code].z+fz)
    const axis=target.sub(anchor),L=axis.length()
    const dir=axis.applyQuaternion(p.quaternion.clone().invert()).normalize()
    const bindDir=b['paw_'+code].clone().sub(b['leg_'+code])
    limb.quaternion.setFromUnitVectors(bindDir.clone().normalize(),dir)
    foot.position.copy(bindDir).setLength(L)
    foot.quaternion.copy(p.quaternion).multiply(limb.quaternion).invert()
    foot.rotateX(-.083*lift-.621*show-.369*air)
    foot.rotateY(k*(.097+.116*down))
   }
   if(pup)n.tongue.rotation.x=.166+.13*sin(14*t)+.225*active
   if(kind==='capy'){
    n.fruit.position.copy(b.fruit).sub(b.head)
    n.fruit.rotation.x=e*5.772*active
    n.fruit.position.y+=.109*active*abs(sin(6.28*e))+.034*step*abs(move)
   }
   if(kind==='elephant')n.nose.rotation.set(-.046+bow*(-.921+.25*toss),.194*sin(t*3.38)+.488*active*toss,.03)
  }else if(aquatic||snake){
   if(snake){
    p.scale.y=1-.222*down
    p.position.y-=.122*down+.004
    p.rotation.y=.261*move*step+.218*bow*sin(e*5.473)
    h.position.x=.044*sin(t*3.68)+.114*active*toss
    h.rotation.z=.341*active*toss-.094*move
    n.tongue.scale.setScalar(.018+active*(.792+.206*tick))
    n.tongue.rotation.x=tick*.182
   }else{
    p.position.y+=.034+.069*sin(t*2.77)-.144*down+active*(.081+.106*sin(e*4.872))
    p.rotation.x=.11*sin(t*2.77)-.268*bow+.017*stride
    p.rotation.y=.228*move*step+.104*sin(t*2)
    for(const k of signs)n['fin_'+side(k)].rotation.z=k*(.214+.273*sin(t*3+move)+.543*bow)
    n.tail.rotation.y=(.356+.431*step)*sin(t*4.78+phase)
   }
  }else{
   const lift=smallFrog?max(0,cos(phase*2)):0
   const spring=smallFrog?.221*active*abs(sin(6.8*e)):bird?.081*bow:0
   const tuck=egg?.109:kind==='swirl'?.057:kind==='tea'||kind==='bottle'?.079:.107
   const bounce=step*(.026*cos(phase*2)+.092*lift)
   p.position.y+=bob*.38+bounce-tuck*down+spring+.132*swim
   if(egg)p.position.y+=down*(tuck-bounce-bob*.38-.111)
   p.rotation.x+=.089*down-.09*air
   h.rotation.z+=active*.081*toss
   if(egg){
    h.rotation.z=.061*sin(t*4.972)+.12*step*move
    const open=active*ss(e,.242,.677)*(1-ss(e,2.092,2.729))
    h.rotation.z+=(active-open)*.153*tick
    n.hinge.rotation.x=-1.97*open
    n.hatch.scale.setScalar(.062+.938*open)
    n.hatch.position.y=b.hatch.y-b.head.y+open*(.339+.033*toss)
    n.hatch.rotation.set(.131*sin(12.22*e),.401*toss,.231*tick)
    p.rotation.z+=down*(.139+.32*move*step)
   }
   if(mouse||kind==='monkey')n.tail.rotation.x+=.147*down
   if(mouse){
    p.rotation.y+=active*.48*sin(e*6.283)
    p.rotation.z+=active*.143*toss
   }
   if(bird){
    n.crown.rotation.z=.212*bow*tick
    n.beak.rotation.x=.357*bow*(1+.934*toss)
    n.tail.rotation.x=.259*toss*active
   }
   if(kind==='swirl'){
    if(active>.001&&e<2.873)p.rotation.y+=tau*ss(e,0,2.873)
    p.scale.y=1-.216*down-.076*bow
    p.scale.x=p.scale.z=1+.103*down
    p.position.y-=(b.pelvis.y-.073)*(1-p.scale.y)
   }
   if(kind==='bean'){
    n.leaf.rotation.z=.212*move+.483*active*toss
    n.leaf.scale.setScalar(.676+.709*bow)
   }
   if(kind==='soy'){
    n.bowl.position.copy(b.bowl).sub(b.pelvis)
    n.bowl.position.y+=.196*bow
   }
   if(kind==='tea'){p.rotation.z+=.327*active*toss;n.straw.rotation.z=.15*active*tick}
   for(const k of signs){
    const id=side(k),leg=n['step_'+id],paw=n['sole_'+id],fin=n['fin_'+id]
    const a=move*k*(-1),jump=smallFrog?lift:max(0,k*cos(phase))
    leg.rotation.x=step*.638*a+.144*down+.347*swim*sin(phase+k)
    leg.scale.setScalar(1)
    // Undo the body roll at the planted foot, then solve local ankle height.
    paw.quaternion.copy(p.quaternion).multiply(leg.quaternion).invert()
    paw.position.y=b['sole_'+id].y-b['step_'+id].y
    const h0=paw.getWorldPosition(new T.Vector3())
    this.g.worldToLocal(h0)
    const floor=.0715+air*.115+.087*jump*step+spring+step*.092*lift
    const slope=new T.Vector3(0,1,0).applyQuaternion(leg.quaternion).multiply(p.scale).applyQuaternion(p.quaternion).y
    paw.position.y+=T.MathUtils.clamp((floor-h0.y)/max(.55,slope),-.194,.237)
    if(egg)leg.scale.setScalar(1-down*.993)
    fin.rotation.x=.084-step*.62*a+swim*.625*cos(t*4.66)
    fin.rotation.z=k*(.032+.144*step+.36*air+.047*move)
    if(mouse)fin.rotation.z+=k*active*(1.467+.887*toss*k)
    else if(kind==='monkey'&&k>0){fin.rotation.z+=2.072*active;fin.rotation.x+=active*(1.07+.281*tick)}
    else if(bird)fin.rotation.z+=k*active*(1.137+.621*tick)
    else if(kind==='soy'){fin.rotation.x-=.779*bow;fin.rotation.z-=k*.434*bow}
    else fin.rotation.z+=k*bow*.664
    if(egg)fin.scale.setScalar(1-.981*down)
   }
  }
  const amount=kind==='bottle'?4:7
  if(n.bubble_0)for(let j=0;j<amount;j++){
   const q=n['bubble_'+j],r=(e*1.117+j/amount)%1
   q.position.set(.164*sin(j*8.45+e*1.72)*r,(kind==='fish'?.071:kind==='whale'?.416:.72)+r*.568,kind==='fish'?.444+r*.451:cos(j*4.31)*r*.224)
   q.position.multiplyScalar(ss(active,.001,.109))
   q.scale.setScalar(max(.001,active*sin(pi*r))*(.732+.241*cos(7*j)))
  }
 }
}