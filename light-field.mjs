import * as T from 'three'
import {unpack} from './packet.mjs'
export async function readSkyLight(encoded){
 const bytes=await unpack(encoded),header=new DataView(bytes)
 const w=header.getUint16(0,true),h=header.getUint16(2,true),d=header.getUint16(4,true)
 const min=header.getInt16(6,true)*.001,pixel=header.getUint16(8,true)*.001,y=header.getUint16(10,true)*.001
 const raw=new Uint8Array(bytes,12)
 if(raw.length!==w*h*d)throw Error('天光体积与尺寸不符')
 return gl=>{
  let dim=w,rows=h,voxels=raw
  if(gl.getParameter(gl.MAX_3D_TEXTURE_SIZE)<w){
   dim=w/2;rows=h/2;voxels=new Uint8Array(dim*rows*d)
   for(let i=0;i<voxels.length;i++){
    const x=i%dim,j=(i-x)*4+x*2
    voxels[i]=(raw[j]+raw[j+1]+raw[j+w]+raw[j+w+1])*.25
   }
  }
  const t=new T.Data3DTexture(voxels,dim,rows,d)
  t.format=T.RedFormat;t.type=T.UnsignedByteType
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;t.needsUpdate=true
  return {skyField:{value:t},skyBounds:{value:new T.Vector4(1/(w*pixel),1/(h*pixel),1/(y*d),-min/(y*d))}}
 }
}
export const indirect=`
uniform highp sampler3D skyField;
uniform vec4 skyBounds;
float openSky(vec3 pos){
 vec3 uv=pos.xzy*skyBounds.xyz+vec3(.5,.5,skyBounds.w);
 vec3 edge=abs(uv-.5);
 float bound=smoothstep(.47,.5,max(max(edge.x,edge.y),edge.z));
 if(bound>=1.)return 1.;
 return mix(textureLod(skyField,uv,0.).r,1.,bound);
}
`
