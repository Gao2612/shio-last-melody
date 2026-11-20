# 实机截图 · V0.5（游戏内版本 0.8.0）

用**打包后的桌面版**（`release/linux-unpacked`，Electron）截取，不是浏览器开发版。干净的用户目录、简体中文。
1920×1080 走全程正常演奏 → Happy End；1366×768 在第 2 关加速 → Bad End。演奏部分用自动演奏完成（只改引擎设置，周目没有被标记为自定义谱面）。

重新截取：`npx electron-builder --linux dir`，然后 `xvfb-run -a -s "-screen 0 1920x1200x24" node tools/real-screenshots.cjs 1920 1080 happy`（或 `1366 768 bad`）。

所有立绘、背景、封面、音乐仍是临时素材（`docs/ASSET_TODO.md`）。

| 画面 | 1920×1080 | 1366×768 |
|---|---|---|
| 标题 | [查看](01_title_1920x1080.jpg) | [查看](01_title_1366x768.jpg) |
| 章节卡 | [查看](02_chapter_card_1920x1080.jpg) | [查看](02_chapter_card_1366x768.jpg) |
| 剧情 | [查看](03_story_1920x1080.jpg) | [查看](03_story_1366x768.jpg) |
| 剧情（第二章·雨） | [查看](03b_story_rain_1920x1080.jpg) | [查看](03b_story_rain_1366x768.jpg) |
| 文本记录 | [查看](03c_story_log_1920x1080.jpg) | [查看](03c_story_log_1366x768.jpg) |
| 选曲（序章） | [查看](04_select_0_1920x1080.jpg) | [查看](04_select_0_1366x768.jpg) |
| 选曲（第三章） | [查看](04_select_3_1920x1080.jpg) | [查看](04_select_3_1366x768.jpg) |
| 加速确认 | — | [查看](05_accel_confirm_1366x768.jpg) |
| 演奏（第三章·高潮段） | [查看](06_play_3_1920x1080.jpg) | [查看](06_play_3_1366x768.jpg) |
| 演奏（终章） | [查看](06_play_4_1920x1080.jpg) | [查看](06_play_4_1366x768.jpg) |
| 暂停 | [查看](07_pause_1920x1080.jpg) | [查看](07_pause_1366x768.jpg) |
| 结算 | [查看](08_result_1_1920x1080.jpg) | [查看](08_result_1_1366x768.jpg) |
| 结算（加速后） | — | [查看](08_result_2_1366x768.jpg) |
| 结算（终章） | [查看](08_result_5_1920x1080.jpg) | [查看](08_result_5_1366x768.jpg) |
| 章节·120 天时间轴 | [查看](09_chapter_1920x1080.jpg) | [查看](09_chapter_1366x768.jpg) |
| 排行榜 | [查看](10_ranking_1920x1080.jpg) | [查看](10_ranking_1366x768.jpg) |
| 档案 | [查看](11_archive_1920x1080.jpg) | [查看](11_archive_1366x768.jpg) |
| 设置·游戏 | [查看](12_settings_1920x1080.jpg) | [查看](12_settings_1366x768.jpg) |
| 设置·显示与辅助 | [查看](12_settings_display_1920x1080.jpg) | [查看](12_settings_display_1366x768.jpg) |
| 设置·按键 | [查看](12_settings_keys_1920x1080.jpg) | [查看](12_settings_keys_1366x768.jpg) |
| 设置·声音 | [查看](12_settings_sound_1920x1080.jpg) | [查看](12_settings_sound_1366x768.jpg) |
| 自由演奏 | [查看](13_free_play_1920x1080.jpg) | [查看](13_free_play_1366x768.jpg) |
| 结局 Bad End | — | [查看](14_ending_bad_1366x768.jpg) |
| 结局 Happy End | [查看](14_ending_happy_1920x1080.jpg) | — |
| Bad End 后的标题 | — | [查看](15_title_after_bad_1366x768.jpg) |
| Happy End 后的标题 | [查看](15_title_after_happy_1920x1080.jpg) | — |
