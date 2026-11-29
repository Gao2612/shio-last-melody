# 《汐声》 Shio · Last Melody

现代都市剧情向音乐游戏，开发中。女主角汐只剩四个月寿命。玩家可以加速通关，但**任意一次加速都将使当前周目的最终结局变为 Bad End**。要让汐存活，必须从头至尾不加速，并完成最终演奏。

当前版本 **0.8.4**（预览版）：正式剧本的中文审阅稿已接入，两条路线、两种结局都能完整走完；乐曲、音效、谱面仍是临时素材，还没有配音。下载见 [Releases](https://github.com/Gao2612/shio-last-melody/releases)。

## 下载与运行

| 平台 | 文件 | 说明 |
|---|---|---|
| Windows | `ShioLastMelody-<版本>-win-x64.exe` / `.zip` | 安装包（推荐）/ 免安装版 |
| macOS | `ShioLastMelody-<版本>-mac-x64.dmg` / `-mac-arm64.dmg` | Intel / Apple 芯片 |
| Linux | `.AppImage` / `.tar.gz` | |
| 安卓（测试版） | `ShioLastMelody-<版本>-android-test.apk` | 侧载安装；没有 Steam 与联网排行榜，升级前要先卸载旧版（见 `docs/ANDROID.md`） |
| 剧本 | `ShioLastMelody-v<版本>-script.docx` | 完整剧本（Word）：全部场景、两条路线的差分、选项分支、两个结局与附录 |
| 说明 | `ShioLastMelody-v<版本>-notes.docx` | 发布说明与「还缺什么」清单 |

主要平台是 **Steam（PC）**：桌面游戏用 Electron 打包，键盘 / 手柄操作。电脑版的存档写在用户数据目录（`%APPDATA%\ShioLastMelody\save\`、`~/Library/Application Support/ShioLastMelody/save/`、`~/.config/ShioLastMelody/save/`），原子写入并保留备份。
目前**没有代码签名**：Windows 会出现 SmartScreen 提示，macOS 需要右键「打开」（证书与公证见 `docs/RELEASE.md`）。

从源码运行：

```bash
npm install          # 第一次
npm start            # 以开发版启动游戏（F11 / Alt+Enter 全屏，F12 开发者工具）
npm run editor       # 谱面编辑器（开发版专用）
npm run story        # 把 story-drafts/ 的剧本转成 src/script.js
npm run dist:win     # 打包（dist:mac / dist:linux 同理；产物在 release/）
npm run dist:steam   # Steam 用的未打包目录（上架流程见 docs/STEAM.md）
```

安卓测试版：`cd mobile && npm ci && npm run apk`（需要 JDK 21 与 Android SDK，见 `docs/ANDROID.md`）。
浏览器开发版仍然可用：用 Chrome / Edge 直接打开 `index.html`（存档在 localStorage，只供开发测试）。

**发布**：GitHub Actions（`.github/workflows/desktop.yml`）在 Windows / macOS / Linux 上分别构建安装包，并构建安卓 APK。打 `v*` 标签，或在 Actions →「Desktop build」→ Run workflow 里填写标签，构建完成后会创建 GitHub Release，附上全部安装包和 `docs/releases/` 里的发布说明。

## 操作

| 画面 | 操作 |
|---|---|
| 标题 | ↑ ↓ 选择，Enter 确认 |
| 剧情 | 点击 / Enter / 空格：继续（打字中则显示全文）　A：自动　按住 Ctrl：已读快进　L：记录　H 或右键：隐藏界面　Esc：菜单 |
| 选曲 | ← → 选曲，↑ ↓ 难度，Enter 演奏，Esc 返回 |
| 演奏 | `D F J K` 地面音符与长按　空格：天空音符　按住 `A` + `←` `→`：让音弧光标跟着缎带走（设置中可开「音弧辅助」）　Esc：暂停（继续时有倒数；暂停里可以调音量与判定偏移） |
| 手柄 | 界面：十字键 / 摇杆选择，A 确认，B 返回。演奏：← ↓ A B（或 LT LB RB RT）四条轨道，X / Y 天空，推摇杆跟随音弧，Start 暂停 |
| 触屏（安卓） | 点按推进对白、点按钮操作；演奏时点下方四条轨道和上方天空区域；安卓返回键 = Esc |

正常演奏达到 50% 加权命中即可通关，失败可以重试（失败的时间计入有效用时）。终章任何方式都必须演奏到结束。

## 画面

![标题画面](docs/screenshots/readme/1_title.jpg)

| 剧情（第三章 · 夏夜的烟花） | 选曲 |
|---|---|
| ![剧情](docs/screenshots/readme/2_story.jpg) | ![选曲](docs/screenshots/readme/3_select.jpg) |
| **演奏** | **结算** |
| ![演奏](docs/screenshots/readme/4_play.jpg) | ![结算](docs/screenshots/readme/5_result.jpg) |

<sub>测试包实机截图，1920×1080，2026-11-23。乐曲、谱面仍是临时素材。</sub>

标题（背景与汐随章节变化）→ 新周目选择主人公性别 → 剧情（中途有插曲演奏）→ 选曲（封面、试听、三个难度）→ 演奏（立体轨道：地面 / 长按 / 天空 / 音弧）→ 结算（评级、汐的一句话）→ … → 结局剧情 → 结局（像电影片尾一样滚动）。
旁支：自由演奏、章节（120 天时间轴）、排行榜（本地；联网榜接口已就绪）、档案（成就、CG、回放）、设置（含实时预览、延迟校准、低演出模式）。

## 剧情

- 正式剧本由 ChatGPT / Codex 撰写，当前是**中文审阅稿**：五章约 4,700 个事件，汐的台词 1,135 条，两条路线各约 4.5 万字。大纲与需求见 `docs/STORY_OUTLINE.md`，给作者的说明见 `docs/STORY_BRIEF_CHATGPT.md`。
- 新周目开始时选择主人公的性别：**男性 = 恋人线，女性 = 闺蜜线**（挚友），周目内不变，不影响结局。
- 配角（唱片店老板陈砚舟、主治医生林知衡、汐的母亲许静禾）暂以黑色人影出场；录音段落不显示立绘；剧情中途有 6 首插曲，可以演奏或跳过，不影响周目与结局。
- 流程：`story-drafts/*.md`（作者的稿子）→ `npm run story`（`tools/story/convert.cjs`，同时检查 ★ 台词、分支合流、路线标记、对白长度）→ `src/script.js`。脚本语法见 `docs/STORY_SCRIPT.md`。
- 发布时由同一批稿子导出完整剧本的 Word 版（`tools/story/export_docx.py`），附在每个 Release 里。
- 剧本的英文 / 日文还没有翻译（繁体自动转换）；配音只配汐，等剧本定稿后录制。

## 发行

暂定在 **Steam** 发行。成就、云存档、Rich Presence、Overlay、Steam Deck 已接入；Steamworks 后台的设置步骤见 `docs/STEAM.md`，签名与发布清单见 `docs/RELEASE.md`。
语言：简体中文、繁體中文、日本語、English（`docs/I18N.md`，英日界面为初稿，需要母语校对）。
安全：游戏页面有内容安全策略，发行版关闭开发者工具与 Electron 的 Node 入口；能防什么、不能防什么见 `docs/SECURITY.md`。

## 素材

**已接入汐的 14 张正式立绘、8 张背景、7 张 CG、5 张曲目封面、字标与图标。** 缺少的立绘组合由相近的正式立绘代替（不混入程序绘制的 Rig）；正式剧本新增的 8 个场景暂用相近的背景；配角暂用黑色人影。乐曲、BGM、音效、插曲仍是程序合成的临时素材。
接入方法见 `docs/ASSET_GUIDE.md`，缺口清单见 `docs/ASSET_TODO.md`，画师规格见 `docs/ART_ASSETS.md`，配角立绘需求见 `docs/CAST_SPRITES.md`。

美术与剧本的两处不一致已修好：[Issue #2](https://github.com/Gao2612/shio-last-melody/issues/2)（闺蜜线的 Happy End CG）、[Issue #3](https://github.com/Gao2612/shio-last-melody/issues/3)（Bad End 改为汐的房间）。

## 还缺什么

没有这些不能发售。逐项说明见 `docs/ASSET_TODO.md` 与每个 Release 附带的《发布说明与缺失清单》。

| 类别 | 缺的东西 | 现在用的 |
|---|---|---|
| 音乐 | 主线 5 首（汐演唱）；BGM 7 首、插曲 6 首都有可用版本，其中 BGM daily、rain、dusk 已换成手写版，其余在逐首手写重编（`docs/music/claude/QUEUE.md`）；需求书见 [`docs/music/MUSIC_BRIEF.md`](docs/music/MUSIC_BRIEF.md)，技术规格见 [`docs/audio/AUDIO_SPEC.md`](docs/audio/AUDIO_SPEC.md)；序章、插曲三有试听稿（`docs/music/demos/`） | 程序合成的临时音乐 |
| 音效 | 更自然的海浪、雨声；汐录音里的 8 段环境声（11 个音效已用程序合成一版，`tools/audio/make_sfx.py`） | 合成音效；录音环境声只显示文字 |
| 谱面 | 主线 5 首 × 3 难度的正式谱面；插曲谱面 | 占位谱面 / 自动生成 |
| 剧本 | 定稿；英文、日文翻译（约 5.5 万字中文） | 中文审阅稿，英日界面下剧情显示中文 |
| 配音 | 只配汐：1,161 句剧情 + 30 句结算（两条线合计），台本 [`docs/audio/voice_lines.csv`](docs/audio/voice_lines.csv)，规格见 [`docs/audio/AUDIO_SPEC.md`](docs/audio/AUDIO_SPEC.md) | 无 |
| 美术 | 游戏内美术已齐（立绘、背景、CG、设定稿、16 组眨眼帧）；已补标题四种差分、SVG 字标与 **Steam 商店 / 库图片及 6 张实际游戏截图**，待美术验收与后台上传（[`交付预览`](docs/art/steam/README.md)） | — |
| 发行 | Steamworks（正式 App ID、云存档、商店页；商店图见上一行；成就图标已有）、代码签名证书、联网排行榜部署与隐私政策 | 测试 App ID，未签名 |
| 测试 | 真实的 Windows / Mac / Steam Deck、安卓真机，两条路线、两个结局 | 自动测试与模拟截图 |

## 结构

| 模块 | 文件 | 职责 |
|---|---|---|
| GameCore | `src/rules.js` | 周目、进度、加速、结局、谱面校验 |
| SaveSystem / RankingSystem | `src/save.js` | 本地存档、个人最佳、本地榜 |
| StoryEngine | `src/story.js` | 剧情事件（文本 / 演技 / 镜头 / 音响 / 选项 / 分支 / 语音 / 路线 / 人影 / 录音 / 插曲），语法见 `docs/STORY_SCRIPT.md` |
| RhythmEngine | `src/engine.js`、`src/timing.js` | 音频时钟、拍⇄秒（BPM 变化 / Offset）、输入、判定、立体轨道绘制 |
| Input | `src/input.js` | 手柄（Gamepad API） |
| AudioSystem | `src/audio.js` | 五级音量总线；正式音频文件（乐曲 / BGM / 音效 / 语音），缺文件时回退合成 |
| AssetManager | `src/assets.js`、`src/character.js`、`src/motion.js`、`assets/manifest.js` | 场景、封面、立绘、人影、占位替身、立绘动态效果 |
| UISystem | `src/app.js`、`src/styles.css`、`src/tokens.css` | 全部画面 |
| 内容 | `src/script.js`、`src/data.js`、`story-drafts/`、`tools/story/`、`content/charts/`、`assets/charts.js` | 剧本（由稿子生成）、曲目与插曲、结局文本；谱面文件与构建产物 |
| ChartEditor | `editor.html`、`src/editor/`、`tools/build-charts.cjs` | 图形化谱面编辑、检查、构建 |
| Desktop | `desktop/`、`package.json`、`build/` | Electron 主进程、`app://` 协议、存档文件、日志、打包配置、安全加固 |
| Android | `mobile/` | 安卓测试版（Capacitor 套壳，见 `docs/ANDROID.md`） |
| Steam | `desktop/steam.cjs`、`src/achievements.js`、`steam/` | Steam 接入、成就、SteamPipe 构建配置 |
| i18n | `src/i18n.js`、`src/lang/`、`tools/i18n/` | 多语言 |
| 联网榜 | `server/leaderboard/` | 参考服务端与成绩校验 |

## 开发用

- `index.html?autoplay=1`：自动演奏（测试流程用）。该周目不进排行榜，也不记个人最佳。
- `node tools/build-manifest.cjs`：扫描 `assets/` 更新素材清单。
- `python3 tools/i18n/build.py`：新增界面文字后重建翻译文件（繁体需要 `pip install opencc-python-reimplemented`）。
- **谱面编辑器**（EDITOR-001）：`npm run editor`，或游戏「设置 → 谱面编辑器」，或浏览器打开 `editor.html`。
  谱面文件在 `content/charts/{曲目}.{难度}.chart.json`；桌面开发版保存时直接写入并重新构建，浏览器版保存后运行 `node tools/build-charts.cjs`。
  构建会检查谱师规范（音弧期间右手轨道无音符、重叠、长按内音符、音弧重叠等），有错误时拒绝更新游戏内的谱面。详见 `docs/CHART_EDITOR.md`。
- **截图**：快速预览 `node tools/ui-preview/shots.cjs`；完整流程先打测试包 `npx electron-builder --linux dir -c.extraMetadata.shioTestBuild=true`，再运行 `tools/real-screenshots.cjs`（用法见 `CLAUDE.md`）。

## 研发文档

- `docs/GDD.md`：世界观、叙事、玩法与不可修改的结局规则。
- `docs/TECH.md`：代码结构、协议、协作接口与限制。
- `docs/BACKLOG.md`：阶段任务、验收标准与 Codex/DSH 开发指令。
- `docs/STORY_OUTLINE.md` / `docs/STORY_BRIEF_CHATGPT.md` / `docs/STORY_SCRIPT.md`：剧情大纲与需求、给剧本作者的说明、脚本语法与转换流程。
- `docs/ART_ASSETS.md`：女主角「汐」的立绘、表情、姿势、动画、CG、背景规格与文件命名（日中双语）。
- `docs/ASSET_GUIDE.md` / `docs/ASSET_TODO.md`：素材接入方法与缺口清单。
- `docs/UI_DESIGN.md` / `docs/DESIGN_TOKENS.md`：局内 UI 的设计语言与设计令牌。
- `docs/UI_ITERATION.md`、`docs/ui-iterations/`：定时界面自检的流程、日志（`LOG.md`）与待确认方案（`PROPOSALS.md`）。
- `docs/RANKING.md`：计时、得分、本地榜规则与联网榜设计。
- `docs/STEAM.md` / `docs/RELEASE.md` / `docs/SECURITY.md` / `docs/ANDROID.md`：Steam 上架、发布流程、安全、安卓测试版。
- `docs/I18N.md` / `docs/LIVE2D.md` / `docs/CHART_EDITOR.md`：多语言、立绘动态效果（不是 Live2D）、谱面编辑器。
- `docs/releases/`：每个版本的发布说明（Release 页面与 Word 附件）。
- `docs/screenshots/`：各版本的实机截图；`readme/` 是 README 用的五张（每次大改界面后更新）。
- `docs/devlog/`：每轮开发的变更说明。
- `CLAUDE.md`、`.claude/skills/`：给 Claude Code 的项目说明，以及已审查、固定版本的 UI / 动效 / 游戏完成度 skill（`ui-motion`、`game-detail-bar`、`frontend-design`）。

## 测试

```bash
node --test tests/*.test.cjs
```

105 项：核心规则与结局（T01–T10、T12、存档迁移）、原 V0.1 测试、本地榜与读档（含已读记录迁移）、内容数据一致性（含剧本：路线、人影、插曲、日期、对白长度）、引擎冒烟、时间轴（BPM 变化 / Offset）、音弧跟随判定、手柄映射、谱面文件与谱师规范检查、构建产物一致性、桌面版存档、改键、成就、剧情分支与新事件、已读记录的稳定编号、联网榜校验与服务端、桌面版安全设置、安卓测试版配置、Release 附件（完整剧本）。

## 现状与注意

目标是可以正式发售的成品，但**现在还不是**。程序侧的周目 / 结局规则、存档、演奏引擎、各画面已经按成品标准实现并有自动测试；立绘、背景、CG、封面、字标已是正式素材（部分由相近素材代替；立绘有呼吸 / 摆动等动态效果，不是 Live2D，见 `docs/LIVE2D.md`）；剧本是中文审阅稿，还没有翻译和配音；乐曲、插曲、音效、正式谱面仍是临时素材；联网排行榜有参考服务端但还没有部署；安卓只是测试版。完整的差距清单见 `docs/releases/ShioLastMelody-v0.8.4-notes.docx` 与 `docs/ASSET_TODO.md`。
本作所有人物、城市与疾病均为虚构，不提供现实医学建议。
