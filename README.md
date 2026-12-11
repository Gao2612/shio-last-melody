# 《汐声》 Shio · Last Melody

现代都市剧情向音乐游戏，开发中，目标平台 Steam（PC，键盘 / 手柄）。

女主角汐只剩四个月寿命。主人公在海边小城遇见她，两个人一起写歌、录下城市里的声音，直到第 120 天的最后一场演出。剧情里的每一章都以一首歌收尾，需要玩家亲手演奏；玩家也可以选择「加速」跳过——但**任意一次加速，都会让这一周目的结局变成 Bad End**。要让汐活下来，必须从头到尾不加速，并完成最后的演奏。

当前版本 **0.8.4**（预览版），两条路线、两种结局都能完整走完。下载见 [Releases](https://github.com/Gao2612/shio-last-melody/releases)；运行、操作与开发说明在 [`docs/`](docs/)。

## 最近新增与待确认（2026-12-11 更新）

### 待先生确认

| # | 要决定的 | 在哪看 | 现状 |
|---|---|---|---|
| 1 | **PV 路线**：第 2 版先生已否（仍是图片拼接）。真正的人物动画走哪条路：图生视频工具（需要先生的账号 / API 密钥）、Live2D 分层，还是请动画师？ | 下方截图，视频 [`docs/pv/shio_pv15_v2.mp4`](docs/pv/shio_pv15_v2.mp4)，说明 [`docs/pv/README.md`](docs/pv/README.md) | 用的是立绘网格变形（不是 Live2D），做不了走路、转身、手臂动作。要那样的镜头，需要 Live2D 分层素材，或者用图生视频工具生成片段再剪进来 |
| 2 | **P27 弹层（第 2 轮）**：D1 潮线带 / D2 水波 / D3 谱纸，选哪个？（第 1 轮 A / B 已否） | 下方效果图，说明 [`PROPOSALS.md` P27](docs/ui-iterations/PROPOSALS.md) | 先看了尼尔、GRIS、原神的弹层再出的；效果图已出（1920 中文 / 1366 英文），选定后并进游戏 |

| P27 第 2 轮效果图（现状 · D1 潮线带 · D2 水波 · D3 谱纸） |
|---|
| ![P27 第 2 轮效果图](docs/ui-iterations/2026-12-11/p27r2_modal_directions.jpg) |

### 等交付（不需要决定，到了我就接）

- **小剧场正文**：14 话，由 Gemini 写（需求书 [`docs/THEATER_BRIEF_GEMINI.md`](docs/THEATER_BRIEF_GEMINI.md)）。交来后我转格式、做播放。
- **小剧场立绘**：yukata 的 pout / shy 两张、spring2 全套（[`docs/art-briefs/THEATER_SPRITES.md`](docs/art-briefs/THEATER_SPRITES.md)）。
- 可选：在有显卡的 Windows 机器上跑一次长时间内存测试 `node tools/perf/soak.cjs 30 30`（云端软件渲染下内存从 0.95 GB 涨到约 1.9 GB，JS 没有泄漏）。

### 12-01 以来新增

- **插曲结果卡重做**（P26）：封面贴边、评级徽章、封面虚化做底色。
- **卡册小剧场支线**：卡册按 14 话分组，随剧情进度解锁；40 张服装立绘已入库。正文和播放等交稿。
- **音乐换成 music-skill 版**（先生 12-11 确认）：BGM 7 首、插曲 6 首都是逐音手写、真实乐器采样渲染，已在游戏里。
- **15 秒 PV**：第 1 版（图片拼接，不合格）→ 第 2 版人物动画；逐帧录制工具 `tools/pv/`。
- **修复**
  - 1366×768 下结算后进剧情，画面整体上移、顶栏出屏。
  - 闪卡侧边图一直 404。
  - 演奏中 Alt-Tab / Steam 覆盖层不暂停，「继续」的倒数里切走也照样开始——现在都会回到暂停菜单。
- **检查与工具**
  - 新测试：素材来源登记、立绘同一画布、插曲段落小节、music-skill 版时长。
  - 长时间内存测试 `tools/perf/soak.cjs`。
  - 新导入 6 个 skill：动效审查、最坏数据测试、游戏 QA 等。

| PV 第 2 版（点图看视频） | 插曲结果卡 |
|---|---|
| [![PV 第 2 版](docs/pv/shio_pv15_v2_poster.jpg)](docs/pv/shio_pv15_v2.mp4) | ![插曲结果卡](docs/ui-iterations/2026-12-02/p26_done.jpg) |
| **卡册小剧场** | **结算后进剧情（左改前 / 右改后）** |
| ![卡册小剧场](docs/ui-iterations/2026-12-02/card_album_theater.jpg) | ![舞台滚动修复](docs/ui-iterations/2026-12-10/stage_scroll_before_after.jpg) |

![切走窗口自动暂停：左改前，倒数照走；右改后，回到暂停菜单](docs/ui-iterations/2026-12-11/blur_autopause_before_after.jpg)

## 画面

![标题画面](docs/screenshots/readme/1_title.jpg)

| 章节过场 | 剧情 · CG |
|---|---|
| ![章节过场](docs/screenshots/readme/2_chapter.jpg) | ![剧情](docs/screenshots/readme/3_story.jpg) |
| **选曲** | **演奏** |
| ![选曲](docs/screenshots/readme/4_select.jpg) | ![演奏](docs/screenshots/readme/5_play.jpg) |
| **结算** | **档案** |
| ![结算](docs/screenshots/readme/6_result.jpg) | ![档案](docs/screenshots/readme/7_archive.jpg) |
| **Happy End** | **Bad End** |
| ![Happy End](docs/screenshots/readme/8_ending.jpg) | ![Bad End](docs/screenshots/readme/9_ending_bad.jpg) |

<sub>测试包实机截图（章节过场为预览工具截图），1920×1080，2026-11-30。部分乐曲、全部谱面仍是临时素材。</sub>

## 剧情

- **结构**：序章、第一到第三章、终章（第 1 天到第 120 天），最后分成 Happy End 与 Bad End。每章开头有一张专门的章节过场插画，章末是一首主线歌的演奏；章节之间穿插 6 首插曲，可以演奏也可以跳过，不影响结局。
- **两条路线**：新周目开始时选择主人公的性别——男性是恋人线，女性是闺蜜线（挚友）。周目内不变，不影响结局。
- **人物**：汐（158 cm，银白长发、深蓝色头戴耳机，喜欢把城市的声音录进录音笔）；唱片店「潮间带」的店长陈砚舟；主治医生林知衡；汐的母亲许静禾。
- **规则**：周目、加速与结局的规则写在 `src/rules.js`（设计见 `docs/GDD.md`）。界面只读取这些状态，不自行判定结局。
- **剧本**：现在是中文审阅稿，存放在 `story-drafts/`，用 `npm run story` 转进游戏；每个 Release 附带完整剧本的 Word 版。繁体中文自动转换，英文和日文还没有翻译。

## 还缺什么

没有这些不能发售。逐项说明见 `docs/ASSET_TODO.md` 与每个 Release 附带的《发布说明与缺失清单》。

| 类别 | 缺的东西 | 现在用的 |
|---|---|---|
| 音乐 | 主线 5 首（汐演唱）。BGM 7 首、插曲 6 首都已换成手写曲的 music-skill 版（真实乐器采样，2026-12-11），[试听台](https://claude.ai/artifact/2A7k6hfvCt6QERnJ4mvFxv)。需求书 [`docs/music/MUSIC_BRIEF.md`](docs/music/MUSIC_BRIEF.md)，规格 [`docs/audio/AUDIO_SPEC.md`](docs/audio/AUDIO_SPEC.md) | 手写曲（music-skill 渲染） |
| 音效 | 更自然的海浪、雨声；汐录音里的 8 段环境声（11 个音效已用程序合成一版，`tools/audio/make_sfx.py`） | 合成音效；录音环境声只显示文字 |
| 谱面 | 主线 5 首 × 3 难度的正式谱面；插曲谱面 | 占位谱面 / 自动生成 |
| 剧本 | 定稿；英文、日文翻译（约 5.5 万字中文） | 中文审阅稿，英日界面下剧情显示中文 |
| 配音 | 只配汐：1,199 个文件（剧情、录音、结算），台本 [`docs/audio/voice_lines.csv`](docs/audio/voice_lines.csv)，规格见 [`docs/audio/AUDIO_SPEC.md`](docs/audio/AUDIO_SPEC.md) | 无 |
| 美术 | 游戏内美术已齐（立绘、背景、CG、设定稿、16 组眨眼帧）；已补标题四种差分、SVG 字标与 **Steam 商店 / 库图片及 6 张实际游戏截图**，待美术验收与后台上传（[`交付预览`](docs/art/steam/README.md)） | — |
| 发行 | Steamworks（正式 App ID、云存档、商店页；商店图见上一行；成就图标已有）、代码签名证书、联网排行榜部署与隐私政策 | 测试 App ID，未签名 |
| 测试 | 真实的 Windows / Mac / Steam Deck、安卓真机，两条路线、两个结局 | 自动测试与模拟截图 |
