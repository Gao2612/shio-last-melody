# 谱面编辑器使用说明（EDITOR-001）

## 打开

| 方式 | 说明 |
|---|---|
| `npm run editor` | 桌面开发版（推荐）。保存时直接写入 `content/charts/` 并重新构建游戏谱面 |
| 游戏「设置 → 谱面编辑器」 | 开发版中打开编辑器窗口（正式发行版不显示） |
| 浏览器打开 `editor.html` | 保存为文件，再放进 `content/charts/` 并运行 `node tools/build-charts.cjs` |

`editor.html?stage=finale&diff=hard` 可以直接打开指定曲目与难度。

## 画面

- **时间轴**：时间向上（与演奏时音符的来向一致）。左侧是小节 / 拍号、BPM 变化（橙色）、乐段强度（紫色色带）；中间是天空列（X 从 −1 到 +1）；右侧是 D F J K 四条轨道。
- **红色斜线区域**：音弧期间（含结束后半拍）的右手禁区，J / K 轨道不能放音符。
- **右侧面板**：信息、选中音符的属性、时间轴（BPM / Offset / BPM 变化 / 乐段）、检查结果。

## 操作

| 操作 | 键 / 鼠标 |
|---|---|
| 工具：选择 / Tap / Hold / Sky / Arc / 删除 | `V` `1` `2` `3` `4` `E` |
| 放置 | Tap / Sky：点击。Hold：在轨道上按下并向上拖。Arc：在天空列按下，拖到终点（拍号与 X） |
| 移动 | 选择工具拖动；或 `↑` `↓`（按吸附）、`←` `→`（换轨道 / 移动 X） |
| 改长度 / 端点 | 拖动 Hold 的顶端、Arc 的两个端点 |
| 多选 | Shift+点击、空白处拖动框选、`Ctrl+A` |
| 删除 | `Delete`、右键、删除工具 |
| 复制 / 粘贴到播放头 | `Ctrl+C` / `Ctrl+V` |
| 撤销 / 重做 | `Ctrl+Z` / `Ctrl+Y`（或 `Ctrl+Shift+Z`） |
| 播放头 | 点击或拖动左侧刻度；`Home` 回到开头 |
| 回放 | `空格`（合成乐曲 + 节拍器 + 打击音，跟随音频时钟） |
| 试玩 | `T`：用游戏的演奏引擎从播放头所在小节开始；可勾选「自动演奏」看画面；`Esc` 结束 |
| 滚动 / 缩放 | 滚轮 / `Ctrl+滚轮`，`PageUp` `PageDown` |
| 保存 / 打开 | `Ctrl+S` / `Ctrl+O` |

## 时间轴

- **起始 BPM**、**BPM 变化**（在播放头处添加，拍号可以是小数）、**Offset**（第 0 拍在音频中的时刻，毫秒）。
- 音符以**拍号**保存，所以改 BPM 不会移动音符的拍号，只改变它们的时刻。
- 时间轴属于整首歌。桌面版保存时会把时间轴同步写入同一首歌的其他难度；构建也会检查各难度一致。
- **乐段强度**（0–1）只影响演奏画面的光效，不影响判定。

## 检查（谱师规范）

| 代码 | 级别 | 规则 |
|---|---|---|
| `ARC_RIGHT_HAND` | 错误 | 音弧期间（含结束后半拍）右手轨道 J / K 有音符或长按。键盘玩家右手要用 ← → 跟随音弧 |
| `OVERLAP` | 错误 | 同一轨道同一拍有两个音符 |
| `IN_HOLD` | 错误 | 音符落在同轨道的长按之内 |
| `ARC_OVERLAP` | 错误 | 两条音弧在时间上重叠（只有一个音弧光标） |
| `STRUCT` | 错误 | 文件结构不合法（拍号越界、BPM 超出 30–400 等） |
| `DENSE` | 提醒 | 同轨道两个音符间隔小于 1/8 拍 |
| `NEAR_END` | 提醒 | 离乐曲结束不到半拍 |

有错误时仍然可以保存（会先确认），但 `tools/build-charts.cjs` 会拒绝更新 `assets/charts.js`，游戏继续使用上一次构建的谱面。

## 文件格式（schema 3）

```json
{
  "format": "shio-chart", "schemaVersion": 3,
  "stageId": "finale", "difficulty": "hard", "beats": 44,
  "timing": { "bpm": 142, "tempo": [{ "beat": 36, "bpm": 118 }], "offsetMs": 0 },
  "sections": [{ "beat": 0, "energy": 0.25 }],
  "chartHash": "…",
  "notes": [
    {"type":"tap","beat":2,"lane":0},
    {"type":"hold","beat":9,"endBeat":10.5,"lane":1},
    {"type":"sky","beat":8,"x":-0.6},
    {"type":"arc","beat":5,"endBeat":7,"fromX":-0.7,"toX":0.7}
  ]
}
```

- 每个音符一行，便于 git diff 与审阅。
- `placeholder: true` 表示仍是占位生成器的谱面；在编辑器中保存一次即视为谱师确认，标记会去掉。
- `chartHash` 覆盖音符与时间轴，用于区分谱面版本（排行榜、成绩比较）。

## 构建

```bash
node tools/build-charts.cjs          # 检查并写入 assets/charts.js
node tools/build-charts.cjs --check  # 只检查（打包前 npm run predist 会执行）
node tools/build-charts.cjs --seed   # 为缺少文件的曲目 / 难度生成占位谱面
```
