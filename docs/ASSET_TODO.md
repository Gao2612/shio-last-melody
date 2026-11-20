# ASSET_TODO —— 距离正式发售还缺的素材

状态：P0 立绘和 8 张基础背景已接入，其余素材按下表跟踪。

| # | 素材 | 数量 | 规格 / 命名 | 替换位置 | 状态 |
|---|---|---|---|---|---|
| A1 | 汐 设定稿（三视图、表情集、配色、5 套服装） | 1 套 | `docs/ART_ASSETS.md` §2 | —（基准） | ☐ |
| A2 | 汐 立绘 P0 | 14 张 | 1500×2700 透明 PNG，`shio_{outfit}_{pose}_{expr}.png` | `assets/characters/shio/` | ☑ |
| A3 | 汐 立绘 追加（按剧本增长） | 待定 | 同上，或分层 base + face | 同上 | ☐ |
| A4 | 眨眼 / 口型差分 或 Live2D | 待定 | `docs/ART_ASSETS.md` §4 | 需程序接入 | ☐ |
| B1 | 背景 | 8 张（+ 标题 3 个时段可选） | 2560×1440 WebP，`bg_{scene}.webp` | `assets/bg/` | ☑ 基础 8 张，标题时段差分可选 |
| C1 | 事件 CG P0 | 6 张 | 2560×1440，`cg_{id}.webp` | `assets/cg/` | 6 张已入库，主线 4 张待接剧情事件 |
| D1 | 曲目封面 | 5 张 | 1200×1200，`jacket_{stageId}.webp` | `assets/jackets/` | ☑ |
| E1 | 乐曲 | 5 首 | ogg（44.1 / 48 kHz），附 BPM 与首拍位置 | `assets/music/{stageId}.ogg`，然后 `npm run manifest`；在谱面编辑器里对 Offset（已接入，V0.5） | ☐ |
| E2 | BGM（标题、剧情） | 7 首：`morning` `daily` `rain` `dusk` `night` `spring` `silence` | 可循环 ogg，`bgm_{id}.ogg` | `assets/bgm/{id}.ogg`（循环播放；已接入，V0.5） | ☐ |
| E3 | 音效（界面、打击、环境） | 11 个：ui_ok ui_back ui_page ui_warn ui_rank ui_move hit_tap hit_sky hit_hold amb_sea amb_rain | ogg，打击音 < 80 ms | `assets/sfx/{name}.ogg`（已接入，V0.5） | ☐ |
| E4 | 配音（可选） | 按台词 | ogg，`{章}_{序号}`，如 p01_003 | `assets/voice/{id}.ogg`，脚本中台词加 `voice` 字段（已接入，V0.5） | ☐ |
| I1 | 英文 / 日文母语校对、繁体校对 | 约 360 条 + 剧本 | — | `tools/i18n/strings.py`（docs/I18N.md） | ☐ |
| I2 | Steam 成就图标 | 11 × 2 | 64×64 JPG（解锁 / 未解锁） | Steamworks 后台（docs/STEAM.md） | ☐ |
| F1 | 正式谱面 | 5 首 × 3 难度 | JSON（tap / hold / sky / arc） | `src/data.js`（需 EDITOR-001） | ☐ |
| G1 | Logo「汐声」 | 1 | SVG + 透明 PNG | 标题画面 | PNG 已入库，SVG 与标题画面接入待完成 |
| G3 | 应用图标 | 1 | 1024×1024 透明 PNG（打包时自动生成 ico / icns） | `build/icon.png` | ☑ 汐头像图标已入库 |
| G2 | 字体授权 | — | 已嵌入 Noto Serif SC / Sans SC（OFL，可商用）。日文 / 繁体如需统一外观再加 JP / TC 字体 | `tools/build-fonts.cjs` | ☑ |
| H1 | 剧本扩写 | 约 3 小时文本（说明书目标） | 事件脚本 | `src/data.js` | ☐ |

每个到位的素材都要在 `assets/LICENSES.md` 登记作者、授权范围、日期。
