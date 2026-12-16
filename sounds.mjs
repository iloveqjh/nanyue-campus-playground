// All effects are synthesized locally and start only after an input gesture.
export class AudioScene{
 constructor(){
  this.enabled=true;this.volume=.72;this.lastStep=0;this.nextBird=6
  try{
   this.enabled=localStorage.getItem('nanyue.audio')!=='off'
   const v=localStorage.getItem('nanyue.volume')
   if(v!==null&&Number.isFinite(+v))this.volume=Math.min(1,Math.max(0,+v))
  }catch{}
 }
 controls(){
  const by=id=>document.getElementById(id)
  by('sounds').checked=this.enabled
  by('sounds').onchange=e=>{
   this.toggle(e.target.checked)
   try{localStorage.setItem('nanyue.audio',this.enabled?'on':'off')}catch{}
  }
  const range=by('volume')
  range.value=Math.round(100*this.volume)
  by('volLabel').textContent=range.value+'%'
  range.oninput=()=>{
   this.volume=+range.value/100;by('volLabel').textContent=range.value+'%'
   if(this.ac)this.master.gain.setTargetAtTime(this.enabled?this.volume*.33:0,this.ac.currentTime,.035)
   try{localStorage.setItem('nanyue.volume',String(this.volume))}catch{}
  }
  range.onchange=()=>this.play(550,745,.3,.24)
  const music=by('music')
  try{music.checked=localStorage.getItem('nanyue.music')!=='off'}catch{}
  music.onchange=()=>{try{localStorage.setItem('nanyue.music',music.checked?'on':'off')}catch{}}
 }
 unlock(){
  if(!this.enabled)return
  if(this.ac){if(this.ac.state==='suspended')this.ac.resume().catch(()=>{});return}
  if(!globalThis.AudioContext)return
  const a=this.ac=new AudioContext()
  const noise=this.noise=a.createBuffer(1,a.sampleRate*2,a.sampleRate)
  const data=noise.getChannelData(0)
  for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1
  this.master=a.createGain();this.master.gain.value=this.volume*.33
  const limiter=a.createDynamicsCompressor()
  limiter.threshold.value=-6;limiter.knee.value=4;limiter.ratio.value=10
  limiter.attack.value=.004;limiter.release.value=.16
  this.master.connect(limiter);limiter.connect(a.destination)
  const distance=a.createBiquadFilter();distance.type='lowpass';distance.frequency.value=475
  this.wind=a.createGain();this.wind.gain.value=.028
  const loop=a.createBufferSource();loop.loop=true;loop.buffer=noise
  loop.connect(distance);distance.connect(this.wind);this.wind.connect(this.master);loop.start()
 }
 toggle(enabled){this.enabled=enabled;if(enabled)this.unlock();if(this.ac)this.master.gain.setTargetAtTime(enabled?this.volume*.33:0,this.ac.currentTime,.05)}
 crumble(flavor,volume=1){
  if(!this.enabled||!this.ac||document.hidden)return
  const glass=flavor==='glass',bass=flavor==='land',cut=flavor==='tear'
  const v=volume
  if(!glass){
   this.play(cut?146:105,35,.53,v*.347,.009,'triangle')
   this.play(227,53,bass?.53:.842,.39*v,.024,'noise')
   this.play(82,38,.642,.28*v,.093)
  }
  const pitches=glass?[3018,1792,2371,1265]:cut?[1110,882,641,412]:[459,332,208,119]
  for(const [i,f] of pitches.entries()){
   const at=.073+i*i*.026
   this.play(1.14*f,.924*f,.284,v*(.137-.017*i),at,'triangle')
   this.play(3.23*f,.651*f,.218,v*(.167-.019*i),at+.025,'noise')
  }
  if(!bass)this.play(glass?2458:1323,251,.783,.156*v,.366,'noise')
 }
 perform(pet){
  if(pet.frog){this.chuckle();return}
  if(!this.enabled||document.hidden)return
  this.unlock()
  if(!this.ac)return
  const now=this.ac.currentTime
  if(now<(this.callUntil||0))return
  this.callUntil=now+.31
  const call=(f,g,t,d,v=.18)=>{
   this.play(f,g,t,v,d,'triangle')
   this.play(f*2.025,g*2,t*.87,v*.47,d+.012)
   this.play(f*3.781,g*3.29,t*.892,v*.19,d+.005)
  }
  switch(pet.shape){
   case 'pup':
    for(const d of [.185,.52]){
     this.play(1440,703,.103,.106,d,'noise')
     call(601,174,.231,d+.012,.32)
    }
    break
   case 'egg':
    this.play(1745,616,.11,.21,.299,'noise')
    this.play(114,342,.16,.227,.345)
    for(const d of [.56,.753,1.28])call(1041,1955,.163,d,.102)
    break
   case 'bird':case 'mouse':case 'monkey':
    for(const d of [.113,.262,.455,.837,1.036])call(pet.shape==='monkey'?546:1194,pet.shape==='bird'?2088:792,.133,d,.124)
    break
   case 'cat':
    call(428,697,.267,.14)
    call(702,287,.547,.318)
    break
   case 'elephant':case 'pony':case 'pig':case 'cow':
    call(155,315,.282,.17,.19)
    call(321,174,.696,.34,.216)
    if(pet.shape==='cow')this.play(974,962,.627,.124,.517)
    break
   case 'fish':case 'whale':case 'bottle':case 'tea':
    for(let j=0;j<8;j++)this.play(244+49*j,611+82*j,.135,.185,.181+j*.199)
    break
   case 'snake':
    this.play(2180,1328,.444,.128,.176,'noise')
    this.play(1381,2781,.311,.108,.739,'noise')
    break
   default:
    for(const [j,f] of [587,740,880,1175].entries())this.play(f,f*1.022,.385,.163,.112+j*.119)
  }
 }
 chuckle(){
  if(!this.enabled||document.hidden)return
  this.unlock()
  if(!this.ac)return
  const now=this.ac.currentTime
  if(now<(this.laughUntil||0))return
  this.laughUntil=now+2.36
  // Three small phrases. An airy onset and two formants follow the jaw.
  for(const [start,base,count] of [[.15,246,3],[.89,307,4],[1.84,230,3]]){
   for(let i=0;i<count;i++){
    const delay=start+i*.181,pitch=base*(1-.055*i),level=.31-i*.025
    this.play(1080,590,.156,.082,delay,'noise')
    this.play(pitch*1.25,pitch*.78,.26,level,delay+.014,'triangle')
    this.play(pitch*2.42,pitch*1.6,.22,level*.57,delay+.03)
    this.play(pitch*3.55,pitch*2.37,.197,level*.33,delay+.03)
   }
  }
 }
 play(f,g,dur,vol,delay=0,type='sine'){
  if(!this.enabled||!this.ac||document.hidden)return
  const a=this.ac,t=a.currentTime+delay
  const gain=a.createGain();gain.connect(this.master)
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(vol,t+.006);gain.gain.exponentialRampToValueAtTime(.00006,t+dur)
  if(type==='noise'){
   const src=a.createBufferSource();src.buffer=this.noise
   const fil=a.createBiquadFilter();fil.type='bandpass'
   fil.frequency.setValueAtTime(f,t);fil.frequency.exponentialRampToValueAtTime(g,t+dur)
   src.connect(fil);fil.connect(gain);src.start(t,Math.random());src.stop(t+dur)
  }else{
   const osc=a.createOscillator();osc.type=type;osc.connect(gain)
   osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(g,t+dur);osc.start(t);osc.stop(t+dur)
  }
 }
 // Pulse, bass, chimes and the answering line layer in as a wave builds.
 incursion(n,wave,live,combo){
  const boss=wave%5===0,k=n%8,bar=Math.floor(n/8),hot=boss||live>5
  const hz=m=>440*2**((m-69)/12)
  const degree=(boss?[38,38,39,43,38,41,34,37]:[38,34,41,36,38,34,43,36])[bar%8]
  const tone=(m,d,v,delay=0,shape='triangle')=>this.play(hz(m),hz(m),d,v,delay,shape)
  if(k===0||k===4||k===3&&hot||k===7&&boss){
   this.play(168,43,.3,.49);this.play(662,97,.088,.13,0,'noise')
  }
  if(k===2||k===6){
   this.play(203,123,.16,.14,.01)
   this.play(2480,810,.221,.29,.001,'noise')
  }
  if(k%2===1){
   this.play(7800,3470,.103,.134,0,'noise')
   if(hot&&k===7)this.play(6872,3320,.09,.122,.092,'noise')
  }
  if(k%2===0||hot&&k===5)tone(degree+(k===6?7:0),.49,.25,.015)
  if(k===0){
   tone(degree+12,1.63,.096)
   tone(degree+19,1.42,.079,.105,'sine')
  }
  const melody=(bar%4<2?[74,0,81,77,0,76,72,0,70,74,0,77,76,0,72,69]:[77,0,84,0,81,79,0,77,76,79,0,72,0,74,76,69])[n%16]
  if(melody&&(n>7||boss)){
   const m=melody-(boss?12:0)
   tone(m,.446,.128,.012,'sine');tone(m+12,.233,.052)
   if(combo>=3||boss)tone(m+7,.312,.032,.143,'sine')
  }
 }
 playEvent(name,surface,amount=1){
  if(name==='bounce'){
   const k=Math.sqrt(amount)
   if(surface==='ball'){
    // Skin slap, body resonance and a short upper partial.
    this.play(1470,312,.063,.415*k,0,'noise')
    this.play(196+26*k,89,.193,.376*k,.002)
    this.play(306+34*k,173,.146,.154*k,.005,'triangle')
   }else if(surface==='ceramic'){
    this.play(1902,630,.098,.317*k,0,'noise')
    this.play(817,657,.135,.15*k);this.play(1319,1008,.092,.088*k)
   }else if(surface==='rubber'){
    this.play(123,78,.121,.182*k)
    this.play(723,315,.083,.347*k,0,'noise')
   }else{
    this.play(339,142,.165,.241*k,0,'triangle')
    this.play(1198,290,.127,.286*k,0,'noise')
   }
  }else if(name==='domino'){
   this.play(621+Math.random()*116,513,.084,.196,0,'triangle')
   this.play(2542,1174,.066,.21,0,'noise')
  }else if(name==='timber'){
   this.play(184,115,.145,.27);this.play(1290,268,.096,.29,0,'noise')
  }else if(name==='crack'&&surface==='wire'){
   this.play(402,189,.21,.24,0,'triangle')
   for(const [i,f] of [2595,1770,830,1244].entries())this.play(f,f*.82,.41,.119,i*.057)
   this.play(4128,2102,.37,.62,0,'noise')
  }else if(name==='crack'&&surface==='glass'){
   this.play(3290,961,.35,.71,0,'noise')
   for(let i=0;i<11;i++){
    const f=1107+Math.random()*2262
    this.play(f,f*.98,.32,.091,.033*i)
   }
  }else if(name==='crack'&&surface==='wood'){
   this.play(162,74,.182,.5);this.play(1224,169,.28,.93,0,'noise')
   for(const [i,f] of [353,234,577,298].entries())this.play(f,f*.63,.17,.12,.069*i,'triangle')
  }else if(name==='crack'){
   this.play(110,43,.24,.7);this.play(670,112,.31,.86,0,'noise')
   for(let i=0;i<8;i++)this.play(400+Math.random()*3550,180,.10,.14,i*.048,'noise')
  }else if(name==='add'){this.play(260,140,.11,.43);this.play(344,260,.095,.3,.05)}
  else if(name==='grab')this.play(382,583,.084,.29)
  else if(name==='toss')this.play(355,1546,.192,.25,0,'noise')
  else if(name==='tap'){this.play(103,61,.14,.38);this.play(326,194,.113,.19,.01,'noise')}
  else if(name==='gravity'){
   this.play(81,265,.54,.26);this.play(142,398,.62,.18,.08);this.play(550,1444,.47,.23,0,'noise')
  }else if(name==='pulse'){
   this.play(183,57,.67,.52);this.play(466,234,.43,.23,.03)
   for(let i=0;i<4;i++)this.play(392*(i+1),390*(i+1),.56,.098/(i+1),.029*i)
  }else if(name==='hush'){
   for(const [i,f] of [739.99,987.77,1244.51,1479.98].entries())this.play(f,f*.994,.651,.121,.068*i)
  }
  else if(name==='splash'){
   this.play(875,105,.37,.76,0,'noise')
   this.play(180,427,.24,.116,.039)
   this.play(2300,438,.49,.37,.069,'noise')
  }
  else if(name==='jump')this.play(403,179,.117,.21,0,'noise')
 }
 tick(game,dt,speed){
  if(!this.ac||!this.enabled)return
  if(speed>.43&&game.sim.grounded&&!game.sim.fly){
   this.lastStep-=speed*dt
   if(this.lastStep<0){
    this.lastStep=1.13
    if(game.sim.wade>.25)this.play(1977,381,.23,.35,0,'noise')
    this.play(116+Math.random()*22,49,.132,.123)
    this.play(725+Math.random()*315,162,.135,.135,0,'noise')
   }
  }
  if(game.elapsed>this.nextBird&&game.targetTime<.47&&game.sim.pos.y<25&&game.currentStop.zone!=='室内'){
   this.nextBird=game.elapsed+15+Math.random()*16
   this.play(2053,3187,.124,.029);this.play(3248,2344,.142,.025,.142)
  }
 }
}
