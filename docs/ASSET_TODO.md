# ASSET_TODO —— 距离正式发售还缺的素材

状态（2026-11-29 核对）：游戏内美术已经齐了——汐与配角立绘、背景、CG、封面、字标、图标、设定稿、眨眼帧（16 组）都已入库；Steam 商店与库宣传图（S1）、SVG 字标、四张标题差分已于本批补齐，待项目方美术验收。音效、BGM、插曲都有可用的一版；主线 5 首（汐演唱）、正式谱面、配音、剧本翻译仍缺。乐曲与 BGM 的需求书：[`music/MUSIC_BRIEF.md`](music/MUSIC_BRIEF.md)。

> 这份清单只核对了文件是否齐全、规格是否一致，没有逐张评判画面质量。

| # | 素材 | 数量 | 规格 / 命名 | 替换位置 | 状态 |
|---|---|---|---|---|---|
| A1 | 汐 设定稿（三视图、表情集、配色、5 套服装） | 1 套 | `docs/ART_ASSETS.md` §2 | —（基准） | ☑ 2026-11-28 正式设定稿入库（`docs/art/shio_model_sheet.png`，3840×2160；另有侧面、背面单图），色号见 `docs/art/README.md`；旧草案留作对照 |
| A2 | 汐 立绘 P0 | 14 张 | 1500×2700 透明 PNG，`shio_{outfit}_{pose}_{expr}.png` | `assets/characters/shio/` | ☑ |
| A3 | 汐 立绘 追加（按剧本增长） | 待定 | 同上，或分层 base + face | 同上 | ☑ 汐共 112 张（病号服 28 张），剧本用到的 105 种组合全部覆盖 |
| A4 | 眨眼 / 口型差分 或 Live2D | 待定 | 分层 PSD + Cubism 绑定（`docs/LIVE2D.md`） | 现在用整张立绘做网格变形（呼吸、摆动、视线，`src/motion.js`）；眨眼帧（`*_blink-half.png` / `*_blink-closed.png`） | ◐ 眨眼帧 16 组（32 帧）已入库，覆盖出场最多的立绘，游戏会眨眼；其余立绘可选补；口型需要分层素材，暂不做 |
| B1 | 背景 | 8 张（+ 标题 3 个时段可选） | 2560×1440 WebP，`bg_{scene}.webp` | `assets/bg/` | ☑ 基础 8 张；清晨、黄昏、夜晚与雨天标题差分已补齐并接入，见 `art/SUPPLEMENT_2026-11-29.md` |
| B3 | **章节卡：专门的背景 + 标题美术字**（2026-11-29 先生要求重画） | 7 张卡（5 章 + 两个结局），每张 1 背景 + 1 标题字 | 背景 2560×1440 `assets/chapter/card_{id}.webp`；标题字透明 PNG `assets/chapter/title_{id}.png`（要求见 `docs/art-briefs/CHAPTER_CARDS.md`） | 已接入，到一张用一张 | ☑ 7 张专用静物背景 + 7 张透明连笔行草标题已交，见 `art/chapter-cards/README.md`；已按约定文件名接入 |
| B4 | **演奏远景**（2026-11-30 先生要求） | 5 张（每章 1 张，插曲沿用本章） | 2560×1440 WebP，地平线在 30% 高度，下面 70% 只画延伸的水面 / 地面（要求见 `docs/art-briefs/PLAY_BACKGROUNDS.md`） | `assets/stage/play_{stageId}.webp` | ☑ 2026-11-30 五张已交（`docs/art/play-background-previews/`，1672×941）并接入 `assets/stage/`；之后若交 2560×1440 版直接替换同名文件 |
| C1 | 事件 CG P0 | 6 张 | 2560×1440，`cg_{id}.webp` | `assets/cg/` | ☑ 6 张已入库并接入（主线 4 张在剧本中，结局 2 张在结局画面） |
| D1 | 曲目封面 | 5 张 | 1200×1200，`jacket_{stageId}.webp` | `assets/jackets/` | ☑ |
| E1 | 乐曲 | 5 首 | ogg（44.1 / 48 kHz），附 BPM 与首拍位置 | `assets/music/{stageId}.ogg`，然后 `npm run manifest`；在谱面编辑器里对 Offset（已接入，V0.5） | ☐ |
| E2 | BGM（标题、剧情） | 7 首：`morning` `daily` `rain` `dusk` `night` `spring` `silence` | 可循环 ogg，`bgm_{id}.ogg` | `assets/bgm/{id}.ogg`（循环播放；已接入，V0.5） | ◐ 7 首都有可用版本。daily、rain、dusk 已换成 Claude 手写版（2026-11-29 先生确认）；morning、night、spring、silence 还是第一版器乐（AI agent 采样编曲），手写版每晚在做（`docs/music/claude/QUEUE.md`） |
| E3 | 音效（界面、打击、环境） | 11 个：ui_ok ui_back ui_page ui_warn ui_rank ui_move hit_tap hit_sky hit_hold amb_sea amb_rain | ogg，打击音 < 80 ms | `assets/sfx/{name}.ogg`（已接入，V0.5） | ◐ 11 个都有程序合成的一版（`tools/audio/make_sfx.py`），可以用；海浪、雨声正式版建议换成更自然的版本（音频 agent 第 1 步） |
| E4 | 汐的配音 | 1,199 个文件（台本 `docs/audio/voice_lines.csv`） | ogg，文件名按台本（台词编号自动对应，不用改剧本） | `assets/voice/{文件名}.ogg`（已接入） | ☐ 等音频 agent 先交试音、先生确认声音 |
| I1 | 英文 / 日文母语校对、繁体校对 | 约 360 条 + 剧本 | — | `tools/i18n/strings.py`（docs/I18N.md） | ☐ |
| I2 | Steam 成就图标 | 11 × 2 | 64×64 JPG（解锁 / 未解锁） | Steamworks 后台（docs/STEAM.md） | ☑ 2026-11-27 入库（`steam/achievements/`，64×64，解锁 / 未解锁各 11），上传 Steamworks 后台即可 |
| S1 | **Steam 商店与库图片** | 一套主视觉 + 各尺寸版本 | 先画 1 张统一风格的主视觉（汐 + 海边车站 + 字标，留出放字标的位置），再按 Steamworks 后台要求的尺寸裁切 / 重排：商店的页眉、小、主、竖版胶囊图，库的胶囊图、主图（hero，不带字）、字标（透明 PNG），以及至少 5 张游戏截图（可用 `tools/real-screenshots.cjs` 实机截图）。尺寸以上传时 Steamworks 后台的说明为准 | Steamworks 后台；源文件放 `docs/art/steam/` | ◐ 文件已交：统一主视觉、4 张商店胶囊、4 张库图片和 6 张实际游戏截图，见 `art/steam/README.md`；待项目方美术验收与后台上传 |
| F1 | 正式谱面 | 5 首 × 3 难度 | `content/charts/*.chart.json`（目前 15 份都是占位谱面） | 谱面编辑器 `npm run editor`（docs/CHART_EDITOR.md） | ☐ |
| G1 | Logo「汐声」 | 1 | SVG + 透明 PNG | 标题画面 | ☑ 原 PNG 保留；新增横版 / 竖版纯路径 SVG 与透明 PNG，Steam 图片已使用，见 `assets/logo/` |
| G3 | 应用图标 | 1 | 1024×1024 透明 PNG（打包时自动生成 ico / icns） | `build/icon.png` | ☑ 汐头像图标已入库 |
| G2 | 字体授权 | — | 已嵌入 Noto Serif SC / Sans SC（OFL，可商用）。日文 / 繁体如需统一外观再加 JP / TC 字体 | `tools/build-fonts.cjs` | ☑ |
| H1 | 剧本 | 约 5.5 万字（两条线） | `story-drafts/` → `npm run story` → `src/script.js` | 已接入 | ◐ 审阅稿已全部接入游戏；定稿与改写（`docs/STORY_REWRITE_DIALOGUE.md`）待编剧 |

