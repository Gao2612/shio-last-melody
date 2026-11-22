# V0.8.4 实机截图（正式剧本转入后）

打包测试版（`npx electron-builder --linux dir -c.extraMetadata.shioTestBuild=true`）的完整流程，两条路线各一遍：

- HAPPY · 恋人线 · 1920×1080：结局 HAPPY，没有报错。
- BAD · 闺蜜线 · 1366×768：第一章加速，结局 BAD，没有报错。

重新截取：`SHOT_DIR=<目录> xvfb-run -a -s "-screen 0 1920x1200x24" node tools/real-screenshots.cjs 1920 1080 happy`（或 `1366 768 bad`）。这里只保留几张缩小的样张。
