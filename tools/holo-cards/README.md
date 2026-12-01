# 汐声 · 闪卡册

30 张海滨小城场景（`docs/art/coastal-backgrounds/`）+ 29 张汐的服装 CG（`docs/art/shio-costume-cg/`，不含 `deprecated/` 里的 6 张废弃稿）做成的 3D 全息闪卡册。在线预览：https://claude.ai/artifact/8u8S7tNG2k7vtCA7mh6QJ9（私有，先生本人可见）。

- 网格：缩略图卡片，悬停倾斜时出现彩箔。
- 查看器（Three.js r128）：圆角卡片带厚度，正面是插画 + 珠光细边 + 标题条，背面是「汐声」与卡册编号。拖动旋转、双击或 F 翻面、← → 换卡；停手 1.5 秒后待机轻摆。
- 全息箔（片元着色器）：颜色由视线方向与卡面位置决定，细密光栅纹，亮处更明显，跟着高光的细闪；**平时只有淡珠光，倾斜后才出彩**（和游戏选曲页的全息卡同一规则）。
- 参考：HRuiCcc/RuiC-card-skill、EverettFish/holo-card-studio（MIT）的交互原则；它们的完整流程需要 Blender 建模与人物抠图分层，这里没有走那条路，卡面是单层插画。

重新生成：`python3 tools/holo-cards/build.py <输出目录>`，再把 `index.html` 复制进去。
