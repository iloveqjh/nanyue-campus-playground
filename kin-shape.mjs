import * as T from 'three'
import {skinBuilder} from './skin-builder.mjs'
import {primitives,mix,tones,gradient,side,signs,honey,topaz,cream,bark,coal,jade,gilt,ivory,peach,petal} from './creature-kit.mjs'
import {smallFriends} from './kin-small.mjs'
const pi=Math.PI
const {smoothstep:ss}=T.MathUtils
export const fours={
 // shoulders, pelvis depth, head anchor, width, color pair
 pup:[.49,.333,[0,.748,.352],.29,0xe99936,0xffdc70],
 cat:[.422,.316,[0,.661,.327],.301,0xe78b42,0xffdf75],
 pig:[.433,.306,[0,.589,.352],.358,0xff9864,0xffd577],
 elephant:[.523,.316,[0,.781,.356],.391,0xd18c47,0xffdc80],
 pony:[.564,.336,[0,.883,.326],.302,0xca6e34,0xffd36d],
 capy:[.481,.328,[0,.656,.267],.342,0xb77637,0xf9c268],
 cow:[.493,.328,[0,.759,.331],.334,0xe99547,0xffe38f]
}
export function makeKin(spec){
 const skin=skinBuilder(),{bone}=skin
 const h=spec.height,type=spec.shape,quad=fours[type]
 const utils=primitives(skin)
 bone('root',null,0,0,0)
 const rootY=quad?quad[0]:h*.448
 bone('pelvis','root',0,rootY,0)
 bone('spine_03','pelvis',0,rootY+.092,0)
 // Carrier sockets are separate from paws and flippers.
 for(const k of signs){
  const s=side(k)
  bone('clavicle_'+s,'spine_03',k*.2,rootY+.158,.01)
  bone('upperarm_'+s,'clavicle_'+s,k*.288,h*.736,.01)
  bone('lowerarm_'+s,'upperarm_'+s,k*.443,h*.694,.169)
  bone('hand_'+s,'lowerarm_'+s,k*.472,h*.793,.276)
 }
 if(quad)fourLegged(skin,utils,type,quad)
 else smallFriends(skin,utils,type,spec)
 return skin.finish()
}
function fourLegged(skin,kit,t,[H,Z,head,wx,lo,hi]){
 const {blob,pipe,ring,star,leaf,form,eyes,cheek,mouth,collar,paws}=kit
 const {bone}=skin
 const pig=t==='pig',cat=t==='cat',pup=t==='pup',capy=t==='capy',pony=t==='pony',cow=t==='cow',ele=t==='elephant'
 const [,Y,F]=head,fur=gradient(lo,hi),half=wx*.663
 const torso='pelvis',face='head'
 bone(face,torso,...head)
 // A rounded back and a single continuous underside from chest to rump.
 const R=H*(pony?.469:ele?.63:pup?.558:.655),D=Z+(pup?.194:.217)
 form(torso,(u,v,q)=>{
  const z=(q[2]+.082)/D,x=q[0]/wx
  const spot=(cow||cat)&&v>.39
  let c=mix(lo,hi,ss(v,.087,.842))
  c.lerp(new T.Color(cream),1-ss(v,.206,.365))
  if(spot){
   const paint=cow?Math.sin(6*z+2*Math.cos(x*7))+Math.cos(4*x-7*z):Math.cos(21*z+2*Math.abs(x))
   c=mix(c,cow?0x8c5031:0xba5e29,(cow?.811:.546)*ss(paint,cow?.43:.341,cow?.67:.813)*ss(v,.439,.729))
  }
  return c
 },[0,H,-.072],[[-R,.001,.001],[-.86*R,wx*.484,D*.572],[-.562*R,.859*wx,D*.857],[.031*R,wx,D],[.557*R,.924*wx,.902*D,-.015],[.86*R,.589*wx,.65*D,-.028],[R,.001,.001,-.04]],40,60)
 for(const k of signs){
  for(const j of signs){
   const front=j>0,id=(front?'fore':'rear')+side(k),leg='leg_'+id,paw='paw_'+id
   const x=k*half,z=j*Z-.052,S=ele?1.239:pony?.813:pup?1.065:.91,ank=.074*S
   bone(leg,torso,x,H,z)
   bone(paw,leg,x,ank,z+.007)
   const joint=(v,q)=>[leg,paw,T.MathUtils.clamp((H-q.y)/(H-ank),0,1)]
   if(pup){
    form((v,q)=>[leg,paw,1-ss(q[1],ank,H)],gradient(0xf4b655,0xffdb72),[x,0,z],
     [[ank-.016,.004,.004],[ank,.07,.07,.012],[.208,.096,.104,-.012],
      [.34,.13,.147,front?0:-.026],[.447,.143,.16],[.546,.118,.133],[.602,.074,.074],[.62,.001,.001]],32,28)
   }else pipe(joint,tones(hi,lo),[[x,H+.122,z,.002],[x,H+.085,z,.096*S,.121*S],[x,H+.028,z,.139*S,.165*S],[x,H-.024,z,.147*S,.177*S],
    [x,H*.692,z-(front?0:.031),.128*S,.14*S],
    [x,H*.422,z-.012,.088*S,.096*S],[x,ank+.043,z,.077*S],[x,ank,z+.019,.063*S],[x,ank-.011,z+.031,.013]],27,22)
   paws(paw,[x,ank,z+.025],pony||cow?0x75462c:ele?0xefbe77:pig?0xb96245:pup?0xffdfa6:cream,S,pony||cow||pig)
   if(pup){
    // Keep the contact plane of the existing paw. The larger pads show on a lifted foot.
    const pad=gradient(0x9c5040,0xd7806e)
    blob(paw,pad,[x,.017,z+.014],[.061,.017,.049],null,28)
    for(const s of signs)blob(paw,pad,[x+.034*s,.017,z-.009],[.031,.015,.028],null,18)
    for(let a=-1;a<=1;a++)
     blob(paw,0xd98876,[x+a*.062,.012,z+.131-.018*Math.abs(a)],[.028,.012,.035],[0,.12*a,0],17)
   }
  }
 }
 const ty=H+R*.258,tz=-D+.021
 bone('tail',torso,0,ty,tz)
 if(pig){
  const spiral=[]
  for(let i=0;i<=26;i++){
   const u=i/26,a=2.4*pi*u
   spiral.push([.081*Math.sin(a),ty+.087-.087*Math.cos(a),tz-.231*u,.026-.015*u])
  }
  pipe('tail',tones(lo,petal),spiral,44,13,2)
 }else if(capy){
  blob('tail',lo,[0,ty-.075,tz-.014],[.073,.062,.081])
 }else if(pony||cow||ele){
  pipe('tail',pony?0x733b2c:lo,[[0,ty,tz,.05],[0,ty+.012,tz-.115,pony?.108:.027],[.035,ty-.14,tz-.229,pony?.086:.017],[.066,ty-.252,tz-.253,.039]],21,14)
  for(const k of [-1,0,1])pipe('tail',tones(0x773b26,0x532f26),[[.048,ty-.156,tz-.235,.008],[.05+.023*k,ty-.231,tz-.261,.045],[.083+.042*k,ty-.326,tz-.281,.044],[.061+.066*k,Math.max(.063,ty-.438),tz-.306,.002]],17,12)
 }else if(pup){
  bone('tail_tip','tail',0,ty+.244,tz-.223)
  pipe(v=>['tail','tail_tip',ss(v,.37,.8)],v=>mix(mix(lo,hi,v),ivory,ss(v,.64,.76)),
   [[0,ty,tz+.09,.046],[0,ty+.035,tz-.067,.069],[0,ty+.124,tz-.18,.073],
    [0,ty+.244,tz-.223,.079],[0,ty+.353,tz-.201,.068],[.012,ty+.43,tz-.136,.045],
    [.029,ty+.476,tz-.062,.002]],38,22)
 }else{
  const dz=cat?-.288:-.21
  pipe('tail',v=>v>.68?mix(lo,cream,ss(v,.689,.747)):mix(hi,lo,(cat?.77:.28)*(.5+.5*Math.cos(33*v))),
   [[0,ty,tz+.07,.04],[0,ty+.013,tz-.067,.087],[.015,ty+.126,tz+dz,.084],
    [.058,ty+.273,tz+dz*1.1,.078],[.087,ty+.398,tz+dz*.696,.076],[.106,ty+.417,tz+dz*.205,.044],[.115,ty+.406,tz+dz*.097,.005]],35,22)
 }
 const w=ele?.382:cat?.334:capy?.287:.311,d=pony?.291:w*.929
 form(face,fur,head,[[-w*.877,.001,.001],[-w*.751,w*.651,d*.664,.009],[-.371*w,w*.952,d*.912,.011],[.009,w,d],[w*.496,w*.91,d*.877,-.016],[w*.81,w*.612,d*.656,-.021],[w*.953,w*.001,d*.001,-.027]],40,60)
 const ey=Y+(capy?.044:.027),ex=w*(cat?.469:pony?.578:.434)
 eyes(face,[ex,ey,F+d*(pony?.79:.857)],capy?.054:ele?.078:cat?.082:.071,.413)
 const noseZ=F+d*.938
 if(pup||cat||capy){
  const S=capy?1.138:cat?.749:1
  for(const k of signs){
   blob(face,gradient(capy?0xc77d47:0xffce87,capy?0xcc9158:ivory),[.061*k*S,Y-.077,noseZ-.006],[.104*S,.085*S,.091*S],[0,-.184*k,0],29)
   if(!capy)blob(face,0xffefa9,[k*.146,Y+.134,F+d*.68],[.044,.017,.029],[-.35,k*.44,k*.14],16)
   for(let j=0;j<3;j++){
    const x=(.116-(j===1?.021:0))*k*S,y=Y-.092+j*.022
    if(cat||capy)pipe(face,capy?bark:0xffefd4,[[x,y,noseZ+.049,.004],[k*.203,y+.011*(j-1),noseZ+.095,.004],[k*.353,y+.064*(j-1),noseZ+.114,.0008]],10,6)
    else blob(face,0xc1874f,[x,y,noseZ+.071],[.006,.006,.006],null,10)
   }
  }
  const nz=noseZ+.079*S
  form(face,gradient(coal,cat?0xe88b79:0x503732),[0,Y-.032,nz],[[-.037*S,.001,.001],[-.017*S,.032*S,.029*S],[.016*S,.048*S,.03*S],[.034*S,.031*S,.021*S],[.04*S,.002,.002]],15,20,.48)
  blob(face,0xffedd9,[-.012*S,Y-.017,nz+.028*S],[.01,.004,.004],null,9,.64)
  if(pup){
   blob(face,0x421d22,[0,Y-.136,noseZ-.003],[.093,.077,.059],null,26)
   bone('tongue',face,0,Y-.129,noseZ+.03)
   pipe('tongue',tones(0xc9414a,0xff8b89),[[0,Y-.122,noseZ+.01,.031,.015],[0,Y-.162,noseZ+.058,.058,.02],[.011,Y-.223,noseZ+.071,.054,.015],[.014,Y-.244,noseZ+.067,.031,.012],[.014,Y-.25,noseZ+.061,.002,.002]],23,22,0,.44)
   pipe('tongue',0xc85259,[[0,Y-.164,noseZ+.083,.002],[.005,Y-.191,noseZ+.09,.003],[.011,Y-.217,noseZ+.089,.001]],10,8)
  }else mouth(face,[0,Y-.139,noseZ+.049*S],.049*S)
 }else if(pig||cow){
  const r=pig?.144:.19
  blob(face,gradient(0xe68a6a,0xffc69a),[0,Y-.085,noseZ+.02],[r,.108,r*.584],[.083,0,0],30)
  for(const k of signs)blob(face,0x99443b,[k*r*.469,Y-.073,noseZ+r*.59],[.025,.039,.015],[0,k*.22,-k*.137],16)
  mouth(face,[0,Y-.189,noseZ-.032],.066)
 }else if(ele){
  bone('nose',face,0,Y-.063,noseZ)
  pipe('nose',tones(hi,lo),[[0,Y+.053,noseZ-.09,.092],[0,Y-.051,noseZ-.022,.124],[0,Y-.191,noseZ+.088,.09],[0,Y-.361,noseZ+.171,.069],[.073,Y-.413,noseZ+.285,.054],[.106,Y-.36,noseZ+.364,.066]],32,25)
  blob('nose',0xb56332,[.105,Y-.343,noseZ+.399],[.054,.046,.012],[-.712,0,0])
  for(const k of signs)pipe(face,cream,[[k*.139,Y-.146,noseZ-.046,.047],[k*.162,Y-.213,noseZ+.035,.038],[k*.166,Y-.188,noseZ+.16,.002]],16,14)
 }else{
  blob(face,gradient(0xe79958,cream),[0,Y-.16,noseZ+.033],[.196,.138,.124],[.211,0,0],30)
  for(const k of signs)blob(face,bark,[k*.089,Y-.137,noseZ+.137],[.024,.017,.018],null,15)
  mouth(face,[0,Y-.213,noseZ+.149],.081)
 }
 earsAndTrim(skin,kit,t,H,Y,F,w,Z)
}
function earsAndTrim(skin,kit,t,H,Y,F,w,Z){
 const {blob,pipe,collar,ring,blossom,leaf,star}=kit
 const {bone}=skin
 const pup=t==='pup',cat=t==='cat',ele=t==='elephant',pig=t==='pig',cow=t==='cow',pony=t==='pony',capy=t==='capy'
 for(const k of signs){
  const b='ear_'+side(k),x=k*w*.72
  bone(b,'head',x,Y+.155,F)
  if(pup){
   const tip='ear_tip_'+side(k)
   bone(tip,b,k*.354,Y-.048,F+.019)
   pipe(v=>[b,tip,ss(v,.32,.81)],tones(0xcb8242,0x803b24),
    [[k*.162,Y+.153,F-.04,.059,.036],[k*.248,Y+.193,F-.029,.086,.073],
     [k*.315,Y+.124,F-.01,.109,.068],[k*.348,Y-.025,F+.012,.141,.061],
     [k*.366,Y-.159,F+.064,.163,.074],[k*.365,Y-.254,F+.108,.124,.068],
     [k*.345,Y-.295,F+.128,.063,.039],[k*.339,Y-.304,F+.135,.002,.002]],44,30,2)
  }else if(ele){
   for(const i of [0,1]){
    const r=i?.716:1
    blob(b,i?gradient(0xff9f80,0xffc48f):gradient(0xe99644,0xffdb6d),[k*.439,Y+.023,F-.078+i*.063],[.254*r,.333*r,.096-.038*i],[-.03,-k*.353,-k*.321],34)
   }
  }else if(cat||pig||pony){
   const x=k*(pony?.152:.204),length=pony?.453:.381
   for(let j=0;j<2;j++){
    const r=j?.62:1,z=F+.017+j*.079
    pipe(b,j?tones(peach,petal):tones(topaz,pig?petal:0xd87d32),
     [[x*.858,Y+.118,z,.109*r,.082*r],[x,Y+.191,z,.135*r,.099*r],[x+k*.04,Y+.295,z,.086*r,.063*r],
      [x+k*(pig?.137:.073),Y+length-(j?.047:0),z-.034,.032*r,.029*r],
      [x+k*(pig?.141:.074),Y+length+.027-(j?.047:0),z-.04,.001]],18,19)
   }
  }else if(cow){
   blob(b,gradient(0xc97b3e,0xffc653),[k*.356,Y+.082,F-.04],[.173,.085,.057],[0,k*.34,k*.161])
   blob(b,peach,[k*.374,Y+.084,F+.005],[.106,.052,.027],[0,k*.34,k*.161])
   pipe('head',tones(cream,0xdbac6a),[[k*.16,Y+.159,F,.071],[k*.21,Y+.307,F,.064],[k*.289,Y+.357,F,.029],[k*.296,Y+.428,F,.002]],20,18)
  }else{
   blob(b,0x96552b,[k*.174,Y+.197,F-.097],[.075,.088,.049],[0,k*.551,-k*.5])
   blob(b,0x744027,[k*.183,Y+.209,F-.068],[.048,.059,.028],[0,k*.551,-k*.5])
  }
 }
 if(pup||cow||cat||pony)collar('pelvis',H-.021,F-.022,w*.832,pony?.243:.268,pup?jade:pony?0x885129:cat?0xc5575d:0x5f95b3)
 if(pup){
  for(let j=-1;j<=1;j++)pipe('head',tones(0xffcf55,cream),[[j*.054,Y+.23,F+.061,.048,.056],[j*.06,Y+.278,F+.082,.053,.051],[j*.067+.03,Y+.318-.037*Math.abs(j),F+.109,.027],[j*.069+.06,Y+.357-.051*Math.abs(j),F+.08,.001]],15,15)
 }else if(capy){
  bone('fruit','head',0,Y+.315,F-.018)
  blob('fruit',gradient(0xe66924,0xffb831),[0,Y+.328,F-.018],[.134,.12,.126],null,28)
  leaf('fruit',tones(0x20835c,0x8abe63),[0,Y+.438,F-.021],.116,.99)
 }else if(cat){
  for(const j of [-1,0,1])blob('head',0xad5929,[j*.056,Y+.216,F+.182-.004*Math.abs(j)],[.016,.067-.014*Math.abs(j),.036],[-.82,j*.172,j*.292],16)
  blossom('ear_r',[-.244,Y+.206,F+.186],.071,0xf56878)
 }else if(pony||cow){
  for(let i=0;i<7;i++)blob('head',gradient(0x663530,0xbc7441),[(i%2?-.03:.03),Y+.26-i*i*.008,F+.147-.091*i],[.118,.104,.121],[-i*.16,0,.13],22)
 }else if(ele){
  star('ear_l',ivory,[.493,Y+.036,F+.074],.1)
 }else{
  cheekDecoration()
 }
 function cheekDecoration(){
  for(const k of signs)blob('head',0xff9579,[k*.198,Y-.053,F+.205],[.052,.031,.014],[.2,k*.65,0],17)
 }
}