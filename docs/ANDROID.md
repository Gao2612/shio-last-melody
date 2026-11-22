# 安卓测试版

本作的目标平台是 Steam（PC），设计、操作、验收都以电脑为准。安卓版是**测试版**：把同一份网页游戏套进安卓的 WebView，方便在手机、平板上试玩剧情和检查内容，不上架、不另做一套手机界面。

## 怎么拿到、怎么装

- GitHub Releases 里的 `ShioLastMelody-<版本>-android-test.apk`（每次发布由 CI 构建，见 `.github/workflows/desktop.yml` 的 `android` 任务）。
- 用手机下载后打开，按提示允许「安装未知应用」。需要安卓 6.0 或更新。
- 这是**调试签名**的包：每次 CI 构建的签名不同，所以**升级到新版本前要先卸载旧版**，卸载会删除手机上的存档。

## 和电脑版的区别

| | 电脑版（Steam） | 安卓测试版 |
|---|---|---|
| 内容 | 全部 | 与电脑版相同（同一份 `index.html` / `src` / `assets`） |
| 操作 | 键盘、手柄、鼠标 | 触屏（点按对白推进；演奏时点下方四条轨道和上方天空区域）；蓝牙手柄也能用 |
| 返回键 | Esc | 安卓返回键 = Esc（暂停、关闭弹层、返回上一页）；在标题画面按返回键，游戏退到后台 |
| 存档 | 用户目录下的文件 | 手机本地（WebView 的 localStorage），卸载即删除 |
| Steam 成就、云存档、联网排行榜 | 有 | 没有（只有本地排行榜和游戏内成就） |
| 谱面编辑器 | 开发版有 | 没有 |
| 画面 | 16:9 | 横屏全屏，按 16:9 居中，长屏手机左右留黑边 |

**已知限制**

- 界面按电脑屏幕设计：在 6 英寸左右的手机上，小字（按钮下的副标题、设置说明）偏小；平板效果好得多。
- 安卓的声音延迟比电脑大，第一次玩之前请到「设置 → 游戏 → 延迟校准」校准一次。
- 演奏时多指同时长按，判定可能不准（触屏只按一个指针记录长按）。

## 工程结构（`mobile/`）

用 [Capacitor](https://capacitorjs.com/) 7 把网页套进安卓 WebView。和桌面版的 Electron 不共用任何代码，只共用网页部分。

| 文件 | 作用 |
|---|---|
| `mobile/package.json` | Capacitor 的依赖（版本写死）；与根目录的 `package.json` 分开，桌面版的安装包不会带上它们 |
| `mobile/prepare-www.cjs` | 把 `index.html`、`src`（不含谱面编辑器）、`assets` 复制到 `mobile/www`（不提交） |
| `mobile/capacitor.config.json` | 应用 ID（与桌面版相同）、名称、背景色 |
| `mobile/android/` | 安卓原生工程（`npx cap add android` 生成后修改过，提交进仓库） |
| `…/MainActivity.java` | 横屏全屏、屏幕常亮、返回键交给游戏（调用 `src/app.js` 的 `window.shioBack`） |
| `…/AndroidManifest.xml` | 锁定横屏（`sensorLandscape`） |
| `…/app/build.gradle` | `versionName` 取根目录 `package.json` 的版本，`versionCode` = 主 × 10000 + 次 × 100 + 修订（0.8.4 → 804） |
| `…/res/mipmap-*`、`drawable*/splash.png` | 图标与启动图，由 `build/icon.png` 生成 |

游戏这边只多了一点判断（`src/app.js` 的 `ANDROID`）：版本号后面标「Android 测试版」、隐藏谱面编辑器、提供 `window.shioBack`。`tests/android.test.cjs` 检查这些设置没有被意外删掉。

## 自己构建

需要 Node 22、JDK 21、Android SDK（Android Studio 自带）。

```bash
cd mobile
npm ci
npm run apk
```

APK 在 `mobile/android/app/build/outputs/apk/debug/app-debug.apk`。用 Android Studio 打开 `mobile/android` 也可以直接运行到连接的手机上。

改了游戏代码后，重新运行 `npm run sync`（复制网页并同步到安卓工程）再构建。

## 以后如果要正式上架

现在不做。真要做时需要：

1. **正式签名**：生成发布密钥（keystore），放进 GitHub Secrets，CI 改为 `assembleRelease` / `bundleRelease`（Google Play 要求 AAB）。密钥丢失就无法更新已安装的应用，务必备份。
2. **手机界面**：小字放大、触屏按钮加大、演奏判定区域按手指大小重新设计；竖屏不支持。
3. **多点触控**：演奏引擎按每个触点分别记录长按。
4. **商店要求**：Google Play 的目标 API 级别、隐私政策、内容分级、AI 生成内容声明。
5. **安全**：发布版关闭 WebView 调试（现在的调试包可以用 `chrome://inspect` 连接，方便排查问题）。
