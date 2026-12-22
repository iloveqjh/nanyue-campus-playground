import {indirect} from './light-field.mjs'
import {snowLayer} from './snow-weather.mjs'
// Shader colours are graded once into screen space before the post pass.
export const vertex=`
attribute float matId;
uniform float tick, fidelity;
uniform vec4 fieldSource;
uniform vec2 fieldBand;
uniform vec3 eye;
uniform vec4 netHit;
attribute vec2 clothUV;
varying vec3 wPos;
varying vec3 wNormal;
varying vec3 localP;
varying vec2 patternUV;
flat varying int materialKey;
void main() {
 vec4 wp=vec4(position,1.);
 vec3 n=normal;
 #ifdef USE_INSTANCING
  wp=instanceMatrix*wp;
  n=mat3(instanceMatrix)*n;
 #endif
 vec4 p=modelMatrix*wp;
 #ifdef USE_INSTANCING
  if(clothUV.y>6.5){
   float eventAge=tick-netHit.w;
   vec3 delta=p.xyz-netHit.xyz;
   if(eventAge>=0.&&eventAge<1.22&&dot(delta,delta)<1.){
    float v=clothUV.x;
    float t=max(0.,eventAge-v*.084);
    float impulse=sin(22.*t)*exp(-4.81*t)*v;
    p.xz+=delta.xz*impulse*.512+vec2(.019,.058)*impulse;
    p.y-=.088*impulse;
   }
  }
  if(clothUV.y>=2.&&clothUV.y<=3.01){
   float tip=clothUV.y-2.,reach=clothUV.x;
   float gust=sin(1.27*tick-.25*p.x-.082*p.z-.66*reach);
   float flutter=sin(5.6*tick+2.6*p.x+3.9*p.z-p.y*1.32-2.8*tip);
   p.xz+=vec2(1.,.24)*(gust*(.052*reach*reach+.021*tip)+flutter*.012*tip);
   p.y+=.017*tip*flutter;
  }
  if(clothUV.y<-.5){
   float gust=sin(2.15*tick+p.x*.95-.54*p.z)+.35*sin(3.8*tick+p.z*2.4);
   if(clothUV.y> -1.5){
    float dist=length(eye.xz-p.xz);
    float edge=smoothstep(5.,fidelity>1.19?11.2:8.35,dist);
    p.y-=clothUV.x*edge*.152;
    p.x+=.0067*gust*clothUV.x;
    if(fieldSource.w>.001){
     vec3 delta=p.xyz-fieldSource.xyz;
     float d=length(delta);
     float wave=1.-smoothstep(.03,.74,abs(d-fieldBand.x));
     p.xz+=.059*wave*fieldBand.y*delta.xz/max(.02,d)*clothUV.x;
     p.y-=.016*wave*fieldBand.y*clothUV.x;
    }
   }else{
    float spring=clothUV.y> -4.?clamp(position.y,0.,1.):clothUV.x;
    p.x+=gust*.013*spring;
    p.y+=.006*sin(tick*2.73+p.x)*spring;
   }
  }
 #endif
 wPos=p.xyz;
 localP=position;patternUV=clothUV;
 wNormal=mat3(modelMatrix)*n;
 materialKey=int(matId+.5);
 gl_Position=projectionMatrix*viewMatrix*p;
}
`
export const depthF=`
varying vec2 leafUV;
uniform sampler2D sprays;
void main(){
 if(leafUV.y< -4.&&texture2D(sprays,leafUV+vec2(0,6)).a<.49)discard;
 gl_FragColor=vec4(1.);
}
`
export const depthV=`
#ifdef USE_SKINNING
#include <common>
#include <skinning_pars_vertex>
#endif
attribute vec2 clothUV;
varying vec2 leafUV;
void main() {
 leafUV=clothUV;
 vec4 wp=vec4(position,1.);
 #ifdef USE_SKINNING
 mat4 skin=skinWeight.x*getBoneMatrix(skinIndex.x)+skinWeight.y*getBoneMatrix(skinIndex.y)+skinWeight.z*getBoneMatrix(skinIndex.z)+skinWeight.w*getBoneMatrix(skinIndex.w);
 wp=bindMatrixInverse*skin*bindMatrix*wp;
 #endif
 #ifdef USE_INSTANCING
 wp=instanceMatrix*wp;
 #endif
 gl_Position=projectionMatrix*modelViewMatrix*wp;
}
`
const shared=`
uniform float dark, amber, tick, fidelity;
uniform vec3 sun;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float rand(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 s){
 vec2 u=floor(s),f=fract(s);
 f=f*f*(3.-2.*f);
 return mix(mix(rand(u),rand(u+vec2(1,0)),f.x),mix(rand(u+vec2(0,1)),rand(u+1.),f.x),f.y);
}
uniform highp sampler2DArray skies;
uniform vec4 skyYaw;
uniform float overcast;
vec3 hue(){
 return mix(mix(mix(vec3(.63,.734,.885),vec3(.655,.706,.772),overcast),vec3(.907,.543,.326),amber),vec3(.034,.052,.090),dark);
}
// HDR source hemispheres are pre-exposed and film compressed. Rotate to the
// same azimuth as the directional light, including in water and glazing.
vec3 sampleSky(vec3 d,float bias){
 float az=(atan(d.z,d.x)-atan(sun.z,sun.x))*.15915494;
 float y=acos(clamp(d.y,0.,1.))*.63661977;
 vec3 c=vec3(0.);
 if(dark<.9999){
  if(amber<.9999){
   if(overcast<.999)c=textureLod(skies,vec3(az+skyYaw.x,y,0.),bias).rgb;
   if(overcast>.001)c=mix(c,textureLod(skies,vec3(az+skyYaw.w,y,3.),bias).rgb,overcast);
   c*=vec3(.976,.995,1.029);
  }
  if(amber>.001){
   vec3 fall=textureLod(skies,vec3(az+skyYaw.y,y,1.),bias).rgb;
   float horizon=smoothstep(.38,1.,y);
   fall=fall*mix(vec3(.99,.929,1.),vec3(1.23,.805,.611),horizon);
   fall+=vec3(.146,.071,.042)*pow(sat(dot(sun,d)),14.);
   fall+=vec3(.154,.096,.038)*pow(sat(dot(sun,d)),95.)*(1.-overcast);
   c=mix(c,fall,amber);
  }
  float s=sat(dot(d,sun));
  c+=mix(vec3(.079,.067,.055),vec3(.18,.131,.087),amber)*pow(s,53.)*(1.-overcast);
  c+=vec3(.48,.47,.395)*smoothstep(.99982,.999965,s)*(1.-overcast);
 }
 if(dark>.001){
  vec3 night=textureLod(skies,vec3(az+skyYaw.z,y,2.),bias).rgb;
  night=night*vec3(.304,.517,.822)+vec3(.011,.022,.043);
  float moon=sat(dot(d,normalize(vec3(.23,.445,-.89))));
  night+=vec3(.73,.816,1.)*(smoothstep(.999883,.999944,moon)*.89+pow(moon,234.)*.197);
  c=mix(c,night,dark);
 }
 return c;
}
vec3 skyCol(vec3 ray){
 vec3 s=sampleSky(ray,2.35);
 return s*s*(.825+.146*dark);
}
vec3 encode(vec3 x){
 x=max(x,vec3(0));
 vec3 film=clamp((x*(1.9*x+.24))/(x*(1.78*x+.7)+.19),0.,1.);
 return pow(film,vec3(.454545));
}
`
// Both the survey grid and the Copernicus outer ring receive the same
// distance-dependent airlight. No artificial skyline is drawn over the DEM.
const distanceLight=`
vec3 throughAir(vec3 color,vec3 p,vec3 d,float dist,float altitude){
 float aerial=smoothstep(5.,400.,altitude);
 float weather=overcast*(1.-amber)*(1.-dark);
 float density=mix(.000315,.000165,aerial)+.000153*weather+.000076*dark;
 float mist=1.-exp(-pow(max(.001,dist-42.)*density,1.23));
 vec3 tint=mix(vec3(.48,.615,.709),vec3(.714,.742,.764),weather);
 tint=mix(tint,vec3(.832,.632,.526),amber);
 tint=mix(tint,vec3(.096,.146,.262),dark);
 tint+=pow(sat(dot(sun,d)),9.)*vec3(.147,.105,.085)*(1.-dark);
 float height=smoothstep(5.,480.,p.y);
 mist*=1.-height*.236;
 // Preserve local contrast over the campus in blue-hour aerial views.
 mist*=1.-.28*smoothstep(.7,.94,dark)*smoothstep(28.,108.,altitude)*(1.-smoothstep(380.,685.,dist));
 color=mix(color,tint,mist);
 if(dist>5800.){
   float farMix=smoothstep(5800.,19600.,dist);
   vec3 skylight=sampleSky(d,1.6);
   color=mix(color,skylight,farMix*.61);
 }
 return color;
}
`
// Draw transparent storefronts after all opaque architecture, before the HUD.
export const showcaseV=`
varying vec3 windowPoint;
void main(){
 windowPoint=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`
