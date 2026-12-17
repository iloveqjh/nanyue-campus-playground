import * as T from 'three'
import {mix,tones,gradient,side,signs,honey,topaz,cream,bark,coal,jade,gilt,ivory,peach,petal} from './creature-kit.mjs'
const pi=Math.PI,tau=2*pi
const {smoothstep:ss,lerp}=T.MathUtils
export function smallFriends(skin,kit,t,spec){
 const {bone}=skin
 const {blob,pipe,ring,star,leaf,form,eyes,cheek,mouth,collar,paws,blossom}=kit
 const sea=t==='fish'||t==='whale'
 if(sea||t==='snake')return afloat(skin,kit,t)
 const root='pelvis',b='head'
 const egg=t==='egg',mouse=t==='mouse',bird=t==='bird',bunny=t==='bunny',monkey=t==='monkey',swirl=t==='swirl',bean=t==='bean'
 const bottle=t==='bottle',tea=t==='tea',soy=t==='soy',drink=bottle||tea
 const high=egg?.603:bird?.727:bunny?.805:mouse?.842:monkey?.893:bean?.574:swirl?.551:.671
 const z=bunny||mouse||monkey?.081:bird?.024:0
 bone('head',root,0,high,z)
 for(const k of signs){
  const leg='step_'+side(k),x=k*(egg?.144:.155),y=.074
  bone(leg,root,x,.305,.004)
  bone('sole_'+side(k),leg,x,y,.004)
  if(!egg)pipe((v,q)=>[leg,'sole_'+side(k),T.MathUtils.clamp((.305-q.y)/.231,0,1)],tones(cream,bird?0xdd702f:honey),[[x,.377,.002,.072],[x,.258,0,bird?.046:.097],[x,.128,-.003,bird?.038:.067],[x,.076,0,.046]],14,15)
  if(!egg)paws('sole_'+side(k),[x,.071,.049],bird?0xf29539:mouse||monkey?bark:egg?0x965f3d:0xffe1a1,.95)
  const arm='fin_'+side(k)
  const r=bottle?.287:tea?.313:bird||egg?.317:swirl?.356:soy?.259:.262
  const y0=egg?.557:drink?.684:swirl?.483:.624
  bone(arm,root,k*r,y0,.039)
  if(egg){
   blob(arm,gradient(0xf1ab38,0xffdc73),[k*(r+.023),y0-.045,.052],[.061,.082,.053],[0,0,-k*.35],20)
  }else if(bird){
   const ivoryWing=egg?cream:topaz
   for(let j=0;j<4;j++){
    blob(arm,gradient(0xf4af43,ivoryWing),[k*(r+.052+.017*j),y0-.067-.012*j,.118-.071*j],[.087,.178-.015*j,.077],[j*.125-.17,-k*.298,-k*(.017+j*.034)],21)
   }
  }else{
   const tint=swirl?0x8f4931:tea?0xcc7943:bean?0xf7d364:honey
   pipe(arm,tones(tint,cream),[[k*r,y0+.048,.002,.029],[k*(r+.065),y0,.033,.08],
    [k*(r+.113),y0-.122,.088,.065],[k*(r+.102),y0-.191,.156,.052],[k*(r+.077),y0-.216,.209,.038]],21,16)
   const dark=mouse||monkey||swirl
   blob(arm,gradient(dark?0x82492e:0xe69b51,dark?0xb67844:cream),[k*(r+.085),y0-.206,.189],[.067,.079,.074],null,20)
   for(let j=-1;j<=1;j++)blob(arm,dark?0x774531:0xf2bd79,[k*(r+.089)+j*.037,y0-.244,.217+.012*(1-Math.abs(j))],[.026,.041,.033],[.256,.16*j,-.083*j],13)
  }
 }
 if(egg)return buildEgg(skin,kit)
 if(drink||soy||bean||swirl)return treats(skin,kit,t,high)
 // A standing pose with a paunch, small feet, and rocking head.
 const lo=mouse?0xe39944:monkey?0xb4662c:0xe89b36
 const hi=monkey?0xf6b655:bunny?0xffe294:topaz
 form(root,(u,v)=>mix(mix(lo,hi,v),cream,ss(Math.cos(tau*u),.688,.748)*(1-ss(Math.abs(v-.473),.285,.32))),[0,.514,0],
 [[-.366,.001,.001],[-.295,.216,.227],[-.157,.305,.301],[.014,.33,.343],[.201,.291,.263],[.326,.175,.172],[.365,.002,.002]],34,52)
 const w=bunny?.316:monkey?.374:bird?.351:.326
 const headTint=gradient(lo,hi)
 form(b,headTint,[0,high,z],[[w*-.936,.002,.002],[-w*.739,w*.64,w*.58,.017],[-w*.263,w,w*.896,.025],[w*.283,w*.95,w*.836],[w*.759,w*.626,w*.583],[w*.939,.001,.001]],30,53)
 if(mouse||monkey||bunny){
  for(const k of signs){
   const ear='ear_'+side(k)
   bone(ear,b,k*.171,high+.195,z-.041)
   if(bunny){
    for(let j=0;j<2;j++){
     pipe(ear,j?tones(0xffc48d,0xf19580):tones(honey,ivory),[
      [k*.126,high+.131,z-.048+j*.066,.061-j*.026,.047-j*.02],
      [k*.15,high+.336,z-.035+j*.06,.086-j*.031,.068-j*.043],
      [k*.206,high+.573,z-.072+j*.059,.098-j*.034,.061-j*.041],
      [k*.197,high+.702-j*.044,z-.078+j*.05,.068-j*.029,.049-j*.031],
      [k*.161,high+.752-j*.064,z-.057+j*.051,.002,.002]],30,24)
    }
   }else if(mouse){
    // A single cupped ear, continuous from the rose inner bowl around the lip to the back.
    const profile=[[.001,.008],[.26,.014],[.51,.031],[.655,.054],[.703,.071],
     [.74,.087],[.80,.091],[.885,.077],[.95,.051],[1,.008],[.989,-.028],
     [.922,-.058],[.79,-.083],[.56,-.103],[.32,-.114],[.001,-.121]]
    const yaw=k*.32,cy=Math.cos(yaw),sy=Math.sin(yaw)
    skin.grid(52,profile.length-1,(u,v,i,j)=>{
     const [r,d]=profile[j],a=u*tau,dx=.234*r*Math.cos(a),dy=.229*r*Math.sin(a)
     const tint=j<5?mix(0xcb6155,0xffba9c,.66*r+.23*Math.sin(a)*r):mix(0xe69b36,0xffe781,.54+dy*1.83)
     skin.pt([k*.307+cy*dx+sy*d,high+.24+dy,z-.061+cy*d-sy*dx],tint,ear,null,.115)
    },true,true)
   }else{
    const x=.346,r=.151,y=high+.067
    blob(ear,headTint,[k*x,y,z-.084],[r,r,.083],[0,k*.491,0],32)
    blob(ear,gradient(0xc76448,0xffacab),[k*(x+.011),y+.004,z-.036],[r*.735,r*.718,.046],[0,k*.491,0],28)
    ring(ear,hi,[k*(x+.024),y+.001,z-.02],r*.778,r*.777,.014,[0,k*.491,0],.19)
   }
   if(monkey)blob(b,gradient(peach,cream),[k*.116,high+.017,z+.228],[.151,.174,.098],[0,k*.27,0],27)
  }
 }
 const eyeZ=z+(monkey?.315:w*.81)
 eyes(b,[bird?.138:.127,high+.041,eyeZ],bird?.083:.073,.313)
 if(bird){
  bone('beak',b,0,high-.081,z+.31)
  blob(b,gradient(0xe87027,0xffb235),[0,high-.047,z+.303],[.111,.045,.128],[.111,0,0])
  blob('beak',0xd86325,[0,high-.103,z+.305],[.099,.033,.109])
  bone('crown',b,0,high+.262,0)
  for(let j=-1;j<=1;j++)blob('crown',gradient(0xb22d24,0xf35442),[0,high+.417-.048*j*j,j*.115-.014],[.076,.147,.093],[j*.391,0,0])
  blob(b,0xe44e38,[.011,high-.173,.33],[.061,.084,.039])
  bone('tail',root,0,.419,-.18)
  for(let j=-3;j<=3;j++){
   const a=j*.351
   const edge=Math.abs(j)/3
   // Upright warm-gold fan, with shorter outer feathers and an amber base.
   blob('tail',gradient(0xd77d2b,j%2?0xffc14d:0xffdc72),[Math.sin(a)*.215,.557-.084*edge,-.343-.055*edge],[.074,.263-.058*edge,.071],[-.63-.06*edge,0,-a*.71],24)
  }
 }else{
  for(const k of signs)blob(b,gradient(0xf6c883,cream),[k*.059,high-.073,z+w*.856],[.116,.09,.087],[.1,k*.15,0],24)
  blob(b,monkey?bark:mouse?0x663321:0xdc8670,[0,high-.021,z+w*.85+.08],[.054,.041,.033],null,19,.567)
  mouth(b,[0,high-.135,z+w*.86+.052],.047)
  if(bunny||mouse)for(const k of signs)blob(b,ivory,[k*.018,high-.154,z+w*.835+.048],[.018,.029,.012],null,14,.385)
  bone('tail',root,0,.317,-.223)
  if(bunny){
   blob('tail',ivory,[0,.331,-.335],[.145,.123,.142])
   blossom('ear_l',[.206,high+.317,.12],.079)
  }else if(mouse){
   bone('tail_tip','tail',.469,.18,-.47)
   pipe(v=>['tail','tail_tip',ss(v,.35,.73)],tones(0xd88650,0xf29795),
    [[0,.317,-.223,.024],[.124,.226,-.382,.021],[.321,.137,-.459,.018],
     [.469,.18,-.47,.016],[.548,.328,-.462,.014],[.559,.504,-.41,.012],
     [.638,.58,-.337,.01],[.709,.542,-.275,.007],[.718,.491,-.26,.001]],56,14,1)
  }else{
   const tip=[]
   for(let j=0;j<=32;j++){
    const a=j/32
    tip.push([.546*Math.sin(a*pi*.78),.32-.222*Math.sin(a*5.124)+.19*a,-.23-.364*Math.sin(a*pi*.712),.05-.011*a])
   }
   pipe('tail',tones(lo,bark),tip,36,12)
  }
 }
 cheek(b,[.221,high-.057,z+w*.729],.053,0xf89869,.823)
 if(mouse||monkey)collar(root,.604,.025,mouse?.335:.304,mouse?.34:.306,monkey?0xc1432b:0x447da0)
}

