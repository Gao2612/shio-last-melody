# 《汐声》音乐需求书

给作曲人，或用 AI 作曲工具（Suno、Udio 等）自己生成时使用。共 **5 首主线歌（汐演唱）+ 6 首插曲（纯器乐）+ 7 首 BGM**。每首写了剧情里的位置、情绪、速度、结构、编制，附一段可以直接贴进 AI 工具的英文风格提示。

歌词在 [`story-drafts/extras-lyrics.md`](../../story-drafts/extras-lyrics.md)，已按主歌、副歌、尾声分好段，可以随旋律删改。注意文件末尾「配曲交接」里的几条限制，例如终章的首句不能随意改。

音效已经先用程序合成了一版（`tools/audio/make_sfx.py`），不在这份需求书里。

---

## 一、所有曲子共同的要求

### 声音世界

- **汐是收集城市声音的人。** 每首歌都可以混进一两种她「录下来」的环境声，作为节奏或音色的一部分，比如站台的风、便利店门铃、雨打玻璃、蝉鸣、烟花。这是本作的特色，请尽量用上。
- **「两个音」是主题动机。** 剧情里两人第一次合奏，就是汐让主人公「先试两个音」。请写一个简单的两音动机（例如上行纯四度或大二度），在序章第一次出现，之后每首都能听到一点变形，到终章完整回来。序章和终章共用同一段旋律动机。
- **空拍很重要。** 剧情里反复说「给没说完的话留两拍的位置」。编曲里留出呼吸和停顿，不要从头塞满到尾。
- **整体风格：** 清透的都市日系流行（J-pop、city pop、钢琴流行），以原声钢琴、电钢琴为主，加弦乐、轻合成器、木吉他、轻鼓。明亮但克制，不要偶像歌曲那种过度的亢奋。

### 节奏游戏的要求（主线和插曲都适用）

- **速度固定**：BPM 全曲不变，用节拍器录。唯一例外是终章最后一段，要放慢，见下文。
- **节拍清楚**：鼓组或打击乐的强拍要清楚，谱面是跟着鼓和人声旋律写的。可以有安静的段落，但不要整段完全没有节拍。
- **开头留 1～2 小节前奏**：方便玩家看清第一个音符。结尾干净收住，不要淡出太长（不超过 2 秒）。
- **能量曲线**：主歌低、副歌高、尾声回落。游戏会根据段落改变画面，请在交付时注明每段从第几小节开始。

### 汐的歌声（主线 5 首）

- 20 岁左右的女声，温柔、轻、带一点气声，咬字清楚。像是「对着一个人唱」，不是在舞台上喊；终章副歌可以放开一点。
- 建议音域在 A3～D5 之间，终章高潮可以到 E5。
- **5 首必须是同一个声音。** 最好由汐的配音演员本人演唱；如果另请歌手，请在片尾署名里写明「汐（歌）：某某」。
- 如果用 AI 生成：AI 工具每次生成的声音都不一样，很难保证 5 首像同一个人。所以 AI 生成的版本适合当小样，交给作曲人或歌手参考，不适合直接当成品。

### 交付格式

| 项目 | 要求 |
|---|---|
| 主线、插曲 | `.ogg`（Vorbis），48 kHz（或 44.1 kHz），立体声，响度约 -14 LUFS，峰值不超过 -1 dBTP |
| 分轨（主线） | 另交**人声干声**和**伴奏**两轨（`.wav`），用来写谱面、做配音混音 |
| 附带信息 | BPM、首拍位置（从文件开头算起的毫秒数）、每个段落的起始小节；终章另附速度变化的位置 |
| BGM | `.ogg`，首尾无缝循环（循环点对在小节线上），响度约 -20 LUFS，比主线小声 |
| 文件名 | 主线 `assets/music/{id}.ogg`；插曲 `assets/music/interlude-{1..6}.ogg`；BGM `assets/bgm/{id}.ogg`（id 见下表） |

### 授权与申报

- 如果找作曲人或歌手：合同里写明可以商用、可以用在游戏和宣传片里、可以发原声带。
- 如果用 AI 工具：确认所用套餐允许商用（一般要付费套餐，以各家条款为准）。上架 Steam 时，要在商店页的「AI 生成内容」申报里写上音乐。
- 不要直接使用、也不要模仿任何现有歌曲的旋律或歌词。下面的风格描述只写风格，不点具体曲名。

---

## 二、主线 5 首（汐演唱）

长度建议：序章 1:50～2:10（第一首，兼作教学，短一点），其余 2:10～2:40，终章 2:40～3:00。

### 1. 序章《你听见了我的歌》 · `prologue`

