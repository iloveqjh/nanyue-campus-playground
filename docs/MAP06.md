# 校园地图与影片场景 · 社团版第 4 版（预览 06）

[下载试玩包](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.4/campus-play.zip) · [下载完整包](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.4/campus-full.zip) · [查看高清图](club4/campus-map.png) · [更新日志](DEVLOG.md)

## 编辑校园模型

使用 Blender 5.3.1 打开[日景](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.4/campus-day.blend)、[晚霞](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.4/campus-sunset.blend)或[夜景](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.4/campus-night.blend)。每份含 126 个固定机位，晚霞工程的 127–486 帧是一段 15 秒的教学湖运镜。雪景机位只保留取景构图，实时降雪在游戏中切换。详见[机位与操作](club4/BLENDER.txt)。

![选择晴雪机位并进入 3D](club4/sun-map.jpg)

## 从导览进入漫游

完整解压后打开「南粤学院-校园导览.html」。点击地图或右侧列表查看实机截图。在预览下方点「进入 3D」，浏览器会打开同目录的「南粤校园漫游.html」，点首个带地名的按钮进入。地图搜索支持 A5、A-5、自度桥和自渡桥。多个地点共用一个入口时，点数字选具体目的地。移动端可以双指缩放。

进入 3D 后按 M 切回地图。校园有 67 个点位，创造模式另有 3 个练习点。影片场景单列，数字和社团版原 0–69 编号互不影响。按 U 隐藏或显示地标，H 隐藏界面，N 切换时段，Shift+N 开关雪景。鼠标转向，WASD 移动，空格上升，Q 下降，F 就近落地或起飞。

## 这次同步的内容

- 校园平面、建筑、绿地、水域、体育区和恩平站沿用模型坐标。平面图按校方导览图方向展示，用指北针指示北向。路网、水体、绿化和场馆示意有概括处理。区域参考及署名见 [REGION.txt](../licenses/REGION.txt)。
- 双端桥匾的短廊桥，桥西端与行政楼之间留有沿溪步道。桥面、台阶、栏杆和行人脚点按新网格核对。校门补红色立体校名。蓝跑道、分带草坪、蓝紫篮球场、网球场和看台使用新配色。棕榈和山林更新。雪景保留跑道颜色，检查桥下、屋檐、水面和玻璃。
- 20 个宿舍入口、三种样板房、教室、活动中心及恩平站保留原交互。宿舍内部的单独示意平面按房间定位。楼层、室内和部分外景含推断，不代表真实门牌或实际导航路线。
- 影片机位按每秒 24 帧的源轨迹采样，保存位置、视线、视角和时段。向晚 15 个，冬至 7 个，雪景全景 10 个，晴雪 9 个，编号为 100–140。晴雪第十镜沿用全景版的雪夜，归在「雪景全景」。镜头以实时光照重现，画幅、天气和人物会有差异。进入后可以直接飞行，不播放整段影片。

## 复建与复查

使用仓库指定的 Node 版本，先运行 `npm ci`。浏览器检查默认使用本地 Edge，生成高清图默认使用 Playwright Chromium。Windows 可通过 `$env:CHANNEL='msedge'` 统一选用 Edge。默认输出目录为 dist，可用 NY_PLAY 指定另一个目录。

```powershell
npm run build
npm run build:map
npm run test:map
npm run test:campus
```

更新模型或机位后，先在测试版本重拍预览，在临时目录逐张检查，再替换 art/map06 中对应的 WebP，重跑上述构建和验收。

```powershell
$env:NY_PLAY = 'qa/map-build'
npm run qa
$env:FINAL_FILE = 'qa/map-build/test.html'
$env:MAP_PROOFS = 'qa/map-art'
node tools/map-views.cjs
Remove-Item Env:FINAL_FILE
```

逐张重拍可在命令末尾加点位编号，例如 `node tools/map-views.cjs 5 109 132`。FINAL_FILE 只用于临时指定浏览器要打开的目标。交付包测试必须改回完整游戏。平面图由 campus-plan.mjs 绘制，map-sheet.mjs 处理搜索与交互。film-views.json 存放已转换的机位，无需私人影片即可复建。桥梁数据为 model/zidu-06.json，工具 tools/zidu-pack.py 用于日后从确认过的桥梁网格重新生成。

| 自度桥双端通行 | 全校雪夜 |
| --- | --- |
| ![自度桥](club4/bridge.jpg) | ![雪景全景](club4/night.jpg) |

## 验收范围

本机 Edge 离线打开。108 张预览正常解码，检查了 A5 聚合菜单、搜索、无结果提示、预览照片、导览到 3D 的定点进入、切换四组片中机位及夜景和雪景。另做过 320、390、844 和 1024 像素宽的浏览器布局检查。PNG 为 3600 × 2700。桥面测试含 491 次地面采样和 11,786 步模拟。宿舍检查含 20 栋往返，另测四种教室进入与退出。

校外地形和校内位置未重新测绘，手机尺寸检查来自桌面浏览器模拟。没有在不同设备做全图长时性能测试。单独的 Blender 工程由本地影片工程整理，不由 npm 构建生成。