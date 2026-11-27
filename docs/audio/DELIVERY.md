# 音频制作进度

## 器乐完整长度试听稿（2026-11-28）

六首插曲和七首剧情 BGM 已生成完整长度的器乐试听稿，位于
`docs/music/demos/interludes/` 和 `docs/music/demos/bgm/`。
这些文件尚未进入游戏正式素材目录，也未经过人工听感验收。

| 插曲 | BPM | 第一拍 | 段落起始小节（引入 / 主题 / 强化 / 尾声） |
|---|---:|---:|---|
| interlude-1 | 128 | 0 ms | 1 / 3 / 21 / 39 |
| interlude-2 | 96 | 0 ms | 1 / 3 / 17 / 31 |
| interlude-3 | 84 | 0 ms | 1 / 3 / 13 / 23 |
| interlude-4 | 140 | 0 ms | 1 / 3 / 21 / 39 |
| interlude-5 | 88 | 0 ms | 1 / 3 / 15 / 27 |
| interlude-6 | 112 | 0 ms | 1 / 3 / 17 / 31 |

引入从第一拍开始，音乐句子的主体从第 3 小节开始。
七首 BGM 均为 32 小节循环，开头与结尾使用 25 ms 淡化。
OGG 为 Vorbis q6、44.1 kHz、立体声；24 位 WAV 原稿存于本地
`C:/Users/EDY/Documents/Codex/shio-audio-tools/rendered-interludes/`
及 `C:/Users/EDY/Documents/Codex/shio-audio-tools/rendered-bgm/`。

### 检测

使用 FFmpeg `ebur128=peak=true` 测量：插曲响度 -13.6 至 -13.8 LUFS，
真峰值 -1.1 至 -1.3 dBTP；BGM 响度 -19.4 至 -20.0 LUFS，
真峰值 -3.1 至 -6.6 dBTP。BGM 解码后首尾端点幅度差不超过 0.000002，
这个数值不能替代实际播放循环接缝的听感验收。

### 来源和未完成事项

- 钢琴使用 Alexander Holm 的 Salamander Grand Piano V3，CC BY 3.0：
  https://github.com/kant/salamander-grand-piano
  https://creativecommons.org/licenses/by/3.0/
- 钟琴、竖琴和小提琴使用 Versilian Studios VSCO 2 Community Edition
  50-sample pack，CC0：https://versilian-studios.com/vsco-community/
- 打击乐由程序合成；音频使用采样变调、剪裁、混音和 FFmpeg 响度处理。
- 这些音轨为程序编曲草稿，缺少需求书中部分指定乐器与真实场景录音，
  包括唱片底噪、蝉鸣、包装声、真实海浪等。需要人工试听、修改编曲、
  检查循环和确认授权后，才能进入 `assets/` 作为正式素材。
- 人声、演唱及与之相关的声音模型尚未选定，五首主线歌尚未交付。
- 如将采用 Salamander 的成品用于游戏，需将作者与 CC BY 授权登记到
  `assets/LICENSES.md` 并在游戏内署名。