export const showcaseF=shared+`
varying vec3 windowPoint;
uniform vec3 eye;
uniform highp samplerCube nearbyMap;
uniform float nearbyWeight;
void main(){
 vec3 v=normalize(eye-windowPoint);
 vec3 n=normalize(cross(dFdx(windowPoint),dFdy(windowPoint)));
 vec3 ray=reflect(-v,n);
 float edge=pow(1.-sat(abs(dot(v,n))),3.);
 vec3 scene=encode(skyCol(ray)*.57);
 if(nearbyWeight>.01)scene=mix(scene,textureLod(nearbyMap,ray,0.).rgb,.94*nearbyWeight);
 float dirt=.10*noise(vec2(windowPoint.x+windowPoint.z,windowPoint.y*.34)*11.);
 vec3 glass=scene*vec3(.826,.98,1.)+vec3(.003,.017,.027);
 float low=1.-smoothstep(1.12,1.65,windowPoint.y);
 float film=1.-smoothstep(.016,.023,abs(windowPoint.y-1.633));
 glass=mix(glass,vec3(.759,.807,.824),low*.393+.531*film);
 gl_FragColor=vec4(glass,.104+edge*.51+dirt+.066*(1.-dark)+.153*low+.131*film);
}
`
export const skyV=`
varying vec3 vRay;
void main(){
 vRay=position;
 vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
 gl_Position=p.xyww;
}
`
export const skyF=shared+`
uniform float island;
varying vec3 vRay;
void main(){
 vec3 d=normalize(vRay);
 vec3 radiance=sampleSky(d,.02);
 vec3 col=radiance*radiance;
 if(island>.5){
  // Layer the horizon behind the elevated arena, with no campus underneath.
  vec2 az=d.xz/max(length(d.xz),.01);
  vec3 dusk=mix(vec3(.219,.347,.54),vec3(.026,.048,.106),dark);
  if(d.y<.22){
   for(int i=0;i<3;i++){
    float j=float(i);
    vec2 p=az*(3.4+j*1.4)+vec2(22.4*j,13.);
    float h=.039-.046*j+.155*(noise(p)-.38)+.047*(noise(p*3.12)-.6)+.015*noise(p*13.);
    float haze=smoothstep(-.144,.137,d.y);
    vec3 hill=dusk*(1.36-.389*j)+haze*vec3(.117,.084,.068)*(1.-.73*dark);
    hill+=vec3(.094,.09,.1)*(1.-dark*.95)*pow(1.-sat((h-d.y)*9.),3.);
    col=mix(col,hill,1.-smoothstep(h-.003,h+.003,d.y));
   }
  }
  if(island>1.5&&d.y>.044){
   float s=az.x*17.+sin(az.y*8.+tick*.17)+tick*.13;
   float ripple=sin(s*.31+1.22)+.41*sin(s*.83)+.22*sin(1.36*s);
   float y=d.y-.368-.102*ripple;
   float ribbon=exp(-abs(y)*12.)*(.62+.38*sin(s*7.2+tick*.18));
   ribbon+=.22*exp(-abs(y-.09)*5.);
   vec3 glow=mix(vec3(.013,.267,.238),vec3(.25,.027,.354),.5+.5*cos(az.x*4.+tick*.14));
   col+=glow*ribbon*smoothstep(.044,.18,d.y)*dark;
  }
 }
 gl_FragColor=vec4(island>.5?sqrt(max(col,vec3(0.))):radiance,0.);
}
`
export const localLights=`
vec3 artificial(vec3 p,vec3 n) {
 ivec2 tile=ivec2(floor(p.xz*.125))+ivec2(128);
 if(any(lessThan(tile,ivec2(0)))||any(greaterThan(tile,ivec2(255))))return vec3(0);
 vec3 light=vec3(0);
 for(int i=0;i<2;i++){
  vec4 ids=texelFetch(lampGrid,tile+ivec2(0,256*i),0);
  for(int j=0;j<4;j++){
   int id=int(ids[j]+.5);
   if(id==0)return light;
   vec4 g=texelFetch(lamps,ivec2(id,0),0);
   vec3 delta=g.xyz-p;
   float d2=dot(delta,delta);
   if(d2>max(64.,g.w*41.))continue;
   vec4 tint=texelFetch(lamps,ivec2(id,1),0);
   vec4 direction=texelFetch(lamps,ivec2(id,2),0);
   vec3 ld=delta*inversesqrt(max(.01,d2));
   float side=dot(ld,n);
   float att=(.25+.75*max(side,0.))*mix(1.,.2+.8*max(dot(-ld,direction.xyz),0.),direction.w);
   float bright=.775*g.w/(d2+tint.w)*att;
   light+=tint.rgb*min(3.2,bright)*(1.-smoothstep(710.,1625.,d2));
  }
 }
 return min(light,vec3(4.));
}
`
export const surface=shared+indirect+`
varying vec3 wPos;
varying vec3 wNormal;
varying vec3 localP;
varying vec2 patternUV;
flat varying int materialKey;
uniform sampler2D sprays;
uniform highp sampler2D palette, shadowA, shadowB, lamps, lampGrid, reflectMap;
uniform mat4 sunA, sunB, reflectMatrix;
uniform float mapSize, bigSize, mirror, reflectOn, wetGround, island, snowCover;
uniform vec3 eye;
uniform vec4 focus,fieldSource;
uniform vec3 fieldTint;
uniform vec2 fieldBand;
uniform vec4 ripples[8];
uniform highp samplerCube nearbyMap;
uniform float nearbyWeight;
float fadeShadow(sampler2D m,vec3 q,float bias,float pixel) {
  float z=q.z-bias;
  vec2 v=vec2(pixel,0.);
  vec2 grid=q.xy/pixel-.5;
  vec2 delta=fract(grid);
  vec2 uv=(floor(grid)+.5)*pixel;
  vec4 values=step(vec4(z),vec4(textureLod(m,uv,0.).r,textureLod(m,uv+v.xy,0.).r,textureLod(m,uv+v.yx,0.).r,textureLod(m,uv+vec2(pixel),0.).r));
  return mix(mix(values.x,values.y,delta.x),mix(values.z,values.w,delta.x),delta.y);
}
float shadow(vec3 p,vec3 n){
 float c=1.-max(dot(n,sun),0.);
 vec3 a=(sunA*vec4(p+n*(.016+c*.032),1.)).xyz*.5+.5;
 float reach=max(abs(a.x-.5),abs(a.y-.5));
 float vis=1.;
 if(reach<.48&&a.z>0.&&a.z<1.){
  vis=fadeShadow(shadowA,a,.000085+c*.00031,1./mapSize);
 }else{
  vec3 b=(sunB*vec4(p+n*(.15+c*.38),1.)).xyz*.5+.5;
  if(max(abs(b.x-.5),abs(b.y-.5))<.498)vis=fadeShadow(shadowB,b,.000093+c*.00027,1./bigSize);
 }
 return vis;
}
${distanceLight}
${localLights}
vec2 planeUV(vec3 pos,vec3 n){
 // Align masonry courses with the actual facade, including rotated A-zone wings.
 vec2 h=n.xz;
 if(abs(n.y)>.73)return pos.xz;
 vec2 axis=normalize(vec2(-h.y,h.x)+vec2(.000001));
 if(axis.x<0.)axis=-axis;
 return vec2(dot(pos.xz,axis),pos.y);
}
float joint(vec2 uv,vec2 gap){
 vec2 fw=max(fwidth(uv),vec2(.0001));
 vec2 d=.5-abs(fract(uv)-.5);
 vec2 e=1.-smoothstep(gap-fw*.48,gap+fw*.5,d);
 return max(e.x,e.y)*(1.-smoothstep(.42,1.,max(fw.x,fw.y)));
}
uniform highp sampler2DArray surfaces;
uniform highp sampler2D land,district;
uniform int groundId;
// In-plane tangents keep brick courses horizontal on every rotated building.
// Floors carry one continuous mapping across triangles and traffic islands.
// Modified Sentinel-2 data. The B03/B04/B08 field is used only outside
// the detailed campus model. The wetland mask is visual and cannot add
// a second collision surface or make the character swim on dry ground.
vec3 districtColor(vec3 p,float range){
 vec2 uv=p.xz/20480.+.5;
 vec2 survey=textureLod(district,uv,max(0.,log2(range/11200.))).rg;
 float green=smoothstep(.22,.85,survey.r);
 float water=1.-smoothstep(.072,.211,survey.r);
 float tree=smoothstep(.71,.936,survey.r);
 float canopyVariation=noise(p.xz*.0111)+.43*noise(p.xz*.0791);
 float pattern=noise(p.xz*.1024);
 vec3 town=mix(vec3(.223,.199,.141),vec3(.405,.383,.344),smoothstep(.45,.89,survey.g));
 vec3 ground=mix(town,vec3(.077,.143,.048),green);
 ground=mix(ground,vec3(.031,.079,.038),tree);
 ground=mix(ground,vec3(.049,.107,.11),water);
 ground*=.74+.31*canopyVariation+.23*(pattern-.43);
 ground*=.87+.34*survey.g;
 float fade=smoothstep(.409,.494,max(abs(uv.x-.5),abs(uv.y-.5)));
 return mix(ground,vec3(.042,.086,.047)*(.68+.48*canopyVariation),fade);
}
vec3 finish(vec3 base,inout vec3 n,vec3 p,int type,float dist,inout float rough){
 bool flatSurface=abs(n.y)>.73;
 vec2 uv=planeUV(p,n);
 float layer=-1.,amp=.67,bump=.31;
 vec2 scale=vec2(1.);
 if(type==3){
  layer=0.;scale=vec2(.4167,.556);amp=.96;bump=.55;
  base=mix(base,base*vec3(.893,1.041,1.097),step(base.g*2.,base.r));
 }else if(type==23){
  // Alternating 8 m strips of synthetic turf. Keep the meadow's bare soil off the pitch.
  layer=3.;scale=vec2(.78);amp=.33;bump=.37;
 }else if(type==4){
  float clump=noise(p.xz*.129)*.55+noise(p.xz*.471)*.28+noise(p.xz*1.71)*.17;
  float bare=smoothstep(.522,.78,clump);
  base=mix(base*vec3(.624,.745,.598),vec3(.288,.188,.086),bare*.65);
  base*=.74+clump*.43;
  if(materialKey==groundId){
    vec2 c=textureLod(land,p.xz/5120.+.5,0.).rg;
    float farFade=1.-smoothstep(1850.,2540.,max(abs(p.x),abs(p.z)));
    float wild=noise(p.xz*.01421)+.39*noise(p.xz*.0036);
    float growth=smoothstep(.14,.835,c.r+.089*(wild-.7));
    float forest=farFade*c.g+(1.-farFade)*.394;
    vec3 soil=mix(vec3(.386,.288,.148),vec3(.058,.151,.047),growth);
    soil=mix(soil,vec3(.029,.078,.034),forest*.815);
    float dry=.84+wild*.297;
    float core=smoothstep(291.,513.,max(abs(p.x+5.),abs(p.z+82.)));
    soil=mix(vec3(.151,.232,.08)*(.83+.24*growth),soil,core);
    base=mix(base,soil*dry,.63+.302*smoothstep(54.,382.,dist));
    float r=max(abs(p.x),abs(p.z));
    if(r>964.)base=mix(base,districtColor(p,dist),smoothstep(964.,1739.,r));
  }

  layer=3.;scale=vec2(.388);amp=.97;bump=.817;
  vec2 detail=mat2(.845,.546,-.546,.845)*p.xz*.554;
  vec3 leaf=textureGrad(surfaces,vec3(detail,8.),dFdx(detail),dFdy(detail)).rgb;
  base*=mix(vec3(1.),clamp(leaf*leaf*4.,.39,2.1),.41+.29*bare);
  // Local slope colours from the original walk study. The construction
  // embankment is opposite the grassy path, with a thin wetted margin.
  float bank=p.z+149.5+(p.x-147.)*.676;
  float inReach=smoothstep(112.,152.,p.x)*(1.-smoothstep(218.,236.,p.x))*(1.-smoothstep(11.,26.,abs(bank)));
  if(inReach>.004){
   float clay=smoothstep(-.9,3.86,bank+.88*(clump-.5));
   float wet=1.-smoothstep(-5.26,-4.14,p.y);
   float cut=inReach*smoothstep(-.112,.91,-p.y+.412*clump);
   float soil=mix(.25,.94,clay);
   float weight=clamp((soil+(clump-.5)*.75)*cut,0.,1.);
   base=mix(base,mix(vec3(.23,.174,.085),vec3(.473,.354,.245),clay),weight);
   base=mix(base,vec3(.126,.124,.047),wet*.63);
   if(weight>.16){layer=clay>.43?13.:15.;scale=vec2(.243);bump=.733;}
   if(wet>.47){layer=14.;scale=vec2(.62);bump=.816;}
  }
 }else if(type==6){
  layer=2.;scale=vec2(.451);amp=1.;bump=.52;
  base*=.56+.162*noise(uv*.59);
 }else if(type==7){
  layer=1.;scale=vec2(.5263);amp=.969;bump=.69;
  base*=vec3(.672,.675,.69)*(.897+.135*noise(uv*.49));
 }else if(type==8){
  layer=7.;scale=vec2(.796,.854);amp=.81;bump=.42;
 }else if(type==10||type==21){
  layer=type==10?9.:5.;amp=type==10?.373:.17;bump=type==10?.4:.196;
  scale=vec2(type==10?.535:.352);
  if(type==10)base*=.868;
 }else if(type==11){
  layer=9.;scale=vec2(1.303);amp=.34;bump=.25;
 }else if(type==17){
  layer=6.;scale=vec2(.765,.638);amp=.887;bump=.71;
 }else if(type==18){
  layer=8.;scale=vec2(.698);amp=.714;bump=.72;
  base*=.846;
 }else if(type==19){
  layer=p.y< -3.7?14.:13.;scale=vec2(.618);amp=.857;bump=.734;
 }else if(type==20){
  layer=12.;scale=vec2(.428);amp=.54;bump=.451;
  base*=.767;
 }else if(type==22){
  layer=11.;scale=vec2(.67);amp=.19;bump=.142;
 }
 float fade=1.-smoothstep(66.,184.,dist);
 if(fade>.005&&layer>=0.){
 vec2 st=uv*scale*vec2(1.,-1.);
 vec2 dx=dFdx(st),dy=dFdy(st);
 vec3 pigment=textureGrad(surfaces,vec3(st,layer*2.),dx,dy).rgb;
 vec3 polish=textureGrad(surfaces,vec3(st,layer*2.+1.),dx,dy).rgb;
 vec3 variance=clamp(pigment*2.,.135,1.92);
 variance*=mix(vec3(1.),variance,.636);
 base*=mix(vec3(1.),variance,amp*fade);
 vec3 tangent=flatSurface?vec3(1.,0.,0.):normalize(vec3(-n.z,0.,n.x)+vec3(.00001,0.,.00001));
 if(tangent.x<0.)tangent=-tangent;
 vec3 bitangent=flatSurface?vec3(0.,0.,1.):vec3(0.,1.,0.);
 vec2 slopes=polish.xy*2.-1.;
 n=normalize(n+(slopes.x*tangent+slopes.y*bitangent)*fade*bump);
 rough=mix(rough,clamp(polish.b,.16,.956),fade*amp*.71);
 if(type==6&&dist<53.){
  vec2 worn=uv*.137;
  base*=mix(vec3(1.),textureGrad(surfaces,vec3(worn,32.),dFdx(worn),dFdy(worn)).rgb*2.,fade*.36);
 }
 if(type==3||type==21||type==10||type==7){
  float weather=noise(uv*vec2(1.73,.39))*.58+noise(uv*vec2(.315,1.031))*.42;
  float foot=(1.-smoothstep(-.05,.61,p.y))*.141;
  base*=1.+fade*((weather-.5)*.241-foot);
 }
 }
 return base;
}
${snowLayer}
void main(){
 vec3 p=wPos;
 if(mirror>.5&&p.y<mix(.046,.491,wetGround))discard;
 float leaf=0.;
 if(patternUV.y< -4.){
  vec4 spray=texture2D(sprays,patternUV+vec2(0,6));
  if(spray.a<.31)discard;
  leaf=spray.r/spray.a;
 }
 vec4 base=texelFetch(palette,ivec2(materialKey,0),0);
 vec4 emi=texelFetch(palette,ivec2(materialKey,1),0);
 vec4 spec=texelFetch(palette,ivec2(materialKey,2),0);
 int kind=int(base.a+.5);
 vec3 toward=eye-p;
 float dist=max(.001,length(toward));
 vec3 v=toward/dist;
 vec3 n=normalize(cross(dFdx(wPos),dFdy(wPos)));
 if(dot(wNormal,wNormal)>.16)n=normalize(wNormal)*(gl_FrontFacing?1.:-1.);
 if(kind==16)n=vec3(0,1,0);
 if(leaf>0.){
   n=normalize(wNormal+vec3(.0,.14,.0));
  }
 float near=1.-smoothstep(12.,100.,dist);
 vec3 geometryNormal=n;
 vec3 albedo=finish(base.rgb,n,p,kind,dist,spec.z);
 float specPow=mix(12.,159.,sq(1.-spec.z));
 vec3 reflected=reflect(-v,n);
 float light=max(0.,dot(n,sun));
 float visibility=1.;
 if(light>.0&&dark<.985)visibility=shadow(p,geometryNormal);
 float up=n.y*.5+.5;
 float cloud=overcast*(1.-amber)*(1.-dark);
 vec3 fill=mix(mix(vec3(.153,.142,.126),vec3(.322,.384,.475),up),mix(vec3(.209,.196,.186),vec3(.394,.378,.393),up),amber);
 fill=mix(fill,mix(vec3(.025,.028,.039),vec3(.081,.114,.191),up),dark);
 fill=mix(fill,mix(vec3(.236,.225,.223),vec3(.766,.791,.831),up),cloud);
 vec3 daylight=mix(vec3(1.188,1.073,.915),vec3(1.825,.766,.349),amber)*(1.-dark)*(1.-.934*cloud);
 float cover=openSky(p+geometryNormal*.815+vec3(0.,.32,0.));
 float dust=0.;
 vec3 powder=vec3(0.);
 if(snowCover>.01 && island<.5 && spec.w>=0. && kind!=1 && kind!=2 && kind!=9 && kind!=12 && kind!=13 && geometryNormal.y>.25){
  if(p.y>22.&&geometryNormal.y>.92)cover=max(cover,openSky(p+vec3(0.,1.625,0.)));
  dust=snowCover*snowLayer(p,geometryNormal,kind,cover,dist,patternUV);
  float fleck=noise(p.xz*.811)*.47+noise(p.xz*3.81)*.31+noise(p.xz*17.21)*.22;
  powder=mix(vec3(.688,.752,.847),vec3(.97,.977,1.),fleck);
  if(kind!=5)albedo=mix(albedo,powder,dust*.966);
  spec.z=mix(spec.z,.81,dust);
  specPow=mix(specPow,17.,dust);
 }
 float ambient=mix(.476,.997,smoothstep(.04,.967,cover));
 if(kind==5||kind==9)ambient=mix(1.,ambient,.523);
 fill*=ambient;
 vec3 lampsLit=vec3(0.);
 float ambientBulbs=(1.-smoothstep(31.,64.,dist))*(1.-visibility*light)*(.36+.361*(1.-cover));
 if(dark>.01||amber>.26||ambientBulbs>.01)lampsLit=artificial(p,n)*max(ambientBulbs,max(dark,amber*.47));
 if(spec.w>.5){
  vec3 rim=normalize(vec3(-.49,.77,-.39));
  fill+=dark*(vec3(.178,.175,.195)+vec3(.46,.53,.69)*max(0.,dot(n,rim)));
 }
 if(kind==5){
  float fade=1.-smoothstep(142.,615.,dist);
  float m=.5;
  if(fade>.01){
   vec2 branch=p.xz+p.y*vec2(.45,.89);
   m=noise(branch*1.07)*.46+noise(branch*3.71)*.35+noise(branch*8.37)*.19;
  }
  float height=smoothstep(.45,2.17,localP.y);
  float veins=1.+(m-.5)*1.41*fade;
  albedo*=veins*mix(vec3(.418,.53,.49),vec3(.833,.86,.733),height);
  fill*=.69+.39*height;
  if(leaf>0.)albedo*=(.31+1.13*leaf)*mix(vec3(.77,.864,.87),vec3(1.22,1.031,.83),leaf);
  if(dist>87.){
    float depth=smoothstep(87.,644.,dist);
    float grove=noise(p.xz*.01421)+.381*noise(p.xz*.05291);
    albedo*=mix(vec3(1.),mix(vec3(.248,.396,.51),vec3(.779,.812,.639),grove*.78),depth);
    fill*=1.-depth*.23;
  }
  light=.41*max(dot(n,sun),0.)+.34*abs(dot(n,sun))+.135*height;
  visibility=mix(.2,1.,visibility);
  if(patternUV.y>=2.&&patternUV.y<=3.01){
   float tip=patternUV.y-2.;
   albedo*=1.23+.27*patternUV.x+.15*tip;
   light+=.12*(1.-abs(dot(n,v)));
  }
  albedo=mix(albedo,powder,dust*.94);
 }
 if(patternUV.y< -2.&&patternUV.y> -4.){
   float crossLeaf=abs(patternUV.x*2.-1.);
   float segment=1.-smoothstep(.018,.044,crossLeaf);
   float k=patternUV.y*46.-crossLeaf*4.1;
   float vein=pow(.5+.5*cos(k*6.283),7.)*(1.-smoothstep(.18,1.1,fwidth(k)));
   if(patternUV.y> -3.){
    float height=(-patternUV.y-2.12)/.711;
    albedo*=mix(vec3(.36,.45,.39),vec3(1.27,1.11,.97),height);
    albedo+=vec3(.043,.046,.017)*segment+vec3(.022,.027,.009)*vein;
    light=.27+.57*abs(dot(n,sun));
   }else{
    float tip=(-patternUV.y-3.17)/.68;
    albedo=mix(albedo*vec3(.64,.34,.23),albedo*1.23,tip);
    albedo+=vec3(.116,.044,.021)*vein;
    light=.28+.64*abs(dot(n,sun));
   }
  }
 if(kind==16)albedo*=mix(.57,1.31,patternUV.x);
 if(kind==9){
  float blush=1.-smoothstep(244.,258.,-p.z);
  fill+=mix(vec3(.39,.456,.547),vec3(.588,.392,.486),blush)*(1.-dark);
  lampsLit*=.62;
 }
 float sheen=pow(max(dot(sun,reflected),0.),specPow)*(1.-spec.z);
 if(kind==5||kind==16||kind==23||kind==11)sheen*=.25;
 vec3 rgb=albedo*(fill+daylight*light*visibility+lampsLit)+daylight*sheen*.19*visibility;
 float fresnel=pow(1.-sat(dot(n,v)),3.0);
 if(spec.w>.5)rgb+=dark*mix(vec3(.038,.059,.093),vec3(.138,.14,.19),up)*fresnel;
 // Irregular sheets of water after rain. Use the lake's reflected camera for
 // roads at campus level, falling back to a local probe on higher landings.
 if(wetGround>.01&&island<.5&&mirror<.5&&geometryNormal.y>.891&&dist<147.&&
    (kind==6||kind==7||kind==10||kind==18||kind==11)){
   float exposure=smoothstep(.29,.758,cover)*(1.-smoothstep(61.,147.,dist));
   if(exposure>.01){
    vec2 a=p.xz*mat2(.42,.17,-.17,.42);
    float puddles=noise(a*.434)*.398+noise(a*1.815)*.326+
       noise(a*4.633)*.171+noise(a*15.917)*.076+noise(a*47.38)*.029;
    float fillLevel=smoothstep(.455,.599,puddles);
    float film=exposure*(.133+.867*fillLevel);
    vec3 slope=normalize(mix(n,geometryNormal,.58+.417*fillLevel));
    vec3 ray=reflect(-v,slope);
    vec3 gloss=skyCol(ray);
    if(nearbyWeight>.01){
     vec3 local=textureLod(nearbyMap,ray,0.).rgb;
     gloss=mix(gloss,local*local,.90*nearbyWeight);
    }
    if(reflectOn>.5&&abs(p.y-.132)<.786){
     vec4 proj=reflectMatrix*vec4(p.x,.132,p.z,1.);
     vec2 st=proj.xy/proj.w*.5+.5;
     float edge=1.-smoothstep(.39,.49,max(abs(st.x-.5),abs(st.y-.5)));
     float spread=mix(.026,.0029,fillLevel);
     vec2 diff=(vec2(noise(a*14.),noise(a*45.))-.5)*spread+slope.xz*.027;
     vec3 image=texture2D(reflectMap,st+diff).rgb;
     gloss=mix(gloss,image*image,edge*.936);
    }
    float grazing=pow(1.-sat(dot(slope,v)),3.);
    rgb*=1.-exposure*(.173+.252*fillLevel);
    rgb=mix(rgb,gloss,film*(.067+.626*grazing));
    rgb+=pow(sat(dot(ray,sun)),105.)*.37*daylight*film;
   }
 }
 if(kind==13&&dist<5.){
  float pebble=rand(floor(localP.xz*460.)+floor(localP.y*460.)*1.73);
  rgb*=1.+(pebble-.5)*.164*(1.-smoothstep(2.,5.,dist));
  rgb+=vec3(.207,.135,.08)*pow(sat(dot(reflected,sun)),72.)*(1.-dark);
 }
 if(kind==14){
  vec3 gloss=skyCol(reflected);
  if(nearbyWeight>.01){
   vec3 env=textureLod(nearbyMap,reflected,0.).rgb;
   gloss=mix(gloss,env*env,.83*nearbyWeight);
  }
  rgb=rgb*.74+gloss*(.34+.37*fresnel)+vec3(.19,.367,.38)*fresnel+daylight*pow(sat(dot(reflected,sun)),83.);
 }
 if(kind==15){
  vec2 st=patternUV;
  float stripe=st.y+st.x*.42;
  vec3 ink=vec3(.018,.178,.192);
  if(stripe<.6)ink=vec3(.029,.411,.364);
  if(stripe<.35)ink=vec3(.919,.278,.051);
  vec2 q=(st-vec2(.5,.5))*vec2(1.361,1.);
  float radius=length(q);
  if(abs(radius-.369)<.017||abs(radius-.322)<.004)ink=vec3(.967,.793,.46);
  float arch=length(vec2(q.x,max(q.y-.022,0.)));
  if(arch<.183&&arch>.118&&q.y>-.188)ink=vec3(.95,.865,.67);
  if(q.y<-.057&&q.y>-.153&&abs(q.x)<.224)ink=vec3(.99,.426,.135);
  if(min(min(st.x,1.-st.x),min(st.y,1.-st.y))<.021)ink=vec3(.941,.854,.612);
  float threads=(.051*sin(st.x*1177.)+.055*sin(st.y*784.))*(1.-smoothstep(4.,11.,dist));
  rgb=ink*(fill+lampsLit+daylight*(.16+.68*abs(dot(n,sun))*visibility)+.058)*(1.+threads);
 }
 if(kind==2){
  vec3 sky=skyCol(reflected);
  vec2 uv=planeUV(p,n);
  float h=spec.w<-.5?3.35:3.62;
  vec2 paneSize=vec2(3.28,h);
  vec2 pane=(uv-vec2(0.,.46))/paneSize;
  vec2 sheet=fract(pane);
  float window=rand(floor(pane));
  float lit=smoothstep(.626,.737,window);
  // Ray through glass intersecting an extruded room. Storeys with pulled
  // curtains mask the side wall, including at sunset.
  vec2 axis=vec2(-n.z,n.x);
  if(axis.x<0.)axis=-axis;
  vec3 dir=-vec3(dot(axis,v.xz),v.y,max(.025,dot(n,v)));
  vec2 bound=mix(vec2(0.),vec2(1.),step(vec2(.0),dir.xy));
  vec2 wall=(bound-sheet)/(mix(vec2(-1.),vec2(1.),step(vec2(.0),dir.xy))*max(abs(dir.xy),vec2(.00001)));
  float reach=min(min(wall.x,wall.y),-1.15/dir.z);
  vec3 loc=vec3(sheet,0.)+max(0.,reach)*dir;
  float edge=1.-smoothstep(.06,.37,min(1.-loc.y,loc.y));
  float room=.75+.25*loc.y-.14*edge+.13*loc.z;
  float mullion=joint(pane*vec2(2.,1.),vec2(.0042,.0075));
  float parallax=1.-smoothstep(31.,103.,dist);
  float blind=smoothstep(.992+.003*window,1.,cos(sheet.y*163.))*.24;
  float shut=smoothstep(.5,.93,rand(floor(pane)+5.));
  float curtain=smoothstep(.267+.21*window,.277+.21*window,abs(sheet.x-.5));
  float pulled=curtain*shut;
  float folds=.36+.31*sin(sheet.x*105.)+.18*sin(sheet.x*55.);
  float strip=1.-smoothstep(.025,.075,abs(loc.z+.514));
  float lamp=strip*step(.992,loc.y)*smoothstep(.07,.12,loc.x)*smoothstep(.07,.12,1.-loc.x);
  float frame=1.-smoothstep(.0,.03,min(sheet.y,1.-sheet.y));
  vec3 inside=mix(vec3(.041,.056,.065),vec3(.009,.016,.025),dark)*room;
  inside+=vec3(1.,.62,.331)*lit*mix(.056,.48,dark)*room;
  inside+=vec3(.72,.67,.56)*(.12+.35*lit*dark)*pulled*folds;
  inside+=vec3(1.,.82,.59)*lamp*(.09+.38*lit)*parallax;
  inside*=1.-frame*.36-blind*shut*parallax;
  rgb=mix(rgb*vec3(.49,.431,.4),inside,.58+.111*parallax);
  rgb=mix(rgb,sky*vec3(.21,.257,.277),.227+fresnel*.57);
  if(nearbyWeight>.01&&dist<89.){
   vec3 scene=textureLod(nearbyMap,reflected,0.).rgb;
   vec3 tint=mix(vec3(.633,.698,.697),vec3(.97,.94,.91),amber);
   float amount=(.305+.472*fresnel)*(1.-smoothstep(27.,89.,dist))*nearbyWeight;
   rgb=mix(rgb,scene*scene*tint,amount);
  }
  rgb*=(.777+.173*window)*(.79+.21*cover);
  float grime=noise(uv*vec2(4.57,.978))*.46+noise(uv*.82)*.54;
  rgb+=vec3(.036,.035,.033)*grime*grime*parallax*(1.-dark);
  rgb*=1.-mullion*.39*parallax;
  float aerialWindows=smoothstep(28.,108.,eye.y)*smoothstep(.58,.95,dark);
  rgb+=vec3(.704,.502,.303)*lit*(dark+.152*amber)*(.089+.246*room)*(1.+aerialWindows*1.7);
 }
 if(kind==1){
  vec2 wave=p.xz*vec2(1.65,3.1);
  float a=noise(wave+tick*.53)-.5,b=noise(wave.yx*vec2(1.16,.55)-tick*.57)-.5;
  // Split the ripples into overlapping wind and capillary bands. Attenuate
  // the high frequencies before the Nyquist limit on the horizon.
  float fine=1.-smoothstep(16.,68.,dist);
  float phase=.77*tick;
  vec2 wave2=p.xz*vec2(2.58,12.7)+vec2(.47,-1.52)*tick;
  float w=noise(wave2+vec2(a,b)*.54)-.5;
  float w2=noise(vec2(wave2.y*.548-wave2.x,wave2.x*1.71)+phase)-.5;
  float broad=noise(p.xz*.44+phase*.16)-.5;
  a=.65*a+fine*(.395*w+.38*w2)+.21*broad;
  b=.59*b+fine*(.67*w-.27*w2)+.26*broad;
  float foam=0.;
  if(dist<58.){
   for(int j=0;j<8;j++){
    vec4 wavelet=ripples[j];
    float age=wavelet.z;
    if(age>2.2)continue;
    vec2 q=p.xz-wavelet.xy;
    float d=length(q)+.0001;
    float edge=d-(.11+age*1.46);
    float weight=wavelet.w*(1.-smoothstep(.08,2.17,age))*exp(-sq(edge)*6.6);
    float bump=sin(edge*21.)*weight;
    a+=q.x/d*bump*1.4;b+=q.y/d*bump*1.44;
    foam+=max(0.,bump)*.16;
   }
  }
  vec3 nn=normalize(vec3(a*.108,1.,b*.089));
  vec3 ray=reflect(-v,nn);
  float f=sat(.13+pow(1.-sat(dot(nn,v)),2.46)*.86);
  vec3 reflection=skyCol(ray);
  // On the lowest graphics setting the pond still has a shaded shoreline.
  float banks=1.-smoothstep(.016,.16,ray.y);
  reflection=mix(reflection,vec3(.072,.123,.096)*(1.-dark*.741),banks*.76);
  vec3 water=mix(vec3(.028,.104,.091),vec3(.006,.036,.053),dark)*(.612+visibility*.37+(.384*a+.298*b)+.48*broad);
  if(p.y< -4.){
   water=mix(vec3(.115,.101,.042),vec3(.028,.027,.022),dark)*(.77+.24*visibility+.28*broad);
   reflection*=mix(vec3(.547,.523,.351),vec3(.63,.64,.58),dark);
   f*=.64;
  }
  vec2 glint=p.xz*vec2(5.24,8.18);
  float cells=noise(glint+vec2(a,b)*.63);
  float threads=1.-smoothstep(.003,.075,abs(cells-.493));
  water+=vec3(.029,.055,.043)*threads*threads*fine*visibility*(1.-dark)*(.57+.43*broad);
  if(reflectOn>.5&&abs(p.y-.08)<.3){
   vec4 rp=reflectMatrix*vec4(p,1.);
   vec2 uv=rp.xy/rp.w*.5+.5;
   float fade=1.-smoothstep(.435,.49,max(abs(uv.x-.5),abs(uv.y-.5)));
   vec3 mirrorColor=texture2D(reflectMap,uv+vec2(a,b)*vec2(.009,.021)*min(1.,40./dist)).rgb;
   reflection=mix(reflection,mirrorColor*mirrorColor*(.94+.31*dark),fade);
  }
  rgb=mix(water,reflection,f)+vec3(.63,.82,.97)*foam*(1.-dark*.65)+daylight*pow(sat(dot(ray,sun)),680.)*3.4;
  rgb+=vec3(.46,.82,1.)*dark*pow(sat(dot(ray,normalize(vec3(.23,.445,-.89)))),942.)*.72;
 }
 if(kind!=2){
  float intensity=mix(spec.x,emi.a,max(dark,.2*amber));
  if(kind==0&&intensity<.75)intensity*=.38;
  if(kind==12)intensity*=.67+.28*rand(floor(p.xy*.91));
  rgb+=emi.rgb*intensity*.73;
 }
 if(fieldSource.w>.001&&mirror<.5){
  vec3 delta=fieldSource.xyz-p;
  float d=length(delta);
  float shell=1.-smoothstep(.01,.29,abs(fieldBand.x-d));
  float strength=fieldSource.w/(1.+d*d*.73)*(.48+.52*max(0.,dot(n,delta/max(.011,d))));
  rgb+=fieldTint*(strength+.71*fieldBand.y*shell)*(.76+.24*dark);
 }
 if(focus.w>0.){
  float q=length(p-focus.xyz);
  rgb+=vec3(.045,.71,.53)*(.39*exp(-abs(q-focus.w)*72.)+.075*(1.-smoothstep(0.,focus.w,q)));
 }
 float highlight=sat((max(max(rgb.r,rgb.g),rgb.b)-1.12)*.78);
 vec3 outputColor=throughAir(encode(rgb),p,-v,dist,eye.y);
 gl_FragColor=vec4(outputColor,highlight);
}
`
export const postV=`
varying vec2 tex;
void main(){tex=uv; gl_Position=vec4(position.xy,0.,1.);}
`
export const postF=`
varying vec2 tex;
uniform sampler2D sceneColor,sceneDepth;
uniform vec4 shock;
uniform vec3 shockTint;
uniform vec2 px,clip;
uniform float dark,amber,fidelity;
float zAt(vec2 uv){
 float d=texture2D(sceneDepth,uv).r;
 return clip.x*clip.y/(clip.y-d*(clip.y-clip.x));
}
float valley(float x,float y,float z,float range){
 float a=(z-x)/range,b=(z-y)/range;
 float u=clamp((a+b)*.87-.036,0.,1.);
 return u*(1.-smoothstep(.78,4.,max(abs(a),abs(b))));
}
void main(){
 vec2 at=tex;
 float energy=0.,arc=0.;
 vec2 away=vec2(0.);
 if(shock.w>.001){
  float u=shock.z;
  vec2 q=tex-shock.xy;
  float distanceToHit=length(q*vec2(px.y/px.x,1.));
  float d=distanceToHit-.021-.523*(1.-pow(1.-u,2.3));
  arc=(1.-smoothstep(.003,.117,abs(d)))*(1.-u)*shock.w;
  energy=shock.w*exp(-u*11.)*(1.-smoothstep(.012,.637,distanceToHit));
  away=q/max(distanceToHit,.08);
  at-=away*(.0057*arc+.0068*energy);
 }
 vec4 base=texture2D(sceneColor,at);
 vec3 col=base.rgb;
 if(shock.w>.001){
  // A short lens impulse is centered on the actual edit, including off-axis hits.
  vec2 split=away*(.0027*arc+.0015*energy);
  col.r=texture2D(sceneColor,at-split).r;
  col.b=texture2D(sceneColor,at+split).b;
  col+=shockTint*(energy*.27+arc*arc*.092);
 }
 float z=zAt(tex);
 float ao=0.;
 if(z<146.&&fidelity>.53){
  float radius=min(.47,z*.046);
  vec2 unit=px*min(64.,radius/(max(.001,z)*px.y));
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  vec2 d=vec2(cos(jitter*3.),sin(jitter*3.));
  for(int i=0;i<8;i++){
   float f=.115+float(i)*.114;
   vec2 stepv=d*unit*f;
   float a=zAt(tex+stepv),b=zAt(tex-stepv);
   ao+=valley(a,b,z,radius*f);
   d=mat2(.27,.962,-.962,.27)*d;
  }
  ao*=.134*(1.-smoothstep(47.,146.,z));
 }
 col*=1.-ao*.47;
 vec3 glow=vec3(0.);
 if(dark>.05||amber>.22){
  vec2 d=vec2(.956,.293);
  for(int j=0;j<14;j++){
   vec4 c=texture2D(sceneColor,tex+d*px*(1.86+float(j)*1.11));
   glow+=c.rgb*c.a*(1.-float(j)*.046);
   d=mat2(-.737,.675,-.675,-.737)*d;
  }
 }
 col+=glow*.041*max(dark,amber*.42);
 vec2 uv=tex-.5;
 col*=1.-dot(uv,uv)*.146;
 float luma=dot(col,vec3(.233,.674,.093));
 col=mix(vec3(luma),col,.907+.055*dark);
 col+=vec3(.002,.006,.013)*(1.-smoothstep(.072,.553,luma));
 col+=vec3(.012,.005,-.004)*smoothstep(.53,.91,luma)*(1.-dark);
 col=col*(1.075-.039*dark)-vec3(.037,.033,.025)*(1.-dark*.78);
 col=col-.337*max(col-.91,vec3(0.));
 gl_FragColor=vec4(col,1.);
}
`
