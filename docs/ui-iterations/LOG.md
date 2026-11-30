# 局内 UI 自我迭代日志

流程见 `docs/UI_ITERATION.md`。每次运行在末尾追加一条。

| 日期（UTC+8） | 时段 | 画面 | 参考（作品 / 来源） | 改动（提交） | 新方案 |
|---|---|---|---|---|---|
| 2026-11-21 21:30（试跑，先生要求的额外一次） | 18:00 组 | 设置、章节、排行榜、档案、新周目确认弹层、结局 | Grounded、The Last of Us Part II、LEGO Star Wars: The Skywalker Saga、Hades、视觉小说 CG 鉴赏页的通行做法（详见下方） | 弹层标题看不清（修复）、排行榜筛选与设置标签改为潮线、排行榜说明文字更正（`49ac2a3`） | 3 条（档案成就状态、设置预览栏、排行榜「我的成绩」） |
| 2026-11-22 00:05 | 0:00 组 | 剧情：对白、顶栏、选项、文本记录、菜单、章节卡 | Disco Elysium、Oxenfree、Kentucky Route Zero、视觉小说玩家对自动 / 快进的反馈（详见下方） | 亮场景里顶栏看不清（修复）、顶栏按钮改为潮线并在自动 / 快进时流动、文本记录滚动条跟随章节色（`5edf1a0`） | 1 条（文本记录重播语音） |
| 2026-11-22 06:03 | 6:00 组 | 选曲、演奏 HUD、暂停 | osu!、Rhythm Quest、Hi-Fi Rush、节奏游戏玩家对暂停倒数的讨论（详见下方） | 选曲后排卡片的半截标签（修复）、「加速通过」标签改为玫红（`2283270`） | 2 条（终章色调与玫红太近、暂停里快速调判定偏移） |
| 2026-11-22 12:03 | 12:00 组 | 结算（完成 / 失败 / 跳过 / 全 Pure）、结局、成就横幅、提示条 | 节奏游戏结算画面对比、Arcaea、Steam 与 Xbox 的成就提示、片尾设计（详见下方） | 成就横幅改为羽化带子 + 金色潮线（`05234a7`） | 1 条（成就横幅与 Steam 自带提示撞位置） |
| 2026-11-22 18:03 | 18:00 组 | 整页（章节 / 排行榜 / 档案 / 设置）、弹层、跨画面一致性、当天回顾 | Celeste、IGDA 无障碍小组、Game Accessibility Guidelines、Metaphor: ReFantazio（详见下方） | 「现在」标签改为细边标签、选曲页成就横幅避开「演奏 / 加速」（`43c4998`） | 无 |
| 2026-11-23 00:03 | 0:00 组 | 剧情（正式剧本接入后第一次）：配角人影、录音段落、路线选择、对白、文本记录、章节卡 | Firewatch、Gone Home、Ace Attorney、Game Developer 的字幕实践（详见下方） | 录音段落：标记移到名字旁、中日文不再用假斜体、在场人影退后（`891f416`） | 1 条（P8 换日时的日期 / 地点字幕） |
| 2026-11-23 06:03 | 6:00 组 | 选曲、演奏 HUD、暂停；插曲的演奏 / 暂停 / 结果（第一次截图检查） | Deemo、Sayonara Wild Hearts、Melatonin、Xbox 无障碍指南 102（详见下方） | 插曲结果写出新纪录 / 个人最佳、插曲暂停的说明更正（`9b4df16`） | 无 |
| 2026-11-23 12:03 | 12:00 组 | 结算（完成 / 失败 / 跳过 / 全 Pure）、结局画面（两条线的 Happy End、Bad End、结局剧情到结局页的过渡） | Spiritfarer、Cytus II、To the Moon、「游戏结束画面」的设计讨论（详见下方） | 结局页再次打开时淡入顺序正确、英文结局台词的引号与字距（`e969a99`） | 1 条（P9 Happy End 的文字压在 CG 人物脸上） |
| 2026-11-23 18:03 | 18:00 组 | 整页（设置 / 章节 / 排行榜 / 档案）、弹层、跨画面一致性、当天回顾 | Xbox 无障碍指南 112、BugNet 选项菜单、Game Developer 设置清单、Indieklem 界面一致性（详见下方） | 档案的 CG 格改为 3 列，8 格放得进一屏（`382343f`） | 无 |
| 2026-11-25 12:06 | 12:00 组 | 结算（完成 / 失败 / 跳过 / 全 Pure + 成就）、两条线的 Happy End、Bad End、剧情到结局页的过渡 | 节奏游戏结算画面对比页（IIDX、DDR、pop'n music、SDVX、DJMAX RESPECT、太鼓）、Sugary Spire 的评级反应（详见下方） | 英文结局标题字距收窄、两行均分（`d3dd4a0`） | 无 |
| 2026-11-25 18:02 | 18:00 组 | （没有执行：通知送到时我没有接着跑，下一次直接接 0:00 组） | — | — | — |
| 2026-11-26 00:03 | 0:00 组 | 剧情：对白、顶栏、文本记录、选项、菜单、提示条、章节卡、配角人影、录音、换日字幕、路线选择 | 对话框可读性的通行做法（Abratabia 对话 UI 指南、Kotaku 谈难读的游戏文字）；Restless、A Short Hike 对比文章被网络规则挡住（详见下方） | 文本记录打开时收起对话框（`41b4f35`） | 无 |
| 2026-11-26 06:03 | 6:00 组 | 选曲、演奏 HUD、暂停；插曲的演奏 / 暂停 / 结果 | Beat Saber（大按钮）、Spin Rhythm XD（难度加机制不加按键）、Rhythm Quest 开发日志 73、Game Developer「余光 HUD」、Rock Band 3 HUD 分析、osu!mania 连击位置讨论（详见下方） | 连击数字半透明，不再盖住经过的音符（`8f65ce5`） | 无 |
| 2026-11-26 12:00（先生要求的全量一次） | 全部 4 组 | 剧情、选曲与演奏、结算与结局、整页与弹层 | Xbox 无障碍指南 114（设置的实时预览）、PC Gamer 无障碍功能、视觉小说 CG 鉴赏页做法、Persona 5 菜单可读性、Arcaea / Cytus II / Phigros 选曲、视觉小说文本记录的做法（详见下方） | 结局 CG 与片尾期间成就横幅排队、结局页横幅移到右上角（`41b60f8`）；预览脚本两处修正（`fac5877`） | 无 |
| 2026-11-30 08:30 | 夜间（全量，先生要求的全画面审查之后） | 剧情、选曲与演奏、结算与结局、整页（四组全部） | 视觉小说 UI 可读性讨论（itch.io）、osu!mania 连击位置讨论、Game Developer 余光 HUD、Overwolf / NN/g 空状态与图上文字（详见下方） | 连击数移出来谱区、操作提示 8 秒后淡出、排行榜空状态居中 + 统一滚动条、Happy End 白雾减轻、继续标记只留水波；修复超宽屏轨道点击错位（`36810ba`） | 3 条（P12 选项让开汐、P13 加速按钮位置、P14 字号 / 按钮 / 面板统一） |

### 2026-11-21 21:30 试跑 · 整页与弹层

- **参考**（本次只用了搜索结果的文字说明，没有打开截图页；没有网站被挡）：
  - Grounded（Xbox 无障碍指南 XAG 114 引用）：设置列表旁边有一个说明窗口，焦点移到哪一项就解释哪一项。<https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/114>
  - The Last of Us Part II：每个设置都有一句说明，另有按需求一键配置的预设。<https://www.playstation.com/en-us/games/the-last-of-us-part-ii/accessibility/>
  - LEGO Star Wars: The Skywalker Saga：选项分类，并带说明或预览。<https://legogamessupport.wbgames.com/hc/en-us/articles/5203935759507-LEGO-Star-Wars-The-Skywalker-Saga-Accessibility-Options>
  - Hades：图鉴每推进一条就在画面上提示；每个菜单的样式都贴合它展示的内容。<https://medium.com/@Nat.Rowley/how-hades-creates-a-responsive-underworld-915715a7c2a>
  - 视觉小说的 CG 鉴赏页（Ren'Py 社区的通行做法）：未解锁的用统一的占位图，隐藏标题，可给解锁提示。<https://lemmasoft.renai.us/forums/viewtopic.php?p=329174>
  - PC Gamer：设置里通常看不到效果示例，玩家只能在菜单和游戏之间来回切换。<https://www.pcgamer.com/5-often-overlooked-videogame-accessibility-features/>
