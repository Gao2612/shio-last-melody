# music-skill 渲染试验（2026-12-09，先生：拿 music-skill 做一次小试验，Mirli 备用）

[owoevan-dev/music-skill](https://github.com/owoevan-dev/music-skill)（MIT，提交 `6afdda4`）：让 AI 逐音写谱，再用真实录音采样演奏、分组混音、母带。我们的手写曲本来就是逐音写的，所以试验只换**渲染**，不改任何一个音。

## 这次做了什么

- 曲子：插曲 I-3「一个人的半首歌」。`interlude-3_compose.py` 直接 `import` 原稿 `tools/audio/compose/hand/interlude-3.py`，关掉原稿的随机偏差，把右手 / 左手的每个音和每个和弦原样写进 music-skill 的工程。
- 音色：VCSL 的 Yamaha 立式钢琴（`vcsl_keys 0:3`，CC0，35 层力度）。原稿用 FluidR3 通用钢琴叠一层 honky-tonk 模拟旧琴，这里换成真实立式钢琴的录音，所以不再叠 honky-tonk。
- 演奏：`musiclib.expression` 给时间和力度加人味，左手和弦稍微滚开（`spread`）。
- 混音：左手比右手低 5 dB，B 段左手再自动压 4 dB（旋律在 B 段被琶音盖住）；立式钢琴是空间话筒录的，左右相关性在高音区会变负（单声道下会抵消），把两手的 `width` 收到 0.45。分析结果从「相关性 −0.36、单声道损失 4.9 dB」变成「+0.13～+0.39、损失 1.6～2.5 dB」。
- 审查：第一轮 3 个问题（左手小二度、左手和弦全是整块、没有联想词），处理见 `interlude-3_decisions.md`；第二轮起 0 个问题。最终渲染 `TECHNICAL_PASS_AUDITION_PENDING`，−14 LUFS、峰值 −1.1 dBTP。
- 输出：`docs/music/claude/interlude-3_hand_musicskill.ogg`（试听台上和原版并排）。**没有换进 `assets/`**，等先生听过再决定。

## 重做一遍

脚本里的路径指向当时会话的临时目录；在另一台机器上重做：

```bash
python3 -m venv .venv && .venv/bin/python -m pip install -r <music-skill>/skills/music-production/requirements.txt mido
.venv/bin/python <music-skill>/skills/music-production/scripts/bootstrap.py --system --no-surge --runtime .runtime --config local-config.json
.venv/bin/python <music-skill>/skills/music-production/scripts/fetch_soundbanks.py --config local-config.json --runtime .runtime --output studio-config.json --only vcsl_keys,piano_osiris
```

然后改 `interlude-3_compose.py` 开头的 `SKILL`、`config` 与 `REPO` 三个路径，`python compose.py`，`studio.py render song.json --config studio-config.json --output final`。
`--no-surge`：没装 Surge XT（GPL 合成器，钢琴不需要）；下载的两组钢琴约 1.6 GB。渲染工具（FluidSynth、FFmpeg、music-skill 的脚本）只在制作时运行，不进游戏安装包。

## 授权

- music-skill 本身 MIT；其中 Surge / VST3 宿主脚本为 GPL，这次没有用到。
- VCSL 立式钢琴与 Osiris 钢琴采样：CC0 1.0，渲染出的音乐不需要署名。换进 `assets/` 时在 `assets/LICENSES.md` 登记「本项目（Claude 手写编曲，music-skill 渲染，VCSL 采样 CC0）」。

## Mirli（备用，先生 2026-12-09）

[HamSanders/soundbox](https://github.com/HamSanders/soundbox)（现名 Mirli，MIT）：本地运行的开放权重模型，做音效、环境音、器乐、带人声的歌、语音与声音克隆，可以通过 MCP 让 Claude Code 驱动。模型基本需要显卡（这台云端机器没有），所以先备用：
- 商用授权看具体模型：ACE-Step 1.5（带人声的歌）MIT 可商用；Stable Audio 3.0（音效、器乐）年收入 100 万美元以下可用；MiniMax Music 3 有条件。
- 适合先生在有 NVIDIA 显卡的电脑上做音效、环境音；生成的素材按模型登记来源。汐的配音要不要用 AI 生成 / 克隆，由先生决定。

## 全部改用 music-skill 渲染（先生 2026-12-09：「music-skill 的很不错，所有的都用它做吧」）

- `port.py`：通用移植脚本，用法见文件开头。13 首（6 首 BGM + 日常 v2 + 6 首插曲）都用它渲染，I-3 沿用试验版（`interlude-3_compose.py`）。
- 音色：钢琴 VCSL Steinway B；立式钢琴 VCSL Yamaha；马林巴、颤音琴、竖琴、管钟 VCSL；弦乐组、小提琴、长笛、双簧管、钟琴 VSCO 2 CE；大提琴 VSCO 弦乐组；尼龙吉他 Iowa；低音提琴 Sneakybass。采样库里没有的（电钢琴、钢片琴、八音盒、口哨、合成器铺底、合唱、闷音吉他、鼓组、刷子鼓）和超出采样音域的声部，用默认音色库 MuseScore MS Basic（MIT）的同一个 GM 音色。每首实际用了什么，见各工程里的 `instruments.json`。
- 采样库：本次用 lite 版（采样以 Ogg Vorbis 存在音色文件里），共下载约 2 GB；全部 CC0，Iowa 的录音「可用于任何项目、无限制」，渲染出的音乐不需要署名。
- BGM 用 music-skill 的游戏循环（余音折回开头，首尾无缝）；插曲渲染后叠回原稿脚本生成的唱片底噪（I-2）、蝉鸣（I-4）、海浪（I-5），并剪到和原稿一样长（结尾 1.5 秒淡出），因为游戏按音频长度生成插曲谱面。
- 检查：BGM -20.5 LUFS（silence -26.5），插曲 -14.2～-14.6 LUFS，峰值都 ≤ -1 dBTP，BGM 中间没有空白。
- 输出：`docs/music/claude/*_hand_ms.ogg`（日常为 `bgm_daily_v2_ms.ogg`）。**2026-12-11 先生确认，13 首已全部换进游戏**（`assets/bgm/*.ogg` 7 首、`assets/music/interlude-*.ogg` 6 首），来源登记在 `assets/LICENSES.md`；插曲的段落起始小节 `src/data.js` 原本就按手写版写好（测试检查）。
