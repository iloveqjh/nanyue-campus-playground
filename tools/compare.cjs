// Bundle real game renders at matched focal lengths. Never reads field photos.
const fs=require('node:fs'),path=require('node:path')
const entries=[
 ['水库上空','周边','用地表高程延伸远山，按卫星数据区分林地、水域和建设用地。','+31'],
 ['跑姿','A5 穿廊','试试播放，再拖动分隔线看摆臂幅度与双脚的落点。','stride'],
 ['四人间','生活区','橙色床架沿用原型，寝具、书桌和帘子按样板空间布置。','+16'],
 ['阅览室','图书馆','同一排桌子有了不同的学习用品。移动书桌时，桌面物件随桌子移动。','+4'],
 ['阶梯教室','实验楼','调整路人落位，补上课桌、讲台和板书。','+11'],
 ['计算机室','实验楼','机位正对显示器背面，能看到支架、线缆和桌角文具。','+12'],
 ['中庭','图书馆','沿立柱增加休息座和盆栽，中间保留通行空间。','+2'],
 ['站台','恩平站','调整站台旁水塘上的树影和山脊线。','+29'],
 ['校园鸟瞰','周边','校区周边的地表颜色参考遥感数据，林冠按疏密分布。','+30'],
 ['饮品店','A5','隔着玻璃可以看到柜台和冷柜。桌椅、店内陈设按比例补绘。','bay'],
 ['便利店','A1','磨砂窗膜恢复透光，货架、桌椅和沿街铺装重新校正。','market'],
 ['宿舍穿廊','A5','看左侧的理发店、入口花池和砖墙的纹理。','14'],
 ['溪岸','生活区','按走拍看到的裸土坡、草坡和冲刷边缘区分两岸。','bank'],
 ['球场','运动区','保留粉紫配色，降低地面饱和度，补上顶棚下的明暗变化。','23'],
 ['食堂外街','生活区','近看扶梯边的栏板、墙面、贴砖和树丛。','19'],
 ['湖心广场','日间','实景模式收起游戏道具，日光和水面反射随天空变化。','0'],
 ['湖心广场','傍晚','夕照与天空保持一致，远处楼体和树丛的颜色更柔和。','0e'],
 ['湖心广场','夜间','实景参观保留楼宇和步道照明，收起漂浮光点。','0n'],
 ['主入口','一号门','重新调整校门石材和草坪的受光。','7']
]
const img=f=>'data:image/jpeg;base64,'+fs.readFileSync(f,'base64')
const scenes=entries.map(([label,kind,note,key])=>{
 const early=key.startsWith('+'),num=early?key.slice(1):key
 const photos=key==='stride'?['qa/walk-base/00201','qa/film-src/00201']:/^\d/.test(num)?[(early?'qa/lens-before/s':'audits/pre-style/s')+num,'qa/final-pair/s'+num]:
 [key==='market'?'qa/street4/market':'qa/street0/'+key,'qa/final-edge/'+key]
 const movie=key==='stride'?fs.readFileSync('sources/compare/stride.mp4','base64'):null
 return {label,kind,note,movie,frames:photos.map((f,i)=>{
  const src=f+'.jpg',file='sources/compare/'+key+'-'+i+'.jpg'
  if(process.env.REFRESH){
   fs.mkdirSync('sources/compare',{recursive:true});fs.copyFileSync(src,file)
  }
  return img(file)
 })}
})
const html=fs.readFileSync(path.join(__dirname,'compare.html'),'utf8').replace('/*SCENES*/',()=>JSON.stringify(scenes))
const out=process.argv[2]||'dist/南粤校园画面对照.html'
fs.mkdirSync(path.dirname(out),{recursive:true})
fs.writeFileSync(out,html)
console.log(path.basename(out),entries.length,Buffer.byteLength(html))
