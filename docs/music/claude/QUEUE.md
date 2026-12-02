# 手写重编队列（定时任务，每晚新加坡时间约 2:30）

先生 2026-11-28：除了 daily v2 之外，其余 12 首都要像 daily v2 那样**手写**（旋律逐音写，不用 `piece.py` 的自动旋律）。每晚做 2 首，按顺序往下，做完的打 ☑。

| # | 曲子 | 手写版脚本 | 状态 |
|---|---|---|---|
| 1 | BGM 雨（rain） | `tools/audio/compose/hand/rain.py` | ☑ 2026-11-29（已换进 `assets/bgm/`） |
| 2 | BGM 黄昏（dusk） | `tools/audio/compose/hand/dusk.py` | ☑ 2026-11-29（已换进 `assets/bgm/`） |
| 3 | BGM 夜（night） | `tools/audio/compose/hand/night.py` | ☑ 2026-11-30（已换进 `assets/bgm/`） |
| 4 | BGM 清晨（morning） | `tools/audio/compose/hand/morning.py` | ☑ 2026-11-30（已换进 `assets/bgm/`） |
| 5 | BGM 春天（spring） | `tools/audio/compose/hand/spring.py` | ☑ 2026-11-30（已换进 `assets/bgm/`） |
| 6 | BGM 静默（silence） | `tools/audio/compose/hand/silence.py` | ☑ 2026-11-30（已换进 `assets/bgm/`） |
| 7 | 插曲 I-1 便利店的门铃 | `tools/audio/compose/hand/interlude-1.py` | ☑ |
| 8 | 插曲 I-2 潮间带的老唱片 | `tools/audio/compose/hand/interlude-2.py` | ☑ |
| 9 | 插曲 I-3 一个人的半首歌 | `tools/audio/compose/hand/interlude-3.py` | ☑ |
| 10 | 插曲 I-4 蝉与冰棍 | `tools/audio/compose/hand/interlude-4.py` | ☑ |
| 11 | 插曲 I-5 夜海 | `tools/audio/compose/hand/interlude-5.py` | ☐ |
| 12 | 插曲 I-6 后台的练习 | `tools/audio/compose/hand/interlude-6.py` | ☐ |

先生 2026-11-29：daily v2、rain、dusk 三首手写版已替换 `assets/bgm/` 里的第一版器乐。之后的手写曲照旧先放试听台，**等先生确认后再换进 `assets/`**（插曲换的时候要同步更新 `src/data.js` 的 `bars`）。

## 每一首的做法（照 `tools/audio/compose/bgm_daily_v2.py`）

- 情绪、场景、速度、调性按 `docs/music/MUSIC_BRIEF.md` 与 `src/data.js`（插曲 BPM 不能改）；可以参考 `tools/audio/compose/bgm/` 里自动版的和声与配器，但**旋律、对位、伴奏型、过门都手写**。
- 旋律要有可以哼出来的动机：一个 1～2 小节的核心动机，在后面的段落里重复、变奏（移位、改节奏、倒影）；乐句有问有答，句尾落在稳定音上；高点放在曲子后段。序章 / 终章用到的「两个音」动机可以在 dusk、night、I-6 里出现。
- 编排：每段至少一处和上一段不同（换主奏乐器、加对位旋律、换伴奏型或鼓型）；段落之间有过门或经过句；BGM 首尾无缝循环、中间没有超过 0.5 秒的空白；插曲开头 2 小节数拍、结尾干净收住，并在 `docs/music/claude/README.md` 写下新的段落起始小节。
- 检查：`python3 tools/audio/compose/check.py`（BGM -20 LUFS，silence -26；插曲 -14 LUFS、≤ -1 dBTP），旋律不和和弦撞音（强拍、长音必须是和弦音）。
- 输出：`docs/music/claude/{bgm_<id>|interlude-N}_hand.ogg`；更新试听台（新版放在最上面，标「手写版」）；提交推送到 main。
