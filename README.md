# 南粤校园漫游 · 社团共创版

[![构建与检查](https://github.com/iloveqjh/nanyue-campus-playground/actions/workflows/ci.yml/badge.svg)](https://github.com/iloveqjh/nanyue-campus-playground/actions/workflows/ci.yml)

## [社团版第 4 版 · 校园地图与影片场景](https://github.com/iloveqjh/nanyue-campus-playground/releases/tag/v0.7.1-club.4)

[下载离线试玩包](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.4/campus-play.zip)　·　[下载完整包，含三份 Blender 工程](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.4/campus-full.zip)　·　[高清地图 PNG](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.4/campus-map.png)　·　[校验文件](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.4/SHA256SUMS)

选一个 ZIP 完整解压。用 Edge 或 Chrome 打开 **南粤学院-校园导览.html**，点一个地点，再选「进入 3D」。保持两个 HTML 在同一目录。也可直接打开 **南粤校园漫游.html**，进入「实景校园」后按 **M**。

地图提供 67 个校园点位和 41 个影片机位。试试「影片场景 → 向晚 → 教学湖落日」，用鼠标转向、WASD 飞行、F 落地。搜 A5 可选公寓入口或三种样板间。自度桥的西端接行政楼前的室外步道，两侧都能走。

[地图与复建](docs/MAP06.md) · [操作手册](PLAY.md) · [开发日志](docs/DEVLOG.md) · [参与开发](CONTRIBUTING.md) · [Blender 机位表](docs/club4/BLENDER.txt)

[![离线校园导览，点击查看 3600 × 2700 高清图](docs/club4/guide.jpg)](docs/club4/campus-map.png)

| 教学湖落日 | 蓝跑道初雪 |
| --- | --- |
| ![向晚 · 教学湖](docs/club4/sunset.jpg) | ![冬至 · 田径场](docs/club4/track.jpg) |

## 历史版本

**[社团版第 3 版 · 宿舍、教室与自度桥出口](https://github.com/iloveqjh/nanyue-campus-playground/releases/tag/v0.7.1-club.3)**　按 **M → 宿舍 → A5 公寓入口**，走到门前按 **E**，进入电梯按 **4**。在走廊可以参观四人间、双人间和单人间。地图里的「南教学楼教室」有四间教室。自度桥靠楼一端可以直行穿过架空廊，也可以从两侧下桥。

[试玩路线、建模依据与复建](docs/DORM05.md) · [开发日志](docs/DEVLOG.md) · [文件校验](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.3/SHA256SUMS)

![游戏实拍 · 从书桌之间看 A5 四人间与内院](docs/club3/room.jpg)

**[社团版第 2 版 · 栗子、小麦与自度桥](https://github.com/iloveqjh/nanyue-campus-playground/releases/tag/v0.7.1-club.2)**　按 **K** 选「森林伙伴」看挥手舞和摇尾，按 **M** 到自度桥，按 **Shift + N** 看雪景。第 2 版试玩包内含 13 组新旧对照和两只伙伴的 GLB。

[新版 20 个伙伴 · 200 段动作](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.2/companions.zip) · [试玩与验收](docs/CLUB2.md) · [校验文件](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.2/SHA256SUMS)

![自度桥夜景，左为预览 03，右为本版](docs/club2/bridge.jpg)

## 快速开始

**第一次玩**　完整解压游戏包，用电脑上的 Edge 或 Chrome 打开「南粤校园漫游.html」。点击进入，移动鼠标转向，WASD 行走，Esc 暂停，M 看地图，F 飞行，V 切视角，K 选角色。第 4 版保留 67 个校园与样板点位、3 个创作实验点、6 个校园人物和 20 个伙伴。游戏运行不依赖服务器或在线地图。

**第一次参与开发**　[协作步骤](CONTRIBUTING.md) · [开发日志](docs/DEVLOG.md) · [设计思路](docs/DESIGN.md) · [写一个新玩法](docs/MODS.md) · [构建和复建](SOURCE.md)

```sh
git clone https://github.com/iloveqjh/nanyue-campus-playground.git
cd nanyue-campus-playground
npm ci
npm run build
npm run build:map -- --html-only
```

建议使用 Node.js 24 或 26。打开 `dist/南粤校园漫游.html`。首次安装需要联网。仓库含运行缓存，单改游戏无需安装 Blender、下载素材大包或申请 API 密钥。改完源码重新构建，再刷新页面。

## 建模与素材下载

第 4 版完整版含游戏、离线导览、高清图和日景、晚霞、夜景三份可编辑工程。单独的四人间原型见第 3 版，伙伴模型沿用第 2 版。GitHub 自动生成的源码包不含大型 Blender 工程。

| 想做什么 | 下载 | 里面有什么 |
| --- | --- | --- |
| 改校园模型 | [日景](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.4/campus-day.blend) · [晚霞](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.4/campus-sunset.blend) · [夜景](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.4/campus-night.blend) | 每份 126 个固定机位。晚霞版另有 15 秒教学湖运镜，详见[帧号表](docs/club4/BLENDER.txt) |
| 取独立宿舍原型 | [第 3 版完整包](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.3/campus-full.zip) | 日夜工程各 99 个机位，四人间 BLEND 和 GLB，25 张游戏截图和 23 张渲染图 |
| 取首版校园底模 | [日景](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.1/campus-day.blend) · [夜景](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.1/campus-night.blend) | Blender 5.3.1 工程，各 89 个机位。两份可独立打开 |
| 看建模成果 | [日夜图册](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.1/gallery.html) · [画面对照](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.1/comparison.html) | 下载后浏览器打开，分别有 89 对机位和 19 组开发对照 |
| 从旧版本重新生成 | [0.4 输入与 0.5 构建包](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.1/model-history.zip) · [0.5 日夜底模](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.1/campus-base.zip) | 历史工程、建模脚本、校验程序和中间文件 |
| 导入其他引擎 | [早期校园 GLB](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.1/campus-early.glb) | 早期范围的通用模型，不含后续新增地形与动态玩法 |
| 做角色动画 | [人物源文件](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.1/avatar-kit.zip) · [伙伴 GLB](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.2/companions.zip) | 13 套 VRM 与预设、共享动作库，另有 20 个伙伴共 200 段动作 |
| 改材质或外围 | [表面与天光](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.1/surface-kit.zip) · [区域数据](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.1/landscape-kit.zip) | 材质、HDR、遥感裁片与衍生数据，使用前阅读 [来源](licenses/REGION.txt) |
| 校验首版归档 | [SHA256SUMS](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.1/SHA256SUMS) | 对照文件名与 SHA-256，Windows 可用 `Get-FileHash 文件名` |

## 从哪里开始改

- 玩法组先看 [湖畔折返](mods/shuttle.mjs)。复制一份并在 [注册表](mods/index.mjs) 导入，自动接入挑战菜单、计时、成绩和重试。
- 建模组看 [早期分区](modeling/early/zones) 和 [Blender 脚本](modeling/studio/src)。网页和 Blender 有各自的导出流程，改动后要分别检查。
- 场景组从 [地标](locations.mjs)、[街面](street.mjs)、[室内](interiors.mjs) 进入。角色和物理分工见 [模块索引](SOURCE.md)。
- 在 [Issues](https://github.com/iloveqjh/nanyue-campus-playground/issues) 认领区域，Fork 后提交 PR。每次 PR 都会触发或申请运行 [自动检查](.github/workflows/ci.yml)，通过后可在对应运行页下载离线测试包。

## 使用与授权

项目原创代码、原创文档、原创模型及自制音画按 [MIT](LICENSE) 开放，可修改、合并和再发布，请保留许可与署名。第三方数据、依赖、角色和素材沿用各自条款。见 [全部许可](licenses)、[人物来源](licenses/CHARACTERS.txt)、[伙伴说明](licenses/COMPANION.txt)、[地表数据及 ODbL](licenses/REGION.txt)、[材质来源](licenses/NATURAL.txt)。[西湖大学校园项目](https://github.com/Westlake-AGI-Lab/westlake-campus-game) 是早期技术参考，保留其 [MIT 声明](licenses/LICENSE-Westlake.txt)。

本项目未附私人走拍、个人运动轨迹、第三方参考图和授权范围未确认的桌宠衍生形象。校名及标识仅用于场景辨识。室内、远景和部分立面属推断或样板，地图不能代替测绘与导航。
