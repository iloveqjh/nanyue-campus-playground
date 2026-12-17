// Portraits come from the actual skinned characters, not separate concept art.
const {start}=require('../driver.cjs'),fs=require('node:fs')
;(async()=>{
 const {p,b,send,errors}=await start({lobby:true,channel:'msedge',w:1280,h:820})
 try{
  await p.locator('#lobby [data-wardrobe]').click()
  const images=await send((g,selected)=>{
   const cast=g.cast,r=cast.renderer,c=cast.cam
   const out=document.createElement('canvas')
   out.width=out.height=144
   const ctx=out.getContext('2d')
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
   const frames=[]
   r.setPixelRatio(1);r.setSize(512,512,false)
   for(let i=0;i<document.querySelectorAll('#roster button').length;i++){
    if(selected.length&&!selected.includes(document.querySelectorAll('#roster button')[i].dataset.actor))continue
    cast.preview(i);const a=cast.demo
    a.g.rotation.y=.21
    a.motion(.01,1.78,0);a.u.blink.value=0
    cast.kit(a,1.78,false)
    const focus=a.nodes.eye_l.getWorldPosition(a.g.position.clone()),height=focus.y-(a.id==='xing'?.009:.038)
    const frog=a.pet?.frog
    const center=a.pet?frog?(a.id==='miniwa'?.912:a.id==='naishen'||a.id==='angelwa'?1.214:1.17):Math.min(a.height*.726,height+.018):height
    const width=frog?(a.id==='naidouear'||a.id==='angelwa'?2.697:a.id==='miniwa'?1.578:a.height*1.294):a.pet?(a.id==='naigou'?2.595:a.bind.leg_forel?2.36:Math.max(2.066,a.height*1.73)):a.id==='xing'?1.05:.987
    c.aspect=1;c.fov=29;c.position.set(0,center+.026,width)
    c.lookAt(0,center,0);c.updateProjectionMatrix()
    r.render(cast.scene,c)
    ctx.clearRect(0,0,out.width,out.height)
    ctx.drawImage(r.domElement,0,0,144,144)
    frames.push([a.id,ctx.canvas.toDataURL('image/webp',.955).split(',')[1],r.domElement.toDataURL('image/png').split(',')[1]])
   }
   return frames
  },process.argv.slice(2))
  for(const [id,data,full] of images){
   console.log(id,data.length)
   fs.writeFileSync('art/face-'+id+'.webp',Buffer.from(data,'base64'))
   fs.writeFileSync('qa/face-'+id+'.png',Buffer.from(full,'base64'))
  }
  if(errors.length)throw Error(errors.join(', '))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