每个到位的素材都要在 `assets/LICENSES.md` 登记作者、授权范围、日期。

## 正式剧本（V0.8.4）带来的新需求

剧本已转进游戏（`story-drafts/` → `src/script.js`）。下面这些在到位前用占位，游戏可以正常游玩：

| # | 素材 | 数量 | 规格 / 命名 | 现在的占位 |
|---|---|---|---|---|
| B2 | 新背景 | 8 张 | `bg_{id}.webp`（2560×1440）：`train-dusk` 电车车厢、`station-piano` 车站旧钢琴、`street-day` 商店街、`seaside-day` 海边白天、`shio-room` 汐的房间、`hospital-room` 病房 / 诊室、`hospital-roof` 医院天台、`backstage` Live House 后台。构图说明写在各场景第一次出现处 | ☑ 2026-11-27 入库 |
| C2 | CG `night_sea_memory` | 1 张 | 路灯下的海边长椅，录音笔在两人之间（3-3 好感支线；不显示主人公性别特征） | ☑ 2026-11-27 入库 |
| A5 | 汐的病号服立绘（`hospital`） | 按剧本 | 第二章病房、终章 | ☑ 2026-11-27 入库 96 张（病号服 28 张）；剧本用到的组合覆盖 103 / 105 |
| A6 | 配角立绘：陈砚舟、林知衡、许静禾 | P0 共 18 张（清单见 `docs/CAST_SPRITES.md`） | 与汐同一画布、同一地面线 | ☑ 2026-11-27 P0 18 张 + P1 16 张（陈砚舟外出服、后台服，林知衡拿病历夹，许静禾夏装、秋装）全部入库并在剧本里接好 |
| E5 | 插曲 6 首 + 谱面 | 6 首（60–90 秒）× 2–3 难度 | `assets/music/interlude-{1..6}.ogg`，谱面待加 | ◐ 6 首乐曲入库（第一版器乐，环境声已合成补上），手写版排在 BGM 之后；谱面暂时按曲子长度自动生成，换成定稿音乐后再写正式谱面 |
| I3 | 剧本英文 / 日文翻译 | 约 5.5 万字中文 | 加进翻译流程（繁体已自动转换） | 显示中文原文 |
| E6 | 录音里的环境声（汐录下的城市声音） | 8 段（每段 3–8 秒）：便利店门铃与投币、唱片店演出尾音与掌声、汐的笑声、烟花与人群、站台海浪、老唱片底噪加一声琴音、蝉鸣与冰棍包装袋、雨打病房窗 | ogg，放进 `assets/voice/`，文件名见台本里类型为「录音里的环境声」的行（播放已接入） | 只显示括号里的文字说明，没有声音；音频 agent 第 2 步 |

