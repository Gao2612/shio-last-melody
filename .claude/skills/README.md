# 项目内的 Claude Code skills（第三方，已审查、固定版本）

这里的 skill 会在本仓库的 Claude Code 会话里自动加载。它们是给 AI 的文字规则，**不会被打包进游戏**（`package.json` 的 `build.files` 是白名单，不包含 `.claude/`）。

| skill | 来源 | 版本（提交） | 许可证 | 用途 |
|---|---|---|---|---|
| `ui-motion` | [linyi-ui/ui-motion-skill](https://github.com/linyi-ui/ui-motion-skill) `skills/ui-motion/` | `4d4f823`（2026-11-21，插件版本 0.45.0） | MIT | 动效的时长、曲线、间隔参数与「不廉价」自检清单 |
| `game-detail-bar` | [Xyloforge/claude-game-skills](https://github.com/Xyloforge/claude-game-skills) `skills/game-detail-bar/` | `01ef767`（2026-11-20） | MIT | 游戏完成度清单：每个操作都有声音和动画、UI 动效、可访问性、测试方法 |
| `frontend-design` | [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official) `plugins/frontend-design/skills/frontend-design/` | `73c8cf3`（2026-11-20，插件版本 1.1.1） | Apache-2.0 | 视觉方向、字体排版，避免模板化 |

## 审查记录（2026-11-21）

- 三个 skill 的全部文件都读过：只有文字规则与示例代码，没有要求 AI 推送代码、安装软件、读取密钥或访问外部服务的指令。
- 可执行文件只有 `game-detail-bar/scripts/phone_perf.mjs`：用本机的 Playwright 打开给定网址、测帧率，不联网下载任何东西。保留。
- **没有引入** 同一仓库的 `game-asset-pipeline`：其中的 `pixabay_sfx.mjs` 会用伪装成普通浏览器的方式批量搜索下载第三方音效。《汐声》的美术和音频由制作方提供，不需要也不应该自动抓取素材。
- **没有引入** `ui-motion-skill` 的 `prompts/`（给人复制的提示词，skill 本身不引用）。
- 文件内容与上游提交完全一致，只增加了各自的 `LICENSE`。

## 更新

不要直接拉最新版：先在临时目录 clone 上游，`diff -r` 对比这里的文件，读完变更再复制进来，并更新上表的提交号。
