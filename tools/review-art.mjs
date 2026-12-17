import assert from 'node:assert/strict'
import {read} from '../read.mjs'
import {stops} from '../locations.mjs'
import {gameStop} from '../tour-mode.mjs'
import {roster} from '../cast.mjs'
import {family} from '../family-data.mjs'
const log=console.log; let map
try { console.log=()=>{}; map=stops(read().metadata) } finally { console.log=log }
const verified = new Map([
 ['A1 便利店','原片① 00:04–00:16：门楣、磨砂分格、外廊'],
 ['学生活动中心','原片① 03:56–04:45、05:08：架空白格梁、球场及玻璃翼'],
 ['自度桥','原片① 12:51–13:36：匾额、斜撑、栏杆'],
 ['行政服务中心','原片① 11:06–12:44：门楣、檐灯'],
 ['教学湖','原片② 01:16–01:48：仅核湖岸标识；不推断尺寸'],
 ['图书馆前','江门市官网确认图书实训楼；外立面逐机位待核']
])
const refs = {
 naidan:'奶蛋：先核闭壳状态与破壳动作，不以现有常驻翅膀和脚为标准',
 naishu:'奶鼠：横向圆耳、细尾，原版有挥手与舞蹈',
 naigou:'奶狗：垂耳、四足、翘尾，原版有叫声',
 naiji:'奶鸡：红冠、翘尾，核对产蛋动作',
 naimao:'奶猫：核低伏、伸爪', naitu:'奶兔：核长耳剪影',
 naiyu:'奶鱼：核鳍和叉尾', naidou:'奶豆：核豆形与小脚，不与豆奶合并',
 dounai:'豆奶：核短发或发髻，当前端碗是校园设计，不当成原版动作',
 naishi:'奶屎：核黄色旋涡、绿色眼睛，不只改卡片色',
 naicha:'奶茶：核黄色杯形和动作', niulai:'牛来：核独立小黄牛轮廓'
}
const official = new Set(['naidan','naishu','naigou','naiji'])
const rows = [
 ...map.map(s=>['点位',`stop-${s.id}`,s.name,s.zone,gameStop(s)?'游戏设施，不当作校园实景':s.name==='四人间样板'?'样板，不是真实宿舍':verified.has(s.name)?'已有参考，尚未目测验收':'待核实','',verified.get(s.name)??'对照现有资料及同机位截图']),
 ...roster.map(([id,name,label])=>['角色',id,name,label,official.has(id)?'原作者有明确基础角色':refs[id]?'社区辅助参考，非原作者确认':family[id]?'项目伙伴，来源待确认':'校园原创人物，不对应真实个人',official.has(id)?'https://github.com/yugh6/NaiJia#角色玩法':refs[id]?'https://naiwahub.com/zh/series':'',refs[id]??'逐项核正侧背轮廓、动作及实际游戏光照'])
]
assert.equal(new Set(rows.map(r=>r[1])).size,rows.length)
rows.unshift(['类型','ID','名称','分组','证据状态','公开参考','对照项'])
process.stdout.write('\uFEFF'+rows.map(r=>r.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n')
