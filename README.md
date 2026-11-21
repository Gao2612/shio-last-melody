# 《汐声》 Shio · Last Melody

一款现代都市剧情向音游的可玩开发原型。女主角汐只剩四个月寿命。玩家可以加速通关，但**任意一次加速都将使当前周目的最终结局变为 Bad End**。要让汐存活，必须从头至尾不加速，并完成最终演奏。

## 运行

《汐声》以**桌面游戏**发行（Electron）：Windows 安装包 / 免安装 zip、macOS dmg（Intel 与 Apple Silicon）、Linux AppImage / tar.gz。
存档写在玩家的用户数据目录（`%APPDATA%\ShioLastMelody\save\`、`~/Library/Application Support/ShioLastMelody/save/`、`~/.config/ShioLastMelody/save/`），原子写入并保留备份。

```bash
npm install          # 第一次
npm start            # 以开发版启动游戏（F11 / Alt+Enter 全屏，F12 开发者工具）
npm run editor       # 谱面编辑器（开发版专用）
npm run dist:steam   # Steam 用的未打包目录（上架流程见 docs/STEAM.md）
npm run dist:win     # 打包（dist:mac / dist:linux 同理；产物在 release/）
```

各平台的安装包最好在对应系统上打包。推送到 `claude/**` 分支或打 `v*` 标签时，GitHub Actions（`.github/workflows/desktop.yml`）会在 Windows / macOS / Linux 上分别构建，产物在运行页面的 Artifacts 中下载。
目前**没有代码签名**：Windows 会出现 SmartScreen 提示，macOS 需要右键「打开」。正式发行前需要购买代码签名证书（见 `docs/devlog/V0.4.md`）。

浏览器开发版仍然可用：用 Chrome / Edge 直接打开 `index.html`（存档在 localStorage，只供开发测试）。

## 操作

| 画面 | 操作 |
|---|---|
| 标题 | ↑ ↓ 选择，Enter 确认 |
| 剧情 | 点击 / Enter / 空格：继续（打字中则显示全文）　A：自动　按住 Ctrl：已读快进　L：记录　H 或右键：隐藏界面　Esc：菜单 |
| 选曲 | ← → 选曲，↑ ↓ 难度，Enter 演奏，Esc 返回 |
| 演奏 | `D F J K` 地面音符与长按　空格：天空音符　按住 `A` + `←` `→`：让音弧光标跟着缎带走（设置中可开「音弧辅助」）　Esc：暂停（继续时有倒数） |
| 手柄 | 界面：十字键 / 摇杆选择，A 确认，B 返回。演奏：← ↓ A B（或 LT LB RB RT）四条轨道，X / Y 天空，推摇杆跟随音弧，Start 暂停 |

正常演奏达到 50% 加权命中即可通关，失败可以重试（失败的时间计入有效用时）。终章任何方式都必须演奏到结束。

## 画面（V0.2 / V0.3）

标题（背景与汐随章节变化）→ 剧情 → 选曲（封面、试听、三个难度）→ 演奏（立体轨道：地面 / 长按 / 天空 / 音弧）→ 结算（评级、汐的一句话）→ … → 结局。
旁支：自由演奏、章节（120 天时间轴）、排行榜（本地）、档案、设置（含延迟校准、低演出模式）。

## 发行

暂定在 **Steam** 发行。成就、云存档、Rich Presence、Overlay、Steam Deck 已接入；Steamworks 后台的设置步骤见 `docs/STEAM.md`，签名与发布清单见 `docs/RELEASE.md`。
语言：简体中文、繁體中文、日本語、English（`docs/I18N.md`，英日为初稿，需要母语校对）。

## 素材

**已接入 14 张汐的正式立绘和 8 张正式背景和 5 张曲目封面。** 缺少正式立绘时使用程序绘制的 Rig。缺少正式背景时使用程序绘制的场景。乐曲和音效仍使用程序绘制或合成的临时素材。
接入方法见 `docs/ASSET_GUIDE.md`，缺口清单见 `docs/ASSET_TODO.md`，画师规格见 `docs/ART_ASSETS.md`。

## 结构

| 模块 | 文件 | 职责 |
|---|---|---|
| GameCore | `src/rules.js` | 周目、进度、加速、结局、谱面校验 |
| SaveSystem / RankingSystem | `src/save.js` | 本地存档、个人最佳、本地榜 |
| StoryEngine | `src/story.js` | 剧情事件（文本 / 演技 / 镜头 / 音响 / 选项 / 分支 / 语音），语法见 `docs/STORY_SCRIPT.md` |
| RhythmEngine | `src/engine.js`、`src/timing.js` | 音频时钟、拍⇄秒（BPM 变化 / Offset）、输入、判定、立体轨道绘制 |
| Input | `src/input.js` | 手柄（Gamepad API） |
| AudioSystem | `src/audio.js` | 五级音量总线；正式音频文件（乐曲 / BGM / 音效 / 语音），缺文件时回退合成 |
| AssetManager | `src/assets.js`、`src/character.js`、`assets/manifest.js` | 场景、封面、立绘 Rig、正式素材替换 |
| UISystem | `src/app.js`、`src/styles.css`、`src/tokens.css` | 全部画面 |
| 内容 | `src/data.js`、`content/charts/`、`assets/charts.js` | 曲目、剧情脚本、结局文本；谱面文件与构建产物 |
| ChartEditor | `editor.html`、`src/editor/`、`tools/build-charts.cjs` | 图形化谱面编辑、检查、构建 |
| Desktop | `desktop/`、`package.json`、`build/` | Electron 主进程、`app://` 协议、存档文件、日志、打包配置 |
| Steam | `desktop/steam.cjs`、`src/achievements.js`、`steam/` | Steam 接入、成就、SteamPipe 构建配置 |
| i18n | `src/i18n.js`、`src/lang/`、`tools/i18n/` | 多语言 |
| 联网榜 | `server/leaderboard/` | 参考服务端与成绩校验 |

## 开发用

- `index.html?autoplay=1`：自动演奏（测试流程用）。该周目不进排行榜，也不记个人最佳。
- `node tools/build-manifest.cjs`：扫描 `assets/` 更新素材清单。
- **谱面编辑器**（EDITOR-001）：`npm run editor`，或游戏「设置 → 谱面编辑器」，或浏览器打开 `editor.html`。
  谱面文件在 `content/charts/{曲目}.{难度}.chart.json`；桌面开发版保存时直接写入并重新构建，浏览器版保存后运行 `node tools/build-charts.cjs`。
  构建会检查谱师规范（音弧期间右手轨道无音符、重叠、长按内音符、音弧重叠等），有错误时拒绝更新游戏内的谱面。详见 `docs/CHART_EDITOR.md`。

## 研发文档

- `docs/GDD.md`：世界观、叙事、玩法与不可修改的结局规则。
- `docs/TECH.md`：代码结构、协议、协作接口与限制。
- `docs/BACKLOG.md`：阶段任务、验收标准与 Codex/DSH 开发指令。
- `docs/ART_ASSETS.md`：女主角「汐」的立绘、表情、姿势、动画、CG、背景规格与文件命名（日中双语）。
- `docs/ASSET_GUIDE.md` / `docs/ASSET_TODO.md`：素材接入方法与缺口清单。
- `docs/DESIGN_TOKENS.md`：设计令牌。
- `docs/UI_DESIGN.md`：局内 UI（剧情、选曲、演奏、暂停、结算）的设计语言。
- `CLAUDE.md`、`.claude/skills/`：给 Claude Code 的项目说明，以及已审查、固定版本的 UI / 动效 / 游戏完成度 skill（`ui-motion`、`game-detail-bar`、`frontend-design`）。
- `docs/RANKING.md`：计时、得分、本地榜规则与联网榜设计。
- `docs/screenshots/`：各版本的实机截图。
- `docs/devlog/`：每轮开发的变更说明（CORE-001、UI-001、UI-002、UI-003、V0.2、V0.3 …）。

## 测试

```bash
node --test tests/*.test.cjs
```

81 项：核心规则与结局（T01–T10、T12、存档迁移）、原 V0.1 测试、本地榜与读档、内容数据一致性、引擎冒烟、时间轴（BPM 变化 / Offset）、音弧跟随判定、手柄映射、谱面文件与谱师规范检查、构建产物一致性、桌面版存档、改键、成就、剧情分支、联网榜校验与服务端。

## 现状与注意

目标是可以正式发售的成品，但**现在还不是**。程序侧的周目 / 结局规则、存档、演奏引擎、各画面已经按成品标准实现并有自动测试；立绘、背景、CG、封面、字标已是正式素材（部分立绘组合由相近立绘代替；立绘有呼吸 / 摆动等动态效果，不是 Live2D，见 `docs/LIVE2D.md`）；乐曲、音效、正式谱面仍是临时素材，剧本只有约 20 句；联网排行榜有参考服务端但还没有部署。完整的差距清单见 `docs/devlog/V0.5.md` 与 `docs/ASSET_TODO.md`。
病例为架空虚构，不提供现实医学建议。
