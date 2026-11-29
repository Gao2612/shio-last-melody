# Steam 图片交付 · 2026-11-29

本批由 OpenAI 内置 ImageGen 参考项目汐设定稿与标题海景生成统一主视觉，再用同一组 SVG 字标排版导出。文件已制作，最终美术取舍与 Steam 后台上传仍由项目方确认。

![统一主视觉](source/key-visual.png)

## 上传文件

| 用途 | 文件 | 尺寸 |
|---|---|---|
| 商店页眉 | `header_capsule.png` | 920 × 430 |
| 商店小图 | `small_capsule.png` | 462 × 174 |
| 商店主胶囊 | `main_capsule.png` | 1232 × 706 |
| 商店竖版胶囊 | `vertical_capsule.png` | 748 × 896 |
| 库封面 | `library_capsule.png` | 600 × 900 |
| 库页眉 | `library_header.png` | 920 × 430 |
| 库主背景，无字 | `library_hero.png` | 3840 × 1240 |
| 库字标，透明 | `library_logo.png` | 1280 × 416 |

规格核对于 2026-11-29：[Steam 商店图片](https://partner.steamgames.com/doc/store/assets/standard)、[库图片](https://partner.steamgames.com/doc/store/assets/libraryassets)。上传前仍以后台当时说明为准。胶囊仅含画面和游戏标题，Hero 不含任何文字。

主视觉原生为 1672 × 941；Hero 等较大交付图经过缩放导出，不是原生 4K 绘制。竖版重新取景保留汐的面部与录音笔，并在下方排字；源图左侧保留无字海景，可另作宣传排版。

## 展示截图

`screenshots/` 中 6 张 PNG 均为 **1920 × 1080 实际 Electron 开发版画面**，从新周目正常推进取得；自动演奏仅用于输入，没有合成画面或构造分数。截图来自当前预览内容，当前主线音乐和谱面仍是占位版，正式音频与谱面接入后应重拍演奏图。

- `02_first_meeting.png`：序章初遇 CG 与对白。
- `story_train-dusk.png`：电车车厢。
- `story_station-piano.png`：车站旧钢琴。
- `play_0.png`：序章节奏演奏。
- `story_record-shop.png`：唱片店剧情。
- `story_street-day.png`：商店街剧情。

未包含结局、病情揭示及终章内容。采集信息和运行时错误记录见 `screenshots/capture.json`。

![六张截图预览](screenshots-preview.jpg)

## 修改与重新导出

- SVG 字标在 `assets/logo/shio-logo-vector.svg`（横版）与 `shio-logo-stacked.svg`（竖版排版）；均为真实路径，无外部字体和嵌入位图。沿用项目 Noto Serif SC（OFL）字形与海浪 / 声波元素。原游戏 PNG 字标保留。
- `python tools/art/build_logo.py` 重新生成 SVG，需要 `fonttools` 与 `brotli`。
- `node tools/art/build_steam.cjs` 重新排版导出，需要本地开发工具 `sharp`。
- `node tools/art/capture_store.cjs` 从实际游戏流程重新采集截图，需要 Electron、Playwright；使用隔离存档，不修改玩家进度。
- `node tools/art/check_delivery.cjs` 检查交付尺寸、透明度和截图记录；`node tools/art/check_title_render.cjs` 在两种分辨率下检查四种标题背景（截图输出到系统临时目录，可用 `ART_QA_OUT` 指定）。
- 上述辅助工具依赖没有加入游戏发行依赖；可在本地独立工具环境安装。
- 生成提示与来源见 [本批制作记录](../SUPPLEMENT_2026-11-29.md)，授权记录见 `assets/LICENSES.md`。
