import * as T from 'three'

// Two linear RGBA8 arrays. Decode locally, one WebP at a time, so we don't
// need 30 persistent DOM images or a sampler per surface in WebGL 2.
const expected=['brick_wall_09','concrete_pavement','clean_asphalt','grass_ground','leafy_grass','grey_plaster_02','chinese_hackberry_bark','fine_grained_wood','brick_pavement','granular_concrete','denim_fabric','metal_plate_02','concrete_tiles_02','dry_ground_rocks','dry_river_pebbles','grass_path_2','gravel_concrete_03']
export async function readSurfaces(encoded){
 const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
 const start=new DataView(bytes.buffer).getUint32(0,true)+4
 const {size,skySize,shots,skyYaw,materials}=JSON.parse(new TextDecoder().decode(bytes.subarray(4,start)))
 if(String(materials)!==String(expected)||skyYaw.length!==4||shots.length!==expected.length*2+4)
  throw Error('场景材质版本与模型不一致，请使用同一版本的素材包')
 const divisor=matchMedia('(pointer: coarse)').matches||(navigator.deviceMemory||8)<4?2:1
 const cv=document.createElement('canvas')
 const c=cv.getContext('2d',{willReadFrequently:true})
 let offset=start,index=0
 async function array(w,h,count,sky){
  w=cv.width=w/divisor
  h=cv.height=h/divisor
  const stride=w*h*4
  const pixels=new Uint8Array(stride*count)
  for(let i=0;i<count;i++){
   const [id,length]=shots[index++]
   const blob=new Blob([bytes.subarray(offset,offset+length)],{type:'image/webp'})
   offset+=length
   const frame=await createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none'})
   if(frame.width!==w*divisor||frame.height!==h*divisor)throw Error('材质尺寸不符 · '+id)
   c.drawImage(frame,0,0,w,h);frame.close()
   pixels.set(c.getImageData(0,0,w,h).data,stride*i)
  }
  const t=new T.DataArrayTexture(pixels,w,h,count)
  t.wrapS=T.RepeatWrapping
  t.wrapT=sky?T.ClampToEdgeWrapping:T.RepeatWrapping
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
  t.generateMipmaps=true;t.anisotropy=sky?1:divisor===2?2:4;t.needsUpdate=true
  return t
 }
 const surfaces=await array(size,size,materials.length*2,false)
 const skies=await array(skySize,skySize/4,skyYaw.length,true)
 if(offset!==bytes.length)throw Error('材质包未完整读取')
 const detail=layer=>{
  const {data,width:w,height:h}=surfaces.image
  const t=new T.DataTexture(data.subarray(4*w*h*layer,4*w*h*(layer+1)),w,h)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
 }
 return {surfaces,skies,yaw:new T.Vector4(...skyYaw),weave:detail(20),brushed:detail(22)}
}

// The cached packet predates the film's stadium study. Use the linear-light
// midpoint of each paint ramp, keeping the painted lines and trim independent.
export const sportPaint=new Map([
 ['蓝色跑道','00549d'],['缓冲区','035ea8'],['草坪 0','38641c'],['草坪 1','4e7e20'],
 ['紫场','3e2073'],['粉色缓冲','c46583'],['蓝场','192e5a'],['蓝色缓冲','1b7799'],
 ['网球场','28425a'],['网球区','2d829a'],['蓝色练习墙','073057'],['球网','0d101b'],
 ['柱脚软包','5d1982'],['柠黄色座椅','ffbd0a'],['橘色支座','dc5119']
].map(([name,hex])=>['05 · '+name,hex]))

export function surfaceType(name,type,metal,rough){
 if(/^05 · 草坪 [01]$/.test(name))return 23
 if(/树干|嫩枝|新枝|棕榈干/.test(name))return 17
 if(/广场砖橙|透水砖|烧结砖/.test(name))return 18
 if(/树池土|河滩|溪岸碎土|施工土|道砟|泥地|^南溪 · (756f62|8c897c|a29f92|b1aa99|656758|928d78)/.test(name))return 19
 if(/哑光地砖|室内石地面|水磨石墙面/.test(name))return 20
 if(/浅木|深木|榉木|木座椅/.test(name))return 8
 if(/砂岩白|水泥|地檐|暖灰路缘|石球|踏步|浅色压顶|抛光石|收边石|花岗石块|通道深灰石|浅板岩/.test(name))return 10
 if(/浅色饰砖/.test(name))return 3
 if(name==='公寓细部 · 玻璃')return 2
 if(!type&&/^NY_/.test(name)&&rough>.61&&metal<.1)return 21
 if(!type&&(metal>.43||/铝合金|铝框|不锈钢|拉丝铜|铝条/.test(name)))return 22
 return type
}