- **发现**（按影响排序）：
  1. 标题画面是明亮的晨景，文字被设成深色；弹层的深色面板继承了这个颜色，「开始新的周目？」标题几乎看不见。所有在标题画面打开的弹层都有这个问题。
  2. 排行榜的筛选按钮还是 V0.8.3 之前的白色实心块，和其他画面的「潮线 + 晕染」不一致；设置的分类标签是平直的蓝色下划线，也不一致。
  3. 排行榜底部的中文说明写的是「保存在这个浏览器里」，桌面版其实保存在本机文件里（英文、日文已经写对）。
  4. 档案的成就卡片：已解锁和未解锁只靠明暗区分，卡片是方框，和整体风格有距离（写成方案）。
  5. 设置右侧大片空白，文字速度、文字大小等改了以后看不到效果（写成方案）。
  6. 章节页的「现在」标记在标题环境下是实心的浅蓝色块（标题没有章节色调）。下次处理。
- **改动**（`49ac2a3`）：
  - 弹层自己设定浅色文字。
  - 筛选按钮与设置标签：选中时文字提亮，下方出现潮线和淡晕；「加速」筛选用玫红；保留键盘焦点框。
  - 排行榜说明文字改为「保存在这台设备上」。
  - 预览工具的 pages 组补上排行榜、档案和新周目弹层的截图。
- **验证**：85 个测试通过；1920×1080 中文、1366×768 英文截图前后对比，没有溢出、重叠、报错或缺失的译文。对比图见 `docs/ui-iterations/2026-11-21/`。
- **下次建议**：章节页「现在」标记在无章节色调时的配色；档案页长列表的滚动提示。


### 2026-11-22 00:05 · 剧情画面

- **参考**（只用了搜索结果的文字说明，没有打开截图页；没有网站被挡）：
  - Disco Elysium：对白放在一栏里，新内容从下往上推；团队认为文字成栏最好读，背景垫底也帮助了可读性（无障碍评测提到）。<https://gamermatters.com/disco-elysiums-text-box-design-is-inspired-by-how-we-use-computers-and-twitter/>、<https://caniplaythat.com/2021/03/31/disco-elysium-the-final-cut-can-i-play-that-accessibility-review/>
  - Oxenfree：选择对白要像一种能力，而不是在菜单里选一项；选项不按好坏对立来写。<https://www.thumbsticks.com/gdc-17-creating-narrative-gameplay-oxenfree/>
  - Kentucky Route Zero：选项偏「诗意的、表演性的」，而不是道德或策略上的选择。<https://www.pcgamer.com/kentucky-route-zero-interview-choice-and-introspection-in-the-magic-realist-adventure/>
  - 视觉小说玩家的反馈：自动播放比快进「安静」，更需要看得见的提示；快进结束时要提醒。<https://itch.io/blog/689356/polishing-your-release-the-little-features-that-could>
- **发现**（按影响排序）：
  1. 第二章（雨天医院）顶栏的「还剩 60 天」几乎看不见：它用章节色调做文字颜色，雨天的色调是中间调的灰蓝（#98a4b6），叠在明亮的窗户上对比度只有约 1.6:1。开着「自动」时按钮文字也是同样的问题。
  2. 顶栏按钮的选中下划线还是平直的 2px 线，和其他按钮、标签的潮线不一致；「自动」开着时和关着时只差一点颜色，不容易看出还在自动播放。
  3. 文本记录的滚动条固定是浅蓝色，不随章节色调变化。
  4. 已读快进遇到未读文本或选项时已经会停下并提示，符合参考，不用改。
- **改动**（`5edf1a0`）：
  - 顶栏里用章节色调的小字改用提亮后的色调（雨天约 3.6:1），章节色调本身不变。
  - 顶部两个角像镜头暗角一样再压暗一点，文字加一圈柔和的暗晕。先试过在两组文字背后各垫一团暗晕，在天空上像污渍，已放弃。
  - 顶栏按钮改用潮线；「自动」「已读快进」开着时潮线缓缓流动（低演出模式下静止）。
  - 文本记录的滚动条跟随章节色调。
  - 预览工具的剧情组补上「自动」开启时的截图。
- **验证**：85 个测试通过；1920×1080 中文、1366×768 英文截图前后对比，没有溢出、重叠或报错；英文下「缺失」的只有预览里编造的选项文字（不是游戏内容）。对比图见 `docs/ui-iterations/2026-11-22/`。
- **下次建议**：确认其他章节（夏日、终章）的亮场景里顶栏同样读得清；章节卡在 1366×768 英文下长标题的换行。

### 2026-11-22 06:03 · 选曲、演奏 HUD、暂停

- **参考**（只用了搜索结果的文字说明，没有打开截图页；没有网站被挡）：
  - osu!：选曲页按谱面列出长度、BPM、难度星级，信息只服务于「选哪一首、哪个难度」。<https://osu.ppy.sh/wiki/en/Client/Interface>
  - Rhythm Quest（开发日志）：在选关页直接切换难度，不用回到主菜单。<https://ddrkirbyisq.medium.com/rhythm-quest-devlog-73-multiple-difficulties-song-select-menu-0d40f661531e>
  - Hi-Fi Rush：无障碍选项随时可以从暂停菜单进入。<https://support.krafton.com/hc/en-us/articles/52371575035801-Hi-Fi-RUSH-Accessibility-Settings>
  - 节奏游戏玩家与开发者：继续演奏前要有约 3 秒倒数，否则一回来就在曲子中间，来不及找回节奏。<https://itooh.itch.io/sound-horizons/devlog/749469/devlog-11-menus-part-2>
- **发现**（按影响排序）：
  1. 选曲页后排的卡片也显示「已演奏」「加速通过」标签，但被前一张挡住，只剩半截（英文下是 "Playec"、"ayed"）。
  2. 卡片上的「加速通过」是白字，结算和排行榜里加速都是玫红，不一致。
  3. 终章的色调 #f0a8c0（色相 340°）和玫红 #ec7d94（348°）几乎一样，第三章 #c26aa0（323°）也偏近：这两章里按钮、潮线和「加速」是同一类颜色，玫红作为「加速」专用色的意义变弱（写成方案）。
  4. 暂停只有音量；判定偏移要退出到设置才能调（写成方案）。
  5. 继续演奏前已经有 3、2、1 倒数，符合参考，不用改。
- **改动**（`2283270`）：
  - 卡片标签只在当前与相邻两张上显示，更远的淡出。
  - 「加速通过」标签改用玫红。
- **验证**：85 个测试通过；1920×1080 中文、1366×768 英文截图前后对比，没有溢出、重叠、报错或缺失的译文。对比图见 `docs/ui-iterations/2026-11-22/select_card_tags_*.jpg`。
- **下次建议**：演奏中右侧的操作提示（空格 · 天空音符）在亮色背景曲目里的对比度；剩余时间的字号。

### 2026-11-22 12:03 · 结算、结局、成就横幅

- **参考**（只用了搜索结果的文字说明，没有打开截图页；没有网站被挡）：
  - 节奏游戏结算画面对比（多款作品）：全连的庆祝多在最后一个音符时就在演奏画面里出现；结算画面以分数、评级和判定分布为主。<https://tina-otoge.github.io/result-screens>
  - Arcaea：评级与分数分开显示，判定分布可以展开看提前 / 延后的数量。<https://tina-otoge.github.io/result-screens>
  - Steam：成就提示默认在右下角，开发者可以换角落，以免挡住界面；有的游戏会把提示留到合适的时候再弹，以免破坏气氛（社区讨论，不是官方规范）。<https://steamcommunity.com/discussions/forum/1/4299321840545419074/>
  - Xbox：稀有成就用不同的提示样式。<https://www.windowscentral.com/what-new-xbox-rare-achievement-toast-looks-and-sounds>
  - 片尾：可以承接剧情，而不是一张名单（Until Dawn、Batman: Arkham City 等）。<https://gameinformer.com/b/features/archive/2016/11/10/where-credit-is-due-video-game-credits-that-innovate.aspx>
- **发现**（按影响排序）：
  1. 成就横幅是结算页上最后一个硬边的深色方块（渐变底 + 金色边线），和先生之前不喜欢的「大黑块」是同一类东西。
  2. 接入 Steam 后，解锁成就时 Steam 也会在右下角弹出自己的提示，和我们的横幅在同一个角落，可能重叠、重复（写成方案）。
  3. 结算的提前 / 延后数量已经显示在平均偏移下方（FAST / LATE），符合 Arcaea 的做法，不用改。
  4. 结局页的正文叠在明亮的画面上，目前能读；之后换正式美术时要再看一次。
