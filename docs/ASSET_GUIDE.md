# 素材接入指南（ASSET_GUIDE）

面向：美术、音频、程序。画师用的详细规格（表情、姿势、构图、CG 清单）见 `docs/ART_ASSETS.md`；本文件只讲**怎么放进游戏**。

## 1. 现状

游戏里目前**没有任何正式素材**。看到的都是程序绘制 / 合成的临时素材：

| 类别 | 现在用的是 | 代码位置 |
|---|---|---|
| 汐的立绘 | 分层 SVG Rig（14 表情 × 4 姿势 × 5 服装，眨眼 / 呼吸 / 发丝 / 视线 / 口型） | `src/character.js` |
| 背景 | 程序绘制的 SVG 场景（11 个，含标题的 4 个时段） | `src/assets.js` |
| 曲目封面 | 程序绘制的 SVG | `src/assets.js` |
| 乐曲、试听、音效、环境音 | WebAudio 即时合成 | `src/audio.js` |
| 谱面 | 生成器生成的占位谱面（3 个难度） | `src/data.js` |

Rig 不是 Live2D，也不是正式立绘。

## 2. 替换流程（图片）

1. 把文件按下表命名，放进 `assets/`。
2. 运行 `node tools/build-manifest.cjs`（或手动把路径写进 `assets/manifest.js`）。
3. 在 `assets/LICENSES.md` 登记作者与授权。
4. 打开 `index.html` 确认。

游戏只加载清单里登记过的文件，所以缺素材时不会产生 404，也不需要改代码。

| 类别 | 路径与命名 | 规格 |
|---|---|---|
| 立绘（整张） | `assets/characters/shio/shio_{outfit}_{pose}_{expr}.png` | 透明 PNG，1500×2700（5:9），全部文件头部位置一致 |
| 立绘（分层：身体） | `assets/characters/shio/shio_{outfit}_{pose}_base.png` | 同上，无脸 |
| 立绘（分层：脸） | `assets/characters/shio/shio_{pose}_face_{expr}.png` | 同上，整张画布导出 |
| 背景 | `assets/bg/bg_{scene}.webp`（或 `.jpg`） | 2560×1440，无人物 |
| 曲目封面 | `assets/jackets/jacket_{stageId}.webp`（或 `.jpg`） | 1200×1200 |
| CG | `assets/cg/cg_{id}.webp`（或 `.jpg`） | 2560×1440 |

- `outfit`：casual / summer / stage / spring / hospital
- `pose`：stand / headphones / lean / hold
- `expr`：neutral / smile / laugh / shy / pout / surprised / thinking / listening / sadsmile / sad / teary / crying / tired / determined
- `scene`：title / station-dusk / record-shop / hospital-rain / summer-night / stage-finale / seaside-spring / empty-room（标题的 `title-rain` / `title-dusk` / `title-night` 没有专用图时回退到 `bg_title`）
- `stageId`：prologue / daily / rain / summer / finale
- CG：`cg_ending_happy`、`cg_ending_bad` 放入即在结局显示；其他 CG 用剧情事件 `{t:'cg', id}` 调用。

优先级：整张立绘 > 分层立绘 > Rig。立绘的锚点是画布底边中点；立绘容器比例为 3:5，图片按 `contain` 贴底显示（5:9 的图会略窄，属正常）。

> 说明：开发指示书建议的 `{base,expressions,outfits,poses,animations}/` 子目录没有采用。原因是「服装 × 姿势 × 表情」是组合关系，用文件名表达组合比分目录更不容易放错；将来接入 Live2D 或序列帧时再增加 `animations/`。

## 3. 表情与剧情的连接点

剧情脚本在 `src/data.js`，演技事件 `{t:'char', expr, pose?, outfit?, at?}` 直接对应上面的命名。新增表情：在 `character.js` 的 `EXPR` 加一项（Rig 用），正式素材按同名文件提供即可。`tests/content.test.cjs` 会检查脚本引用的表情 / 姿势 / 服装 / 场景都存在。

## 4. 音频（尚未接入文件）

当前全部是合成音。接入真实音频需要程序工作（ENGINE-002）：按 `AudioBuffer` 解码后仍以 `AudioContext.currentTime` 为主时钟播放；每首歌需要提供 BPM、首拍偏移（offset）和时长。请先准备：

| 类别 | 格式 | 备注 |
|---|---|---|
| 乐曲 ×5 | `.ogg`（主）+ `.m4a`（Safari 备用），44.1/48 kHz，立体声 | 附 BPM、首拍偏移（毫秒） |
| 试听段 | 可由程序截取，无需单独提供 | |
| 界面音效 | `.ogg`，短促，-12 LUFS 左右 | 移动 / 确认 / 返回 / 警告 / 评级 |
| 打击音 | `.ogg`，< 80 ms | 地面 / 天空 / 长按 / 音弧 |
| 环境音 | `.ogg`，可无缝循环 | 海浪、雨 |
| BGM | `.ogg`，可循环 | 标题（按章节变化）、剧情 |

## 5. 性能与加载

- 背景建议 WebP，单张 < 600 KB；立绘 PNG 单张 < 1.5 MB。
- 立绘切换是整图替换，建议后续做预加载（接入正式素材时一并实现）。
- 画面是 16:9 等比缩放；手机竖屏未适配。
