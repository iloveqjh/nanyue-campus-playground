import {plan,pointOf,fitPlan} from './campus-plan.mjs'
import {views} from './film-views.mjs'
import {icon} from './icons.mjs'
const by=id=>document.getElementById(id)
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const films=[...new Set(views.map(s=>s.film))]
const zones=['全部','湖畔','宿舍','生活街','运动区','室内','周边']
const aliases={0:'立德树人',5:'自渡桥 廊桥',6:'一号门 1号门 校门',7:'一号门 1号门 校门 南门 正门 大门',8:'活动中心',13:'京东便利店',16:'A5 四人宿舍',17:'京东服务站',19:'A区食堂',26:'足球场 操场 跑道',28:'高铁站 火车站',29:'高铁站 火车站',32:'恩平站',68:'A5 双人宿舍',69:'A5 单人宿舍'}
const notes={13:'沿街店招和宿舍外廊',8:'架空球场与玻璃翼',5:'双端桥匾和红色斜撑',38:'入口门楣与檐灯',1:'从湖畔步道看图书实训楼',42:'沿湖看立德树人标识'}
const simplify=s=>s.normalize('NFKC').toLowerCase().replace(/[\s·_—-]/g,'')
export function matches(s,text){
 const key=simplify(text),name=simplify(s.name)
 if(s.film)return simplify(s.film+s.name+s.setting+(s.snow?'雪景':'')).includes(key)
 const num=/^[abc]\d$/.test(key)
 if(num)return name.startsWith(key)||simplify(aliases[s.id]||'').startsWith(key)
 return simplify([s.name,s.zone,aliases[s.id]||'',notes[s.id]||''].join(' ')).includes(key)
}
export class MapSheet{
 constructor(data,images,options){
  this.data=data;this.images=images;this.opts=options
  this.canvas=by('map');this.zone='全部';this.k=.77;this.where=[0,-75];this.pins=[];this.visible=[]
  this.input=by('mapSearch');this.selected=-1;this.auto=true
  this.drop=by('pinJump');this.tip=by('mapTip');this.choices=by('pinChoices')
  for(const zone of zones){
   const b=document.createElement('button');b.textContent=zone
   b.onclick=()=>this.show(zone)
   by('filters').appendChild(b)
  }
  by('mapFilms').onclick=()=>this.show(this.film?'全部':'向晚')
  for(const film of films){
   const b=document.createElement('button');b.textContent=film;b.onclick=()=>this.show(film)
   by('filmFilters').appendChild(b)
  }
  by('plus').onclick=()=>this.zoom(1.35)
  by('minus').onclick=()=>this.zoom(1/1.35)
  by('recenter').onclick=()=>{
   const p=this.opts.player?.()
   if(!p)return this.show()
   this.auto=false;this.where=[p.x,p.z];this.k=2;this.paint()
  }
  this.input.oninput=()=>{
   this.selected=-1;this.zone=this.film||'全部';this.auto=true
   this.list();this.focus();this.paint()
  }
  this.input.onkeydown=e=>{
   if(e.isComposing){e.stopPropagation();return}
   if(e.key==='Escape'){
    e.preventDefault();e.stopPropagation();this.show(this.zone);this.input.blur()
   }else if(e.key==='Enter'&&this.visible.length){
    e.preventDefault();this.activate(this.visible[0])
   }else if(e.code==='KeyM')e.stopPropagation()
  }
  const cv=this.canvas
  const pointers=new Map()
  let moved=0
  const span=()=>{
   const [[a,b],[d,e]]=[...pointers.values()]
   return [Math.hypot(a-d,b-e),(a+d)/2,(b+e)/2]
  }
  const point=e=>{const box=cv.getBoundingClientRect();return [e.clientX-box.left,e.clientY-box.top]}
  const hit=([x,y])=>{
   let best=14,found
   for(const pin of this.pins){
    const d=Math.hypot(x-pin.x,y-pin.y)
    if(d<best){best=d;found=pin}
   }
   return found||this.pins.find(({label:q})=>q&&Math.abs(q.x-x)<q.u&&Math.abs(q.y-y)<q.v)
  }
  this.drop.onclick=()=>{this.drop.hidden=true;this.opts.fly?.(...this.target)}
  cv.onwheel=e=>{e.preventDefault();this.zoom(Math.exp(-.0012*e.deltaY),...point(e))}
  cv.onpointerdown=e=>{
   if(e.button!==0)return
   this.clear();this.input.blur();cv.setPointerCapture(e.pointerId)
   moved=pointers.size?100:0;pointers.set(e.pointerId,point(e))
  }
  cv.onpointermove=e=>{
   const p=point(e),last=pointers.get(e.pointerId)
   if(last){
    const old=pointers.size===2?span():null
    pointers.set(e.pointerId,p)
    if(old){
     const [size,x,y]=span()
     if(old[0]>1&&size>1)this.zoom(size/old[0],old[1],old[2],x,y)
    }else if(pointers.size===1){
     const dx=p[0]-last[0],dy=p[1]-last[1]
     moved+=Math.hypot(dx,dy)
     if(moved>5){
      this.auto=false;this.where[0]-=dx/this.k;this.where[1]-=dy/this.k;this.paint()
     }
    }
    return
   }
   const pin=hit(p)
   cv.style.cursor=pin?'pointer':'grab'
   this.tip.hidden=!pin||!this.choices.hidden
   if(!this.tip.hidden){
    this.tip.textContent=pin.items.length>1?pin.items.length+' 个地点 · 点开选择':pin.stop.name
    this.place(this.tip,pin.x,pin.y)
   }
  }
  cv.onpointerleave=()=>this.tip.hidden=true
  cv.onlostpointercapture=cv.onpointercancel=e=>pointers.delete(e.pointerId)
  cv.onpointerup=e=>{
   if(!pointers.delete(e.pointerId)||moved>5||pointers.size)return
   const p=point(e),pin=hit(p)
   if(pin){
    if(pin.items.length===1)return this.activate(pin.stop)
    this.choices.replaceChildren()
    for(const s of pin.items){
     const button=document.createElement('button');button.textContent=s.film?s.film+' · '+s.name:s.name
     button.onclick=()=>this.activate(s);this.choices.append(button)
    }
    this.choices.hidden=false;this.place(this.choices,pin.x,pin.y)
   }else if(this.opts.fly){
    this.target=[this.where[0]+(p[0]-cv.clientWidth/2)/this.k,this.where[1]+(p[1]-cv.clientHeight/2)/this.k]
    this.drop.hidden=false;this.place(this.drop,...p)
   }else{
    this.selected=-1;this.mark();this.paint();if(by('mapPhoto'))by('mapPhoto').hidden=true
   }
  }
  new ResizeObserver(()=>{
   if(!cv.clientWidth||!cv.clientHeight)return
   if(this.auto)this.focus()
   this.paint()
  }).observe(cv)
 }
 clear(){this.choices.hidden=this.tip.hidden=this.drop.hidden=true}
 place(el,x,y){
  const mx=this.canvas.clientWidth-el.offsetWidth-4,my=this.canvas.clientHeight-el.offsetHeight-4
  el.style.left=clamp(x-el.offsetWidth/2,4,mx)+'px'
  el.style.top=clamp(y-el.offsetHeight-16<2?y+14:y-el.offsetHeight-16,4,my)+'px'
 }
 activate(s){
  this.clear();this.input.blur()
  if(this.opts.go)return this.opts.go(s)
  this.selected=s.id;this.auto=false
  const [x,y]=pointOf(s)
  this.where=[x,-y];this.k=s.mode===2 ? .64 : Math.max(1.4,Math.min(3.6,this.canvas.clientHeight/205))
  this.mark()
  by('destList').querySelector('.here')?.scrollIntoView({block:'nearest'})
  const photo=by('mapPhoto')
  if(photo){
   by('mapOpen').href='./南粤校园漫游.html#point='+s.id
   photo.hidden=false;photo.querySelector('img').src=this.images['spot'+s.id]||this.images[s.preview]
   photo.querySelector('b').textContent=(s.film?s.film+' · ':'')+s.name
   // On narrow screens leave room for the preview without covering its marker.
   if(photo.offsetLeft+photo.offsetWidth>this.canvas.clientWidth/2-45){
    const h=this.canvas.clientHeight
    this.where[1]+=Math.min(h*.23,Math.max(0,h/2-photo.offsetTop+38))/this.k
   }
  }
  this.paint()
 }
 mark(){
  for(const b of by('destList').children)b.classList.toggle('here',+b.dataset.id===this.selected)
 }
 list(){
  const root=by('destList'),tour=this.opts.tour(),text=this.input.value.trim()
  const toggle=by('mapFilms')
  toggle.textContent=this.film?'地点导览':'影片场景'
  toggle.setAttribute('aria-pressed',String(!!this.film))
  by('filters').hidden=!!this.film;by('filmFilters').hidden=!this.film
  this.input.placeholder=this.film?'搜索所有影片场景':'搜索地点或楼号，如 A5、网球场'
  if(by('mapPhoto'))by('mapPhoto').hidden=true
  for(const b of by(this.film?'filmFilters':'filters').children){
   const active=b.textContent===this.zone&&!(this.film&&text)
   b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))
  }
  this.visible=this.film?views.filter(s=>text?matches(s,text):s.film===this.film)
    :this.opts.stops().filter(s=>(this.zone==='全部'||s.zone===this.zone)&&(!text||matches(s,text)))
  const ranks=tour?[30,7,0,1,5,26,24,23,25,47,16,67,8,28,13,14,19,37]:[0,47,16,67,27,45,46,14,23,24,25,26,30]
  const rank=s=>this.zone==='宿舍'||text?s.room==null?0:s.room+1:ranks.includes(s.id)?ranks.indexOf(s.id):99
  if(!this.film)this.visible.sort((a,b)=>rank(a)-rank(b))
  root.replaceChildren()
  by('mapEmpty').hidden=this.visible.length>0
  for(const s of this.visible){
   const b=document.createElement('button');b.dataset.id=s.id
   const info=s.film?s.setting+(s.snow?' · 雪景':'')+' · '+Math.floor(s.frame/24)+' 秒':s.room!=null?'A5 四楼 · 示意':s.zone==='宿舍'?(this.opts.go?'E 开门 · 电梯选层':'公寓入口'):s.name==='教学湖'?'游泳':s.mode===2?'鸟瞰':s.zone==='室内'?'示意空间':s.mode===1?'第一人称':'步行'
   b.innerHTML='<img alt=""><div><b></b><small></small></div>'+icon('next')
   const preview=this.images['spot'+s.id]||this.images[s.preview]
   if(preview)b.querySelector('img').src=preview
   b.querySelector('b').textContent=s.name
   const note=tour&&notes[s.id]
   if(note)b.title=note
   b.querySelector('small').textContent=s.zone+' · '+(note||info)
   b.onclick=()=>this.activate(s)
   root.append(b)
  }
  this.mark();root.scrollTop=0
 }
 focus(){
  Object.assign(this,fitPlan(this.film?'全部':this.zone,this.canvas.clientWidth,this.canvas.clientHeight,this.film||this.input.value.trim()?this.visible:null))
 }
 zoom(f,x=this.canvas.clientWidth/2,y=this.canvas.clientHeight/2,nx=x,ny=y){
  const next=clamp(this.k*f,.09,8.2)
  const w=this.canvas.clientWidth/2,h=this.canvas.clientHeight/2
  this.auto=false
  this.where[0]+=(x-w)/this.k-(nx-w)/next
  this.where[1]+=(y-h)/this.k-(ny-h)/next
  this.k=next;this.paint()
 }
 show(zone='全部'){
  this.film=films.includes(zone)?zone:null
  this.zone=zone;this.input.value='';this.auto=true
  this.selected=this.opts.current?.()??-1;this.list();this.focus();this.paint()
 }
 paint(mini=false){
  if(!mini)this.clear()
  const cv=mini?by('mini'):this.canvas,w=cv.clientWidth,h=cv.clientHeight
  if(w<3||h<3)return
  const dp=mini?2:Math.min(devicePixelRatio,2)
  if(cv.width!==Math.round(w*dp)||cv.height!==Math.round(h*dp)){cv.width=Math.round(w*dp);cv.height=Math.round(h*dp)}
  const c=cv.getContext('2d'),player=this.opts.player?.()
  c.setTransform(dp,0,0,dp,0,0)
  if(mini&&this.game.residence?.level)return this.floorPlan(c,w,h)
  const where=mini?[player.x,player.z]:this.where
  const k=mini?clamp(1.4/(1+Math.max(0,player.y-5)*.012),.125,1.4):this.k
  const reserve=mini?[]:[{x:w-28,y:36,u:24,v:36},{x:w-35,y:h-84,u:29,v:80},{x:130,y:h-11,u:130,v:11}]
  const download=by('printMap')
  if(download&&!mini)reserve.push({x:download.offsetLeft+download.offsetWidth/2,y:download.offsetTop+download.offsetHeight/2,u:download.offsetWidth/2+4,v:download.offsetHeight/2+4})
  const {pins}=plan(c,this.data,{w,h,k,where,player,yaw:this.opts.yaw?.(),mini,reserve,zone:this.zone,selected:this.selected,query:!!this.input.value.trim(),stops:this.visible})
  if(!mini)this.pins=pins
 }
}
