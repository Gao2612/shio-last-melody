# 七套章节卡 · 专用背景与连笔标题

按 [章节卡美术要求](../../art-briefs/CHAPTER_CARDS.md) 制作。用户补充要求：标题为连笔艺术字，因此首轮独立字形草稿未采用，最终改为有牵丝、连带和提按变化的行草风格。

最终显示方式按后续要求「不需要卡片，直接嵌入背景里」：标题直接叠在背景上，没有玻璃底板、边框、圆角、容器阴影或局部磨砂。透明标题与无字背景仍分开保存，日期和语言回退由程序控制。

下图为七套在现有章节显示函数中的预览，包含两种结局标题。按序章、第一章、第二章、第三章、终章、Happy End、Bad End 排列。

![七套无底板章节画面](preview.jpg)

## 交付文件

背景均为 2560 × 1440 WebP，不含人物、文字；标题均为 700 × 2200 透明 PNG，暖米白 `#f4efe8`，右上包含小章名，不含日期。每套背景中间保留约 30% 的安静区域。

| 卡 | 标题 | 背景 | 连笔美术字 |
|---|---|---|---|
| 序章 | 你听见了我的歌 | [card_prologue.webp](../../../assets/chapter/card_prologue.webp) | [title_prologue.png](../../../assets/chapter/title_prologue.png) |
| 第一章 | 平凡的每一天 | [card_daily.webp](../../../assets/chapter/card_daily.webp) | [title_daily.png](../../../assets/chapter/title_daily.png) |
| 第二章 | 耳机里的雨声 | [card_rain.webp](../../../assets/chapter/card_rain.webp) | [title_rain.png](../../../assets/chapter/title_rain.png) |
| 第三章 | 不该结束的夏天 | [card_summer.webp](../../../assets/chapter/card_summer.webp) | [title_summer.png](../../../assets/chapter/title_summer.png) |
| 终章 | 请听完最后一首歌 | [card_finale.webp](../../../assets/chapter/card_finale.webp) | [title_finale.png](../../../assets/chapter/title_finale.png) |
| Happy End | 春天仍会到来 | [card_ending-happy.webp](../../../assets/chapter/card_ending-happy.webp) | [title_ending-happy.png](../../../assets/chapter/title_ending-happy.png) |
| Bad End | 无声的汐 | [card_ending-bad.webp](../../../assets/chapter/card_ending-bad.webp) | [title_ending-bad.png](../../../assets/chapter/title_ending-bad.png) |

简体标题已制作；繁体、英文和日文沿用现有字体回退机制，本批没有新增繁体图片。日期与游戏进度均由程序保持原有逻辑，不画进素材。

## 制作来源与提示

工具：OpenAI 内置 ImageGen。没有使用现成商用字体排字，也未指定模仿任何书法家。记录仅说明制作来源，不承诺生成素材的独占权。

背景共同提示：cinematic 16:9 anime visual novel chapter-card still-life; no people, text or UI; delicate painted coastal visual-novel style; quiet central vertical 30%; meaningful objects on left/right thirds; dark midtones, restrained luminous accents, subtle vignette.

- 序章：车站木长椅左侧的录音笔，远处夕阳与海，珊瑚色。
- 第一章：唱片店柜台，左侧老唱片、右侧耳机与谱纸，琥珀色午后光。参考仓库 `bg_record-shop.webp` 的环境风格。
- 第二章：医院走廊尽头的雨窗，右侧窗台耳机及垂下的线，灰蓝城市。
- 第三章：夏夜海边栏杆，右侧玻璃风铃，左侧远处烟花与海面倒影，紫色。
- 终章：开场前空舞台，左侧一支麦克风与淡金色追光，右侧幕布。
- Happy End：春日海边栏杆上的录音笔、粉色花与蓝海。
- Bad End：汐房间书桌右侧关闭的录音笔，左侧窗帘和冷黄昏。参考仓库 `bg_shio-room.webp` 的材质和空间特征。

最终标题共同提示：连笔行草书艺术字，整句从上到下形成一气呵成的竖向书写，相邻字之间有纤细牵丝、自然连带、提按变化与飞白，主笔有劲而不粗笨；不是楷书、宋体或孤立字体排版，不用难辨认的狂草。主标题一列，右上小章名约主字三分之一；只有暖米白笔迹和真实透明背景，无纸张、底纹、描边、光晕、投影、印章和日期；指定汉字不能增减。序章定稿作为其余六张的笔势参考，各标题文字见上表。

原生背景生成尺寸为 1672 × 941，交付 WebP 为缩放导出，并非原生 1440p 绘制。标题保留生成笔迹的透明度和比例，统一颜色、裁去多余透明留白后装入 700 × 2200 画布，四周至少 40 px 留白。未采用带纸纹的终章草稿。

## 接入与检查

新增素材、更新 `assets/manifest.js` 与文档；按后续明确要求，仅在 `src/styles.css` 去掉章节标题的卡片容器样式（含低演出模式）。不修改剧情、进度或语言规则。程序按约定文件名自动使用专用背景和简体标题图。

各文件来源与使用记录见 `assets/LICENSES.md`；逐字核对标题及章名，检查真实透明度、尺寸和边界。在隔离的预览副本中调用现有章节卡函数，检查七套卡在 1920 × 1080 和 1366 × 768 的加载与排版，避免更改玩家存档。

本批结果：14 张素材尺寸、Alpha、四周至少 40 px 留白及非实心底检查通过；两种分辨率共 14 次画面检查通过，标题均完整显示并使用约定素材路径，无渲染错误；116 项程序测试全部通过。辅助导出与预览脚本仅放在本地工作输出目录，没有改动仓库 `tools/`。
