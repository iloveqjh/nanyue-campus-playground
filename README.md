# 南粤校园漫游 · 社团共创版

[![构建与检查](https://github.com/iloveqjh/nanyue-campus-playground/actions/workflows/ci.yml/badge.svg)](https://github.com/iloveqjh/nanyue-campus-playground/actions/workflows/ci.yml)

从 A1 便利店出发，沿湖走到图书馆，按 **N** 看同一条路入夜。想试试物理和小游戏，可以在创造漫游里按 **J** 跑一局「湖畔折返」。这是广东江门南粤学院的非官方学生项目。

[下载新版游戏 · 约 40 MB](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.2/campus-play.zip)　·　[看作品短片](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.1/campus-film.mp4)　·　[操作手册](PLAY.md)　·　[首版建模与素材归档](https://github.com/iloveqjh/nanyue-campus-playground/releases/tag/v0.7.1-club.1)

**[社团版第 2 版 · 栗子、小麦与自度桥](https://github.com/iloveqjh/nanyue-campus-playground/releases/tag/v0.7.1-club.2)**　按 **K** 选「森林伙伴」看挥手舞和摇尾，按 **M** 到自度桥，按 **Shift + N** 看雪景。试玩包内含 13 组新旧对照和两只伙伴的 GLB。

[新版 20 个伙伴 · 200 段动作](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.2/companions.zip) · [试玩与验收](docs/CLUB2.md) · [校验文件](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.2/SHA256SUMS)

![自度桥夜景，左为预览 03，右为本版](docs/club2/bridge.jpg)

**第一次玩**　完整解压游戏包，用电脑上的 Edge 或 Chrome 打开「南粤校园漫游.html」。点击进入，移动鼠标转向，WASD 行走，Esc 暂停，M 看地图，F 飞行，V 切视角，K 选角色。内置 44 个实景点位、3 个创作实验点、6 个校园人物和 20 个伙伴。游戏运行不依赖服务器或在线地图。

**第一次参与开发**　[协作步骤](CONTRIBUTING.md) · [开发日志](docs/DEVLOG.md) · [设计思路](docs/DESIGN.md) · [写一个新玩法](docs/MODS.md) · [构建和复建](SOURCE.md)

```sh
git clone https://github.com/iloveqjh/nanyue-campus-playground.git
cd nanyue-campus-playground
npm ci
npm run build
```

建议使用 Node.js 24 或 26。打开 `dist/南粤校园漫游.html`。首次安装需要联网。仓库含运行缓存，单改游戏无需安装 Blender、下载素材大包或申请 API 密钥。改完源码重新构建，再刷新页面。

## 建模与素材下载

伙伴模型已更新到第 2 版。Blender 工程、影片和其余基础素材仍使用首版归档，本次自度桥新增细节在网页游戏的 [桥景模块](zidu-bridge.mjs) 中。

| 想做什么 | 下载 | 里面有什么 |
| --- | --- | --- |
| 改模型、灯光和相机 | [日景](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.1/campus-day.blend) · [夜景](https://github.com/iloveqjh/nanyue-campus-playground/releases/download/v0.7.1-club.1/campus-night.blend) | Blender 5.3.1 工程，各 89 个机位。两份可独立打开 |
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
