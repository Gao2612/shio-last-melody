# 《汐声》SHIO · Last Melody — 给 Claude Code 的项目说明

剧情向节奏游戏，Electron 桌面版，目标平台 Steam（键盘 / 手柄，PC 屏幕）。纯 HTML / CSS / JS，没有打包工具。

## 不能改的

- `src/rules.js` 的周目、加速、结局规则（见 `docs/GDD.md`）。界面只读取这些状态，不自行判定结局。
- 「加速」相关只用玫红（`--c-rose`）；不要把加速做得更有吸引力。
- 不要把不是 Live2D 的东西叫作 Live2D（见 `docs/LIVE2D.md`）。

## UI 工作

- 设计语言：`docs/UI_DESIGN.md`；令牌：`src/tokens.css` / `docs/DESIGN_TOKENS.md`。改界面前先读这两份。
- 项目内 skill（`.claude/skills/`，来源见其中的 README）：
  - `ui-motion`：动效参数与自检清单。在本项目里**直接改现有的 `src/styles.css` / `src/app.js`**，不要按它的默认交付单文件 HTML；小改动不必先等确认。
  - `game-detail-bar`：完成度清单。手机、触屏、竖屏相关的规则不适用（桌面版）；「使用录制的音效」指的是制作方提供的音频（`assets/`，见 `docs/ASSET_TODO.md`），不要从网上下载第三方素材。
  - `frontend-design`：视觉方向。项目已有自己的设计语言，以 `docs/UI_DESIGN.md` 为准，不要另起一套风格。
  - Emil Kowalski 的动效 skill（`review-animations` 只能手动调用，`choreograph`、`animation-performance`、`remove-animations`、`break-ui`）：本项目是键盘 / 手柄游戏，「键盘触发的操作不要动画」只用于菜单里反复移动焦点这类高频操作，演奏判定、结算、章节卡等游戏反馈以 `game-detail-bar` 为准；「prefers-reduced-motion」在本项目对应设置里的低演出模式（`.stage.reduce-fx`）；章节卡、结局、结算揭晓属于演出，不受 300 ms 上限约束。`break-ui` 用英、日译文、长玩家名、超大分数来测，不改剧本文字。
  - `game-qa`（来自 OhMyGame 插件）：文中的 `game_use` 在本项目对应预览截图、实机截图与 `tools/perf/`（帧时间 `frames.cjs`、长时间内存 `soak.cjs`）；汇报时分清做了哪种检查。
- 所有文字走 i18n：新文字加到 `tools/i18n/strings.py`（简中、英、日；繁中自动转换），然后运行 `python3 tools/i18n/build.py`（需要 OpenCC）。
- 低演出模式（`.stage.reduce-fx`）下关闭装饰性动画；两种分辨率比例一致（全部用 em）。

## 验证

- 测试：`node --test tests/*.test.cjs`
- 实机截图：先打测试包 `npx electron-builder --linux dir -c.extraMetadata.shioTestBuild=true`（发行版关闭了调试入口，Playwright 连不上），再 `xvfb-run -a -s "-screen 0 1920x1200x24" node tools/real-screenshots.cjs 1920 1080 happy`（或 `1366 768 bad`），输出目录用环境变量 `SHOT_DIR` 指定。
- 改了界面要截图看过（1920×1080 与 1366×768），不要只凭测试通过就说完成。快速预览用 `tools/ui-preview/shots.cjs`，完整流程用实机截图。

## 自我迭代

- 定时任务按 `docs/UI_ITERATION.md` 执行，日志在 `docs/ui-iterations/LOG.md`，待确认方案在 `docs/ui-iterations/PROPOSALS.md`。
- 预览截图：`node tools/ui-preview/shots.cjs`（说明在脚本开头；它在临时副本里暴露 `window.__dev`，不改仓库代码）。

## Git

- 只用 `main` 一条线，快进推送；不要创建其他分支或 PR，除非明确要求。
