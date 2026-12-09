# 短 PV

- `shio_pv15_v1.mp4`（2026-12-09，先生：15 秒左右的短 PV 出一版看看）：1920×1080、30 fps、15 秒，H.264 + AAC。
- 画面：`tools/pv/pv15.html`（游戏自己的章节卡、章节标题美术字、车站背景、汐的立绘、Logo、一张演奏画面截图 `tools/pv/play.png`），由 `render(t)` 按时间算出每一帧；`tools/pv/record.cjs` 用 Playwright 逐帧截图，再用 FFmpeg 合成并配乐。
- 音乐：插曲 I-6「后台的练习」music-skill 版的第 17 小节起 15 秒（乐队进来的一段），画面卡在它的小节线上：第 1 小节潮线 + 「你也听到了吗？」→ 第 2–4 小节五章章节卡（每章两拍）→ 第 5 小节「两个音」落下处切到演奏画面 → 第 6 小节车站的汐「……那，要不要把它听到最后？」→ 第 7 小节 Logo。
- 重录：`node tools/pv/record.cjs tools/pv/pv15.html docs/pv/shio_pv15_v1.mp4 docs/music/claude/interlude-6_hand_ms.ogg 34.2857 15 30`
