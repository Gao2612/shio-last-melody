# 《汐声》技术架构与协作接口 V0.1

## 1. 当前可运行原型

- 结构：`index.html` + `src/styles.css` + `src/rules.js` + `src/data.js` + `src/engine.js` + `src/app.js`，不依赖包管理器，直接浏览器打开。
- `rules.js`：单一真相源（状态机规则、加速记录、结局计算、谱面验证）；支持 Node 单元测试。
- `data.js`：关卡/对白/占位原创旋律与生成谱面。
- `engine.js`：Canvas 2D 透视轨道、Tap / Sky / Arc 输入判定、WebAudio 占位合成音。
- `app.js`：剧情展示、UI、周目存档、加速二次确认、本地榜、JSON 谱面开发预览。
- 存档：`localStorage['shio.run.v1']`；榜单：`localStorage['shio.rank.v1']`，**只供离线验证**。

## 2. 中长期建议（先不急于迁移）

- 前端：TypeScript + Vite；2.5D 渲染使用 WebGL/PixiJS 或自定义 GPU mesh（独立评估），不必复制任何现有商业音游的资源/界面。
- 节奏时钟：Web Audio API 的 `AudioContext.currentTime` 为音乐-谱面同步的最终时钟；当前原型以 `performance.now` 验证，不构成生产级音画同步。
- 正式歌曲：预载音频文件与 metadata（音轨起始偏移、BPM、分拍、变速事件）；轨道物体按音频时钟投影。
- 谱面：带版本的 JSON，事件为 tap/sky/arc/hold；支持时间轴拖拽、自动量化、撤销重做、试听、导入导出、谱面 hash。
- 后端（正式排行榜需要）：API + 数据库 + 登录/游客身份 + 成绩签名/回放 + 反作弊；暂不锁定云厂商或成本。
- 叙事数据：章节脚本/对话/演出事件与代码隔离，用 JSON/Ink 等脚本系统；所有结局只读同一份 `RunState`。

## 3. 推荐模块结构（目标）

```
packages/
  game-core/       # 时钟、判定、谱面事件、结局状态机
  game-client/     # 轨道渲染、交互、剧情 UI、音频播放
  chart-editor/    # 可视化谱面编辑器、校验、导入导出
  shared-schema/   # RunState/Chart/Result 的 zod/json-schema
services/
  leaderboard/     # 联网排行榜、提交校验、回放索引
content/
  chapters/        # 剧情数据
  charts/          # 正式谱面
  audio/           # 原创音频，按授权管理
  art/             # 立绘 / 背景 / CG，按授权管理
```

## 4. 数据协议（草案）

```typescript
type Ending = 'HAPPY' | 'BAD';
type Note =
  | { type: 'tap'; beat: number; lane: 0|1|2|3 }
  | { type: 'sky'; beat: number }
  | { type: 'arc'; beat: number; endBeat: number; fromX: number; toX: number };
interface RunState {
  version: 1;
  runId: string;
  currentStage: number;
  fastUsed: boolean;
  fastStages: number[];
  totalMs: number;
  results: StageResult[];
  completed: boolean;
  ending: Ending | null;
  modifiedChart: boolean;
}
interface StageResult {
  stageIndex: number;
  durationMs: number;
  score: number;
  accelerated: boolean;
  at: string;
}
```

不可违反的不变量：

```
fastUsed = true 后，本周目直到结束永远 true
completed && fastUsed       => ending === 'BAD'
completed && !fastUsed      => ending === 'HAPPY'
currentStage 只在合法通关后 +1
finale 只能亲自演奏完成后结算
modifiedChart => 不写入官方排行榜
```

## 5. 对接 GitHub/Codex/DSH 工作流

1. 将此开发包导入指定 Git 仓库（目前未给出仓库地址，因此本包不会擅自向远端推送）。
2. 按 `docs/BACKLOG.md` 创建 Issues，建议以 `feat/engine`, `feat/story`, `feat/editor`, `feat/leaderboard` 分支协作。
3. 每项提交必须附上：规则影响、演示方式、运行测试结果、待解决限制。
4. 架构/策划负责审查规则 N-01 至 N-08，编码 Agent 修改模块并提交 PR；合并前运行自动测试。
5. 涉及汐的生死、加速标记、排名公平性的改动必须加回归测试，不得只修改 UI 文案。

## 6. 当前原型限制

- 仅本地持久化，不能直接生产运营；修改本地存档可能绕过判定。
- 占位谱面、音频合成与角色 CSS 剪影不是成品内容。
- 谱面编辑器是 JSON 预览版，尚无拖拽时间轴。
- 未做移动端专项判定与严谨校准；WebAudio 时钟与打击判定同步精度需升级。
- 尚未接入真实的远端开发仓库、CI 或线上排行榜。

## 7. V0.3 追加：时间轴与输入

- `src/timing.js` 的 `TimingMap` 是拍 ⇄ 秒的唯一换算处。曲目可选字段：`tempo:[{beat,bpm}]`（BPM 变化）、`offsetMs`（第 0 拍在音频中的时刻）、`sections:[{beat,energy}]`（只影响画面光效）。
  谱面本身仍以「拍」为单位，所以 BPM 变化不需要改谱面格式；`chartHash` 只覆盖音符，正式谱面版本需要把 tempo / offset 一并纳入（EDITOR-001）。
- 判定用的时间 = 音频时钟 − 起点 − 输出延迟 − 玩家判定偏移；谱面 Offset 已包含在每个音符的 `time` 中。
- 音弧：画面与判定共用 `arcXAt`，光标与缎带距离 ≤ `ARC_TOLERANCE` 且按住时才累计。`arcAssist` 为无障碍设置，不进入 RunState。
- `src/input.js`：手柄在界面中转成键盘事件，演奏中由引擎读取 `ShioInput.held` / `onPress`；精度约一帧。
