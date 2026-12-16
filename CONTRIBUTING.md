# 社团怎么一起开发

先在 [Issues](https://github.com/iloveqjh/nanyue-campus-playground/issues) 留下想做的地点或玩法，选一项能单独验收的小改动。每人用自己的 GitHub 账号、本地编辑器和 Git 即可，AI 工具可选。

## 第一次提交

在 GitHub 点 **Fork**。用自己账号下的地址克隆。下面以调整 [湖畔折返](docs/MODS.md) 提示为例。将「你的账号」替换为自己的用户名。

```sh
git clone https://github.com/你的账号/nanyue-campus-playground.git
cd nanyue-campus-playground
git remote add upstream https://github.com/iloveqjh/nanyue-campus-playground.git
git fetch upstream
git switch -c play/shuttle-hint upstream/main
npm ci
```

改好 mods/shuttle.mjs 后运行 `npm run ci`，用浏览器打开 dist 下的「南粤校园漫游.html」试玩。确认改动后再提交。

```sh
git status --short
git add mods/shuttle.mjs
git diff --cached
git commit -m "说明折返时要回到哪个圈"
git push -u origin play/shuttle-hint
```

在 GitHub 点 **Compare & pull request**，目标选 `iloveqjh/nanyue-campus-playground:main`。维护者审查后合并。继续在原分支修改并推送，PR 自动更新。下一项任务重新执行 `git fetch upstream` 和 `git switch -c 分支名 upstream/main`。也可通过 GitHub Desktop 完成这些步骤。

## 建议第一轮分工

| 方向 | 先做一件事 | 入口与验收 |
| --- | --- | --- |
| 地图与实景 | 核对 A1 便利店到 A5 穿廊的转角 | locations.mjs、street.mjs，保留同机位前后图和通行检查 |
| Blender | 精修一组窗洞或门廊 | modeling/studio/src、tools/campus-studio.py，附对象名、变更脚本和日夜视角 |
| 人物与动画 | 为一个伙伴调整动作和头像 | kin.mjs、family-data.mjs，运行 npm run test:companions 和 npm run models |
| 玩法 | 从折返示例派生新规则 | mods 下用独立文件，补规则测试和退出清理检查 |
| 物理与性能 | 复查桥面、水边或球场 | physics.mjs、grip.mjs，运行 npm test 和 npm run test:physics |
| 联调与发布 | 检查 PR、在第二台机器试离线包 | 记录系统、浏览器、复现步骤、帧率与失败项 |

两三个人可以把建模和地图合并，人物和玩法合并，由一人兼任验收。改公共文件前在 Issue 里约好谁整合。大型二进制通过版本化素材包分发，记录下载地址、散列、许可和生成方法。两人同时改一份 Blender 工程时，先拆集合，再由一人合并。

## 验收和发布

- PR 写清入口、预期变化、实际测试和未知项。几何改动检查白天、夜间、近看、远看和碰撞。输入改动覆盖失焦、菜单、锁定与拒绝。
- [自动检查](.github/workflows/ci.yml) 在 Linux 上从锁文件安装，检查基础物理、玩法、伙伴姿态与离线构建，导出对照页和伙伴模型。CI 上传的离线体验包保留 7 天。外部贡献首次运行可能需要维护者在 Actions 确认。视觉与手感需要试玩。
- 浏览器检查先运行 `npm run qa` 和 `npm run build`。安装本机 Edge，逐项执行 `node club-qa.cjs`、`node mouselook-qa.cjs` 或 `node release-qa.cjs`。使用 Playwright 自带浏览器的脚本需先执行 `npx playwright install chromium`。
- 维护者在合并后从干净目录构建，打包正式 HTML、PLAY.md、LICENSE 和 licenses 目录，核对下载文件散列，更新开发日志和版本页。不要把调试页、凭据、私人照片、个人轨迹或无分发依据的资源混入公开包。

原创贡献按 [MIT](LICENSE) 发布。引入外部文件时写明原作者、链接、许可、修改内容和所需署名。对归属有疑问时先用自制占位模型。
