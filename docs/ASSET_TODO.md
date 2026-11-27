# ASSET_TODO —— 距离正式发售还缺的素材

状态：美术（立绘 P0、背景、CG、封面、字标、图标）已接入；音效有程序合成的一版；乐曲、谱面、剧本仍缺。乐曲与 BGM 的需求书：[`music/MUSIC_BRIEF.md`](music/MUSIC_BRIEF.md)。

| # | 素材 | 数量 | 规格 / 命名 | 替换位置 | 状态 |
|---|---|---|---|---|---|
| A1 | 汐 设定稿（三视图、表情集、配色、5 套服装） | 1 套 | `docs/ART_ASSETS.md` §2 | —（基准） | ☐ |
| A2 | 汐 立绘 P0 | 14 张 | 1500×2700 透明 PNG，`shio_{outfit}_{pose}_{expr}.png` | `assets/characters/shio/` | ☑ |
| A3 | 汐 立绘 追加（按剧本增长） | 待定 | 同上，或分层 base + face | 同上 | ☐ |
| A4 | 眨眼 / 口型差分 或 Live2D | 待定 | 分层 PSD + Cubism 绑定（`docs/LIVE2D.md`） | 现在用整张立绘做网格变形（呼吸、摆动、视线，`src/motion.js`）；眨眼帧已支持（`*_blink-half.png` / `*_blink-closed.png`，等素材入库）；口型需要分层素材 | ◐ |
| B1 | 背景 | 8 张（+ 标题 3 个时段可选） | 2560×1440 WebP，`bg_{scene}.webp` | `assets/bg/` | ☑ 基础 8 张，标题时段差分可选 |
| C1 | 事件 CG P0 | 6 张 | 2560×1440，`cg_{id}.webp` | `assets/cg/` | ☑ 6 张已入库并接入（主线 4 张在剧本中，结局 2 张在结局画面） |
| D1 | 曲目封面 | 5 张 | 1200×1200，`jacket_{stageId}.webp` | `assets/jackets/` | ☑ |
| E1 | 乐曲 | 5 首 | ogg（44.1 / 48 kHz），附 BPM 与首拍位置 | `assets/music/{stageId}.ogg`，然后 `npm run manifest`；在谱面编辑器里对 Offset（已接入，V0.5） | ☐ |
| E2 | BGM（标题、剧情） | 7 首：`morning` `daily` `rain` `dusk` `night` `spring` `silence` | 可循环 ogg，`bgm_{id}.ogg` | `assets/bgm/{id}.ogg`（循环播放；已接入，V0.5） | ☐ |
| E3 | 音效（界面、打击、环境） | 11 个：ui_ok ui_back ui_page ui_warn ui_rank ui_move hit_tap hit_sky hit_hold amb_sea amb_rain | ogg，打击音 < 80 ms | `assets/sfx/{name}.ogg`（已接入，V0.5） | ◐ 2026-11-27 用程序合成了一版（`tools/audio/make_sfx.py`），可以先用；海浪、雨声正式版建议换录音 |
| E4 | 配音（可选） | 按台词 | ogg，`{章}_{序号}`，如 p01_003 | `assets/voice/{id}.ogg`，脚本中台词加 `voice` 字段（已接入，V0.5） | ☐ |
| I1 | 英文 / 日文母语校对、繁体校对 | 约 360 条 + 剧本 | — | `tools/i18n/strings.py`（docs/I18N.md） | ☐ |
| I2 | Steam 成就图标 | 11 × 2 | 64×64 JPG（解锁 / 未解锁） | Steamworks 后台（docs/STEAM.md） | ☐ |
| F1 | 正式谱面 | 5 首 × 3 难度 | `content/charts/*.chart.json`（目前 15 份都是占位谱面） | 谱面编辑器 `npm run editor`（docs/CHART_EDITOR.md） | ☐ |
| G1 | Logo「汐声」 | 1 | SVG + 透明 PNG | 标题画面 | ☑ PNG 已接入标题画面；SVG 版（印刷 / 商店用）可选 |
| G3 | 应用图标 | 1 | 1024×1024 透明 PNG（打包时自动生成 ico / icns） | `build/icon.png` | ☑ 汐头像图标已入库 |
| G2 | 字体授权 | — | 已嵌入 Noto Serif SC / Sans SC（OFL，可商用）。日文 / 繁体如需统一外观再加 JP / TC 字体 | `tools/build-fonts.cjs` | ☑ |
| H1 | 剧本扩写 | 约 3 小时文本（说明书目标） | 事件脚本 | `src/data.js` | ☐ |

每个到位的素材都要在 `assets/LICENSES.md` 登记作者、授权范围、日期。

## 正式剧本（V0.8.4）带来的新需求

剧本已转进游戏（`story-drafts/` → `src/script.js`）。下面这些在到位前用占位，游戏可以正常游玩：