- **改动**（`05234a7`）：成就横幅改为四边羽化的暖色带子，去掉边框，保留星形图标；名字下加一道缓缓流动的金色潮线（低演出模式下静止）。在明亮的 HAPPY 结局画面上也检查过可读性。
- **验证**：85 个测试通过；1920×1080 中文、1366×768 英文截图前后对比，没有溢出、重叠或报错；英文下「缺失」的只有预览里编造的成就名（不是游戏内容）。对比图见 `docs/ui-iterations/2026-11-22/achv_banner_*.jpg`。
- **下次建议**：18:00 回顾时，把今天四次改动放在一起看一遍一致性；结局页正文在 1366×768 英文下的行长。

### 2026-11-22 · 先生确认方案

- 先生确认了 P1–P7（P5、P7 都选了推荐做法，P1–P4 现在就做），已全部实现，提交号见 `PROPOSALS.md` 各条的「状态」。
- 实机截图（测试包，HAPPY 1920×1080 / BAD 1366×768）两条路线都通过，没有报错。
- 实机截图里发现：选曲页上弹出的成就横幅会盖住右下角「加速」的说明文字约 4 秒（Steam 上运行时 Steam 的提示也在这个角落）。留给下次 6:00 选曲组处理。

### 2026-11-22 18:03 · 整页、弹层与当天回顾

- **参考**（只用了搜索结果的文字说明，没有打开截图页；没有网站被挡）：
  - Celeste：辅助模式的说明文字不居高临下，被无障碍指南当作好例子；开启后存档标记为「辅助」，暂停菜单里可以随时调整。<https://gameaccessibilityguidelines.com/celeste-assist-mode>
  - IGDA 无障碍小组：系统提示不能盖住字幕等重要内容。<https://igda-gasig.org/?p=1419>
  - Game Accessibility Guidelines：重要的临时信息不要放在玩家视线之外。<https://gameaccessibilityguidelines.com/avoid-placing-essential-temporary-information-outside-the-players-eye-line/>
  - Metaphor: ReFantazio 的界面设计：界面要和游戏世界连在一起，而不是另起一套。<https://www.gamesradar.com/games/jrpg/the-lead-ui-designer-on-metaphor-refantazio-had-never-designed-for-a-game-before-he-just-rolled-up-and-made-some-of-the-best-ui-ive-ever-seen-in-a-jrpg>
- **发现**：
  1. 选曲卡片和章节时间线上的「现在」是实心色块，其他标签（难度、ALL PURE、已演奏）都是深色底 + 细边。
  2. 选曲页上弹出的成就横幅会盖住「加速」的说明文字约 4 秒（上午实机截图里发现）。
  3. 排行榜的关卡下拉框在英文下会截断（"Prologue You Heard My So…"）。下拉框打开后能看全，留到下次。
- **改动**（`43c4998`）：「现在」标签改为深色底 + 色调文字 + 细边；选曲页上成就横幅升到「演奏 / 加速」上方。
- **验证**：86 个测试通过；1920×1080 中文、1366×768 英文 / 日文截图前后对比，并检查横幅与「演奏 / 加速」不重叠；没有报错或缺失的译文。对比图见 `docs/ui-iterations/2026-11-22/now_tag_chapter.jpg`、`select_achv_banner_en.jpg`。
- **当天回顾**：
  - 今天五轮自我迭代（含试跑）的改动：弹层标题、排行榜 / 设置标签、剧情顶栏、选曲卡片标签、成就横幅、「现在」标签。各画面的按钮、标签、提示现在都是「文字 + 潮线 / 细边 + 晕染」一种语言。
  - 先生确认的 P1–P7 已全部实现（见 `PROPOSALS.md`）。
  - 仍待处理：排行榜下拉框截断；剧本转入游戏后的剧情画面（新背景、配角人影、录音段落）需要重新检查一轮。
- **下次建议**：0:00 剧情组。剧本还没转入游戏，先检查现有剧情画面在三种语言下的长句换行。

### 2026-11-23 00:03 · 剧情画面（正式剧本接入后）

- **参考**（只用了搜索结果的文字说明，没有打开截图页；没有网站被挡）：
  - Firewatch：Delilah 只以无线电里的声音出现，从不露面；能回话时屏幕左边弹出一个只给玩家看的小无线电图标。原则：看不见的说话人要有一个**贴近视线**的明确提示。<https://www.gamedeveloper.com/design/how-firewatch-s-ui-enhances-player-immersion>、<https://www.pcgamer.com/best-writing-2016-firewatch>
  - Gone Home：录音日记的字幕大而清楚、对比度高，和游戏里的其他文字分开处理；可以在菜单里重听。原则：录音是另一层声音，要和「此刻在场的人说话」区分开。<https://www.familygamingdatabase.com/accessibility/Gone+Home>、<https://mechanicsofmagic.com/?p=54097>
  - Ace Attorney：每一段开头打出日期、时间与地点；对白框按「一眼能读完」来定长度。原则：换了时间地点时给玩家一个明确的停顿。<https://www.nintendo.co.uk/Iwata-Asks/Iwata-Asks-Professor-Layton-vs-Phoenix-Wright-Ace-Attorney/Professor-Layton-vs-Phoenix-Wright-Ace-Attorney/2-Ace-Attorney-Born-from-a-Backlash/2-Ace-Attorney-Born-from-a-Backlash-850346.html>、<https://en.wikipedia.org/wiki/Ace_Attorney>
  - Game Developer《How to do subtitles well》：高对比度；字幕切换之间留约 1/4 秒。<https://www.gamedeveloper.com/audio/how-to-do-subtitles-well-basics-and-good-practices>
  - 搜了 13 Sentinels: Aegis Rim 的日期 / 角色标题，结果里没有界面说明，没有采用。
- **新增预览**：`tools/ui-preview/shots.cjs` 加了 `story2` 组（配角人影说话、路线选择、Bad End 的录音段落），之前的剧情组是剧本接入前写的，截不到这些。
- **发现**（按影响排序）：
  1. 录音段落（Bad End）：说话人是「汐」，但画面上站着许静禾的人影，而且是全亮的，紧挨着名字，看起来像是人影在说话。
  2. 「录音」标记放在对白框最右边，离名字很远，小而淡，读对白时容易漏掉。样式表的注释本来写的就是「名字旁的小标记」。
  3. 录音的文字用了斜体：中文、日文字体没有斜体，浏览器把字形硬拉斜，看起来廉价。英文按字幕惯例用斜体表示画面外的声音，是对的。
  4. 配角人影说话、文本记录、路线选择、章节卡在两种分辨率下没有问题。
- **改动**（`891f416`）：
  - 名字和「录音」标记放进同一行（`index.html` 的 `.dlg-head`），标记紧跟在名字后面。
  - 录音文字：中文 / 日文改为正体，颜色向章节色调略偏一点；英文保留斜体。
  - 录音进行时，在场的人影退到 55% 不透明度（试过 40%，人影透出背后的空椅子，像鬼影，在 Bad End 里容易误读，已放弃）。
- **验证**：102 个测试通过；1920×1080 中文、1366×768 英文前后截图对比：普通对白的名字行逐像素相同，没有溢出、重叠或报错；英文下「缺失」的只有还没翻译的剧本台词（已知）。对比图见 `docs/ui-iterations/2026-11-23/`。
- **新方案**：P8 换日时的日期 / 地点字幕（见 `PROPOSALS.md`）。
- **下次建议**：6:00 选曲组：插曲（`mode:'interlude'`）的演奏 HUD 和结果弹层还没有截图检查过，预览工具要加一组。

### 2026-11-23 06:03 · 选曲、演奏 HUD、暂停（含插曲）

- **参考**（只用了搜索结果的文字说明，没有打开截图页；没有网站被挡）：
  - Deemo：故事放在曲与曲之间，每首曲子揭开故事的一小块；剧情可以跳过、只弹曲子。<https://kotaku.com/a-remarkable-rhythm-game-with-a-touching-tale-to-tell-1468544402>、<https://en.wikipedia.org/wiki/Deemo>
  - Sayonara Wild Hearts：每关结束给铜 / 银 / 金评级，成绩高低都能继续下一关；评级目标让人愿意回去重玩。原则：低风险的段落也要给「再来一次」一个目标，但不拦住故事。<https://www.gamespew.com/2019/09/sayonara-wild-hearts-review/>、<https://blog.playstation.com/2019/12/26/editors-choice-sayonara-wild-hearts-defies-music-game-boundaries/>
  - Melatonin：练习段有节拍圈、节拍器和按键提示，正式段拿掉这些辅助；界面尽量少。<https://www.gamesradar.com/have-you-tried-finding-your-rhythm-across-dreamy-levels-in-melatonin>、<https://www.gamedeveloper.com/design/finding-the-beat-through-environmental-cues-in-the-rhythm-game-melatonin>
  - Xbox 无障碍指南 102（对比度）：对比度按背景里最不利的部分来量；背景亮时用深色描边或阴影。<https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/102>
