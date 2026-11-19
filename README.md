# 《汐声》 Shio · Last Melody

一款现代都市剧情向音游的可玩开发原型。女主角汐只剩四个月寿命。玩家可以加速通关，但**任意一次加速都将使当前周目的最终结局变为 Bad End**。要让汐存活，必须从头至尾不加速，并完成最终演奏。

## 运行

用 Chrome / Edge 打开 `index.html`，不需要安装依赖或启动服务器。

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

## 素材

**目前没有正式素材。** 立绘、背景、封面、乐曲、音效全部是程序绘制 / 合成的临时素材。
接入方法见 `docs/ASSET_GUIDE.md`，缺口清单见 `docs/ASSET_TODO.md`，画师规格见 `docs/ART_ASSETS.md`。

## 结构

| 模块 | 文件 | 职责 |
|---|---|---|
| GameCore | `src/rules.js` | 周目、进度、加速、结局、谱面校验 |
| SaveSystem / RankingSystem | `src/save.js` | 本地存档、个人最佳、本地榜 |
| StoryEngine | `src/story.js` | 剧情事件时序（文本 / 演技 / 镜头 / 音响） |
| RhythmEngine | `src/engine.js`、`src/timing.js` | 音频时钟、拍⇄秒（BPM 变化 / Offset）、输入、判定、立体轨道绘制 |
| Input | `src/input.js` | 手柄（Gamepad API） |
| AudioSystem | `src/audio.js` | 乐曲合成与排程、BGM、试听、音效、环境音 |
| AssetManager | `src/assets.js`、`src/character.js`、`assets/manifest.js` | 场景、封面、立绘 Rig、正式素材替换 |
| UISystem | `src/app.js`、`src/styles.css`、`src/tokens.css` | 全部画面 |
| 内容 | `src/data.js` | 曲目、剧情脚本、结局文本、谱面生成 |

## 开发用

- `index.html?autoplay=1`：自动演奏（测试流程用）。该周目不进排行榜，也不记个人最佳。
- `node tools/build-manifest.cjs`：扫描 `assets/` 更新素材清单。

## 研发文档

- `docs/GDD.md`：世界观、叙事、玩法与不可修改的结局规则。
- `docs/TECH.md`：代码结构、协议、协作接口与限制。
- `docs/BACKLOG.md`：阶段任务、验收标准与 Codex/DSH 开发指令。
- `docs/ART_ASSETS.md`：女主角「汐」的立绘、表情、姿势、动画、CG、背景规格与文件命名（日中双语）。
- `docs/ASSET_GUIDE.md` / `docs/ASSET_TODO.md`：素材接入方法与缺口清单。
- `docs/DESIGN_TOKENS.md`：设计令牌。
- `docs/RANKING.md`：计时、得分、本地榜规则与联网榜设计。
- `docs/screenshots/`：各版本的实机截图。
- `docs/devlog/`：每轮开发的变更说明（CORE-001、UI-001、UI-002、UI-003、V0.2、V0.3 …）。

## 测试

```bash
node --test tests/*.test.cjs
```

50 项：核心规则与结局（T01–T10、T12、存档迁移）、原 V0.1 测试、本地榜与读档、内容数据一致性、引擎冒烟、时间轴（BPM 变化 / Offset）、音弧跟随判定、手柄映射。

## 现状与注意

目标是可以正式发售的成品，但**现在还不是**。程序侧的周目 / 结局规则、存档、演奏引擎、各画面已经按成品标准实现并有自动测试；立绘、背景、封面、乐曲、音效、正式谱面仍是临时素材，剧本只有约 20 句，联网排行榜未实现。完整的差距清单见 `docs/devlog/V0.3.md` 与 `docs/ASSET_TODO.md`。
病例为架空虚构，不提供现实医学建议。
