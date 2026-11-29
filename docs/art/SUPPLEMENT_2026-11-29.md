# 美术补充制作记录 · 2026-11-29

## 交付范围

- 一张无字主视觉、四张商店胶囊、四张库图片（含透明字标）；见 [Steam 图片交付](steam/README.md)。
- 清晨、黄昏、夜晚与雨天标题背景，2560 × 1440 WebP。原生生成图为 1672 × 941，保留于 `docs/art/title/`；游戏版是缩放导出，非原生 1440p 重绘。
- SVG 横版与竖版字标、透明横版 PNG；保留原游戏字标，不覆盖。
- 追加 3 组眨眼：`spring_stand_smile`、`summer_stand_smile`、`hospital_stand_neutral`，每组半闭眼 / 闭眼各一张，共 6 帧。与已有 13 组共计 16 组、32 帧，尚未覆盖全部 112 张立绘。
- 6 张不涉及结局的实际游戏展示截图。

## 标题与眨眼接入

标题仍按剧情进度切换背景，不按电脑时间切换：序章清晨、第一章原白天海景、第二章雨天、第三章黄昏、终章夜晚。Happy / Bad 结束后的既有标题规则保留。`src/app.js` 使用新增 `title-morning`，其余三张通过现有场景名自动解析；`assets/manifest.js` 登记实际资源。

眨眼原始 AI 编辑稿保留在 `docs/art/blink/source/`。生成工具会轻微重画非眼部区域，因此不直接用整张生成图替换立绘。`tools/art/build_blinks.cjs` 只取眼部补丁，做位置、尺寸和肤色匹配，再合成回原始 1500 × 2700 PNG。脚本逐像素验证：两个眼部框之外完全不变，整个透明通道完全不变。WebP 由项目既有 `tools/sprites/to_webp.py` 转换，含源文件指纹；角色动画沿用现有半闭 / 闭眼加载机制。

## 生成工具与提示记录

工具：OpenAI 内置 ImageGen；没有调用外部图像 API。参考图均来自本仓库。

### 主视觉

参考：`docs/art/shio_model_sheet.png`（身份、服装、配色）；`assets/bg/bg_title.webp`（海滨环境与画风）。

提示：Create one polished wide 16:9 anime visual novel game key illustration, no text, no logo. Reference 1 character identity strictly: Shio, adult young woman with long silver-white hair, pale blue-gray eyes, navy over-ear headphones, blue-gray casual hooded jacket, cream shirt, navy trousers. Reference 2 soft hand-painted coastal town art style and palette. Scene a quiet seaside train station platform with ocean, distant lighthouse and a simple platform canopy, late afternoon peach light and blue sea, gentle wind moving her hair. Shio on right third, waist-up, facing viewer with a small warm smile, one hand holding a compact audio recorder, natural correct anatomy. Left half clean open sky and water for later game logo, no foreground clutter there. Cinematic premium Japanese visual novel illustration, delicate linework, luminous restrained painterly colors. No other people, no readable signage, no UI, no text, no spoilers. Broad environment and character should remain readable in wide and vertical marketing crops.

### 标题背景差分

编辑目标：原 `bg_title.webp`。四次独立编辑，每次只请求一种场景；保持机位、灯塔、房屋、树、花与海堤构图，不出现人物、字标或 UI。

- 清晨：EARLY MORNING sunrise; pale fresh peach dawn, cool mist over distant coast, soft early golden sunlight and calm pale blue sea.
- 黄昏：sunset dusk; luminous soft peach and mauve sunset, low warm horizon, dusky blue water reflecting peach light, subtle warm windows on right.
- 夜晚：calm blue night; deep navy blue sky with restrained stars, subtle moonlight glimmer on sea, lighthouse and a few warm town windows glowing; readable rather than black.
- 雨天：overcast light RAIN daytime; soft blue gray clouds, distant coastal mist, fine rain, wet glistening stone foreground, desaturated blue sea.

共同要求：Same detailed soft anime painted style, 16:9, no people, no text, no logo. Keep central left sky and sea calm for title menu readability. One clean full-screen background, not a comparison sheet. 实际生成会有轻微景物偏差，不能宣称与原图所有非光照像素一致。

### 眨眼

三个原立绘各执行两次独立编辑，透明背景。提示模板：Precise sprite edit: change ONLY both eyes to [gently FULLY CLOSED blinking eyes / HALF CLOSED mid-blink, upper eyelids halfway down over irises, eyes still slightly open]. Preserve exact full 1500x2700 transparent canvas, silhouette, registration, head position, face shape, [smile / neutral mouth], hair, headphones, every clothing detail and all non-eye pixels. Do not redraw or reframe body. Actual transparent background. One full sprite, no panels, no text.

工具原始输出未完全满足整图像素不变，因此使用前述眼部注册步骤，以实际脚本验证结果为准。

## 验证范围

交付文件需检查尺寸、透明度、SVG 可移植性和图片可解码性；眨眼逐像素不变量由构建脚本检查。标题渲染在 1920 × 1080 与 1366 × 768 检查，Steam 截图为 1920 × 1080。程序测试、资源指纹检查和运行结果随本批提交记录；本批不代替最终美术审批或 Steam 后台审核。

本批执行结果：`npm test` 116 / 116 通过；`node tools/build-charts.cjs --check` 15 份通过；`node tools/art/check_delivery.cjs` 通过；6 帧眼部以外像素与透明通道不变量通过；8 次标题渲染无错误，已检查截图。桌面验证使用 Playwright Electron；会话未提供 Browser 插件。Windows 125% 屏幕缩放下采集的截图已按完整画面导出为 1920 × 1080，未裁切 UI 或修改内容。
