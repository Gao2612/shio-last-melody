# 发行流程

## 构建

| 命令 | 产物 |
|---|---|
| `npm run dist:win` | Windows 安装包（NSIS）+ zip |
| `npm run dist:mac` | macOS dmg（x64、arm64） |
| `npm run dist:linux` | AppImage + tar.gz |
| `npm run dist:steam` | Steam 用的未打包目录（见 `docs/STEAM.md`） |
| `cd mobile && npm ci && npm run apk` | 安卓测试版 APK（调试签名，见 `docs/ANDROID.md`） |

所有 `dist:*` 先运行 `npm test` 与谱面检查（`tools/build-charts.cjs --check`），任何一项失败都不会打包。
推荐用 GitHub Actions：推送 `v*` 标签（如 `v1.0.0`）会在三个系统上分别构建，另外构建安卓测试版 APK，产物在运行页面的 Artifacts 中，并自动上传到 GitHub Releases（0.x 标为预览版）。
也可以在 Actions →「Desktop build」→ Run workflow 里填写标签（如 `v0.8.4`）手动发布：构建完成后会在这次的提交上创建该标签和 Release。
Release 页面的说明取自 `docs/releases/<标签>.md`；`docs/releases/ShioLastMelody-<标签>-*.docx`（发布说明与缺失清单）会作为附件一起上传。
发布时还会由 `story-drafts/` 导出**完整剧本**（`ShioLastMelody-<标签>-script.docx`，`tools/story/export_docx.py`，需要 `pip install python-docx`）一起附上；本机预览：`python3 tools/story/export_docx.py v0.8.4 剧本.docx`。
已经发布的版本要补附剧本时，运行 Actions →「Release assets」并填写标签：只附剧本（取该标签上的剧本），不重新打包安装包。

## 代码签名（需要购买证书）

工作流在对应 Secrets 存在时自动签名，否则构建未签名版本（安装时会有系统警告）。

| 平台 | 需要 | Secrets |
|---|---|---|
| Windows | 代码签名证书（OV / EV）。2023 年起新证书需要硬件或云端签名（如 Azure Trusted Signing、SSL.com eSigner），可能需要改用 electron-builder 的 `win.azureSignOptions` 等配置 | `WIN_CSC_LINK`（pfx 的 base64）、`WIN_CSC_KEY_PASSWORD` |
| macOS | Apple Developer Program（每年 99 美元）的「Developer ID Application」证书 + 公证 | `MAC_CSC_LINK`（p12 的 base64）、`MAC_CSC_KEY_PASSWORD`、`APPLE_ID`、`APPLE_APP_SPECIFIC_PASSWORD`、`APPLE_TEAM_ID` |

只在 Steam 发行时：Steam 不要求代码签名，但 Windows 仍可能对未签名的 exe 显示提示；macOS 上未公证的 App 会被 Gatekeeper 拦截，Steam 版也建议公证。

## 发布前检查清单

- [ ] `npm test` 全部通过；`node tools/i18n/collect.cjs en` 没有缺漏
- [ ] `steam/steam.json`：正式 App ID、`requireSteam:true`；`leaderboardUrl` 指向正式服务器（或 null）
- [ ] `package.json` 的 `version` 与游戏内版本号（`src/app.js` 的 VERSION）一致
- [ ] 全部正式素材已登记在 `assets/LICENSES.md`；临时素材已替换（`docs/ASSET_TODO.md`）
- [ ] 在真实的 Windows、Mac、Steam Deck 上安装、游玩两条结局、卸载（存档应保留在用户目录）
- [ ] 隐私政策（联网排行榜会处理 Steam ID 与玩家名）
- [ ] 安全设置（`docs/SECURITY.md`）：各平台安装包的构建日志里有「已关闭 Electron 调试与 Node 入口（fuses）」；macOS 版能在 Apple Silicon 上启动（改 fuses 后需要重签）
