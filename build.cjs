const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),esbuild=require('esbuild')
const read=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'')
const webp=p=>'data:image/webp;base64,'+fs.readFileSync(p,'base64')
const atlas='art',qa=process.argv.includes('--qa')
const output=process.env.NY_PLAY||'dist'
const dir=path.resolve(output)
fs.mkdirSync(dir,{recursive:true})
const src=path.join('cache','campus.packet')
const gzip=src+'.gz'
if(fs.existsSync(src)&&(!fs.existsSync(gzip)||fs.statSync(gzip).mtimeMs<fs.statSync(src).mtimeMs))fs.writeFileSync(gzip,zlib.gzipSync(fs.readFileSync(src),{level:8}))
if(!fs.existsSync(gzip))throw Error('缺少 cache/campus.packet.gz，请先打包场景')
const packet=fs.readFileSync(gzip,'base64')
if(!fs.existsSync('cache/dorm05.pack.gz'))throw Error('缺少四人间模型缓存。请按 docs/DORM05.md 从本地 GLB 生成。')
const previews=Object.fromEntries(['27','86','87'].map(id=>[id,webp(atlas+'/td'+id+'.webp')]))
// The three creative-only practice stops keep their own preview artwork.
const keys=[...Array.from({length:70},(_,i)=>i).filter(i=>![27,45,46].includes(i)).map(i=>'spot'+i),
 ...JSON.parse(read('film-views.json')).map((_,i)=>'film'+i)]
for(const key of keys){
 const name=atlas+'/map06/map-'+key+'.webp'
 if(!qa||fs.existsSync(name))previews[key]=webp(name)
}
const credits=['node_modules/three/LICENSE','node_modules/yuka/LICENSE','node_modules/@dimforge/rapier3d-compat/LICENSE','art/LICENSE-Westlake.txt','licenses/REGION.txt','licenses/NATURAL.txt','licenses/COMPANION.txt','licenses/CHARACTERS.txt','licenses/MH-ASSETS.md','licenses/LICENSE-AvatarMaker.txt','licenses/LICENSE-CC0.txt'].map(f=>path.basename(path.dirname(f))+'/'+path.basename(f)+'\n'+read(f)).join('\n\n')
const {outputFiles:[code]}=esbuild.buildSync({entryPoints:['game.mjs'],format:'iife',target:'chrome114',bundle:true,minify:!qa,write:false,legalComments:'inline',define:{'__QA__':qa?'true':'false','__IMAGES__':JSON.stringify(previews),'__LICENSE__':JSON.stringify(credits)}})
const css=(read('ui.css')+'\n'+read('star.css')+'\n'+read('rift.css')+'\n'+read('tour.css')+'\n'+read('campus-map.css')).replace('/*SPLASH*/',()=>webp(atlas+'/d17.webp')).replace(/\/\*(HUNT|RACE|QUEST|SIEGE|SPLIT|PARKOUR)\*\//g,(_,tag)=>webp(atlas+'/'+tag.toLowerCase()+'.webp'))
const faces=fs.readdirSync(atlas).filter(f=>/^face-\w+\.webp$/.test(f)).sort().map(f=>'#roster [data-actor="'+f.slice(5,-5)+'"]{--actorPic:url("'+webp(atlas+'/'+f)+'")}').join('\n')
const html=read('index.html').replace('/*STYLE*/',()=>css+'\n'+faces).replace('/*DISTRICT*/',()=>fs.readFileSync('cache/district.gz','base64')).replace('/*OUTER*/',()=>fs.readFileSync('cache/outer.gz','base64')).replace('/*LAND*/',()=>fs.readFileSync('cache/land.gz','base64')).replace('/*SKYFIELD*/',()=>fs.readFileSync('cache/sky-light.gz','base64')).replace('/*NATURAL*/',()=>fs.readFileSync('cache/natural.pack','base64')).replace('/*ROOMS*/',()=>fs.readFileSync('cache/dorm05.pack.gz','base64')).replace('/*ACTORS*/',()=>fs.readFileSync('cache/actors.pack.gz','base64')).replace('/*DATA*/',()=>packet).replace('/*CODE*/',()=>code.text.replace(/<\/script/ig,'<\\/script'))
const file=path.join(dir,qa?'test.html':'南粤校园漫游.html')
fs.writeFileSync(file,html,'utf8')
console.log(file,fs.statSync(file).size+' bytes, '+Object.keys(previews).length+' map images, model gzip '+fs.statSync(gzip).size)
