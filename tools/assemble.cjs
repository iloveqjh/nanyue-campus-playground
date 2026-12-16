// Export fitted, clothed characters from the CC0 catalogue. No remote requests.
const {chromium}=require("playwright"), fs=require("node:fs"),path=require("node:path")
const root=path.resolve('sources/vrm-avatar-maker/web'), out=path.resolve('sources/actors')
const assets=JSON.parse(fs.readFileSync(root+'/assets/presets/presets.json')).presets
const east={asian:.88,caucasian:.1,african:.02}
const roster=[
 ['ji',39,{outfit:'male_casualsuit05',shoes:'shoes02',body:{age:.5,muscle:.56,weight:.425,race:east},hair:{style:'toigo_blunt_bob_with_bangs',color:'#241c2b'},skin:{tone:.156}}],
 ['yan',5,{bottom:'cortu_cargo_pants',shoes:'toigo_ankle_boots_male',body:{gender:1,muscle:.624,age:.512,race:east},hair:{style:'short04',color:'#2a2125'},skin:{tone:.246},beard:null,glasses:'spamrakuen_sagerfrogs_glasses_03'}],
 ['xing',38,{shoes:'toigo_ankle_boots_female',body:{age:.515,muscle:.5,weight:.45},hair:{style:'long01',color:'#b9b2dd'},skin:{tone:.14},eyes:'blue'}],
 ['yao',40,{shoes:null,body:{age:.56,muscle:.78,weight:.455},hair:{style:'short02',color:'#cad5ec'},glasses:'visor_slit',skin:{color:'#54828a'}}],
 ['lin',7,{body:{age:.5,muscle:.52,weight:.43,race:east},hair:{style:'ponytail01',color:'#623425'},skin:{tone:.25}}],
 ['snow',18,{outfit:'male_casualsuit06',glasses:null,hair:{style:'toigo_curled_under_bob',color:'#77645e'},shoes:'toigo_ankle_boots_female',body:{age:.512,weight:.47,race:{asian:.71,caucasian:.27,african:.02}},skin:{tone:.211}}],
 ['brute',21,{body:{age:.67,muscle:.95,weight:.76},skin:{tone:.62,color:'#56395c'},hair:{style:'short02',color:'#251d34'},beard:null,hat:null,glasses:null}],
 ['rush',40,{body:{age:.56,muscle:.74,weight:.38},skin:{tone:.36,color:'#355348'},hair:{style:'short04',color:'#394727'},beard:null,hat:null,glasses:null}],
 ['walker',8,{body:{age:.6,muscle:.52,weight:.4},skin:{tone:.44,color:'#486862'},beard:null,glasses:null}],
 ['guest',3,{body:{age:.512,race:east},hair:{style:'long01',color:'#29161c'},skin:{tone:.25}}],
 ['guide',2,{body:{age:.53},skin:{tone:.68}}],
 ['reader',2,{body:{age:.53,race:east,weight:.42,muscle:.48},hair:{style:'cortu_short_messy_hair',color:'#2b201d'},glasses:'spamrakuen_sagerfrogs_glasses_03',outfit:'male_casualsuit01',skin:{tone:.265}}],
 ['studio',3,{body:{age:.575,race:east},hair:{style:'braid01',color:'#2e221d'},eyes:'brown',outfit:'female_elegantsuit01',skin:{tone:.265},shoes:'shoes01'}]
]
// Individual fitted face profiles. The editor refits all clothing, hair and
// the eye skeleton to the new head before VRM export.
const profiles={
 ji:[5,{noseWidth:-.24,noseTip:-.14,headLength:-.19,chinWidth:-.21,lips:-.138,mouthWidth:-.091,eyeSize:.20,cheekbones:-.14}],
 lin:[12,{noseDepth:.103,headWidth:.11,headLength:.071,cheekbones:.31,eyeSize:.116,lips:-.18,mouthWidth:.14,chinProminent:.18,earWing:-.21}],
 yan:[8,{noseDepth:.215,noseWidth:-.105,headWidth:.17,headLength:.145,chinWidth:.227,chinProminent:.213,cheekbones:.088,lips:-.34}],
 snow:[10,{noseLength:.134,noseWidth:-.26,noseDepth:.111,headWidth:-.162,headLength:.157,chinWidth:-.237,eyeSize:.09,mouthWidth:-.035,lips:-.32}],
 xing:[2,{noseWidth:-.104,headWidth:-.14,chinWidth:-.195,eyeSize:.292,mouthWidth:-.145,lips:-.033}],
 yao:[9,{headWidth:.119,chinWidth:.281,cheekbones:.2,lips:-.17}],
 reader:[4,{headWidth:-.12,headLength:.13,mouthWidth:-.13,chinWidth:.1,noseWidth:-.15}],
 studio:[5,{headWidth:.17,headLength:-.12,mouthWidth:.11,eyeSize:.09,cheekbones:.16}],
 guide:[9,{headWidth:.14,eyeSize:-.071,cheekbones:.21,lips:-.1}],
 guest:[11,{headWidth:-.11,chinWidth:-.18,lips:-.128,noseWidth:-.153}]
}
const url='http://127.0.0.1:29917'
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
 try{
 const page=await browser.newPage({viewport:{width:860,height:630},serviceWorkers:'block'})
 page.on('pageerror',e=>console.error(e.message))
 page.on('console',e=>{if(e.type()==='error')console.log('console',e.text().slice(0,155))})
 await page.route('**/*',async r=>{
   const u=new URL(r.request().url()), p=path.resolve(root,'.'+decodeURIComponent(u.pathname))
   if(u.origin!==url||!p.startsWith(root+path.sep)||!fs.existsSync(p)){console.warn('blocked',u.pathname);return r.abort()}
   await r.fulfill({path:p})
 })
 await page.goto(url+'/editor/index.html')
 await page.waitForFunction(()=>!!window.avatarEditor,null,{timeout:40000})
 for(const [id,k,change] of roster){
  if(process.argv[2]&&!process.argv.includes(id))continue
  if(!process.argv[2]&&fs.existsSync(out+'/'+id+'.vrm'))continue
  let recipe=structuredClone(assets[k].recipe)
  for(const [key,v] of Object.entries(change))recipe[key]=v&&typeof v==='object'?{...recipe[key],...v}:v
  if(profiles[id]){
   const [brow,face]=profiles[id]
   Object.assign(recipe,{eyebrows:'eyebrow'+String(brow).padStart(3,'0'),eyebrowHeight:.92,face})
  }
  fs.writeFileSync(out+'/'+id+'.json',JSON.stringify(recipe,null,2))
  const str=await page.evaluate(async r=>{
   await window.avatarEditor.applyRecipe(r)
   const buf=await window.avatarEditor.exportVRM()
   return new Promise(resolve=>{let f=new FileReader();f.onload=()=>resolve(f.result.split(',')[1]);f.readAsDataURL(new Blob([buf]))})
  },recipe)
  const bytes=Buffer.from(str,'base64')
  fs.writeFileSync(out+'/'+id+'.vrm',bytes)
  console.log('cc0',id,bytes.length)
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
