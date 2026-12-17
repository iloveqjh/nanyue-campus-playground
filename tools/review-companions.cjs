const {start}=require('../driver.cjs'),a=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const out=process.env.NY_EVIDENCE||'qa/companions04';fs.mkdirSync(out,{recursive:true})
;(async()=>{
const {p,b,errors,requests,warnings}=await start({lobby:true,channel:'msedge',final:true,w:1440,h:900});
const click=s=>p.locator(s).click(),key=k=>p.keyboard.press(k),wait=t=>p.waitForTimeout(t),lock=()=>p.waitForFunction(()=>document.pointerLockElement?.id==='view')
async function shot(name,crop=false){await (crop?p.locator('#figure'):p).screenshot({path:path.join(out,name+'.jpg'),quality:95});console.log(name)}
try{
await click('#visit');await lock()
for(const id of ['naishu','naigou']){
 await key('k')
 const target='[data-actor="'+id+'"]',group=await p.getAttribute(target,'data-section')
 await click('#actorGroups [data-group="'+group+'"]');await click(target);a.equal(await p.textContent('#actorCaption'),id==='naishu'?'栗子':'小麦');await wait(300)
 const f=await p.locator('#figure').boundingBox(),x=f.x+f.width*.4,y=f.y+f.height*.5
 for(const [name,delta] of [['front',22],['side',131],['back',131],['return',-262]]){
  await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+delta,y,{steps:7});await p.mouse.up();await wait(125)
  if(name!=='return')await shot(id+'-'+name,true)
 }
 await click('#laughView');await wait(440);await shot(id+'-act');await wait(320);await shot(id+'-act2',true);await wait(670);await shot(id+'-dance',true)
 await click('#confirmActor');await lock()
}
await key('k');await click('#actorGroups [data-group="0"]');await click('[data-actor="ji"]');await click('#confirmActor');await lock()
await key('m');await click('#destList [data-id="5"]');await lock();await wait(1000);await shot('bridge')
await key('h');await wait(300);await shot('entrance')
await key('Shift+n');await wait(430);await shot('snow');a.equal(await p.getAttribute('#snowToggle','aria-pressed'),'true')
await key('Shift+n')
await p.keyboard.down('w');await wait(4050);await p.keyboard.up('w')
await shot('onboard')
await p.mouse.move(720,470,{steps:16});await wait(420);await shot('turn')
await key('m');await click('#destList [data-id="5"]');await lock();await key('n');await wait(1200);await key('n');await wait(1250);await shot('night')
a.equal(await p.evaluate(()=>typeof window.__game),'undefined')
a.deepEqual([...errors,...requests,...warnings],[])
console.log('PASS offline selection, orbit, emotes, navigation, walk, turn and snow')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})