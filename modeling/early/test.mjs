import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
fs.mkdirSync('review',{recursive:true})
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1440,height:940}})
const errors=[];p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('pageerror',e=>errors.push(e.message))
await p.goto(pathToFileURL(resolve('Nanyue.html')).href)
if(await p.inputValue('#walk')!=='17'||await p.inputValue('#light')!=='1')throw Error('night landing')
await p.screenshot({path:'review/start.png'})
await p.selectOption('#light','0')
await p.locator('nav button').first().click()
console.log(await p.evaluate(()=>window.modelStats))
await p.screenshot({path:'review/main.png'})
if(!process.argv[2]){
const d=p.waitForEvent('download',{timeout:60000})
await p.evaluate(()=>window.exportCampus());await (await d).saveAs('Nanyue.glb')
await p.click('#phase');if(!await p.getByText('C1',{exact:true}).isVisible())throw Error('C1 missing');await p.screenshot({path:'review/all.png'})
await p.click('#phase');await p.click('#names')
for(let i of [1,3,4,5,6,7,8,9,0]){
 await p.locator('nav button').nth(i).click()
 await p.screenshot({path:'review/v'+i+'.png'})
}
await p.click('#clay');await p.screenshot({path:'review/clay.png'});await p.click('#clay')
await p.mouse.click(720,435);console.log(await p.locator('#info').innerText({timeout:2000}))
if(!await p.locator('#info').isVisible())throw Error('pick');await p.click('#names');await p.setViewportSize({width:390,height:844});await p.screenshot({path:'review/mobile.png'})
}
if(!process.argv[2]){
 await p.setViewportSize({width:1280,height:800})
 await p.click('#route')
 if(!await p.getByText('A1 → A5').isVisible())throw Error('walk not displayed')
 await p.screenshot({path:'review/route.png'})
 await p.selectOption('#light','1')
 for(let i=10;i<22;i++){
   await p.selectOption('#walk',String(i))
   if(i===10||i===17||i===21)await p.screenshot({path:'review/walk'+i+'.png'})
 }
 await p.selectOption('#light','2')
 if(await p.locator('#route').getAttribute('aria-pressed')!=='false')throw Error('walk overlay not cleared')
}
if(errors.length)throw Error(errors.join(' '))
}finally{await b.close()}

