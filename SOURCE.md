# 0.7 开发和复建

[社团版第 4 版](docs/MAP06.md) 包含最新地图、三份 Blender 工程和测试命令。宿舍模板可参考[第 3 版](docs/DORM05.md)，桥西端已改为室外步道。本页原始校园工程的机位数量和脚本对应首版底模。

## 运行环境

常规打包只需要 Node.js 和 npm。验收使用 Windows、Node.js 26.13.0 和系统 Edge。锁文件固定 Three.js 0.180.0、Rapier 0.21.0、Yuka 0.7.8、esbuild、Playwright 和 three-mesh-bvh。开发调试页包含测试入口，正式文件在构建时移除该入口。保持源包目录结构，在包根目录执行命令。

```powershell
npm ci
npm run build
npm run qa
node tools/compare.cjs
```

- dist/南粤校园漫游.html 是可直接打开的正式文件。dist/test.html 给浏览器测试和取景工具使用。
- dist/南粤校园画面对照.html 内含 19 组独立对照，第二组可以播放并同步拖动。sources/compare 里的 38 张游戏截图与合成的同步视频由工具直接打包，不需要重新拍摄。
- cache 和 art 都是构建输入。模型数据分块，贴图、动作和光照在运行时按需解包。保留 UTF-8 文件名和 LF，避免对二进制数据做文本转换。

## 按工作内容定位

| 分工 | 文件与职责 |
| --- | --- |
| 校园导览 | campus-plan.mjs 绘制底图，map-sheet.mjs 管理搜索、选点与缩放，film-views.json 存储影片机位。用 tools/campus-map.mjs 生成离线导览和高清图。 |
| 游戏流程 | game.mjs 负责固定步长调度。pilot.mjs 负责鼠标锁定与退回。tour-mode.mjs、map.mjs 和 locations.mjs 负责实景切换、地标、地图与落点。 |
| 建模 | packet.mjs 解包校园。street.mjs、interiors.mjs、basket.mjs、botany.mjs 负责沿街、宿舍、教学空间、篮架和植被。landscape.mjs、waterfront.mjs、water.mjs 负责远山、水岸和水面。 |
| 画面 | render.mjs、surface.mjs、light-field.mjs、natural.mjs 管理精度、室内外明暗、太阳、反射和材质。反射通道不采样正在写入的目标纹理。 |
| 人物 | cast.mjs 组合动画。gait.mjs 根据骨段长度计算支撑腿、摆腿、反向摆臂和鞋底接触。alloy.mjs 管理衣饰。stroll.mjs 处理路人和对话。 |
| 伙伴 | family-data.mjs 维护名录，kin.mjs、kin-shape.mjs、kin-small.mjs、companion.mjs 实现造型与动作。npm run models 导出独立 GLB。 |
| 物理 | physics.mjs、displacement.mjs、grip.mjs、items.mjs 负责角色、浮力、拖动和物件。lab.mjs、fields.mjs、carve.mjs 负责实验装置与局部拆改。 |
| 挑战 | trials.mjs 分发游戏模式。court-round.mjs 为投篮，skycourse.mjs 为跑酷，flight.mjs 为飞行，spirits.mjs 为星灵。breach.mjs、horde.mjs、rift-stage.mjs 和 fracture-effects.mjs 负责裂隙舞台、入侵、碎块和反馈。 |
| 联调 | 修改界面以 index.html 和 ui.css、star.css、rift.css、tour.css 为准。音效在 sounds.mjs。每次改完脚本后重建对应 HTML 再跑浏览器用例。 |

## 可以单独跑的验证

```powershell
npm test
npm run test:campus
npm run test:physics
npm run test:companions
npm run test:hour
npm run qa
npm run build
npm run test:input
npm run test:tour
npm run test:rift
npm run test:release
npm run compare
npm run test:perf
```

前四条使用场景包或真实骨架做数值检查。长测为 60 Hz 的加速物理模拟。浏览器测试需要本机 Edge。页面测试与性能测试分开运行，以免争抢 GPU。可设置环境变量 FINAL_FILE 指向已经改名的正式文件。playthrough.cjs、quest-qa.cjs、cycle-qa.cjs、editable-qa.cjs 和 viewport-qa.cjs 可按修改范围单独执行。部分挑战测试会控制输入、选取波次或调出机位，战绩只表示逻辑可以走通。

## 使用 Release 素材离线复建

