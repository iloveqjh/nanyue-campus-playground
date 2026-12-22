// Build a clickable map and an optional high resolution guide from the same packet as M.
// Run from the repository root. Output needs neither a local server nor WebGL.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {buildSync} from 'esbuild'
import {chromium} from 'playwright'
import {read} from '../read.mjs'
import {stops} from '../locations.mjs'
import {gameStop} from '../tour-mode.mjs'
import {views} from '../film-views.mjs'
import {icon} from '../icons.mjs'

const output=resolve(process.env.NY_PLAY||'dist')
mkdirSync(output,{recursive:true})
const text=p=>readFileSync(p,'utf8')
const metadata=read().metadata
const places=stops(metadata).filter(s=>!gameStop(s))
const images={}
for(const s of [...places,...views]){
 const key=s.film?s.preview:'spot'+s.id
 images[key]='data:image/webp;base64,'+readFileSync('art/map06/map-'+key+'.webp','base64')
}
const body=text('index.html').match(/<section id="book"[\s\S]*?<\/section>/)[0]
 .replace('class="page" hidden','class="page"')
 .replace(/<header>.*?<\/header>/,'<header><h1>南粤学院<span>校园导览</span></h1><button id="mapFilms" aria-pressed="false">影片场景</button></header>')
 .replace(/<i data-i="(\w+)"><\/i>/g,(_,name)=>icon(name))
 .replaceAll('回到当前位置','回到全校')
 .replace('<div id="mapTip"', '<div id="mapPhoto" hidden><img alt=""><div><b></b><a id="mapOpen" target="_blank" rel="noopener" title="打开同一文件夹内的南粤校园漫游.html">进入 3D</a></div><button aria-label="关闭预览">'+icon('x')+'</button></div><div id="mapTip"')
const css=['ui.css','campus-map.css','tools/map-page.css'].map(text).join('\n')
const data={places,map:metadata.map,images}
const js=buildSync({stdin:{contents:`
 import {MapSheet} from './map-sheet.mjs'
 import {printGuide} from './tools/map-poster.mjs'
 const {places,map,images}=JSON.parse(document.getElementById('guideData').textContent)
 const page=new MapSheet(map,images,{tour:()=>true,stops:()=>places})
 page.show()
 document.querySelector('#mapPhoto button').onclick=()=>document.querySelector('#mapPhoto').hidden=true
 document.querySelector('#printMap').onclick=()=>{
  const a=document.createElement('a')
  a.href=printGuide(map).toDataURL('image/png');a.download='南粤学院-校园导览图.png';a.click()
 }`,resolveDir:process.cwd()},bundle:true,format:'iife',write:false,minify:true,target:'chrome114'}).outputFiles[0].text
const html='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>南粤学院 · 校园导览</title><style>'+css+'</style></head><body>'+body.replace('<div id="mapBtns">','<button id="printMap">保存高清地图</button><div id="mapBtns">')+'<script id="guideData" type="application/json">'+JSON.stringify(data).replaceAll('<','\\u003c')+'</script><script>'+js.replace(/<\/script/gi,'<\\/script')+'</script></body></html>'
const page=join(output,'南粤学院-校园导览.html')
writeFileSync(page,html)
console.log(page,places.length,'locations')
if(!process.argv.includes('--html-only')){
 const browser=await chromium.launch({channel:process.env.CHANNEL||undefined})
 try{
  const p=await browser.newPage({offline:true})
  p.on('pageerror',e=>console.error(e))
  await p.goto(pathToFileURL(page).href)
  const download=p.waitForEvent('download',{timeout:14000})
  await p.locator('#printMap').click()
  const png=await download
  await png.saveAs(join(output,png.suggestedFilename()))
  console.log(png.suggestedFilename())
 }finally{await browser.close()}
}