function buildEgg(skin,kit){
 const {grid,pt,bone}=skin,{blob,pipe,eyes,mouth,cheek,star}=kit
 const shell='head'
 bone('hinge',shell,0,.856,-.297)
 bone('hatch',shell,0,.681,0)
 const spot=0xffa054
 for(const top of [0,1]){
  const joint=top?'hinge':shell
  const point=(u,b,r)=>{
   const h=Math.sin(b),a=u*tau,w=(.388-r)*(1-.148*h)*Math.cos(b)
   return [w*Math.sin(a),.633+(.517-r)*h,w*Math.cos(a)]
  }
  const gap=u=>.411+.089*(Math.abs(2*((u*12)%1)-1)*2-1)
  // Lipped eggshell. Outside and inside terminate at a shared zigzag.
  for(const inside of [false,true]){
   grid(120,28,(u,v)=>{
    const split=gap(u)+(top?.003:-.003),b=top?lerp(split,pi/2,v):lerp(-pi/2,split,v)
    let c=inside?0xf4dbac:mix(0xffb33d,0xffe783,ss(b,-1.514,1.173))
    if(!inside)c=mix(c,0xffedb8,ss(Math.abs(Math.cos(tau*u)),.65,1)*(1-ss(Math.abs(b+.74),.28,.411)))
    pt(point(u,b,inside?.018:0),c,joint,null,.265)
   },true,inside)
  }
  grid(120,3,(u,v)=>pt(point(u,gap(u)+(top?.003:-.003),.018*v),v===0?spot:cream,joint,null,.147),true,!top)
 }
 eyes(shell,[.136,.657,.352],.065,.361)
 mouth(shell,[0,.547,.396],.064)
 cheek(shell,[.211,.566,.34],.052,0xff9574,.591)
 for(const k of signs)for(let j=0;j<3;j++){
  const a=k*(1+j*.252)
  const y=1.011-j*.047,h=(y-.633)/.517
  const r=.388*(1-.148*h)*Math.sqrt(1-h*h)-.004
  blob('hinge',0xe5a14c,[Math.sin(a)*r,y,Math.cos(a)*r],[.027,.021,.011],[-.59,a,0,'YXZ'],17)
 }
 // A separate little hatchling rises out of the real opening.
 blob('hatch',gradient(honey,topaz),[0,.675,.022],[.229,.254,.222],null,40)
 for(const k of signs){
  blob('hatch',coal,[k*.084,.709,.224],[.026,.034,.021],null,18,.81)
  blob('hatch',ivory,[k*.084-.007,.724,.241],[.007,.008,.006],null,11,1.23)
  blob('hatch',petal,[k*.129,.66,.207],[.034,.016,.01],[0,k*.63,0],14)
  blob('hatch',cream,[k*.216,.573,.105],[.068,.103,.064],[0,0,-k*.548])
 }
 blob('hatch',0xe87431,[0,.67,.242],[.048,.027,.045])
 for(const k of [-1,0,1])blob('hatch',0xef7e43,[.021*k,.915-.013*k*k,.052*k],[.033,.057,.029],[.39*k,0,-.43*k],16)
 star('hinge',0xfff0bf,[.052,1.067,.177],.04)
}
function afloat(skin,kit,t){
 const {bone}=skin,{blob,pipe,form,eyes,mouth,ring,cheek,star}=kit
 const fish=t==='fish',snake=t==='snake',c=t==='whale'?0x43a7cb:fish?0xff9b39:0xa8c845
 if(snake){
  // Tapered helix and curved neck with a soft diamond pattern.
  const points=[]
  for(let i=0;i<=54;i++){
   const u=i/54,a=u*tau*1.284,r=.504-.312*u
   points.push([Math.sin(a)*r,.046+.119*ss(u,0,.268)+.235*ss(u,.687,1),-.062+r*Math.cos(a),.025+.129*ss(u,0,.271)])
  }
  points.push([.176,.457,-.189,.149],[.061,.554,-.245,.131],[-.079,.698,-.17,.12],[-.101,.846,.012,.138],[0,.936,.142,.154])
  pipe('pelvis',(v,q)=>mix(mix(c,topaz,v),0x638e4b,.53*ss(Math.sin(v*99),.26,.923)),points,136,24,1)
  bone('head','pelvis',0,.953,.204)
  form('head',gradient(honey,topaz),[0,.953,.204],[[-.179,.001,.001],[-.131,.206,.201,.017],[-.038,.296,.341,.041],[.1,.251,.284],[.223,.135,.148,-.013],[.245,.001,.001]],33,48)
  eyes('head',[.163,1.039,.445],.061,.53)
  mouth('head',[0,.916,.588],.098)
  bone('tongue','head',0,.91,.572)
  for(const k of signs)pipe('tongue',petal,[[0,.911,.568,.009],[0,.886,.698,.012],[k*.046,.899,.763,.001]],12,9)
  star('head',cream,[0,1.152,.358],.038)
  return
 }
 const h=fish?.668:.609,d=fish?.481:.539
 bone('head','pelvis',0,h,.008)
 const b='head'
 blob(b,(u,v)=>mix(mix(cream,fish?topaz:0x7ed4de,ss(v,.316,.513)),c,ss(v,.574,.916)),[0,h,0],fish?[.365,.374,d]:[.408,.374,d],null,53)
 eyes(b,[.191,h+.024,d*.836],.071,.574)
 mouth(b,[0,h-.072,d-.002],.078)
 cheek(b,[.249,h-.063,d*.753],.052,peach,.571)
 bone('tail','pelvis',0,h,-d*.721)
 pipe('tail',tones(c,topaz),[[0,h,-d*.646,.098],[0,h+.048,-d*.964,.112],[0,h+.092,-d-.127,.056],[0,h+.148,-d-.19,.044]],19,21)
 for(const k of signs){
  const wing='fin_'+side(k)
  bone(wing,b,k*.272,h-.039,.092)
  pipe(wing,tones(c,fish?0xf67432:0x4c9eb9),[[k*.236,h-.019,.059,.056],[k*.384,h-.038,.075,.156,.052],[k*.513,h-.118,-.027,.125,.058],[k*.581,h-.201,-.164,.001]],23,23,2)
  if(fish)blob('tail',gradient(0xe96232,0xffd55a),[0,h+.116+k*.122,-d-.204],[.062,.237,.082],[k*-.762,0,0])
  else blob('tail',gradient(0x1886a9,0xabdee1),[k*.137,h+.168,-d-.249],[.213,.059,.102],[0,k*.473,k*.224])
 }
 if(fish){
  for(let j=0;j<4;j++)blob(b,gradient(0xde612c,0xffdc6d),[0,h+.344,-.177+j*.086],[.035,.158-.016*j,.084],[-.43,0,0],19)
  for(const k of signs)for(let j=0;j<3;j++)blob(b,ivory,[k*(.321-j*.033),h+.091,-.155-j*.071],[.02,.033,.043],[0,k*.248,0],15)
 }else{
  ring(b,0x257987,[0,h+.37,0],.06,.06,.014,[pi*.5,0,0])
  star(b,gilt,[-.13,h+.292,.239],.051,-.45)
 }
 for(let i=0;i<7;i++){
  const id='bubble_'+i
  bone(id,b,0,h,0)
  const r=.037+.016*(i%3)
  blob(id,gradient(0x78d9f1,0xd4fff8),[0,h,0],[r,r,r],null,15,.698)
  blob(id,ivory,[-r*.39,h+r*.42,r*.771],[r*.23,r*.23,r*.23],null,9,1.12)
 }
}
function treats(skin,kit,t,H){
 const {bone}=skin,{blob,pipe,ring,leaf,eyes,cheek,form,mouth,star}=kit
 const b='head',swirl=t==='swirl',bean=t==='bean',soy=t==='soy',tea=t==='tea'
 if(bean||soy){
  form(b,gradient(soy?0xe9ac59:0xb4bc36,soy?0xffedad:0xf9eb74),[0,.575,0],[[-.429,.001,.001],[-.341,.266,.274],[-.074,.349,.383],[.183,.322,.317,0,.021],[.336,.219,.231,0,.093],[.418,.004,.002,0,.126]],42,56)
  if(bean){
   bone('leaf',b,.118,.964,0)
   for(const k of signs)leaf('leaf',tones(0x4b9a4b,0xbdd951),[.118,.923,.013],.253,k*.693)
  }else{
   bone('bowl','pelvis',0,.39,.421)
   form('bowl',gradient(0x247b7d,0x91dfc4),[0,.421,.424],[[-.136,.031,.031],[-.122,.098,.098],[.003,.192,.192],[.014,.194,.194],[.028,.19,.19],[.019,.001,.001]],16,36)
   ring('bowl',cream,[0,.449,.424],.19,.19,.009,[pi/2,0,0])
   blob('bowl',ivory,[0,.446,.424],[.185,.007,.185])
   ring(b,jade,[.125,.986,.003],.14,.14,.041,[pi/2,0,0])
   blob(b,jade,[.125,.998,.001],[.141,.068,.141])
   star(b,gilt,[.134,1.034,.121],.038)
  }
 }else if(swirl){
  const curls=[]
  for(let i=0;i<=88;i++){
   const f=i/88,a=f*tau*3.243+Math.PI,r=.283-.233*f
   curls.push([r*Math.sin(a),.334+.686*f+.096*f**8,r*Math.cos(a),.181-.123*f**2])
  }
  curls.push([-.064,1.166,.001,.029],[-.109,1.192,.001,.001])
  pipe(b,v=>mix(0x8d4427,0xd78d4c,v),curls,168,27,1)
  blob(b,gradient(0x8b3c23,0xcb8448),[0,.533,.048],[.387,.339,.389],null,40)
  star(b,0xffdf80,[.206,.822,.21],.069,.369)
 }else if(tea){
  form(b,gradient(0xb7683b,0xfad5a2),[0,.575,0],[[-.414,.001,.001],[-.402,.267,.267],[-.379,.292,.292],[.389,.36,.36],[.41,.361,.361],[.423,.002,.002]],34,59,.281)
  for(let j=0;j<14;j++)blob(b,0x733932,[.265*Math.sin(j*tau/14),.236+.108*(j%2),.265*Math.cos(j*tau/14)],[.053,.057,.053],null,16,.413)
  blob(b,cream,[0,.974,0],[.364,.195,.364],null,37,.254)
  ring(b,ivory,[0,.973,0],.363,.363,.024,[pi/2,0,0])
  bone('straw',b,.061,1.055,0)
  for(let j=0;j<7;j++)pipe('straw',j%2?ivory:0xf4887a,[[.043+j*.022,1.067+j*.05,0,.041],[.065+j*.022,1.117+j*.05,0,.041]],2,18,2)
 }else{
  form(b,gradient(0xf6b450,0xffe9a8),[0,.592,0],[[-.426,.002,.002],[-.411,.239,.239],[-.336,.29,.29],[.259,.302,.302],[.361,.237,.237],[.467,.139,.139],[.47,.001,.001]],34,55,.242)
  for(const k of signs)ring(b,0x639ec7,[k*.273,.652,.003],.134,.186,.039)
  ring(b,0x5cc5bf,[0,1.035,0],.21,.21,.062,[pi/2,0,0])
  blob(b,peach,[0,1.113,0],[.199,.119,.199])
  blob(b,0xffbe83,[0,1.245,0],[.078,.136,.078])
  star(b,ivory,[0,.395,.301],.077)
 }
 const f=bean||soy?.366:swirl?.427:tea?.342:.304
 eyes(b,[.135,H+.007,f-.031],.068,.35,swirl?0x9bad61:0x789a4d)
 mouth(b,[0,H-.101,f+.012],.05)
 cheek(b,[.215,H-.069,f-.064],.045)
 if(t==='bottle')for(let i=0;i<4;i++)bone('bubble_'+i,b,0,H,0)
 if(t==='bottle')for(let i=0;i<4;i++)blob('bubble_'+i,0xacedea,[0,H,0],[.063,.063,.063],null,16,.812)
}