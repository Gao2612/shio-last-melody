# 桌面版安全

## 先说结论：能防什么、不能防什么

Electron 游戏的脚本和素材都在安装目录的 `resources/app.asar` 里，`npx asar extract` 一条命令就能解开。**任何客户端加密或混淆都挡不住有心人**：游戏要运行，就必须在玩家电脑上把它还原出来。所以本作的安全工作分成四件事，按重要程度：

| | 目标 | 做法 | 状态 |
|---|---|---|---|
| 1 | **玩家的电脑安全**：游戏不能变成攻击玩家的入口 | 页面没有 Node、隔离与沙盒、内容安全策略、拦截外网、关闭调试入口与 Node 入口 | 已完成（下文） |
| 2 | **排行榜公平** | 一切以服务端为准：Steam 身份票据 + 成绩合理性校验（见 `docs/RANKING.md`） | 已有基础校验；还没有回放校验 |
| 3 | **防盗版** | Steam 正版检查（`steam/steam.json` 的 `requireSteam:true` + 正式 App ID），可选 Steam DRM 外壳 | 上架前打开 |
| 4 | **素材与剧本不被盗用** | 主要靠著作权（版权声明、商店条款、发现后投诉下架），技术手段只能增加一点门槛 | 不做重度混淆 |

单机存档被玩家自己改，不算安全问题：只影响他自己的游戏；排行榜不信任客户端的存档。

## 1. 已做的加固（`desktop/main.cjs`、`build/after-pack.cjs`）

- **页面里没有 Node**：`contextIsolation`、`sandbox`、`nodeIntegration:false`；页面只能调用 `desktop/preload.cjs` 列出的十几个函数（存档、全屏、Steam、排行榜），参数在主进程里检查。
- **内容安全策略（CSP）**：游戏页面只运行自带的脚本文件；禁止 `eval`、内联脚本、插件，不加载任何外部资源。即使将来某段文字（例如联网榜上的玩家昵称）没有转义，也不能执行脚本。
- **不联网、不弹窗、不跳转**：主进程拦截全部 http/https/ws 请求（排行榜由主进程代为请求固定地址）；拒绝摄像头等权限请求；禁止打开新窗口、跳转到 `app://shio/` 以外的地址、嵌入 webview。
- **只开放游戏目录**：`app://` 协议拒绝路径穿越，以及 `desktop/`、`node_modules/`、`tools/`、`tests/`。
- **发行版没有调试入口**：不能打开开发者工具（`devTools:false`，F12 只在开发版有效）；带 `--remote-debugging-port`、`--inspect` 等参数启动时直接退出。
- **不能被借来运行 Node 脚本**（Electron Fuses，写死在 exe 里）：关闭 `ELECTRON_RUN_AS_NODE`、`NODE_OPTIONS`、`--inspect`；只从 `app.asar` 启动。这能防止恶意软件借用玩家信任的（将来是已签名的）游戏程序来运行自己的代码。

### 验证（2026-11-21，Linux 打包版）

- `npx @electron/fuses read --app release/linux-unpacked/ShioLastMelody`：RunAsNode、NodeOptions、NodeCliInspect 均为 Disabled，OnlyLoadAppFromAsar 为 Enabled。
- 对照原版 Electron：`ELECTRON_RUN_AS_NODE=1` 能运行脚本、`NODE_OPTIONS=--require` 能注入；打包后的游戏两者都不生效，只是正常启动游戏。
- `--remote-debugging-port=9333` 启动：立即退出。
- 测试包里在页面执行：`eval` 被拒、插入的内联脚本不运行、`fetch('https://…')` 被拒、`require` 不存在、`openDevTools()` 无效。
- 两条路线的实机截图流程无报错；`tests/desktop-security.test.cjs` 防止这些设置被意外删掉。
- 2026-11-22 补：Windows 版的打包器没有 `executableName` 属性，第一次发布时 `afterPack` 找不到 exe（`undefined.exe`）而失败。改为从配置里取名字后，在本机打 Windows 包（`--win dir`）读出的 fuses 与 Linux 相同。

### 自动化测试包

实机截图（`tools/real-screenshots.cjs`）用 Playwright 驱动，需要上面关掉的调试入口，所以要打一个**测试包**：

```bash
npx electron-builder --linux dir -c.extraMetadata.shioTestBuild=true
```

这个标记写进包内的 `package.json`，主进程据此放行调试参数，`afterPack` 也不改 fuses。发行版（CI）从不带这个标记；`package.json` 里也不能写，测试会检查。

## 安卓测试版

`mobile/` 的 APK 是**调试包**，只用于侧载试玩（`docs/ANDROID.md`），安全设置比桌面发行版宽松：可以用 `chrome://inspect` 连接 WebView 调试、`run-as` 读取应用数据，也没有内容安全策略（Capacitor 往页面注入的桥接脚本是内联脚本）。游戏本身不加载外部资源，安卓版也没有联网排行榜。真要上架时按 `docs/ANDROID.md` 的「以后如果要正式上架」处理：正式签名、关闭 WebView 调试。

## 2. 还可以做的（按优先级）

1. **代码签名**（见 `docs/RELEASE.md`）：Windows 用 OV/EV 证书，macOS 用 Developer ID + 公证。签名后 exe 被改动就会失效，系统和杀毒软件也更信任。需要购买证书。
2. **asar 完整性校验**（fuse `EnableEmbeddedAsarIntegrityValidation`）：exe 启动时检查 `app.asar` 有没有被改过。现在用的 electron-builder 25 在 Windows 上不写入校验值，直接打开会让游戏无法启动；要先升级到支持 Windows 校验值的新版，在 Windows 实机上测试后再打开。
3. **排行榜回放校验**：客户端提交每个音符的判定时间，服务端用同一份谱面重算得分。这是排行榜防作弊唯一可靠的办法，客户端怎么加固都替代不了。
4. **Steam 正版检查**：上架前把 `requireSteam` 改为 `true`。Steam DRM 外壳（Steamworks 后台的 DRM 选项）可以加一层，但会被破解工具去除，不必投入太多。

## 不建议做的

- **JS 混淆 / 加密 asar**：会被还原；让报错日志看不懂、拖慢启动，还可能被杀毒软件误报。
- **V8 字节码（bytenode 等）**：能增加阅读难度，但与 Electron 版本绑定、调试困难，对剧情游戏的收益很小。
- **在客户端检测作弊并封号**：判断应该在服务端做；客户端的检测总能被绕过，误判还会伤害正常玩家。
