# 如何加一个社团玩法

可运行例子在 [mods/shuttle.mjs](../mods/shuttle.mjs)。玩家从首页挑战菜单或创造漫游的 J 键进入「湖畔折返」。跑出外圈，再回到中心圈得分。倒计时、结算、历史最高分和重玩由 [Trials](../trials.mjs) 处理。

## 十分钟做一个新模式

1. 复制 `mods/shuttle.mjs` 为 `mods/sprint.mjs`。改成 `id: 'club-sprint'`、`title: '短程冲刺'`，把 `duration` 改为 15，`far` 改为 6。
2. 在 [mods/index.mjs](../mods/index.mjs) 增加一行 `import sprint from './sprint.mjs'`，把列表改成 `export const modes = [shuttle, sprint]`。
3. 运行 `npm run ci`，打开 `dist/南粤校园漫游.html`。分别跑原版和新版，确认两项记录互不覆盖。提交时保留原例子。
4. 再换地点时，`stop` 应精确匹配 [locations.mjs](../locations.mjs) 的地标名。选步行可达且有足够空间的落点，检查高度、障碍和方向。

## 模块约定

| 字段 | 含义 |
| --- | --- |
| id | 以 club- 开头的小写英文编号，可带数字和连字符。编号也是本机成绩键，发布后避免重用 |
| title / stop | 菜单与结算标题、初始地标 |
| create({game, three, group, notice}) | 每局调用一次。game 是游戏对象，three 是本项目的 Three.js，group 是本局专属场景节点，notice(text) 显示短提示。返回带 step 和可选 dispose 的对象 |
| step({dt, elapsed}) | 每次挑战更新调用，时间单位为秒。倒数期 elapsed 小于 0，暂停期间不推进。读取 game.sim.pos 的 x、y、z，返回下表对象 |
| dispose() | 结束、退出或重新开始时释放本局独占的几何、材质、音源、事件或定时器。宿主会移除 group。共享资源不在此销毁 |

| step 返回字段 | 约定 |
| --- | --- |
| state / hint | 本局状态、操作提示，写入文字栏 |
| score | 非负安全整数，当前总分。成绩越高越好 |
| progress | 0 到 1 的进度条比例 |
| result | 进行中传空字符串，结束时传非空总结。宿主负责保存、还原和显示结算 |

这是本地编译的 JavaScript 扩展。内置模块可以直接调用场景、镜头、物理和音效对象，权限与游戏源码相同。只导入读过的代码。普通计时挑战沿用原有输入限制，需要接管键位或新 HUD 的玩法还要在 [game.mjs](../game.mjs) 和 [index.html](../index.html) 做显式处理。项目没有在线后端、远程执行入口或需要对外开放的网络端口。

## 测试与调试

- `npm run test:club` 检查命名冲突、起跑前移动、折返边界、站在圈内重复得分和超时。
- `npm run qa` 后执行 `node club-qa.cjs`。用安装了 Edge 的电脑从真实菜单进入，调试页控制位置和时间，验证清理、成绩与重开。
- 另做一次真实键鼠试玩。倒数时移动、按 Esc 暂停、切回继续、结算和返回。检查上局的金圈已消失，按键不会重复触发。
- 调试页暴露测试对象，正式构建不带该入口。请分发正式 HTML。
