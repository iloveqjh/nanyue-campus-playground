// Prepare compact texture arrays for WebGL. All source maps are CC0 from
// Poly Haven. Run 'node tools/natural.mjs --fetch' once to restore original files.
import {chromium} from 'playwright'
import {FloatType} from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
const materials=['brick_wall_09','concrete_pavement','clean_asphalt','grass_ground','leafy_grass','grey_plaster_02','chinese_hackberry_bark','fine_grained_wood','brick_pavement','granular_concrete','denim_fabric','metal_plate_02','concrete_tiles_02','dry_ground_rocks','dry_river_pebbles','grass_path_2','gravel_concrete_03']
const skies=[
 ['kloofendal_48d_partly_cloudy_puresky',1.04],
 ['evening_road_01_puresky',.329],
 ['qwantani_night_puresky',.083],
 ['kloofendal_overcast_puresky',.54]
]
const root='sources/haven/'
if(process.argv.includes('--fetch')){
 const args=[...materials.flatMap(m=>['Diffuse','nor_gl','arm'].map(k=>m+':'+k)),...skies.map(([m])=>m+':hdri:2k:hdr')]
 execFileSync('python',['tools/haven.py',...args],{stdio:'inherit'})
}
const browser=await chromium.launch({channel:'msedge',headless:true})
const stats=[]
const blobs=[]
const push=(name,b64)=>{
 const buf=Buffer.from(b64,'base64')
 blobs.push(buf)
 stats.push([name,buf.length])
}
try{
 const page=await browser.newPage()
 for(const id of materials){
  const file=JSON.parse(fs.readFileSync(root+id+'.json','utf8'))
  const src=['Diffuse','nor_gl','arm'].map(key=>fs.readFileSync(root+path.basename(file[key]['1k'].jpg.url),'base64'))
  const [albedo,normal,average]=await page.evaluate(async ({src,id})=>{
   const n=768,can=document.createElement('canvas')
   can.width=n;can.height=n
   const ctx=can.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingQuality='high'
   const maps=[]
   for(const str of src){
    const im=new Image();im.src='data:image/jpeg;base64,'+str;await im.decode()
    ctx.drawImage(im,0,0,n,n)
    maps.push(ctx.getImageData(0,0,n,n))
   }
   const [a,b,c]=maps.map(v=>v.data),mean=[0,0,0]
   const webp=(im,q)=>{ctx.putImageData(im,0,0);return can.toDataURL('image/webp',q).split(',')[1]}
   for(let k=0;k<a.length;k+=4)for(let channel=0;channel<3;channel++)mean[channel]+=a[k+channel]/n/n
   // Center the diffuse channels at neutral gray. The facade's surveyed color
   // comes from the model; AO and luminance variation come from the scans.
   for(let k=0;k<a.length;k+=4){
    for(let channel=0;channel<3;channel++)a[k+channel]=128*a[k+channel]/mean[channel]*(.36+.64*c[k]/255)
    b[k+2]=c[k+1]
   }
   return [webp(maps[0],.846),webp(maps[1],.885),mean.map(Math.round)]
  },{src,id})
  push(id+'-diffuse',albedo);push(id+'-normal',normal)
  console.log(id,average,Math.round((albedo.length+normal.length)*.75/1024),'KiB')
 }
 const skyYaw=[]
 for(const [id,exposure] of skies){
  const src=fs.readFileSync(root+id+'_2k.hdr')
  const {data,width,height}=new HDRLoader().setDataType(FloatType).parse(src.buffer.slice(src.byteOffset,src.byteOffset+src.length))
  const sky=Buffer.alloc(width*height*2)
  let peak=0,at=0
  // Only the upper hemisphere is used. Gamma-compressed filmic radiance
  // keeps the cloud texture, while the solar disc is lit separately.
  for(let i=0;i<width*height/2;i++){
   const t=i*4,m=data[t]+data[t+1]+data[t+2]
   if(m>peak){peak=m;at=(i%width)/width}
   for(let j=0;j<3;j++){
    const c=data[t+j]*exposure
    sky[t+j]=Math.round(255*Math.pow((c*(1.9*c+.24))/(c*(1.78*c+.7)+.19),1/2.2))
    if(c>3.55)sky[t+j]=255
   }
   sky[t+3]=255
  }
  skyYaw.push(at)
  const url=await page.evaluate(({w,h,str})=>{
   const a=Uint8ClampedArray.from(atob(str),c=>c.charCodeAt(0))
   const cv=document.createElement('canvas');cv.width=w;cv.height=h
   cv.getContext('2d').putImageData(new ImageData(a,w,h),0,0)
   return cv.toDataURL('image/webp',.943).split(',')[1]
  },{w:width,h:height/2,str:sky.toString('base64')})
  push(id,url)
  console.log(id,at,url.length)
  fs.mkdirSync('qa',{recursive:true})
  fs.writeFileSync('qa/'+id+'.webp',Buffer.from(url,'base64'))
 }
 const header=Buffer.from(JSON.stringify({materials,skyYaw,shots:stats,size:768,skySize:2048}))
 const size=Buffer.alloc(4);size.writeUInt32LE(header.length)
 const data=Buffer.concat([size,header,...blobs])
 fs.writeFileSync('cache/natural.pack',data)
 console.log('size',data.length)
 const links=materials.concat(skies.map(a=>a[0])).map(id=>'https://polyhaven.com/a/'+id)
 fs.writeFileSync('licenses/NATURAL.txt','实景材质与天光 / Poly Haven · CC0 1.0\nhttps://polyhaven.com/license\n\n校园参考色来自现有模型和现场记录，微观表面与天空采用下列共享素材。天空为照明和气氛参考，非恩平实拍。\n\n'+links.join('\n')+'\n')
}finally{await browser.close()}

