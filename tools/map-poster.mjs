import {plan} from '../campus-plan.mjs'

// Printable sheet, one north orientation for both the main and inset maps.
export function printGuide(data){
 const w=1800,h=1350,d=2
 const canvas=document.createElement('canvas')
 canvas.width=d*w;canvas.height=d*h
 const c=canvas.getContext('2d')
 c.scale(d,d)
 const dark='#153f36',paper='#fffdf4',brick='#bc573a'
 const area=(x,y,w,h,r,fill)=>{
  c.beginPath();c.roundRect(x,y,w,h,r)
  if(fill){c.fillStyle=fill;c.fill()}
 }
 const label=(s,x,y,size,weight=600,color=dark,align='left',font='"Microsoft YaHei UI"')=>{
  c.textAlign=align;c.textBaseline='middle';c.fillStyle=color
  c.font=weight+' '+size+'px '+font+',sans-serif';c.fillText(s,x,y)
 }
 const panel=(x,y,w,h)=>{
  c.save();c.shadowColor='#17403926';c.shadowOffsetY=7;c.shadowBlur=25
  area(x,y,w,h,20,paper);c.restore()
 }
 plan(c,data,{w,h,where:[-210,-129],k:1.39,print:true,reserve:[
  {x:340,y:144,u:340,v:144},{x:342,y:1089,u:347,v:270},{x:1651,y:113,u:109,v:104}
 ]})
 panel(40,38,555,160)
 // Draw the orange brick arch from the front in the title block.
 c.save();c.translate(69,64)
 area(0,5,112,99,1,brick);area(9,1,94,14,1,'#b34b32')
 area(0,21,112,4,0,'#edd5ad')
 for(const x of [7,96])area(x,26,8,78,1,'#eedbbb')
 for(const r of [34,30]){
  c.beginPath();c.arc(56,66,r,Math.PI,2*Math.PI);c.lineTo(56+r,104);c.lineTo(56-r,104);c.closePath()
  c.fillStyle=r===34?'#ebbb87':paper;c.fill()
 }
 label('南 粤 学 院',56,13,11,700,paper,'center');c.restore()
 label('南粤学院',215,98,50,700,dark,'left','"SimSun"')
 label('校园导览图',221,155,23,600,'#517467')
 area(374,154,183,1,0,'#b9c7ad')
 // Compass rotated to match the supplied illustrated map.
 c.save();c.translate(1691,101);c.rotate(.63355)
 area(-51,-51,102,102,51,paper)
 for(const s of [1,-1]){
  c.beginPath();c.moveTo(0,-38*s);c.lineTo(-13,0);c.lineTo(13,0);c.closePath()
  c.fillStyle=s===1?brick:'#9fb59f';c.fill()
 }
 c.restore()
 label('北',1735,42,19,700,dark,'center')
 panel(40,849,596,455)
 label('校门与恩平站',70,889,27)
 c.save();c.translate(65,924);area(0,0,546,269,10);c.clip()
 plan(c,data,{w:546,h:269,print:true,where:[-64,532],k:.395})
 c.restore()
 const keys=[['教学与公共建筑','#edab86'],['宿舍','#fae6c7'],['运动场','#216aa6'],['水域','#67b8c8']]
 let x=70
 for(const [name,color] of keys){
  area(x,1222,22,16,3,color)
  label(name,x+30,1230,17,600);x+=name.length*17+57
 }
 label('三维模型示意图，仅供校园漫游参考',70,1272,16,500,'#526c62')
 label('© OpenStreetMap contributors',609,1272,13,400,'#526c62','right','"Segoe UI"')
 return canvas
}
