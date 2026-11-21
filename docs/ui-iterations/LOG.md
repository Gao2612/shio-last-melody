# 局内 UI 自我迭代日志

流程见 `docs/UI_ITERATION.md`。每次运行在末尾追加一条。

| 日期（UTC+8） | 时段 | 画面 | 参考（作品 / 来源） | 改动（提交） | 新方案 |
|---|---|---|---|---|---|
| 2026-11-21 21:30（试跑，先生要求的额外一次） | 18:00 组 | 设置、章节、排行榜、档案、新周目确认弹层、结局 | Grounded、The Last of Us Part II、LEGO Star Wars: The Skywalker Saga、Hades、视觉小说 CG 鉴赏页的通行做法（详见下方） | 弹层标题看不清（修复）、排行榜筛选与设置标签改为潮线、排行榜说明文字更正（`49ac2a3`） | 3 条（档案成就状态、设置预览栏、排行榜「我的成绩」） |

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


## 已看过的参考

（每次把看过的作品与来源追加在这里，之后优先选没看过的。）

- 2026-11-21：Grounded（设置说明窗口）、The Last of Us Part II（设置说明与预设）、LEGO Star Wars: The Skywalker Saga（分类与预览）、Hades（图鉴进度提示）、Ren'Py 视觉小说的 CG 鉴赏页（通行做法，不是某一款作品）