- **剧情**：第 1 天傍晚，海边车站。主人公刚搬来汐川市，等车时听见汐在哼一段没写完的旋律，第一次和她「试两个音」。
- **情绪**：偶然、好奇、轻轻的心动。黄昏的海风。
- **速度 / 调**：**112 BPM**（固定）；建议 A 大调或 F♯ 小调。
- **结构**：前奏（站台的风 + 两音动机）→ 主歌一 → 主歌二 → 副歌 → 尾声（两音动机，钢琴单独收尾）。
- **编制**：钢琴为主，轻打击乐（用指扣、刷子），远处的海浪和电车进站声当底，副歌加弦乐长音。
- **环境声**：站台的风、海浪、电车进站。
- **AI 风格提示**：
  `gentle Japanese city pop ballad, 112 bpm, A major, soft breathy young female vocal, warm acoustic piano lead, brushed light drums, subtle strings in chorus, ambient seaside train station wind and waves, nostalgic dusk, intimate, minimal arrangement with breathing space`

### 2. 第一章《平凡的每一天》 · `daily`

- **剧情**：第 2～29 天，唱片店「潮间带」和商店街。门铃、纸袋、一瓶太苦的饮料，两个人慢慢熟起来。
- **情绪**：轻快、日常、有点俏皮，午后的光。
- **速度 / 调**：**118 BPM**；建议 B♭ 大调或 B 大调。
- **结构**：前奏（门铃声切进节奏）→ 主歌一 → 主歌二 → 副歌 → 尾声。
- **编制**：电钢琴、木吉他切音、贝斯、轻快的鼓（可以加一点拍手），city pop 的和声。
- **环境声**：便利店门铃、投币、饮料罐落下（剧情里汐真的录过这一段）。
- **AI 风格提示**：
  `bright Japanese city pop, 118 bpm, B flat major, soft cheerful young female vocal, Rhodes electric piano, funky muted acoustic guitar, groovy bass, light drums with claps, doorbell chime and coin sounds used as percussion, sunny afternoon record shop, playful and warm`

### 3. 第二章《耳机里的雨声》 · `rain`

- **剧情**：第 30～61 天。汐第一次住院，医院走廊下着雨；两人吵过架，又分享一边耳机。「给争执之后还没说完的话，留出两拍的位置。」
- **情绪**：安静、心疼、欲言又止，但不绝望。
- **速度 / 调**：**126 BPM**（半速感，听起来像 63）；建议 G 小调。
- **结构**：前奏（雨声 + 钢琴）→ 主歌一 → 主歌二 → 副歌 → 尾声。副歌前**留两拍空白**（全曲最重要的一处停顿）。
- **编制**：钢琴、低音提琴或合成贝斯、轻电子鼓（半速）、弦乐四重奏，人声更贴、更轻。
- **环境声**：雨打窗玻璃、远处医院走廊的回声。
- **AI 风格提示**：
  `melancholic Japanese piano pop, 126 bpm half-time feel, G minor, soft intimate young female vocal close to the mic, felt piano, string quartet, soft electronic half-time drums, rain on hospital window ambience, a two-beat silence before the chorus, restrained and tender, hopeful undertone`

### 4. 第三章《不该结束的夏天》 · `summer`

- **剧情**：第 62～95 天。夏夜的海边步道，蝉鸣、冰棍、烟花大会。两人约好一场演出，也约好下一次见面。
- **情绪**：全作最明亮、最有活力的一首；底下藏着一点「希望夏天不要结束」的不舍。
- **速度 / 调**：**134 BPM**；建议 D 大调。
- **结构**：前奏（蝉鸣 → 鼓进）→ 主歌一 → 主歌二 → 副歌 → 尾声（烟花声中渐弱，最后停在一个没有解决的和弦上）。
- **编制**：完整乐队：钢琴、电吉他（干净音色）、贝斯、鼓、合成器铺底、弦乐。副歌打开。
- **环境声**：蝉鸣、烟花升空和绽开、远处的人群。
- **AI 风格提示**：
  `uplifting Japanese summer pop rock, 134 bpm, D major, bright yet gentle young female vocal, clean electric guitars, piano, driving drums, synth pads, soaring strings in chorus, cicadas and fireworks ambience, seaside summer night festival, joyful with a hint of longing, ends on an unresolved chord`

### 5. 终章《请听完最后一首歌》 · `finale`

- **剧情**：第 120 天，Live House「余响」的终演。汐站在台上唱两人一起写的歌，主人公弹琴。这是全作的终点。
- **情绪**：从安静的回忆开始，一路积累到全作最大的高潮；最后一段放慢，像一个人把话慢慢说完。
- **速度 / 调**：**142 BPM**，**最后一段（尾声）放慢到 118 BPM**（游戏已支持速度变化，请标出变速的小节，变速要一次到位，不要渐慢）；建议 C 大调，最后一次副歌可以升调。
- **结构**：前奏（**序章的两音动机**，钢琴独奏）→ 主歌一 → 主歌二 → 副歌（第三首的「先坐一会儿」在这里回来）→ 尾声（118 BPM，钢琴 + 人声，最后回到两音动机）。
- **编制**：钢琴贯穿全曲；乐队和弦乐逐段加入，副歌全编制，尾声只剩钢琴和人声。
- **环境声**：Live House 现场的空间感、开场前观众的轻微嘈杂，最后一个音之后留 1 秒房间的安静。
- **AI 风格提示**：
  `emotional Japanese piano rock ballad, 142 bpm, C major, young female vocal from soft to powerful, solo piano intro with a simple two-note motif, band and strings building section by section, full climax chorus with key change, final outro slows to 118 bpm with only piano and voice, live house atmosphere, cathartic and bittersweet, hopeful ending`