| # | 素材 | 数量 | 规格 / 命名 | 现在的占位 |
|---|---|---|---|---|
| B2 | 新背景 | 8 张 | `bg_{id}.webp`（2560×1440）：`train-dusk` 电车车厢、`station-piano` 车站旧钢琴、`street-day` 商店街、`seaside-day` 海边白天、`shio-room` 汐的房间、`hospital-room` 病房 / 诊室、`hospital-roof` 医院天台、`backstage` Live House 后台。构图说明写在各场景第一次出现处 | ☑ 2026-11-27 入库 |
| C2 | CG `night_sea_memory` | 1 张 | 路灯下的海边长椅，录音笔在两人之间（3-3 好感支线；不显示主人公性别特征） | ☑ 2026-11-27 入库 |
| A5 | 汐的病号服立绘（`hospital`） | 按剧本 | 第二章病房、终章 | 用日常服代替（`OUTFIT_STANDIN`） |
| A6 | 配角立绘：陈砚舟、林知衡、许静禾 | P0 共 18 张（清单见 `docs/CAST_SPRITES.md`） | 与汐同一画布、同一地面线 | 程序绘制的人影 |
| E5 | 插曲 6 首 + 谱面 | 6 首（60–90 秒）× 2–3 难度 | `assets/music/interlude-{1..6}.ogg`，谱面待加 | 合成音 + 生成谱面（比正式版短） |
| E4 | 汐的配音 | 约 1,168 条（两条线合计） | `assets/voice/{id}.ogg`；剧本定稿后录制 | 无配音 |
| I3 | 剧本英文 / 日文翻译 | 约 5.5 万字中文 | 加进翻译流程（繁体已自动转换） | 显示中文原文 |
| E6 | 录音里的环境声（汐录下的城市声音） | 8 段（每段 3–8 秒）：便利店门铃与投币、唱片店演出尾音与掌声、汐的笑声、烟花与人群、站台海浪、老唱片底噪加一声琴音、蝉鸣与冰棍包装袋、雨打病房窗 | ogg，放进 `assets/voice/`（命名到时再定，播放由我来接） | 只显示括号里的文字说明，没有声音 |

**闺蜜线的 Happy End CG（已解决，Issue #2）**：`cg_ending_happy_f.webp`（女性主人公）已于 2026-11-23 入库，闺蜜线结局页自动使用它，恋人线仍用 `cg_ending_happy`；档案里两张都有格子。

**Bad End 的地点（已解决，Issue #3）**：`cg_ending_bad` 与 `bg_empty-room` 都已改为汐的房间（2026-11-23），顶栏地点改为「汐的房间 · 黄昏」。`bg_empty-room` 目前是对话里收到的 1672×941 图放大到 2560×1440，略软。2026-11-27 已与 `shio-room`、`cg_ending_bad` 一起按同一机位重画入库（要求见 [`art-briefs/SHIO_ROOM.md`](art-briefs/SHIO_ROOM.md)）。

## 立绘覆盖率（2026-11-25 统计）

剧本里汐换表情 / 姿势 1,143 次，其中 **985 次（86%）** 没有对应的立绘，显示的是相近的替代图。用到的组合有 105 种，现有 14 张只覆盖其中 9 种。

| 服装 | 用到的姿势 | 用到的表情 | 现有 |
|---|---|---|---|
| `casual` 日常 | stand 180 次、hold 179、lean 121、headphones 46 | 12 种 | 8 张 |
| `hospital` 病号服 | hold 103、stand 82、headphones 59 | 13 种 | **0 张** |
| `summer` 夏装 | lean 105、hold 98、stand 41 | 11 种 | 2 张 |
| `stage` 演出服 | stand 129 | 11 种 | 3 张 |
| `spring` 春装 | 只在结局 / 结算 | — | 1 张 |

`thinking`（思考，约 250 次）和 `surprised`（惊讶，约 46 次）两种表情一张都没有。

**建议改用分层立绘**（引擎已支持：`shio_{outfit}_{pose}_base.png` + `shio_{pose}_face_{expr}.png`，同一姿势的表情可以跨服装共用）：**身体 11 张 + 表情 46 张**，就能覆盖剧本的全部组合；整张画则要约 130 张。

## 立绘缺口（目前由相近的正式立绘代替）

游戏不会混入 SVG Rig：缺少的组合会自动换成最接近的正式立绘（`src/assets.js` 的 `resolveSprite`）。补上下表的文件（1500×2700 透明 PNG，放进 `assets/characters/shio/` 后运行 `npm run manifest`）就会改用准确的表情 / 姿势。

| 缺少的文件 | 用在 | 现在显示的 |
|---|---|---|
| `shio_casual_hold_smile.png` | 第一章 剧情、标题（第一章） | casual_stand_smile |
| `shio_casual_stand_laugh.png` | 序章–第二章 结算（S 评价） | casual_stand_smile |
| `shio_casual_stand_pout.png` | 序章–第二章 结算（失败） | casual_lean_pout |
| `shio_casual_stand_sadsmile.png` | 标题（第二章）、序章–第二章 结算（C 评价 / 加速跳过） | casual_headphones_sadsmile |
| `shio_stage_stand_laugh.png` | 终章 结算（S 评价） | stage_stand_smile |
| `shio_stage_stand_pout.png` | 终章 结算（失败） | stage_stand_smile |
| `shio_stage_stand_sadsmile.png` | 终章 结算（C 评价 / 加速跳过） | stage_stand_smile |
| `shio_summer_lean_smile.png` | 标题（第三章） | summer_lean_laugh |
| `shio_summer_stand_laugh.png` | 第三章 结算（S 评价） | summer_lean_laugh |
| `shio_summer_stand_pout.png` | 第三章 结算（失败） | summer_stand_sadsmile |
| `shio_summer_stand_smile.png` | 第三章 结算（A / B 评价） | summer_lean_laugh |
