# 音频制作进度

## 器乐第一轮修订（2026-11-28）

6 首插曲和 7 首 BGM 已按反馈放入 `assets/music/` 和 `assets/bgm/`。
OGG 格式为 Vorbis q6、44.1 kHz 立体声。24 位 WAV 母带位于本机
`C:/Users/EDY/Documents/Codex/shio-audio-tools/final-interludes/` 和
`C:/Users/EDY/Documents/Codex/shio-audio-tools/final-bgm/`。

| 插曲 | BPM | 第一拍 | 段落小节（引入 / 主题 / 强化 / 尾声） |
|---|---:|---:|---|
| interlude-1 | 128 | 0 ms | 1 / 3 / 21 / 39 |
| interlude-2 | 96 | 0 ms | 1 / 3 / 17 / 31 |
| interlude-3 | 84 | 0 ms | 1 / 3 / 13 / 23 |
| interlude-4 | 140 | 0 ms | 1 / 3 / 21 / 39 |
| interlude-5 | 88 | 0 ms | 1 / 3 / 15 / 27 |
| interlude-6 | 112 | 0 ms | 1 / 3 / 17 / 31 |

interlude-1、2、4、6 的强化段与主题段按 RMS 测量相差约 4.1～4.4 dB。
interlude-1 的门铃使用 VSCO 钟琴采样；interlude-2 的唱片底噪、
interlude-4 的蝉鸣和包装声为程序合成；interlude-5 使用项目原有的
`assets/sfx/amb_sea.ogg` 合成海浪。效果均为模拟，并非实地录音。

7 首 BGM 均为 32 小节，末段延音叠回开头；`silence` 在琴音之间循环。
不再对两端作淡入淡出，对极短的接缝作连续性修正。循环端点已进行
波形检查，但尚未完成人工双循环听感验收，需在实际游戏中复听。

FFmpeg `ebur128=peak=true` 测量：插曲约 -13.7～-14.7 LUFS，
BGM 约 -19.4～-20.1 LUFS；真峰值按 -1 dBTP 上限检查。

钢琴采用 Alexander Holm 的 Salamander Grand Piano V3，CC BY 3.0；
钟琴、竖琴、小提琴采用 Versilian Studios VSCO 2 CE，CC0。采样经
变调、裁剪和混音；曲目逐项登记在 `assets/LICENSES.md`，钢琴作者
署名位于游戏片尾。程序合成音随项目授权。

原试听稿保留在 `docs/music/demos/`。本轮尚未制作汐的演唱、对白，
五首主线歌曲及各自人声干声仍待后续制作；音乐听感与剧情适配仍需
人工试听确认。