[新版游戏和日夜工程](https://github.com/iloveqjh/nanyue-campus-playground/releases/tag/v0.7.1-club.3)、[第 2 版游戏与伙伴](https://github.com/iloveqjh/nanyue-campus-playground/releases/tag/v0.7.1-club.2) 和 [首版素材](https://github.com/iloveqjh/nanyue-campus-playground/releases/tag/v0.7.1-club.1) 各自的 SHA256SUMS 用来校验压缩包和独立成品。原始素材请解压到独立目录，按下列说明复制对应子目录。保留包内的许可文件。重新生成会改写缓存，请在自己的开发分支或副本中操作。

| 素材包 | 放在哪儿 | 操作 |
| --- | --- | --- |
| surface-kit.zip | 合并 sources/haven 到同名目录 | 在有 Edge 的电脑执行 `node tools/natural.mjs`。本地文件索引在 tools/surface-files.json，顺序为底色、法线、ARM |
| avatar-kit.zip | 合并 sources 到同名目录 | 安装 requirements.txt 的 Python 处理依赖，依次执行 `python tools/avatars.py`、`node tools/shade-actors.mjs`。已有 VRM 时跳过在线组装 |
| landscape-kit.zip | 合并 sources/terrain 到同名目录，sentinel 留作参考 | `python tools/district.py` 读取波段缓存。外围高程重采样另需相应的 DEM 数据，日常构建直接读取 cache/outer.gz |
| companions.zip | 任意目录 | Blender 导入 actors 下的 GLB。修改伙伴源码后用 `npm run models` 重新生成 dist/ensemble |
| model-history.zip | 单独解压 | 用仓库 modeling/studio/src 更新包内 src。在新目录运行 `.\rebuild.ps1 -Blender "Blender可执行文件路径"`。已有 rebuilt 文件会跳过生成，复建请另开空目录 |
| campus-base.zip | 单独解压 | 其中 Nanyue-v0.5.blend 与 Nanyue-v0.5-night.blend 分别作为 NY05_DAY 和 NY05_NIGHT，二者都需要 |
| campus-day.blend、campus-night.blend | 任意目录 | 打开展示和编辑成品，不可直接传给仅支持 0.5 的 extract.py |

有了 0.5 底模并设置好下方三个环境变量后，在仓库根目录重新生成游戏主体的 PowerShell 步骤如下。0.7 展示模型另见后文。

```powershell
foreach ($scene in $env:NY05_DAY,$env:NY05_NIGHT) {
    & $env:BLENDER -b --factory-startup --disable-autoexec $scene --python-exit-code 1 -P extract.py
    if ($LASTEXITCODE) { throw "提取失败" }
}
python pack.py
npm run ci
```

`modeling/early` 是早期独立网页工程，在该目录单独执行 `npm ci` 和 `npm run build` 得到 Nanyue.html。它保留了最初的分区和交互设计。历史归档提到的旧截图、原始走拍或旧发布目录并非当前游戏的构建依赖。

## 数据来源与重做

下面只在重新制备相应数据时使用。Python 工具按需使用 NumPy、SciPy、Pillow、imageio-ffmpeg。遥感工具还需 rasterio、pyproj、requests。Blender 专用脚本由 Blender 自带的 Python 执行。完整离线构建已经包含打好的数据。

### 人物

使用 [MakeHuman 素材目录](https://github.com/ffunch/vrm-avatar-maker/blob/main/ASSETS.md) 和 [Quaternius 通用动画库](https://quaternius.com/packs/universalanimationlibrary.html)。具体许可见 licenses/CHARACTERS.txt。sources 下两份仓库索引记录固定提交和 Git blob 散列。下列步骤会从公开上游取得原始文件，并在本地组装人形角色。

```powershell
python tools/sources.py ffunch/vrm-avatar-maker web/ ASSETS.md LICENSE
python tools/sources.py J-Ponzo/gltf-universal-animation-library glTF/ LICENSE README.md
node tools/assemble.cjs
python tools/avatars.py
node tools/shade-actors.mjs
```

先导出 13 套角色，再将 20 个动作重定向到共享骨架，最后烘焙近距离遮蔽。浏览器中的步态校正发生在运行时。人物、装扮或缩略图变动后，先运行 npm run qa，再由 node tools/portraits.cjs 输出角色预览，最后重新打包。

### 校园、材质与地形

- 校园本体来自独立的 0.5 日夜 .blend 文件。extract.py 通过 Blender 后台提取日夜场景、模型和实例，pack.py 依赖 cache/scene.json、night.json、geometry.npz 等中间文件。已有 cache/campus.packet.gz 的情况跳过这个步骤。需要改建筑主体时使用原始 .blend。私人走拍不随包分发。
- [西湖校园项目](https://github.com/Westlake-AGI-Lab/westlake-campus-game) 用于研究三维校园组织、地图选点和相机交互，保留 MIT 说明。南粤项目采用本地离线运行模式，未接入对方的账号和联机服务。
- node tools/natural.mjs --fetch 会下载 [Poly Haven](https://polyhaven.com/license) 的材质与天空，校验文件后打包。node tools/ambient.mjs 重新计算环境光采样。node tools/walkways.mjs 与 node tools/ponds.mjs 涉及现有路网、校园水岸。调整场地后先检查对应路线、厚度和反射。
- tools/biome.py 输入 0.5 的 src/land.npz。tools/outer.py 的参数为含 dem.tif、src/land.npz 和 src/district.json 的 0.5 工作目录。tools/district-samples.py 按窗口读取 [Sentinel-2 L2A](https://registry.opendata.aws/sentinel-2-l2a-cogs/) 波段，tools/district.py 筛除无效像素后生成外围色彩分区。游戏只读取衍生的缓存数据。见 [地表资料](licenses/REGION.txt) 与 [0.5 建模依据](V05.md)。
- 透明度、日夜、房间细节和路人落位可用 tools/survey.cjs、tools/street.cjs 重新取景。对照图存档来自此次开发的不同阶段。环境变量 REFRESH=1 仅在保留旧截图和新截图目录的工作区更新对照输入，常规复建不设置它。

### 日夜建模与机位图册

游戏网页的复建不依赖 Blender。以下命令仅用于把场景更新同步回原始 0.5 工程，或为社团重新出图。两份 0.5 输入文件请从原校园模型交付中取出，分别将路径填入环境变量 NY05_DAY 和 NY05_NIGHT，BLENDER 指向 Blender 5.3.1。只有重做同步时需要旧文件。直接查看 0.7 的两个独立 .blend 无需任何旧工程或插件。

```powershell
node tools/campus-studio.mjs
foreach ($scene in $env:NY05_DAY,$env:NY05_NIGHT) {
    & $env:BLENDER -b --factory-startup --disable-autoexec $scene --python-exit-code 1 --python tools/campus-studio.py -- dist/studio
}
foreach ($scene in 'dist/studio/南粤校园-0.7-日景.blend','dist/studio/南粤校园-0.7-夜景.blend') {
    & $env:BLENDER -b --factory-startup --disable-autoexec $scene --python-exit-code 1 --python tools/campus-studio-check.py -- --out dist/studio/views --book --views all --sample 24 --percent 70
}
node tools/campus-book.cjs
node tools/campus-book-check.cjs
python tools/package-studio.py
```

- 网页的场景包提供新增网格、局部坐标、材质和灯。建模脚本只调整副本的门面，隐藏被替换的旧实例，保留原有 75 个角度和 0.5 原文件。桌面用品父级为对应桌子。5 处玻璃在实体视图按线框显示以免遮挡。
- 地形在接缝处采用原工程高程。外围地形和林地分区来自 cache/outer.gz、cache/district.gz，分区图打包进 Blender。两个照明版本分别保存。室内及店铺为样板，保留 0.5 的植被和部分地表着色。浏览器中的角色控制、物理反馈、实时天气、反射和自动心情没有烘焙进场景。
- 校验脚本不带 --out 时只核对保存的工程，不会渲染。出图可选 --gpu 启用 OptiX。--book --views all 每种光照渲染 89 帧，生成成对 WebP 和机位元数据，供校园图册直接打包。完整图册需保持 70% 的尺寸即 1456 × 896。按机位编号过滤时保留其他已生成的帧。图册使用场景平面数据，地图上的分区名标注主要内容所在区域。
- 网页游戏、单体角色 GLB、日夜工程和机位图册互相独立，后续维护请按变更范围重建。修改地图、球架和门店细节时注意核对摄像机、桌面物品、玻璃开口和碰撞。

### 0.7 分享短片

```powershell
npm run qa
node tools/showcase.cjs
python tools/showcase-score.py
python tools/showcase-cut.py --proof
python tools/showcase-cut.py
node tools/check-cut.cjs
```

脚本按固定时间推进游戏，采集 1,536 帧。正式片在每帧内采两次样，配乐和拟音由脚本合成。取景重放使用游戏相机和实际物理过程，预选投篮时机、入侵波次等演出条件。保留数 GB 可用空间供中间帧和编码器使用。片子依赖 Windows 字体与本地 Edge，帧画面、粒子和编码大小会随运行环境变化。只看分镜可以用 node tools/showcase.cjs --draft。tools/gait-cut.py 仅用于从项目中保留的两轮走廊镜头生成跑姿对照，源码包带有成品对照素材。

