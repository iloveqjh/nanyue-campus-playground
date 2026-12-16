// Only the browser can grant relative mouse input. One gesture enters play.
const $=id=>document.getElementById(id)
const limit=(v,lo,hi)=>Math.max(lo,Math.min(v,hi))
export class Pilot {
 constructor(g,canvas){
  this.g=g;this.el=canvas;this.sumX=this.sumY=0;this.pending=false;this.auto=false
  this.touch=matchMedia('(pointer: coarse)').matches
  this.sense=1
  this.smooth=$('smoothLook')
  try{this.smooth.checked=localStorage.getItem('nanyue.smooth')!=='off'}catch{}
  this.smooth.onchange=()=>{try{localStorage.setItem('nanyue.smooth',this.smooth.checked?'on':'off')}catch{}}
  this.soft=false;this.edge=0;this.lastPoint=null
  const input=$('sensitivity')
  try{this.sense=limit(Number(localStorage.getItem('nanyue.look'))||1,.28,2.3)}catch{}
  input.value=Math.round(this.sense*100)
  $('senseLabel').textContent=input.value+'%'
  input.oninput=()=>{
   this.sense=+input.value/100;$('senseLabel').textContent=input.value+'%'
   try{localStorage.setItem('nanyue.look',String(this.sense))}catch{}
  }
  document.addEventListener('pointerlockchange',()=>this.changed())
  document.addEventListener('pointerlockerror',()=>this.failed())
  document.addEventListener('mousemove',e=>this.move(e),true)
  document.addEventListener('mouseout',e=>{if(!e.relatedTarget)this.leaveWindow()})
  window.addEventListener('blur',()=>{
   this.leaveWindow()
   if(this.soft&&!g.modal)g.panel('pause')
  })
  $('play').onclick=e=>this.enter(e)
  $('manual').onclick=()=>this.manual()
  $('pauseHome').onclick=()=>{
   if(g.trials.kind)g.trials.leave()
   if(g.tourMode)g.tour.end()
   g.panel('lobby')
  }
  $('pauseExit').onclick=()=>g.trials.leave()
  $('pauseOpts').onclick=()=>g.panel('options')
  $('pauseMap').onclick=()=>g.panel('book')
  $('pauseChallenge').onclick=()=>g.panel('adventures')
  $('resume').onclick=e=>this.enter(e)
  $('cursor').onclick=()=>this.manual()
  $('menuPlay').onclick=()=>g.panel('pause')
  $('lookNote').textContent=this.touch?'左侧移动，右侧滑动转向':'WASD 移动　·　鼠标转向　·　Esc 暂停'
  if(this.touch){$('manual').hidden=true;$('cursor').hidden=true}
  for(const b of document.querySelectorAll('.close'))b.onclick=()=>this.close()
  $('menu').onclick=e=>{if(e.target===$('menu'))this.close()}
 }
 open(){
  this.g.panel('lobby')
 }
 enter(e,fn){
  this.auto=e?.pointerType!=='touch'&&e?.pointerType!=='pen'
  this.g.sound.unlock()
  this.origin=null
  if(fn)fn()
  if(this.g.modal)this.g.panel(null)
  this.resume()
 }
 consume(dt){
  const dx=this.sumX+(this.soft?this.edge*Math.min(dt,.05)*840:0),dy=this.sumY
  if(!dx&&!dy)return
  this.reset()
  const g=this.g
  if(!g.locked||g.modal)return
  if(g.trials.rolling){
   const f=g.trials.flight
   if(dx)f.steer=limit((f.steer??f.x)+dx*.042*this.sense,-12,12)
   if(dy)f.lift=limit((f.lift??f.y)-dy*.031*this.sense,-6,6)
   return
  }
  // Distribute tiny high-polling bursts across frames. Keep the full
  // integral, stop immediately in a menu, and limit latency on slower GPUs.
  if(this.smooth.checked){
   const tail=Math.exp(-Math.min(.055,dt)/.0105)
   this.sumX=Math.abs(dx*tail)<.014?0:dx*tail
   this.sumY=Math.abs(dy*tail)<.014?0:dy*tail
  }
  g.look(dx-this.sumX,dy-this.sumY)
 }
 reset(){this.sumX=this.sumY=0}
 before(name,prev){
  this.reset()
  if(name){
   if(this.g.locked)this.release()
   if(name==='pause'||name==='lobby')this.origin=name
   if(name==='pause'){
    $('pauseMap').hidden=!!this.g.trials.timed
    $('pauseExit').hidden=!this.g.trials.kind
   }
   if(document.pointerLockElement===this.el)document.exitPointerLock()
  }else if(prev){
   this.origin=null
   queueMicrotask(()=>{if(!this.g.modal)this.resume()})
  }
 }
 close(){
  const m=this.g.modal
  if(m==='lobby'||m==='levelUp')return
  if(m==='pause'){this.enter();return}
  if(this.origin&&this.origin!==m){this.g.panel(this.origin);return}
  this.g.panel(null)
 }
 leaveWindow(){
  this.edge=0;this.lastPoint=null
 }
 move(e){
  const g=this.g
  if(g.modal||!g.locked||e.sourceCapabilities?.firesTouchEvents)return
  const relative=document.pointerLockElement===this.el
  const prev=this.lastPoint
  this.lastPoint={x:e.clientX,y:e.clientY}
  let dx=e.movementX||0,dy=e.movementY||0
  if(!relative){
   if(!this.soft)return
   // An embedded browser may decline Pointer Lock. Follow ordinary movement
   // with no button down and keep the reticle at the centre of the canvas.
   if(prev){dx=e.clientX-prev.x;dy=e.clientY-prev.y}
   const edge=limit(1-Math.min(e.clientX,innerWidth-1-e.clientX)/14,0,1)
   const side=e.clientX<innerWidth/2?-1:1
   this.edge=dx*side<0?0:edge*side
  }
  if(Math.abs(dx)>Math.max(620,innerWidth*.7)||Math.abs(dy)>Math.max(500,innerHeight*.7))return
  this.sumX+=dx;this.sumY+=dy
 }
 resume(){
  if(!this.auto||this.pending||this.g.modal||this.g.locked)return
  if(navigator.userActivation?.isActive===false){this.activate(true);return}
  this.capture()
 }
 toggle(){
  if(this.g.locked&&!this.soft){this.manual();return}
  this.auto=true;this.capture()
 }
 manual(){
  this.auto=false
  this.cancelPending()
  if(document.pointerLockElement===this.el)document.exitPointerLock()
  this.release()
  if(this.g.modal)this.g.panel(null)
 }
 capture(){
  if(this.pending||this.g.modal)return
  if(document.pointerLockElement===this.el){this.activate(false);return}
  // No permission UI or modal is required to play in windowed fallback.
  this.activate(true)
  if(!this.el.requestPointerLock){this.windowHint();return}
  const attempt=this.pending=setTimeout(()=>this.failed(),1100)
  try{
   this.el.requestPointerLock()?.catch(()=>{if(this.pending===attempt)this.failed()})
  }catch{this.failed()}
 }
 cancelPending(){
  clearTimeout(this.pending);this.pending=false
 }
 activate(soft){
  const g=this.g
  this.reset();this.leaveWindow()
  g.locked=true;this.soft=soft;g.latch=null
  g.mouse.x=innerWidth*.5;g.mouse.y=innerHeight*.5
  this.el.focus({preventScroll:true});this.hint()
 }
 release(){
  const g=this.g
  this.leaveWindow();this.cancelPending()
  g.locked=false;this.soft=false;g.clearInput();this.hint()
 }
 changed(){
  if(document.pointerLockElement===this.el){
   this.cancelPending()
   if(!this.auto||this.g.modal){document.exitPointerLock();return}
   this.activate(false)
  }else if(this.g.locked&&!this.soft){
   this.release()
   if(this.auto&&!this.g.modal)this.g.panel('pause')
  }
 }
 failed(){
  if(!this.pending)return
  this.cancelPending()
  if(document.pointerLockElement===this.el){this.changed();return}
  if(this.auto&&!this.g.modal&&this.soft)this.windowHint()
 }
 windowHint(){
  if(this.hinted)return
  this.hinted=true
  this.g.say('直接移动鼠标转向 · 靠近左右边缘可持续转身',2.9)
 }
 hint(){
  const g=this.g
  document.body.classList.toggle('locked',g.locked)
  $('lock').classList.toggle('active',g.locked)
  document.body.dataset.look=this.soft?'window':g.locked?'relative':'cursor'
  $('lookHelp').textContent=g.locked?'移动鼠标':this.touch?'滑动屏幕':'按住拖动'
  $('menuPlay').hidden=g.locked
  $('target').hidden=!g.locked
  if(!g.locked){$('interaction').hidden=true;g.world.focus.w=-1}
 }

}

