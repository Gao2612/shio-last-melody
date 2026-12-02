# 项目内的 Claude Code skills（第三方，已审查、固定版本）

这里的 skill 会在本仓库的 Claude Code 会话里自动加载。它们是给 AI 的文字规则，**不会被打包进游戏**（`package.json` 的 `build.files` 是白名单，不包含 `.claude/`）。

| skill | 来源 | 版本（提交） | 许可证 | 用途 |
|---|---|---|---|---|
| `ui-motion` | [linyi-ui/ui-motion-skill](https://github.com/linyi-ui/ui-motion-skill) `skills/ui-motion/` | `4d4f823`（2026-11-21，插件版本 0.45.0） | MIT | 动效的时长、曲线、间隔参数与「不廉价」自检清单 |
| `game-detail-bar` | [Xyloforge/claude-game-skills](https://github.com/Xyloforge/claude-game-skills) `skills/game-detail-bar/` | `01ef767`（2026-11-20） | MIT | 游戏完成度清单：每个操作都有声音和动画、UI 动效、可访问性、测试方法 |
| `frontend-design` | [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official) `plugins/frontend-design/skills/frontend-design/` | `73c8cf3`（2026-11-20，插件版本 1.1.1） | Apache-2.0 | 视觉方向、字体排版，避免模板化 |
| `review-animations`、`choreograph`、`animation-performance`、`remove-animations`、`break-ui` | [emilkowalski/skills](https://github.com/emilkowalski/skills) `skills/<名称>/` | `cdc447a`（2026-11-29） | MIT | 动效审查（十条硬标准）、多个元素一起动时的先后与重叠、动画掉帧排查、删掉不需要的动画、用最坏数据（长名字、长译文、超大数字）把界面撑坏 |
| `game-qa` | [WhiteTowerAI/ohmygame-plugins](https://github.com/WhiteTowerAI/ohmygame-plugins) `plugins/game-studio/skills/game-qa/` | `b759fb0`（2026-12-01） | Apache-2.0 | 按风险选检查（冒烟 / 功能 / 回归 / 画面 / 性能），汇报时分清编译、交互、截图、试听、实测各是哪种证据 |

## 审查记录（2026-11-21）

- 三个 skill 的全部文件都读过：只有文字规则与示例代码，没有要求 AI 推送代码、安装软件、读取密钥或访问外部服务的指令。
- 可执行文件只有 `game-detail-bar/scripts/phone_perf.mjs`：用本机的 Playwright 打开给定网址、测帧率，不联网下载任何东西。保留。
- **没有引入** 同一仓库的 `game-asset-pipeline`：其中的 `pixabay_sfx.mjs` 会用伪装成普通浏览器的方式批量搜索下载第三方音效。《汐声》的美术和音频由制作方提供，不需要也不应该自动抓取素材。
- **没有引入** `ui-motion-skill` 的 `prompts/`（给人复制的提示词，skill 本身不引用）。
- 文件内容与上游提交完全一致，只增加了各自的 `LICENSE`。

## 审查记录（2026-12-02，先生转来的「17 个开源仓库」帖子）

- 帖子里只有 4 个是 skill：UI UX Pro Max、Taste Skill、Impeccable、Emil Kowalski Skills。其余 13 个是 React / Tailwind 组件库和工具（shadcn/ui、Radix、Motion、Storybook 等），本项目是没有打包工具的纯 HTML / CSS / JS，用不上；Playwright 已经在用。
- **引入** Emil Kowalski Skills 中与桌面游戏界面相关的 5 个（见上表），全部文件读过：只有文字规则与示例，没有安装软件、推送代码、读取密钥或访问外部服务的指令；只附上游的 `LICENSE`，内容未改。
- **没有引入** 同一仓库的 React Native / Expo、Swift、Sonner、移动端、原型选择器、组件库挑选等 skill（与本项目无关）。
- **没有引入** Taste Skill：面向公司官网，且自带 Stop 钩子，每次结束时运行脚本做检查。
- **没有引入** Impeccable：依赖随 skill 附带的可执行命令行工具（`scripts/impeccable`，约 2.4 MB），每次会话先运行；它的审查规则与现有的 `ui-motion` / `game-detail-bar` 大部分重复。
- **没有引入** UI UX Pro Max：按行业生成整套配色与字体规范，与本项目固定的设计语言（`docs/UI_DESIGN.md`）冲突。

## 审查记录（2026-12-02，先生：看看 GitHub 上的 ohmygame 能不能用）

- [WhiteTowerAI/ohmygame](https://github.com/WhiteTowerAI/ohmygame)（Apache-2.0）是「用 AI 从零做游戏」的桌面工作室（Mac / Windows，没有 Linux 版，需要自带模型），在这个云端环境里跑不起来，它擅长的「生成美术 + 写代码 + 发布链接」也不适合已经成型的 Electron 游戏。
- 它的插件仓库里有 109 个 skill：大多数是 Godot / Unity / Unreal / Blender / 小游戏平台的；捆绑的 Claude Code Game Studios 模板（MIT，Donchitos）有 78 个 skill，但依赖模板自己的目录结构（`design/gdd/`、`production/`）和钩子脚本，搬过来用不了。
- **引入** `game-studio/skills/game-qa`：文件读过，只有文字规则；其中 `game_use`（OhMyGame 自己的预览运行时）在本项目对应 `tools/ui-preview/shots.cjs`、`tools/real-screenshots.cjs`、`tools/perf/*.cjs`。内容未改，附上游 `LICENSE`。
- 按它的 performance pass 与模板 soak-test 的思路，新写了 `tools/perf/soak.cjs`（长时间运行的内存检查），没有拷贝模板代码。

## 更新

不要直接拉最新版：先在临时目录 clone 上游，`diff -r` 对比这里的文件，读完变更再复制进来，并更新上表的提交号。
