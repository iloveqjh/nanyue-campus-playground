// Standalone smoke test for the local GLB cache, meshes and moving collision boxes.
// Run from the project root after packing the contributor's model. Requires Edge.
const fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright')
const {buildSync}=require('esbuild')

async function check(encoded){
 const {T,loadRoomKit}=window.RoomTest
 const kit=await loadRoomKit(encoded)
 const lighting={dark:{value:0},amber:{value:0}}
 kit.setLighting(lighting)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(78,16/9,.05,50)
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 renderer.setSize(1200,675)
 scene.background=new T.Color(0xb3c9d8)
 document.body.style.margin='0'
 document.body.appendChild(renderer.domElement)
 const assert=(value,description)=>{if(!value)throw Error(description)}
 let checks=0
 // A walking character's 0.293 m capsule plus the controller's 0.019 m margin.
 function blocked(boxes,x,z){
  return boxes.some(([cx,cy,cz,w,h,d,yaw=0])=>{
   if(cy+h/2<.04||cy-h/2>1.74)return false
   const u=(x-cx)*Math.cos(yaw)-(z-cz)*Math.sin(yaw)
   const v=(x-cx)*Math.sin(yaw)+(z-cz)*Math.cos(yaw)
   return Math.hypot(Math.max(0,Math.abs(u)-w/2),Math.max(0,Math.abs(v)-d/2))<.312
  })
 }
 for(const beds of [1,2,4]){
  const a=kit({beds,seed:0}),b=kit({beds,seed:12})
  assert(a.group!==b.group,'room transforms must not be shared')
  for(let j=0;j<3;j++){
   const door=a.doors[j],other=b.doors[j]
   other.panel.updateMatrixWorld()
   const resting=other.panel.matrixWorld.clone()
   for(let i=0;i<=16;i++){
    const box=door.pose(i/16)
    assert(box.every(Number.isFinite)&&box.slice(3,6).every(v=>v>0),door.label+' invalid box')
    door.panel.updateMatrixWorld()
    const bounds=new T.Box3().setFromObject(door.panel,true)
    const center=new T.Vector3(...box)
    assert(center.distanceTo(bounds.getCenter(new T.Vector3()))<.072,door.label+' panel offset')
    other.panel.updateMatrixWorld()
    assert(resting.equals(other.panel.matrixWorld),'shared door animation')
    checks++
   }
   const [x,,z]=door.center
   assert(blocked([door.pose(0)],x,z),door.label+' shut')
   assert(!blocked([door.pose(1)],x,z),door.label+' open')
  }
  const boxes=a.boxes.concat(a.doors.map(d=>d.pose(1)))
  // Entry, bathroom, passage beside desks, balcony and guard.
  const path=[[-.19,.63],[-.19,-1.64],[1.18,-1.64],[-.19,-1.64],[-.19,-2.9],[.09,-5.7],[.42,-6.82],[.42,-8.24]]
  for(let i=1;i<path.length;i++)for(let j=0;j<=100;j++){
   const [x,z]=path[i-1].map((v,k)=>v+(path[i][k]-v)*j/100)
   assert(!blocked(boxes,x,z),'unexpected obstruction at '+[beds,x,z])
   checks++
  }
  assert(blocked(boxes,.42,-8.55),'guard missing')
 }
 window.drawRoom=(beds,seed,mirror,cameraPos,target,open,night)=>{
  const {group,doors}=kit({beds,seed})
  group.scale.x=mirror
  for(const d of doors)d.pose(open)
  scene.clear();scene.add(group)
  camera.position.set(...cameraPos);camera.lookAt(...target)
  lighting.dark.value=night
  renderer.render(scene,camera)
  return renderer.info.render.triangles
 }
 return checks
}

async function main(){
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1200,height:675}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const js=buildSync({stdin:{contents:`
   import * as T from 'three'
   import {loadRoomKit} from './room-kit.mjs'
   window.RoomTest={T,loadRoomKit}
  `,resolveDir:process.cwd()},format:'iife',bundle:true,write:false}).outputFiles[0].text
  await page.addScriptTag({content:js})
  const checks=await page.evaluate(check,fs.readFileSync('cache/dorm05.pack.gz','base64'))
  const shots=[
   ['loft',4,0,1,[-.19,1.59,-1.87],[0,1.41,-6.3],1,0],
   ['twin',2,3,-1,[.15,1.53,-2.23],[-.17,1.17,-5.11],1,0],
   ['low',1,2,1,[1,1.51,-4.58],[-1,.91,-6.1],1,0],
   ['bath',4,1,1,[-.16,1.58,-1.63],[1.4,1.07,-1.41],1,0],
   ['slide',4,1,1,[.25,1.61,-5.72],[0,1.28,-7.56],0,0],
   ['lamp',1,4,1,[-.41,1.51,-4.42],[1.57,1.13,-4.61],1,1],
  ]
  const out=process.env.NY_EVIDENCE||'qa/room-kit'
  fs.mkdirSync(out,{recursive:true})
  for(const [name,...args]of shots){
   const faces=await page.evaluate(args=>window.drawRoom(...args),args)
   if(!faces)throw Error('Empty scene '+name)
   await page.screenshot({path:path.join(out,name+'.jpg'),quality:95})
  }
  if(errors.length)throw Error(errors.join('\n'))
  console.log('PASS',checks,'door poses and passage samples;',shots.length,'isolated room views')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
