// Create an offline, numbered Blender viewfinder. Reuse both cameras' rendered pixels.
const {chromium}=require('playwright')
const path=require('node:path'), fs=require('node:fs'), zlib=require('node:zlib'), assert=require('node:assert/strict')
const dir=path.resolve(process.argv[2]||'dist/studio')
const from=n=>path.join(dir,'views',n)
const preview=process.argv.includes('--layout')
const alphabet=fs.readFileSync(path.join(__dirname,'campus-book.html'),'utf8')
const day=JSON.parse(fs.readFileSync(from('day.json'),'utf8'))
if(!preview){
 const night=JSON.parse(fs.readFileSync(from('night.json'),'utf8'))
 assert.equal(night.length,day.length)
 for(const [i,r] of day.entries()){
  const b=night[i]; assert.equal(r.frame,i+1);assert.equal(r.frame,b.frame);assert.equal(r.label,b.label)
  assert(r.eye.every((x,k)=>Math.abs(b.eye[k]-x)<.004)&&Math.abs(r.lens-b.lens)<.004)
 }
}
const packet=zlib.gunzipSync(fs.readFileSync('cache/campus.packet.gz'))
const map=JSON.parse(packet.toString('utf8',4,4+packet.readUInt32LE(0))).map
// The pins mark the subject of a set of views, not each camera's physical station.
const groups=[
 ['全校与山水',[1,22,24,25,30,31,88,89],[-363,403]],
 ['教学湖',[2,5,17,18,34,50,71,72],[-22,48]],
 ['校门与主轴',[3,6,12,13,14,15,16,40],[17,-213]],
 ['图书馆',[4,36,37,38,39,83,84],[43,134]],
 ['教室与报告厅',[43,44,45,46,85,86],[-6,170]],
 ['体育区',[11,27,33,51,52,53,54,55,56,57,60,87],[178,248]],
 ['A 区宿舍',[7,20,21,41,42,64,65,66,67,77,82],[237,46]],
 ['商铺与食堂',[10,19,63,68,69,70,73,74,75,76,78,79,80,81],[168,78]],
 ['B、C 区',[8,9,28],[-183,202]],
 ['溪畔',[58,59,61,62],[127,158]],
 ['恩平站周边',[23,26,29,32,35,47,48,49],[-104,-757]]
]
assert.deepEqual(groups.flatMap(a=>a[1]).sort((a,b)=>a-b),day.map(a=>a.frame))
const web=f=>'data:image/webp;base64,'+fs.readFileSync(f,'base64')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
  const p=await b.newPage()
  const frames=[]
  for(const {frame,label} of day){
   const file=k=>from(k+frame+'.webp')
   const d=web(preview&&!fs.existsSync(file('day'))?from('day1.webp'):file('day'))
   const n=web(preview&&!fs.existsSync(file('night'))?from('day3.webp'):file('night'))
   const thumb=await p.evaluate(async sources=>{
    const pair=await Promise.all(sources.map(async src=>{const img=new Image();img.src=src;await img.decode();return img}))
    if(pair.some(i=>i.width!==1456||i.height!==896))throw Error('Unexpected image size')
    const c=document.createElement('canvas');c.width=164;c.height=101
    const ctx=c.getContext('2d')
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(pair[0],0,0,c.width,c.height)
    return c.toDataURL('image/webp',.82)
   },[d,n])
   frames.push([frame,label,d,n,thumb])
  }
  const content=alphabet.replace('/*CAMPUSTABLE*/',()=>JSON.stringify({frames,groups,map}))
  const name=preview?'layout-test.html':'南粤校园-0.7-日夜图册.html'
  fs.writeFileSync(path.join(dir,name),content)
  console.log('PASS',name,frames.length,'pairs',groups.length,'groups',Buffer.byteLength(content),'bytes')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
