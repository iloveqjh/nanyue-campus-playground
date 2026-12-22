# 南粤校园漫游 · 社团版第 3 版

> 历史记录。自度桥西端在[第 4 版](MAP06.md)已改为室外沿溪步道，旧版穿楼路线仅对应本页的版本。

[下载试玩包](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.3/campus-play.zip) · [下载包含日夜校园和宿舍原型的完整包](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.3/campus-full.zip)

## 先走一次 A5

1. 用 Edge 或 Chrome 打开解压后的「南粤校园漫游.html」。点「实景校园」，按 M，点「宿舍」里的「A5 公寓入口」。
2. W 前进，走近玻璃大门按 E。直走到电梯按 E，走进轿厢，看到选层提示后按主键盘 4。等电梯停稳，转身走出。
3. 右手边是共享厨房，靠近冰箱按 E 开关。沿走廊左手依次是 401 四人间、402 双人间、403 单人间。按 E 开门，进屋后卫生间门和阳台推拉门也能单独开关。遇到门扇被人挡住，退开一点。
4. N 切换日夜。返回电梯，进轿厢按 1 回到门厅。也可以按 M 选择任一室外地点。宿舍层只开放步行。
5. 想直接比较家具，在 M → 宿舍里选「四人间样板」「双人间样板」「单人间样板」。看教室选 M → 室内 → 南教学楼教室。101 到 104 依次为普通、讨论、制图和研讨教室，走到门前按 E。

## 自度桥下桥路线

按 M 选「自度桥」，按住 W 从台阶走过桥。靠楼一端直走穿过架空廊，可以到楼后庭院。到桥尾红柱处左转或右转，可以下台阶沿溪走。全程不用飞行、跳跃或破墙。

原模型把行政楼的玻璃和立柱做到了桥面上。新版为漫游增加了通道、庭院出口和两侧下桥台阶，保留上层楼体。现场衔接尚无清晰实拍，通行方案为推演。

## 哪些地方有实物依据

- A5 的四人间采用「我们宿舍」的视频重建模型。模型自身的尺寸与遮挡区域也含估算。双人间撤去同侧两组高架床，单人间按提供的描述改为落地床。部分房间反转洗漱、卫生间和家具布局，软装有变化。
- [宿舍配套介绍](https://www.sohu.com/a/1078666541_121124216)与[招生信息转载](https://app.gaokaozhitongche.com/newsguide/h/1XnP5ddG)用于核对房型和共享厨房等设施。楼层、房号、户型比例、家具细节和教室布置均属创作推演。
- A1–A8、B1–B6、C1–C6 共 20 栋。首层用于门厅和电梯，2–6 层为住宿层。A8 暂用每层 19 间，其余暂用 12 间。共 100 个住宿层、1,235 间可按需加载的房间。01、02、03 分别为四人、双人、单人，其他为四人间。A5 的 401 是体验位置，不指代拍摄者实际住址。
- 各栋大门接回原校园。上楼时切换到独立楼层，房间在开门时加载，离开后回收。阳台通过独立外景相机看到校园，A5 取内院方向。楼上没有连续楼梯，窗景和立面开间不做逐窗匹配。电梯、门和冰箱门可操作，微波炉、洗衣机和柜体为陈设。
- 公开模型使用重绘贴图。完整包中的「宿舍原型」提供可编辑 BLEND 和用于游戏打包的 GLB，不含走拍原片和运动轨迹。

## 自度桥出口的前后对照

| 原有玻璃与立柱 | 新增架空廊与两侧出口 |
| --- | --- |
| ![修复前](club3/before.jpg) | ![修复后](club3/after.jpg) |

## 在本地重建

网页游戏已包含所需缓存。从仓库根目录执行 `npm ci` 和 `npm run build` 即可生成 `dist/南粤校园漫游.html`。用 `npm run test:campus` 复查楼门、电梯、教室和桥。

只有重新生成房型缓存时才需要 Python、NumPy 和完整版内的 GLB。将完整包中的「宿舍原型」目录放在仓库同级，按以下示例运行。截图和键鼠测试需要 Edge。

```powershell
python tools/dorm05-pack.py "../宿舍原型/四人间.glb"
$env:NY_PLAY = "../work/dorm05/qa-local"
node build.cjs --qa
$env:FINAL_FILE = "$env:NY_PLAY/test.html"
node tools/dorm05-previews.cjs
node build.cjs --qa
npm run ci
node hall-test.mjs
node bridge-pass.mjs
node bridge-qa.cjs
node classroom05-check.mjs
node tools/dorm05-check.cjs
node residence-qa.cjs
node classroom05-qa.cjs
$env:FINAL_FILE = "$env:NY_PLAY/南粤校园漫游.html"
node release-qa.cjs
node tools/dorm05-release.cjs
```

- `cache/dorm05.pack.gz` 从四人间 GLB 提取几何和贴图。重新生成后，请连同样板缩略图一起复查。提交前检查图片和工程里的个人信息及本机路径。
- `residence-plan.mjs` 维护入口、每层数量、门牌和镜像规则。`residence-shell.mjs` 处理外墙和柱边。`residence.mjs` 管理进楼、楼层、门扇碰撞和乘梯。`residence-art.mjs` 管理楼层美术。`room-kit.mjs` 装配户型。`classroom05.mjs` 在南教学楼开两个门洞并放置四间教室。
- Blender 5.3.1 的入口见 `modeling/studio/src/dorm05.py` 文件头。需传入原日景或夜景校园工程及独立四人间 BLEND，另用 `dorm05_teaching.py` 导出教室，再用 `dorm05_bridge.py` 为 97 机位工程补桥头并另存，用 `dorm05_verify.py` 重开检查。第 98、99 帧分别从桥面与庭院看通道。日夜文件的第 90–93 帧为 A5，94–97 帧为南教学楼，1 为原全校鸟瞰。三种可编辑户型、户型对比、两种标准层、全校住宿层均在单独的场景中。简化层模型与主场景精模分别生成，调整几何后要重新生成。