---

## 三、插曲 6 首（纯器乐）

剧情中途「一起弹」的小曲，不影响结局，比主线短、轻，用来热身、即兴和玩采样。长度 60～90 秒，结构自由（A–B–A 即可），不要人声，节拍要清楚。

| 编号 | 曲名 | 场景 | 速度 | 方向 | AI 风格提示 |
|---|---|---|---|---|---|
| I-1 | 便利店的门铃 | 第一章，商店街 | 128 BPM | 把门铃声做成旋律和节奏，俏皮的 lo-fi 小品 | `playful lo-fi instrumental, 128 bpm, convenience store doorbell chime sampled as melody, toy piano, light beat, cheerful, 75 seconds` |
| I-2 | 潮间带的老唱片 | 第一章，汐的房间 | 96 BPM | 老唱片底噪 + 爵士钢琴，慢摇 | `jazzy lo-fi instrumental, 96 bpm, vinyl crackle, warm upright piano, brushed drums, upright bass, cozy afternoon, 80 seconds` |
| I-3 | 一个人的半首歌 | 第二章，车站旧钢琴 | 84 BPM | 一架有点走音的旧立式钢琴，旋律写到一半就停住 | `solo upright piano instrumental, 84 bpm, slightly detuned old station piano, wistful, melody stops halfway unresolved, 60 seconds` |
| I-4 | 蝉与冰棍 | 第三章，电车里 | 140 BPM | 夏天的轻快小曲，蝉鸣和包装袋的声音当打击乐 | `upbeat summer instrumental, 140 bpm, bright piano and ukulele, cicadas and crinkling wrapper as percussion, train rhythm, carefree, 70 seconds` |
| I-5 | 夜海 | 第三章，夜晚的海边步道 | 88 BPM | 安静的夜，海浪、远处的灯，钢琴和合成器长音 | `calm ambient piano instrumental, 88 bpm, gentle night sea waves, soft synth pads, sparse piano, steady soft pulse, intimate, 80 seconds` |
| I-6 | 后台的练习 | 终章，Live House 后台 | 112 BPM | 上台前的热身：数拍、手指练习，带出序章的两音动机 | `warm-up piano instrumental, 112 bpm, count-in and finger exercises, hint of a simple two-note motif, light backstage ambience, focused and nervous, 60 seconds` |

---

## 四、BGM 7 首（剧情背景音乐）

剧情阅读时循环播放，要低调、不抢台词：音量小、旋律少、没有人声、没有强烈的鼓。每首 1:30～2:30，首尾无缝循环。

| id | 用在 | 方向 | AI 风格提示 |
|---|---|---|---|
| `morning` | 第一、三章的早上；标题（序章进度） | 清晨的海边小城，清爽、刚醒 | `soft morning ambient instrumental, gentle piano and acoustic guitar, light and fresh, seamless loop, no drums, no vocals` |
| `daily` | 第一、三章的日常；标题（第一章进度） | 平常的午后，有点暖、有点懒 | `cozy slice-of-life background music, warm Rhodes and soft guitar, relaxed, gentle, seamless loop, no vocals` |
| `rain` | 第二章；标题（第二章进度） | 雨天的医院、窗边，安静、有点冷 | `quiet rainy day background music, felt piano and soft strings, melancholic, calm, seamless loop, no vocals` |
| `dusk` | 序章、第三章、终章的黄昏；标题（第三章进度） | 黄昏的海，怀念、温柔 | `nostalgic dusk background music, piano with soft string pad, warm and wistful, seamless loop, no vocals` |
| `night` | 第一、三章、终章的夜晚，结局；标题（终章进度） | 夜里两个人说话，安静、亲近 | `intimate night background music, sparse piano and soft synth pad, quiet, tender, seamless loop, no vocals` |
| `spring` | Happy End（春天的海边）、Happy End 之后的标题 | 春天、重新开始，明亮但轻 | `hopeful spring background music, bright piano and light strings, gentle, new beginnings, seamless loop, no vocals` |
| `silence` | 终章与 Bad End 最安静的时刻 | 几乎没有音乐：极稀疏的钢琴单音 + 房间的空气声，留出大量空白 | `near-silent minimal ambient, very sparse single piano notes with long silences, faint room tone, grief and stillness, seamless loop, no vocals` |

---

## 五、到位后我这边做什么

1. 文件放进对应位置，运行 `npm run manifest`，游戏就会改播正式音乐，不再用合成音。
2. 主线按人声和鼓写正式谱面，每首 3 个难度（Easy / Normal / Hard）；插曲写 2～3 个难度。在谱面编辑器里对准首拍偏移。
3. 终章的速度变化按交付时标的小节写进数据。
4. 在 `assets/LICENSES.md` 登记作者和授权。片尾字幕里加上作曲、编曲、作词、演唱的署名。