**闺蜜线的 Happy End CG（已解决，Issue #2）**：`cg_ending_happy_f.webp`（女性主人公）已于 2026-11-23 入库，闺蜜线结局页自动使用它，恋人线仍用 `cg_ending_happy`；档案里两张都有格子。

**Bad End 的地点（已解决，Issue #3）**：`cg_ending_bad` 与 `bg_empty-room` 都已改为汐的房间（2026-11-23），顶栏地点改为「汐的房间 · 黄昏」。`bg_empty-room` 目前是对话里收到的 1672×941 图放大到 2560×1440，略软。2026-11-27 已与 `shio-room`、`cg_ending_bad` 一起按同一机位重画入库（要求见 [`art-briefs/SHIO_ROOM.md`](art-briefs/SHIO_ROOM.md)）。

## 立绘覆盖率（2026-11-27 统计）

2026-11-27 入库 96 张（`476e361`），汐现在一共 110 张，规格全部一致（1500×2700、脚底同一条线、头部位置相同、都戴耳机）。剧本里汐换表情 / 姿势 1,143 次，用到 105 种组合，**覆盖 103 种（1,137 次，99.5%）**；结算、标题画面要用的组合也都有了。

2026-11-27 又补了 `stage_stand_tired`、`stage_stand_surprised`，并把 5 张病号服改成长袖（`a2978a5`）：**剧本用到的 105 种组合全部覆盖**，病号服袖长一致。

2026-11-28 又补了正式设定稿与第 13 组眨眼帧，配角 P1 的 16 张也已入库：游戏内用到的立绘已经齐了。2026-11-29 起立绘在游戏和安装包里用 WebP（`tools/sprites/to_webp.py`，PNG 原图留在仓库）。


2026-11-29 本批再补 3 组眨眼（春装微笑、夏装微笑、病号服平静站姿），现在共 16 组；标题四种差分、SVG 字标、Steam 宣传图片与截图见 [制作记录](art/SUPPLEMENT_2026-11-29.md)。其余立绘的眨眼仍是可选补充。
