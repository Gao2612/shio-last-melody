# 交给生图 agent 的任务说明（2026-11-27）

> **状态（2026-11-29）：四组都已交齐**（配角新服装 14 张、林知衡病历夹 2 张、汐眨眼帧 13 组、设定稿）。这份说明留作补图时的参考；美术的下一批是 Steam 商店与库图片，见 `docs/ASSET_TODO.md` 的 S1。

把下面整段复制给新的 agent。它需要能读写 GitHub 仓库 `Gao2612/shio-last-melody`，并且能生成或编辑图片。

---

你要为剧情向节奏游戏《汐声》（GitHub 仓库 `Gao2612/shio-last-melody`）补画剩下的角色图，一共四组，按顺序做。全程用中文汇报。

**开始前先读：**
- `docs/art-prompts/CAST.md`：配角的基础提示词、人物描述、每套服装的中英文描述、负面提示词。
- `docs/CAST_SPRITES.md`：配角的身高与画布规格。
- `docs/ART_ASSETS.md`：汐的设定，以及整体美术方向。

**画风参考**：每张都要和仓库里现有的立绘同一画风。生成时把对应的现有图片当参考图一起给模型：
- 汐：`assets/characters/shio/shio_casual_stand_neutral.png`
- 陈砚舟：`assets/characters/chen/chen_shop_stand_neutral.png`
- 林知衡：`assets/characters/lin/lin_coat_stand_neutral.png`
- 许静禾：`assets/characters/xu/xu_casual_stand_neutral.png`

同一个人的脸、发型、身材必须和参考图一致，只换衣服、姿势或表情。

## 第一组：配角新服装（14 张，最重要）

规格：1500×3000 透明背景 PNG，全身画到脚，单人，正面略朝画面中央，没有地面阴影、没有文字。每一张的完整提示词 = `CAST.md` 的基础提示词 + 这个人的人物描述 + 对应服装的描述 + 表格里这一行的追加描述 + 负面提示词。

| 文件 | 服装（CAST.md 里的名字） | 表情 |
|---|---|---|
| `assets/characters/chen/chen_out_stand_neutral.png` | 陈砚舟 `out` 探望便服 | 平静 |
| `assets/characters/chen/chen_out_stand_smile.png` | 同上 | 淡淡的笑 |
| `assets/characters/chen/chen_out_stand_worried.png` | 同上 | 担心 |
| `assets/characters/chen/chen_out_stand_sad.png` | 同上 | 难过 |
| `assets/characters/chen/chen_backstage_stand_neutral.png` | 陈砚舟 `backstage` 演出日后台 | 平静 |
| `assets/characters/chen/chen_backstage_stand_smile.png` | 同上 | 淡淡的笑 |
| `assets/characters/chen/chen_backstage_stand_worried.png` | 同上 | 担心 |
| `assets/characters/chen/chen_backstage_stand_sad.png` | 同上 | 难过 |
| `assets/characters/xu/xu_summer_stand_neutral.png` | 许静禾 `summer` 夏天海边 | 平静 |
| `assets/characters/xu/xu_summer_stand_gentle.png` | 同上 | 温和的微笑 |
| `assets/characters/xu/xu_autumn_stand_neutral.png` | 许静禾 `autumn` 秋天外套 | 平静 |
| `assets/characters/xu/xu_autumn_stand_gentle.png` | 同上 | 温和的微笑 |
| `assets/characters/xu/xu_autumn_stand_worried.png` | 同上 | 担心 |
| `assets/characters/xu/xu_autumn_stand_sad.png` | 同上 | 难过 |

**身高**：陈砚舟 170 cm、林知衡 165 cm、许静禾 156 cm。生成工具画不准没关系，画完运行：

```
python3 tools/sprites/normalize_cast.py
```

它会把人物缩放到设定身高、脚底对齐到离画布底边 17 px。之后再用 `--check` 确认每张都显示正确的身高。

## 第二组：林知衡拿病历夹（2 张）

- `assets/characters/lin/lin_coat_chart_neutral.png`
- `assets/characters/lin/lin_coat_chart_serious.png`

穿白大褂，一只手把病历夹抱在胸前（或拿着平板），表情分别是平静和严肃。病历夹和屏幕上**不能有能读出的文字**。其余规格同第一组。

## 第三组：汐的眨眼帧（先做 12 张原图，每张 2 帧，共 24 张；已交 13 组）

游戏会在原图、半闭眼、闭眼三帧之间切换来做眨眼，所以眨眼帧必须是**原图本身的局部修改**：只改眼睛，其余每一个像素都和原图一样，尺寸也一样（1500×2700）。不要重新生成整张图；要用图片编辑或局部重绘（inpainting）只涂眼睛。

文件名在原图文件名后面加 `_blink-half`（半闭）和 `_blink-closed`（全闭），例如：
- `shio_casual_hold_neutral_blink-half.png`
- `shio_casual_hold_neutral_blink-closed.png`

先做剧本里出现最多的 12 张（都在 `assets/characters/shio/`）：

```
shio_casual_hold_neutral    shio_hospital_hold_neutral  shio_casual_stand_neutral
shio_casual_hold_smile      shio_casual_stand_smile     shio_stage_stand_neutral
shio_casual_stand_thinking  shio_stage_stand_smile      shio_casual_hold_thinking
shio_casual_lean_thinking   shio_summer_hold_neutral    shio_casual_lean_smile
```

做完一张，先把三帧并排比对：除了眼睛的区域，不能有任何变化（头发、耳机、脸的轮廓都不能动）。做不到像素级一致的，宁可不交，也不要交错位的。

## 第四组：汐的设定稿（1 张，可选）

`docs/art/shio_model_sheet.png`，横版 3840×2160。内容：
- 汐的正面、侧面、背面三视图；
- 8 个表情的头像：平静、微笑、大笑、害羞、惊讶、思考、难过、含泪；
- 配色表：头发、眼睛、耳机、日常服装的色号；
- 5 套服装（日常、夏装、演出服、春装、病号服）的小全身。

按现有立绘画，**不要改设计**：银白长发、浅蓝灰眼睛、深蓝色头戴式耳机。

## 交付

1. 文件按上面的路径和文件名放好，运行：

   ```
   python3 tools/sprites/normalize_cast.py --check
   python3 tools/sprites/to_webp.py
   npm run manifest
   node --test tests/*.test.cjs
   ```

   都要通过。`to_webp.py` 会给每张新 PNG 生成同名 WebP（游戏和安装包用 WebP，PNG 原图留在仓库里），WebP 也一起提交。
2. 在 `assets/LICENSES.md` 末尾逐张登记，格式照抄已有的行：路径、作者（本项目，写上用的生成工具）、授权、日期、说明。
3. 直接提交到 `main` 分支并推送。不要建分支或 PR，不要改 `src/`、`tools/`、`story-drafts/` 里的任何文件。
4. 最后汇报：交了哪些文件、哪些没做成以及原因；附一张所有新图的缩略图拼图。

## 不能做的

- 不要从网上下载或拼贴别人的图片、素材、字体。
- 不要画出可读的文字、商标或水印。
- 不要改动已有的图，第三组的眨眼帧另存为新文件。
- 不要改人物设定：发型、脸型、瞳色、身材比例都以现有立绘为准。
