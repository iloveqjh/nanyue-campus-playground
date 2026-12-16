// Campus designs. Body, palette, moving parts and the two action captions
// are stored together so the wardrobe and in-world controls never disagree.
export const collections=['校园角色','森林伙伴','山水伙伴','趣味伙伴']
const rows=[
 // id, display name, body, secondary action, emote, accent, rough height (m)
 ['naigou','小麦','pup','伏下','摇尾汪汪','#ffd091',1.018],
 ['naidan','蛋卷','egg','缩进壳','破壳','#ffe297',1.172],
 ['naishu','栗子','mouse','蜷起','挥手舞','#ffb89e',1.348],
 ['naiji','晨鸣','bird','蹲下','振翅','#ffac75',1.346],
 ['naimao','小橘','cat','趴下','招手','#ffd784',1.067],
 ['naitu','月白','bunny','蹲下','蹦蹦跳','#ffcacf',1.574],

 ['naiyu','锦鲤','fish','潜游','吐泡泡','#72e2e0',1.206],
 ['naizhu','桃桃','pig','伏下','拱鼻','#ffbfb2',.989],
 ['naixiang','小象','elephant','蹲下','卷鼻','#c2d6fa',1.244],
 ['naihou','松果','monkey','蜷起','挠头','#ffcf87',1.352],
 ['naitun','橘顶','capy','趴下','顶橘子','#f4ba7d',1.104],
 ['naishe','青竹','snake','盘起','吐信','#c6e795',1.227],
 ['naima','追风','pony','俯身','扬蹄','#ffd19b',1.394],


 ['naidou','豆苗','bean','蜷起','发芽','#b1e68a',1.217],
 ['dounai','豆花','soy','蹲下','端碗','#fbdbb9',1.254],
 ['naishi','旋旋','swirl','压扁','打转','#efb594',1.221],
 ['naicha','红茶','tea','收起','晃一晃','#efb587',1.42],
 ['naiping','汽水','bottle','蹲下','冒泡','#a2dbf0',1.414],
 ['naijing','蓝鲸','whale','潜游','喷水','#99cdee',1.145],
 ['niulai','小牛','cow','伏下','摇铃','#ebe1bd',1.234]
]
export const family=Object.fromEntries(rows.map(([id,name,shape,low,emote,tint,height],i)=>{
 const group=i<6?1:i<13?2:3
 return [id,{id,name,shape,low,emote,tint,height,group,alt:shape==='egg'?'出壳':shape==='snake'?'舒展':['fish','whale'].includes(shape)?'浮起':'起身'}]
}))
export const familyRows=Object.values(family).map(a=>[a.id,a.name,collections[a.group],a.height,a.tint])