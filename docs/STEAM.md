# Steam 上架与接入说明

程序侧已经接好 Steam（`desktop/steam.cjs`，使用 MIT 授权的 steamworks.js 0.4.0）。下面是**需要你在 Steamworks 后台做的事**，以及每一项对应的程序位置。

## 1. 先在 Steamworks 做的事（需要账号与费用）

1. 注册 Steamworks 合作伙伴，支付 Steam Direct 上架费（每款游戏一次）。
2. 创建 App，记下 **App ID**；为 Windows / macOS / Linux 各建一个 **Depot**，记下 Depot ID。
3. 把 App ID 写进 `steam/steam.json` 的 `appId`（现在是 Valve 的测试 App 480「Spacewar」），并把 `requireSteam` 改为 `true`。
   用 GitHub Actions 上传时不用改文件：工作流会用仓库变量 `STEAM_APP_ID` 自动替换。

## 2. 成就

后台「统计与成就」中按下表建立成就（**API 名称必须一字不差**），上传图标（解锁 / 未解锁各一张 64×64 JPG）。图标已做好，在 `steam/achievements/{API 名称}_{unlocked|locked}.jpg`（测试会检查每个成就都有两张、尺寸正确）。

| API 名称 | 名称 | 说明 | 隐藏 |
|---|---|---|---|
| ACH_PROLOGUE | 你听见了我的歌 | 完成序章。 | |
| ACH_CHAPTER1 | 平凡的每一天 | 完成第一章。 | |
| ACH_CHAPTER2 | 耳机里的雨声 | 完成第二章。 | |
| ACH_CHAPTER3 | 不该结束的夏天 | 完成第三章。 | |
| ACH_END_HAPPY | 春天仍会到来 | 抵达结局《春天仍会到来》。 | ✓ |
| ACH_END_BAD | 无声的汐 | 抵达结局《无声的汐》。 | ✓ |
| ACH_BOTH_ENDINGS | 两种余响 | 抵达两个结局。 | ✓ |
| ACH_FULL_COMBO | 一个音也没有落下 | 在任意曲目达成 Full Combo。 | |
| ACH_PURE_MEMORY | 纯粹的记忆 | 在任意曲目全部判定为 PURE。 | |
| ACH_HARD_FINALE | 请听完最后一首歌 | 在 Hard 难度完整演奏并通过终章（不使用加速）。 | |
| ACH_ALL_HARD | 潮声不息 | 在 Hard 难度通过全部曲目（自由演奏亦可）。 | |

- 定义在 `src/achievements.js`。成就由存档状态推导：离线时解锁的，下次连上 Steam 时自动补上。
- 结局成就设为隐藏，避免在商店页面提前透露结局。
- 英文、日文、繁体的成就名称与说明见 `tools/i18n/strings.py`，后台本地化时直接复制。

## 2b. 商店与库图片（已交文件，待验收与上传）

本批交付位于 [`art/steam/README.md`](art/steam/README.md)：统一主视觉、四张商店胶囊、四张库图片和六张实际游戏截图。源图、导出方式及分辨率限制均有记录，上传前请先检查预览。

商店页和玩家的 Steam 库都需要一组固定尺寸的图片（商店的页眉 / 小 / 主 / 竖版胶囊图，库的胶囊图、主图、字标，以及截图）。建议先画**一张统一风格的主视觉**，再按后台当时要求的尺寸裁切、重排，不要每个尺寸各画一张。具体尺寸以上传时 Steamworks 后台的说明为准；进度见 `docs/ASSET_TODO.md` 的 S1。截图可以用测试包实机截取（`tools/real-screenshots.cjs`，见 `CLAUDE.md`）。

## 3. Steam 云存档（不需要写代码）

后台「Steam Cloud → Auto-Cloud」中设置：

| 根目录 | 子目录 | 模式 | 系统 |
|---|---|---|---|
| WinAppDataRoaming | `ShioLastMelody/save` | `*.json` | Windows |
| MacAppSupport | `ShioLastMelody/save` | `*.json` | macOS |
| LinuxXdgConfigHome | `ShioLastMelody/save` | `*.json` | Linux |

配额：1 MB、10 个文件即可（实际只有 `shio-save.json` 与备份 `shio-save.bak.json`）。

## 4. Rich Presence（好友列表中显示「正在演奏《…》」）

后台「Rich Presence」上传 `steam/rich_presence/schinese.vdf`、`english.vdf`（可再加日文、繁体）。游戏会设置 `steam_display` 与 `song`。

## 5. Steam Deck

已做：手柄完整支持、首次启动默认全屏、输入名字时弹出 Steam 屏幕键盘、1280×800 下布局不溢出（有截图）。
需要在后台提交 **Steam Deck 兼容性审核**。建议的默认 Steam 输入配置：「游戏手柄」模板即可（游戏读取标准手柄布局）。

## 6. 上传构建（SteamPipe）

**手动**（本地有 steamcmd 时）：

```bash
npm run dist:steam                     # 生成 release/win-unpacked、release/linux-unpacked
npx electron-builder --mac --dir --universal   # 在 Mac 上生成 release/mac-universal
```

然后把 `steam/build/*.vdf` 里的 `APP_ID` / `DEPOT_ID_*` 换成真实值，运行 `steamcmd +login <账号> +run_app_build steam/build/app_build.vdf +quit`。

**自动**（推荐）：GitHub → Actions →「Steam deploy」→ Run workflow。需要先在仓库设置：

- Variables：`STEAM_APP_ID`、`STEAM_DEPOT_WINDOWS`、`STEAM_DEPOT_MAC`、`STEAM_DEPOT_LINUX`
- Secrets：`STEAM_USERNAME`（建议专门建一个只有上传权限的构建账号）、`STEAM_CONFIG_VDF`（该账号在本机用 steamcmd 登录一次、通过两步验证后，`~/Steam/config/config.vdf` 的 base64）

上传后构建会设到你选择的分支（默认 `beta`），在后台确认后再设到 `default` 才会对玩家生效。
这个工作流**还没有实际运行过**（没有 Steam 账号与 Secrets），第一次运行请留意日志。

## 7. 本地测试

- 开着 Steam 客户端、用 `npm start` 启动，会以 App 480 初始化（Overlay：Shift+Tab）。成就只会在你自己的 App ID 下真正解锁。
- 没有 Steam 时游戏照常运行，日志里会写明原因（设置 →「打开日志文件夹」）。