- **新增预览**：`tools/ui-preview/shots.cjs` 加了 `il` 组（插曲演奏、暂停、结果弹层的「首次记录」与「个人最佳」两种状态）；预览副本的 `__dev` 多暴露了 `showInterludeResult`。
- **发现**（按影响排序）：
  1. 插曲结果只有分数和评级，不说是不是新纪录，也不写个人最佳；「再来一次」没有目标。正式结算里有新纪录标签和与个人最佳的分差。
  2. 插曲的暂停写着「暂停期间不计时。」——这句只对剧情演奏有意义（有效用时），插曲本来就不计时。
  3. 演奏右侧的按键提示是淡粉色：这是引擎里天空音符 / 天空判定线的颜色，不是界面的玫红（`--c-rose`），不违反「玫红只表示加速」。它画在深色地面上，两个章节色调下都读得清，不用改（上次的下次建议）。
  4. 选曲页、普通演奏、暂停的判定偏移在两种分辨率下没有问题。
- **改动**（`9b4df16`）：
  - 插曲结果：刷新纪录时分数旁出现金色「新纪录 / 首次记录」标签（与正式结算同一个样式），否则写出「个人最佳」。
  - 插曲暂停的说明改为「插曲不影响周目与结局。」（已有译文）。
- **验证**：102 个测试通过；1920×1080 中文、1366×768 英文前后截图对比，没有溢出、重叠或报错；英文下「缺失」的只有插曲标题和章节简介（剧本内容，还没有翻译，已知）。对比图见 `docs/ui-iterations/2026-11-23/0600_interlude_before_after.jpg`（上排改前，下排改后；右下是「个人最佳」状态）。
- **下次建议**：12:00 结算组：插曲结果是弹层，正式结算是整页，两者的评级字号与留白可以再对齐一次；检查结局剧情播完后进入结局画面的过渡。

### 2026-11-23 12:03 · 结算、结局画面

- **参考**（只用了搜索结果的文字说明，没有打开截图页；没有网站被挡）：
  - Spiritfarer：主创说想用「温暖、安静、缓慢」的方式谈告别；评论说每个角色的告别不完全是悲剧，底下有希望。原则：结局页要一层一层地展开，不要一下子全摆出来。<https://gamedeveloper.com/design/inside-the-thoughtful-design-of-thunder-lotus-i-spiritfarer-i->、<https://news.xbox.com/en-us/2025/06/11/at-fates-end-spiritfarer-xbox-games-showcase/>
  - Cytus II：结算画面上，角色按评级说不同的话；剧情靠角色的进度一段一段解锁。和我们每章汐在结算里的一句话是同一种做法，不用改。<https://cytus.fandom.com/wiki/Hans>、<https://www.wikipedia.org/wiki/Cytus>
  - To the Moon：片尾之后还有一段收尾场景（搜索结果里只有剧情描述，没有界面说明）。<https://www.Wikipedia.org/wiki/To_The_Moon>
  - 「游戏结束画面」的设计讨论：失败后要能马上重来，画面不要停在失败上；有的游戏干脆不出现失败页。<https://gamedeveloper.com/design/alternatives-to-the-game-over-screen>、<https://giantbomb.com/wiki/Concepts/Game_Over>。我们的失败页已经把「再试一次」放在最前面，并给出原因与建议，不用改。
- **新增预览**：`tools/ui-preview/shots.cjs` 加了 `end` 组（恋人线 / 闺蜜线的 Happy End、Bad End、结局剧情最后一句到结局页的过渡）。原来 `pages` 组里的 `showEnding()` 在 0.8.4 以后会先播结局剧情，截不到结局页本身。
- **发现**（按影响排序）：
  1. 同一次游戏里第二次打开结局页（例如回到标题后按「继续」），结尾一句、统计和按钮会立刻出现，而汐的台词还在一句一句淡入，顺序乱了。原因是这三块是固定元素，淡入动画只播第一次。
  2. Happy End（恋人线）的标题与台词正好压在 CG 里汐的脸上：「The Last Melody」横过她的眼睛（写成方案 P9）。闺蜜线没有 CG，只有背景，没有这个问题。
  3. 英文结局页：汐的台词还是用「」括起来（剧情对白在英文下用 “ ”）；结尾一句沿用中文的大字距（0.3em），英文小写被拉散。
  4. 结算（完成 / 失败 / 跳过 / 全 Pure）在两种分辨率下没有问题；失败页的「再试一次」在最前，符合参考。
- **改动**（`e969a99`）：
  - 每次打开结局页都重播这三块的淡入动画。
  - 英文：结局台词改用 “ ”，结尾一句字距收到 0.1em（与已有的英文按钮、结算文字的字距调整一致）。
- **验证**：102 个测试通过；1920×1080 中文、1366×768 英文前后截图对比：完全展开后的结局页与结算页布局不变（只有动画相位不同）；没有溢出、重叠或报错；英文下「缺失」的只有预览编造的成就名和还没翻译的结局剧情（已知）。对比图见 `docs/ui-iterations/2026-11-23/1200_ending_before_after.jpg`（左改前，右改后）。
- **新方案**：P9（见 `PROPOSALS.md`）。
- **下次建议**：18:00 回顾：今天四轮的改动放在一起看一致性；P8、P9 等先生决定。

### 2026-11-23 18:03 · 整页、弹层与当天回顾

- **参考**（只用了搜索结果的文字说明；没有网站被挡）：
  - Xbox 无障碍指南 112：分页切换键统一，焦点到最后一项后回到第一项。<https://devdocs.xbox.com/gaming/accessibility/xbox-accessibility-guidelines/112>
  - BugNet《How to design a good options menu》：设置尽量即时生效、即时预览（我们的设置预览已经这样做）。<https://bugnet.io/blog/how-to-design-a-good-options-menu>
  - Game Developer 设置清单：开始游戏前就能进设置、鼠标和手柄都能用、暂停里能改设置（我们都有）。<https://gamedeveloper.com/design/create-better-game-settings-options-handy-checklist->
  - Indieklem《How to keep your interface consistent》：同一种按钮形状、图标风格、大小统一。<https://indieklem.substack.com/p/7-how-to-keep-your-interface-consistent>
- **发现**：
  1. 档案的 CG 格：加入闺蜜线结局 CG 后变成 8 格，2 列时最后一行掉出一屏（1920×1080 与 1366×768 都是）。
  2. 当天回顾：剧情顶栏改成图标后，整页的「‹ 返回」仍是文字按钮——整页空间充足、只有一个按钮，文字更清楚，保持不变；演奏的暂停键本来就是图标，与剧情顶栏一致。
  3. 设置、章节、排行榜在两种分辨率下没有问题；英文下「缺失」的只有还没翻译的剧本文字（已知）。
- **改动**（`382343f`）：CG 格改为 3 列，8 格三行放得下，下面的「曲目记录 / 足迹」露出标题，提示还能往下滚。
- **当天回顾**：今天的改动——录音段落；插曲结果；结局页（后来改为片尾滚动，P9）；换日字幕（P8）；人影比例、说话人高亮与上跳；剧情立绘留白与三分法站位；顶栏图标；Bad End 背景；手机消息画面示例（P10，待确认）。
- **验证**：106 个测试通过；对比图 `docs/ui-iterations/2026-11-23/1800_archive_cg_grid.jpg`（左改前，右改后）。
- **下次建议**：0:00 剧情组：检查站位移动与说话人上跳在真实剧情里的节奏（配角频繁进出的场景，如 2-3）。

### 2026-11-25 12:06 · 结算、结局画面

- **参考**：
  - [节奏游戏结算画面对比](https://tina-otoge.github.io/result-screens)：判定明细常收在按钮后面（pop'n music、DJMAX RESPECT、Lanota）；角色按通关 / 评级给反应（pop'n music 胜负、太鼓开心 / 难过、SDVX 只在 AAA 以上出现）；IIDX 的背景随评级变化。我们的结算已经把汐的一句话按评级换，判定明细直接平铺，屏幕放得下，不需要再收起。
  - [Sugary Spire 的评级页](https://sugaryspire.wiki.gg/wiki/Ranks)：每个评级配一个角色反应——同上，已有。
  - Rhythm Doctor、Muse Dash 的结算没有找到可用的文字说明（搜索结果是其他游戏），不计入。
- **发现**：
  1. 英文 Happy End 片尾标题「Spring Will Still Come」沿用中文的 0.24em 字距，在 1366 和 1920 下都被挤成两行，「Come」单独掉到第二行；字距也让标题整体略偏左（末字后面多出一段字距）。
  2. 其余画面（结算三种状态、成就横幅、Bad End、闺蜜线结局）两种分辨率、中英文都没有溢出、重叠或报错。英文下「缺失」的只有预览编造的成就名和还没翻译的结局剧情（已知）。
- **改动**：结局标题加 `text-indent` 抵消末尾字距、`text-wrap:balance`；英文字距收到 0.1em。中文画面不变。
- **验证**：107 个测试通过；对比图 `docs/ui-iterations/2026-11-25/1200_end_title_before_after.jpg`。
- **下次建议**：片尾加入制作人员名单后（先生之后提供），再检查长名单的滚动速度与英文职位名的换行。

### 2026-11-26 00:03 · 剧情画面

- **参考**：
  - [Abratabia：对话 UI](https://abratabia.com/game-ui-design/dialogue-ui.php)、[Kotaku：难读的游戏文字](https://kotaku.com/the-problems-with-illegible-text-in-video-games-and-som-1825018305)：不管背后是什么画面，文字和它的底都要保持对比；半透明底配复杂背景是最常见的问题。
  - 想看的 Game Developer 上 Restless 的对话 UI 文章、A Short Hike 与 Arranger 的对话对比文章：`www.gamedeveloper.com`、`vghpe.github.io` 被网络规则挡住，没有绕过，只用了搜索结果里的标题。Coffee Talk、Venba 的对话框没有找到可用的资料。
- **发现**：
  1. 文本记录的面板只盖住画面中间，左边露出被切开的半句台词（例如「再拉」），像是面板压在对话框上。记录里本来就有这句，下面的对话框没有必要留着。
  2. 前天改的身高让陈砚舟的人影头顶升到了顶栏的日期条后面；顶栏是浅色字、人影是深色，对比反而更好，不用改。
  3. 英文下「缺失」的都是剧本内容（台词、地点、配角名字，等剧本翻译）和预览编造的提示条文字，界面文字没有缺。
- **改动**：文本记录打开时对话框淡出（0.2 秒），关掉后回来；菜单、选项、路线选择等其他弹层不受影响。只用 CSS（`:has`），不改脚本。
- **验证**：107 个测试通过；在预览里实测对话框不透明度：打开记录前 1、打开时 0、关闭后 1；1920×1080 中文、1366×768 英文截图没有溢出、重叠或报错。对比图 `docs/ui-iterations/2026-11-26/0000_log_before_after.jpg`。
- **下次建议**：配角立绘到位后，重看多人同屏时的说话高亮与站位。

### 2026-11-26 06:03 · 选曲、演奏 HUD、暂停（含插曲）

- **参考**（都只看到搜索结果的文字；Game Developer 网站被网络规则挡住，没有打开原文）：
  - [Game Developer：为余光设计 HUD](https://gamedeveloper.com/design/perceiving-without-looking-designing-huds-for-peripheral-vision)：节奏游戏里眼睛盯着中间一小块，其他信息要能用余光读。
  - [osu! 论坛：连击数字在轨道上](https://osu.ppy.sh/community/forums/posts/2916340)：玩家要求把压在轨道上的连击数字移到一边。
  - [Rock Band 3 HUD 分析](https://gamedeveloper.com/design/rock-band-3-hud-analysis)：分数离谱面太远时读不到。
  - [Rhythm Quest 开发日志 73](https://ddrkirbyisq.medium.com/rhythm-quest-devlog-73-multiple-difficulties-song-select-menu-0d40f661531e)（选关页直接换难度，我们已经有）、[Beat Saber](https://Www.Wikipedia.org/wiki/Beat_Saber) 的大按钮、[Spin Rhythm XD](https://uploadvr.com/spin-rhythm-xd-vr-review)（难度靠加机制）——选曲页已经符合，不用改。
- **发现**：
  1. 连击数字和判定字（「15 / PURE」）是实心白字，正好压在轨道中段、音符经过判定线之前的位置；连拍截图里点击音符从数字下面经过时被盖住一角（长按音符的头画在数字上面，不受影响）。
  2. 选曲、暂停、插曲结果两种分辨率、中英文都没有溢出、重叠或报错。英文下「缺失」的只有插曲标题、章节简介（剧本内容，已知）。
- **改动**：连击与判定字整体不透明度 0.6，数字仍然看得清，后面的音符透得出来。位置不变（移到一边会改变演奏画面的布局，不在小改动的范围内）。
- **验证**：107 个测试通过；演奏中连拍 16 帧对照（同一帧先实心、再半透明）；1920×1080 中文、1366×768 英文截图。对比图 `docs/ui-iterations/2026-11-26/0600_combo_before_after.jpg`。
- **下次建议**：正式谱面到位后，看密集段落里连击数字是否还碍事；如果仍碍事，再考虑写方案（移到判定线下方或两侧）。

### 2026-11-26 12:00 · 全量（四组画面全部）

先生要求：定时任务从每天四次改为每天 0 点一次、每次全量；今天只做中午这一次全量。

- **参考**（搜索结果文字）：
  - 整页：[Xbox 无障碍指南 114](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/114)（设置旁边实时预览改动的效果）、[PC Gamer：常被忽略的无障碍功能](https://www.pcgamer.com/5-often-overlooked-videogame-accessibility-features/)（没有预览时玩家要在菜单和游戏间来回切换）——我们的设置预览栏已经做到；视觉小说 CG 鉴赏页（[Ren'Py 文档](https://translations.launchpad.net/renpy-doc/6.16/+pots/rooms/de)、[独立游戏开发日志](https://erodhcandc.itch.io/wings-of-angels/devlog/499569/wings-of-angels-now-has-a-working-cg-gallery-and-more)）：结局各解锁一张 CG、按路线锁定的格子会让玩家困惑——我们的占位格不剧透、两条线的结局 CG 各有一格。
  - 结算与结局：[Persona 5 菜单可读性](https://www.pcgamer.com/games/rpg/persona-series-director-says-atluss-flashy-menus-are-actually-really-annoying-to-design)（华丽的菜单一开始难以阅读，花了很多时间调）。
  - 选曲：Arcaea、Cytus II、Phigros（[Arcaea](https://en.wikipedia.com/wiki/Arcaea)、[Phigros 曲目](https://zh.moegirl.org.cn/Phigros/%E6%9B%B2%E7%9B%AE%E5%88%97%E8%A1%A8)）：封面为主、未解锁曲目要说明条件——我们的「未到达 / 已演奏 / 加速通过」标签已经有。
  - 剧情：视觉小说的文本记录（[itch.io 的 VN 界面与无障碍](https://itch.io/blog/895918/visual-novel-ui-and-accessibility)、[Dialog History 开发日志](https://nqn.itch.io/flies-flies-flies/devlog/545895/dialog-history)）：玩家走神时靠记录补读——今天 0 点已改记录打开时收起对话框。
- **发现**：
  1. **结局时弹成就横幅**：最终演奏和结局一起解锁的成就，横幅会弹在结局 CG 上、跟着片尾一起出现；片尾结束后，右下角的横幅正好压住「开始新的周目」按钮。
  2. 预览脚本的两处问题（不是游戏问题）：整页组截到了上一组留下的暂停弹层（已修，`fac5877`）；多组一起截时选曲会被前面的组改成「已演奏 / 未到达」，演奏截不到——写进 `docs/UI_ITERATION.md`：`sel,play,il` 单独截。
  3. 其余画面（剧情 18 张、选曲 / 演奏 / 插曲 9 张、结算 4 张、结局 11 张、整页 7 张、按钮 13 张，各两种分辨率）没有溢出、重叠或报错；英文下「缺失」的都是剧本内容（等剧本翻译）和预览编造的文字。
- **改动**：成就横幅在结局页的 CG 与片尾滚动期间排队，片尾结束（或跳过）后再依次弹出；结局页的横幅改到右上角。结算页等其他画面不变。
- **验证**：107 个测试通过；预览里实测：片尾滚动中横幅不显示，按 Enter 跳过后显示（1920×1080 中文、1366×768 英文）。对比图 `docs/ui-iterations/2026-11-26/1200_achv_ending_before_after.jpg`。
- **今天的回顾**：0 点文本记录收起对话框、6 点连击数字半透明、12 点结局的成就横幅；没有新方案。
- **下次建议**（明晚 0 点起每天一次全量）：片尾加入制作人员名单后看长名单；正式谱面到位后看连击数字。

### 2026-11-28 00:06 · 界面全量（四组）

- **参考**：Ren'Py 社区的说话人高亮做法（[auto-highlight 讨论](https://wattson.itch.io/renpy-auto-highlight/comments?before=4)、[暗化而不是变透明](https://itch.io/post/11601954)、[暗化太弱看不出](https://itch.io/post/1907094)）、[Of Sense and Soul 的立绘演出](https://forsythiaproductions.itch.io/of-sense-and-soul/devlog/480454/sprites-camera-action-vn-cinematography-in-of-sense-and-soul)、眨眼与待机动作的做法（[Easy blinking for Ren'Py](https://feniksdev.itch.io/easy-blinking-for-renpy)、[Blinking System](https://megmourant.itch.io/blinking-system)）。我们没说话的配角用降亮度（不是半透明）、汐有眨眼帧，已经符合。
- **发现**：配角立绘换表情时是直接换图，一下子跳过去；汐换表情有交叉淡入，两边不一致。其余画面（剧情 18 张、选曲 / 演奏 / 插曲 9 张、结算 4 张、结局 11 张、整页 7 张、按钮 13 张，各两种分辨率）没有溢出、重叠或报错；英文下「缺失」的都是剧本内容。
- **改动**：配角换表情 / 服装时新图叠在上面淡入 0.25 秒，再移除旧图；连续换只保留最后一张；低演出模式直接换。
- **验证**：110 个测试通过；预览里实测陈砚舟 neutral → smile：120 ms 时两张叠着、新图在淡入，600 ms 后只剩 smile；连续两次换最后是 sad，没有报错。
- **下次建议**：剧本作者给配角台词补上表情后，再看一次多人同屏时的换表情节奏。

### 2026-11-29 02:36 · 界面全量（夜间任务，和音乐手写合并后第一次）

- **参考**：节奏游戏的选曲试听（[osu! 选曲音频过渡 PR](https://github.com/ppy/osu/pull/37022)：试听点要避开淡入、减少两首重叠；[Rhythm Quest 开发日志 19](https://ddrkirby.com/rhythm-quest/devlog/19.html)：试听用单独的片段）；视觉小说音乐室（[Ren'Py 扩展音乐室](https://feniksdev.itch.io/extended-music-room-for-renpy)、[Game & Watch Gallery 音乐室](https://www.mariowiki.com/Music_Room)）。
- **发现**：
  1. 片尾滚动里新加的钢琴采样署名（CC BY 3.0）沿用了制作名单的 0.3em 宽字距，英文 1366×768 下一行几乎顶满，授权网址那一行会挤出画面。
  2. 其余 63 张截图（四组，两种分辨率）没有溢出、重叠或报错；英文下「缺失」的都是剧本内容。
  3. 档案里没有地方重听音乐 —— 会改变档案布局，写成方案 P11（音乐室），等先生确认。
- **改动**：署名单独一段：小一号、正常字距、可以换行，网址去掉 `https://`。
- **验证**：112 个测试通过；对比图 `docs/ui-iterations/2026-11-29/credit_license_before_after.jpg`。

## 已看过的参考

（每次把看过的作品与来源追加在这里，之后优先选没看过的。）

- 2026-11-21：Grounded（设置说明窗口）、The Last of Us Part II（设置说明与预设）、LEGO Star Wars: The Skywalker Saga（分类与预览）、Hades（图鉴进度提示）、Ren'Py 视觉小说的 CG 鉴赏页（通行做法，不是某一款作品）
- 2026-11-22：Disco Elysium（对白栏与可读性）、Oxenfree（选项的设计）、Kentucky Route Zero（诗意的选项）、视觉小说玩家对自动 / 快进的反馈（社区讨论，不是某一款作品）
- 2026-11-22：osu!（选曲信息）、Rhythm Quest（选关页切换难度）、Hi-Fi Rush（暂停里的无障碍选项）、Sound Horizons 开发日志（继续前的倒数）
- 2026-11-22：节奏游戏结算画面对比（多款）、Arcaea（判定分布展开）、Steam / Xbox 的成就提示、片尾设计（Until Dawn、Batman: Arkham City）
- 2026-11-22：Celeste（辅助模式说明）、IGDA 无障碍小组（提示位置）、Game Accessibility Guidelines（视线范围）、Metaphor: ReFantazio（界面与世界相连）
- 2026-11-23：Firewatch（看不见的说话人）、Gone Home（录音日记字幕）、Ace Attorney（日期与地点开场）、Game Developer 字幕实践（通行做法）
- 2026-11-23：Deemo（曲与故事交替）、Sayonara Wild Hearts（评级与重玩）、Melatonin（练习与少界面）、Xbox 无障碍指南 102（对比度，通行做法）
- 2026-11-23：Spiritfarer（告别的节奏）、Cytus II（结算里角色按评级说话）、To the Moon（片尾后的收尾）、游戏结束画面的设计讨论（通行做法）
- 2026-11-23：Xbox 无障碍指南 112（分页与焦点）、BugNet 选项菜单、Game Developer 设置清单、Indieklem 界面一致性
- 2026-11-30：itch.io 视觉小说 UI 与无障碍、nomnomnami VN UI 指南、osu!mania 连击位置讨论、Game Developer「Perceiving Without Looking」、Overwolf 空状态指南、NN/g「Text Over Images」、Smashing Magazine 图上文字（第 2 部分）
- 2026-11-29：osu! 选曲音频过渡、Rhythm Quest 开发日志 19、Ren'Py 扩展音乐室、Game & Watch Gallery 音乐室
- 2026-11-26：Xbox 无障碍指南 114、PC Gamer 无障碍功能、Ren'Py CG 鉴赏、Persona 5 菜单可读性、Arcaea / Cytus II / Phigros 选曲、VN 文本记录
- 2026-11-26：Game Developer 余光 HUD、Rock Band 3 HUD 分析、osu!mania 连击位置讨论、Rhythm Quest 开发日志 73、Beat Saber、Spin Rhythm XD
- 2026-11-26：Abratabia 对话 UI 指南、Kotaku 难读文字（通行做法）；Restless、A Short Hike 文章被挡；Coffee Talk、Venba 没找到资料
- 2026-11-25：节奏游戏结算画面对比页（IIDX、DDR、pop'n music、SDVX、DJMAX RESPECT、太鼓、Lanota）、Sugary Spire 评级反应；Rhythm Doctor、Muse Dash 没找到资料

## 2026-11-23 · 人物身高（先生交给我定）

- 定为：汐 158 cm、许静禾 156 cm、陈砚舟 170 cm、林知衡 174 cm（主人公只在 CG 里：男 172 / 女 162）。规格写进 `docs/CAST_SPRITES.md`、`docs/ART_ASSETS.md`。
- 剧情画面：所有人同一比例尺、同一条地面线。为了让最高的林知衡头顶也留出约 5% 的空间，汐的立绘缩小约 5%（高度 108% → 103%），头顶从约 10% 降到约 15%；人影按身高错开头顶。
- 修复：三位配角同屏时（剧本里有一场 林知衡、许静禾、陈砚舟同时在场），左后的第三个人影 `z-index:-1` 掉到了背景后面看不见；`.npcs` 加 `isolation:isolate`。
- 对比：`2026-11-23/heights_before_after.jpg`（1920×1080；1366×768 也看过）。

### 2026-11-29 · V0.9「夜潮玻璃」（先生要求的界面重做）

- **先生的要求**：章节卡（「关卡图」）全部重画，要有专门的背景、章节文字也重画；各种框框要改；侧边栏、深色模式、玻璃界面、微交互都要重新优化。
- **标记**：在先生的 6 张截图上标号，写成清单 `docs/ui-iterations/REDESIGN.md`（标注图在 `redesign/`，`bc534ee`）。
- **章节卡**：白纸改为深色——本章场景虚化压暗、本章色晕光、竖排标题放进玻璃竖条，逐字浮现（`9f4257b`）。专门的背景与标题美术字的要求写进 `docs/art-briefs/CHAPTER_CARDS.md`（7 张卡），到位后自动换上；现在是临时版。
- **整页与弹层**：设置、档案改为左侧侧边栏 + 玻璃面板（档案一次显示一类，不再三栏两排、底部被截）；自定义下拉框、输入框、滑条、开关；弹层、提示条改为玻璃；继续标记换成小三角 + 水波。规则写进 `docs/UI_DESIGN.md` 末尾与 `docs/DESIGN_TOKENS.md`。
- **修复**：章节卡拆字动画让英文按单字查翻译（「春」「天」查不到），改为先翻译整句再拆；英文侧边栏放宽到 15.5em，进度数字不换行；新增「档案分类」的三语翻译。
- **验证**：116 个测试；预览截图 1920×1080、1366×768、英文；对比图 `2026-11-29/v09_*_before_after.jpg`；测试包两条结局。
- **没有改**：剧情对白带、演奏 HUD、结算、暂停带子（不在这次范围）；加速仍只用玫红。

### 2026-11-29 · 全屏黑边与窗口比例（先生反馈）

- **问题**：舞台锁定 16:9，全屏或窗口比例不同时，两侧或上下是黑边，画面像被割开。
- **改动**：舞台铺满窗口，字号按窗口里最大的 16:9 区域计算（16:9 时不变）；演奏轨道宽度按同一区域计算；整页内容在超宽屏上居中；CG 改为整张不裁切 + 同图虚化铺满边缘（变量里的 `url()` 要写绝对地址，否则按样式表位置解析成 404）。
- **预览脚本**：`shots.cjs all` 以前会因为前面画面组留下的状态（周目已完成、剧情还在进行）在演奏、按钮组中断。改为在共用的 `setResults` 里重置周目，章节卡组放到最后，演奏组固定选中第三章。
- **验证**：116 个测试；`shots.cjs all` 在 2560×1080、1920×1200、1280×1024、1920×1080 各 83 张，无报错；测试包两条结局（21:9、16:10）。

### 2026-11-30 08:30 · 界面全量（夜间任务，接在先生要求的全画面审查之后）

- **参考**：视觉小说顶栏只做次要信息、亮背景要保证对比（itch.io 的 VN UI 讨论）；节奏游戏的连击数不要压在音符飞来的轨道上，可以移到侧边（osu!mania 社区讨论、街机的可选位置）；空状态要说清楚现在是什么情况、下一步做什么，放在内容中间（Overwolf 指南）；图上的浅色字靠局部渐变保证对比，不要整幅加雾（NN/g、Smashing Magazine）。只借鉴原则，参考截图不进仓库。
- **截图**：1920×1080 中文、1366×768 英文，四组全部（`shots.cjs`）；连击数另看 2560×1080。英文下「缺失」的都是剧本正文（翻译未做，ASSET_TODO I3）。
- **改动**：
  1. 剧情：继续标记只留水波，去掉上下浮动（两个循环动画叠加，Codex S4 / 审查）。
  2. 演奏：连击数从轨道中央移到轨道右侧，按 16:9 单位定位（审查 R3）；天空 / 音弧操作提示只在每首前 8 秒显示，之后 1.5 秒淡出（R4）。不改判定、时钟、谱面。
  3. 结局：Happy End 底部白色渐变从「48% 处 82%」改为「24% 以下透明、74% 处 80%」，整幅白遮罩 30% → 16%，两人牵手的位置露出来（R16）。
  4. 整页：排行榜空状态放到内容区中间；表格滚动条改成和档案、弹层一样的细滚动条（R12、R-d）。
  5. 修复：画面铺满窗口后，超宽屏上鼠标 / 触摸点地面会点到相邻轨道（`36810ba`，含测试）。
- **对比图**：`2026-11-30/p2_play_before_after.jpg`、`e1_happy_mc_end_before_after.jpg`、`g4_ranking_before_after.jpg`。
- **新方案**：P12（选项让开汐）、P13（加速按钮离演奏远一点）、P14（字号 / 按钮 / 面板统一成一套）。
- **更正**：审查 R15 写的「顶栏是 `--fs-note`」不对，实际是 `--fs-small`，已在审查文档里改正并降为 P2。

### 2026-11-30 · 按 Codex 全画面计划（`055cdf2`）修改

- 先生要求按 `FULL_UI_CODE_PLAN.md` 修改。做了 G1、G2、G3、S1、S5、S6、S8、S11、S12、S13（上一轮已做 G2a、S4、S7 的一部分、S10），逐项见该文件末尾的「实施记录」。
- 发现并修正一处规则问题：「删除全部存档」和确认按钮原来是玫红；`--c-danger` 旧值 #d9566f 和玫红色相相同。改成橙红 #e2703f，加测试保证两者色相相差 25° 以上、加速确认仍是玫红。
- 有危险按钮的弹层，默认焦点以前落在危险按钮上（按 Enter 就删档 / 加速），改为落在安全按钮上。
- 验证：119 个测试；`shots.cjs all` 1920×1080 中文 83 张无报错；1366×768 英文（pages、res、sel、play、story）无报错。对比图 `2026-11-30/plan_*_before_after.jpg`。
- 留下的：S2 预解码、S3 对白宽度、S9 结算顺序、S14 提示语义、S15 编辑器、性能测量；P12–P14 等先生确认。

### 2026-11-30 · 先生选定 P12-B / P13-A / P14 第一批

- 选项移到画面下部（汐的脸露出来）；「加速」移到「演奏」下一行、字号降一级；章节详情与排行榜进入玻璃面板，玻璃上的主按钮统一成胶囊、次按钮统一成小号文字；结算页按先生要求保留晕染。
- 验证：119 个测试；1920×1080 中文（story、pages、sel）、1366×768 英文（story、pages、sel）截图无报错。对比图 `2026-11-30/p12b_choices.jpg`、`p13a_select.jpg`、`p14_chapter.jpg`、`p14_ranking.jpg`。

### 2026-11-30 · P15 = L3（先生选定）

- 系统界面去掉海蓝与蓝色玻璃：面板暖炭灰 55% + 2px 虚化 + 细颗粒，强调色暖琥珀 `--c-ui`；滑条改成带刻度的细轨 + 竖条滑块（推子），数值、侧栏光条、提示条光点不再发光。
- 范围：设置、档案、排行榜、弹层、提示条、暂停里的音量滑条。弹层 / 提示条底色 82%（压在角色上也读得清）；排行榜表头去掉深蓝色块。
- 验证：119 个测试；预览 pages、story、sel+play 1920×1080 / 1366×768；实机 Happy 1920×1080、Bad 1366×768 无报错。README 的档案截图已换。截图 `2026-11-30/p15_L3.jpg`。
- 发现：`shots.cjs` 把 play 和 story / pages 一起跑时，play 组找不到 `.pz-step`（单独跑 sel,play 正常），是预览脚本的状态串扰，游戏本身没问题；留待下次修脚本。

### 2026-11-30 · P16 = R1 回想改版；f548287 视觉复查的取舍

- 回想改成 5 张章节卡竖排（`.rc`）：章节卡专用背景 + 连笔标题（简中、繁中有对应图时用图，其余语言用字体，中日竖排、英文横排），下面是章名、第几天、地点；没走到的章节是斜纹占位卡「未抵达」。悬停 / 焦点浮起并亮起本章色描边，低演出模式不位移。中、英、日 × 1920×1080 / 1366×768 截图核对。
- 按 Codex `f548287` 逐项判断（只做有实测依据、改动小的两项，其余记为后续）：
  - **标题**：实测中文 16:9 下菜单底和倒计时只差 0.15em（1920×1080）、0.24em（1366×768），日文 0.67em；中日菜单整组上移到 42%，间距变成 2.0–2.6em。英文本来就有 4em，不动。
  - **结局**：Happy End 滚动台词经过深色外套时偏弱，中间晕染列从 50% 提到 60%。
  - **演奏光带与音符**：等先生的 5 张演奏远景到了，和霓虹青换色一起出效果图（先生 11-30 的安排）。
  - **档案**：回想已由 R1 解决；其余分类的行分隔暂不动。
  - **选曲、结算重排**：属于版式改动，要出效果图给先生选，这轮不做。
  - **章节卡小字、剧情顶栏、弹层**：截图上可读，收益小，暂不做。
  - **编辑器**：开发用工具，排在最后。
- 另外发现：日文 / 英文的剧情简介（`src/script.js` 的 blurbs、场景地点）有 4 条还没有翻译（预览报 missing），和这次改动无关，记下待补。

### 2026-11-30 · 演奏远景接入、P17 = N3、分数可读性

- 五张演奏远景（Codex `9956c08`，原图在 `docs/art/play-background-previews/`）放进 `assets/stage/play_{章节}.webp`；地平线处原来有一条硬色带，改成平滑过渡。
- P17-N3：引擎里地面音符、长按、判定线光晕、按下的轨道、命中特效统一象牙白 `#f3ece2`（`NOTE_IVORY`），轨道边线改用本章色（`stage.color`）；连击下的判定字去掉海蓝。天空音符、音弧仍是粉色，没动。
- 先生指出第三章烟花背景上分数看不清：演奏画面上沿加一条淡暗渐变，分数加粗一档、字距收紧、带暗色描影；曲名、时间同样加描影。
- 验证：119 个测试；五章 × 1920×1080 / 1366×768 预览无报错。截图 `2026-11-30/p17_N3_score.jpg`。


### 2026-11-30 · 演奏远景「黑的地方太多」、结算分数字样

- 先生：远景应该延伸下来，现在黑的地方太多；结算页的演奏得分字样也要改。
- 实测原图本身下半部分就很暗（下 1/4 平均亮度 26–41 / 255，交付时已压暗过一遍），游戏又压了一层。改法：游戏的压暗减轻（地平线以下 .36 → .66，原来 .64 → .94）；有远景时轨道底改成半透明（.56 / .74，原来 .82 / .94）；地平线以下叠一层提亮 1.9 倍的同一张图，从地平线往下渐强。音符仍清楚。对比 `2026-11-30/play_bg_lift.jpg`（左：提亮前，右：提亮后）。
- 结算页演奏得分：和演奏 HUD 一致，加粗一档、字距收紧、带暗色描影。
- 以后如果重交远景，下半部分不用预先压暗（游戏会处理），画出水面、站台、地板的反光，效果会比程序提亮更好。

### 2026-11-30 · 音块多色、分数去逗号、结算页汐下移

- 先生：音块颜色要多种多样；分数不要逗号；结算页右侧的汐太高。
- 引擎默认音块方案改为 `multi`：四轨四色（珊瑚 / 杏黄 / 薄荷 / 薰衣草），长按同轨色，双押象牙白；`chapter`、`type`、`lane` 三种保留在代码里备用。
- 分数显示改为纯整数（不补 0、不加逗号），个人最佳的差值也去掉逗号。
- 结算页立绘下移、略缩小（bottom −20%，高 100%）。
- 验证：119 个测试；五章预览、结算 1920×1080 / 1366×768 无报错。截图 `2026-11-30/p18_multi.jpg`。

### 2026-11-30 · P19 = V2 结算页；汐的结算台词每次不同

- 结算页以命中率为主角：整数部分用标题衬线半粗（直立，比斜体稳），小数和百分号小一号；落定时轻弹 + 一次暖色辉光。演奏得分降成一行；判定改成比例条 + 图例（Pure 改成象牙白，不再淡蓝）；连击 / 用时 / 偏移合成一行小字，重试为 0 时不显示；FAST / LATE 收进偏移的悬停提示。
- 先生：结算时汐的那句话每次都要不一样。`story-drafts/extras-reactions.md` 每个条件新增两条「〔变体〕」（共 58 条，Claude 起草，待先生审阅；遵守原有备注：不谈寿命、S 不承诺康复、C 与失败不预示死亡、第三章第四首在电车上）。`convert.cjs` 支持同一条件多条；`reaction()` 在几条之间随机，不和上一次重复；语音文件名 `res_{曲目}_{条件}_2`、`_3`（`export_voice_lines.cjs` 已同步，没有录音时静音）。新增测试：每个条件至少三条、连续 40 次不重复。
- 验证：120 个测试；结算（完成 / 失败 / 跳过 / 全 Pure）× 1920×1080 / 1366×768 / 英文 无报错。
- 记下：英文 / 日文界面里剧情台词（含结算台词）仍是中文，这是剧本翻译的既有缺口；「全部完美」成就名英文缺翻译（旧问题）。


### 2026-11-30 · P21 横带结算 + 自绘数字字形

- 先生：V2 的衬线数字更难看，Noto Sans 版看不出变化；要做成参考图（Arcaea、Phigros 结算画面）那样的界面，可以额外画图。
- 自绘数字字形 `src/digits.js`：0–9、小数点、%、+、−、冒号，几何细线 SVG 描边（项目原创，不需要第三方字体授权），等宽排列。用于结算页的分数、命中率、最大连击、判定数，以及演奏中的分数。
- 结算页改成横带布局：一条横贯画面的半透明暖炭灰带子（左命中率、菱形评级、中间分数、右最大连击），带子上方是 FULL COMBO / 新纪录 / 个人最佳，下方一条窄带放四个判定（数字在上、名称在下），再下面一行统计；内容居中在左侧约六成的区域，汐站在带子后面。失败时隐藏统计行，通关线说明放在判定下面。
- 验证：120 个测试；结算（完成 / 失败 / 跳过 / 全 Pure）× 1920×1080 / 1366×768 / 英文，演奏 HUD 预览无报错。截图 `2026-11-30/p21_band_result.jpg`。

### 2026-11-30 · P23 结算数字系统（先生给的方案）

- 先生给了完整方案：数字字体、层级、左侧渐变遮罩 + 非对称排版、情绪配色、约 1 秒的演出。按方案实施：
  - 字体：IBM Plex Sans Condensed（OFL 1.1，经 @fontsource，拉丁子集 400 / 500 共约 40 KB，`assets/fonts/plex-condensed.css`，许可证 `OFL-ibm-plex-sans-condensed.txt`，已在 `assets/LICENSES.md` 登记），令牌 `--f-score`，等宽数字。用于结算页全部数字与演奏 HUD 分数。自绘 SVG 数字（`src/digits.js`）撤掉。
  - 层级（1920×1080）：分数 96px / 500，命中率 34px，最大连击 30px，判定数 26px / 400，说明 13px；说明文字中英并列（演奏得分 SCORE、命中率 ACCURACY、最大连击 MAX COMBO），英文界面只留英文。
  - 布局：去掉横贯画面的黑色横栏，改成左侧渐变遮罩（左 84% → 60% 处透明），成绩全部在左栏；右侧完整留给汐，她的一句话在身边。
  - 情绪配色：全 Pure 柔和金、满连暖白偏金、普通暖白、失败低饱和灰蓝。
  - 演出约 1 秒：抬头 → 评级盖章 → 分数滚动（0.25–0.9 s）→ 落定后才亮出 FULL COMBO / 新纪录；满连落定一次暖金光晕；失败只淡入、不盖章。
- 验证：120 个测试；结算（完成 / 失败 / 跳过 / 全 Pure）× 1920×1080 / 1366×768 / 英文 无报错；确认字体已加载（document.fonts：Plex 400 / 500 loaded）。截图 `2026-11-30/p23_result_numbers.jpg`。

### 2026-11-30 · P23 第二轮（先生的意见，布局与站位不动）

- P0 次要信息：判定名、个人最佳、用时 / 偏移、进度节点文字、说明标签都放大一档并提亮（#b8ada2–#e3d9cd），英文标签字距收窄；失败的原因与建议比普通统计更醒目。
- P0 数字：主分数字距 +3%（七位数 1000000 不再挤），全部等宽数字；进度百分比也换成 Plex。
- P1 左侧遮罩减轻（.84 → .70，透明点 60% → 58%），文字加深阴影保证对比。
- P1 按钮：去掉发光胶囊，改成细描边 + 微弱底色的方按钮；悬停 / 焦点 / 按下才提亮，左侧一条本章色短竖线滑入；主按钮右侧标出确认键（Enter / 手柄 A，跟随输入设备）。
- P2 节奏：全 Pure 时评级落定后一圈金色涟漪 + 一次金光；满连分数暖金光晕；失败只淡入；跳过保持安静。
- 预览脚本与实机截图脚本的按钮选择器同步为 `.is-primary` / `.is-secondary`。
- 验证：120 个测试；结算四种 × 1920×1080 / 1366×768 / 英文 无报错。截图 `2026-11-30/p23b_result.jpg`。

### 2026-11-30 · 结算最终调整（日本前端的意见；布局、站位、背景、分数设计不变）

1. 小字再放大一档并提亮：判定名、用时 / 偏移、个人最佳、主线进度节点、抬头。
2. ALL PURE 专属演出：分数换成柔和的金色渐变，分数下方一条金色细线从左画出，评级圆环一圈金色涟漪 + 金光，ALL PURE 标记改金底。
3. 失败页：判定下方加一行「未通关 · 还差 x%」标题（新增 i18n「还差 {p}%」），原因与建议加大；「再试一次」是带底色、常亮左竖线的大一号主按钮。
4. 汐的台词：字号 1.18 → 1.36em，背后晕染更实、阴影更清楚。
- 修了一个隐藏问题：`showResult` 取结算页时用 `[data-screen="result"]`，已经在结算页时会先匹配到舞台元素，导致情绪配色（全 Pure 金 / 失败灰蓝）在连续结算时不生效；改成 `.screen[data-screen="result"]`。
- 验证：120 个测试；预览 1920×1080 / 1366×768 / 1280×800（Steam Deck）× 完成 / 失败 / 跳过 / 全 Pure，以及 1280×800 日文，无报错；测试包实机 Happy 1920×1080、Bad 1280×800。截图 `2026-11-30/p23c_result_final.jpg`。
