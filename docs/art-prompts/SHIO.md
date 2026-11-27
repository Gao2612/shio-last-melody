# 汐的立绘提示词（缺少的组合）

> **2026-11-27**：96 张已入库，剧本用到的组合覆盖 103 / 105。只差 `shio_stage_stand_tired`、`shio_stage_stand_surprised` 两张；另有 5 张病号服是短袖，要改成长袖（见 `docs/ASSET_TODO.md`）。

2026-11-26 按 `src/script.js` 统计：剧本里用到的汐的服装 × 姿势 × 表情组合中，现有 14 张只覆盖 9 种；再加上结算 / 标题画面用到的 2 种，**一共缺 96 张**。下面每一行就是一张图，「用到」一栏是剧本里切到这个组合的次数，越多越优先（每节已按次数排序）。缺图期间游戏会显示相近的立绘（`src/assets.js` 的 `resolveSprite`），所以可以按优先级陆续补。

规格（与现有 14 张一致）：1500 × 2700 透明 PNG，全身画到脚，脚底离画布底边约 17 px，所有图头部位置和大小一致；文件名 `shio_{服装}_{姿势}_{表情}.png`，放进 `assets/characters/shio/` 后运行 `npm run manifest`。参考：`docs/ART_ASSETS.md`、`docs/ASSET_TODO.md`。

> 标「本地已有」的三张，11 月 20 日的交接文档（`docs/汐声素材与后续工作.docx`）说已经导出、存在本地素材目录里但没入库，先找找，找到就不用再生成。

## 怎么用

每张图 = **基础提示词** + **服装** + **这一行的追加描述**，三段按顺序拼起来；负面提示词在文件末尾。病号服用普通医院的通用款，不需要另外的设计稿。

- **ChatGPT / OpenAI 生图**（汐现有的 14 张就是用它生成的，见 `assets/LICENSES.md`）：先把一张现有立绘作为参考图一起发过去，写「保持同一个角色、同样的画风和比例，只改姿势 / 表情」。它不认负面提示词这一栏，把「避免：……」那句放在提示词最后即可。可以直接要求透明背景。
- **Stable Diffusion**：英文三段拼成正向提示词，负面提示词用末尾的 SD 版；用参考图（IP-Adapter / reference）锁定长相。
- **Midjourney**：英文三段拼起来，后面加 `--ar 5:9`（配角用 `--ar 1:2`）和 `--no text, watermark, background`；用 `--cref` 加一张现有立绘锁定长相。Midjourney 不出透明背景，出纯灰底后再抠图。
- 先出一张最常用的（每节第一行），确认长相和服装后，再拿它当参考图出同一服装的其他差分，长相最稳。
- 同一个人所有差分的**头的位置和大小要一致**（切换时不跳动）。生成后发给我，我来统一抠图、对齐到规格画布和地面线，再接进游戏。

## 基础提示词（所有图共用）

**中文**

> 全身立绘，日系二次元视觉小说风格的女主角「汐」：20 岁左右，身高 158 cm，身材纤细；银白色及腰长发，微卷，侧分刘海；浅蓝灰色眼睛；头上一直戴着深藏青色的包耳式耳机（没有任何品牌标志）。干净的现代动画插画，线条细而清晰，柔和的赛璐璐上色和轻微渐变，色调偏冷（蓝白、暮色），光从左上方来。单人，正面站立，身体微微朝向画面中央；从头顶到鞋子完整入画，脚踩在画面底部，不要裁切。纯浅灰色背景（或透明背景），没有地面阴影，没有文字。竖版，宽高比 5:9。

**English**

> Full-body standing character sprite of "Shio", the heroine of a Japanese-style anime visual novel. About 20 years old, 158 cm, slender. Very long silver-white hair reaching her waist, softly wavy, side-swept bangs; pale blue-gray eyes; always wearing dark navy over-ear headphones (no brand logo). Clean modern anime illustration, thin crisp lineart, soft cel shading with subtle gradients, cool palette (blue-white, dusk tones), soft light from the upper left. Single character, front view, body turned very slightly toward the center, entire figure visible from the top of the head to the shoes, feet near the bottom edge, nothing cropped. Plain flat light-gray background (or transparent), no floor shadow, no text. Vertical, 5:9 aspect ratio.

## 姿势与表情说明（每行追加描述由这两部分组成）

| 姿势 | 中文 | English |
|---|---|---|
| `stand` | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里） | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets) |
| `hold` | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound |
| `lean` | 双手背在身后，上身微微前倾，带一点俏皮的姿态 | hands clasped behind her back, upper body leaning slightly forward, a playful posture |
| `headphones` | 一只手（或双手）轻轻按着头上的耳机，像在专心听 | one hand (or both) gently pressed against the over-ear headphones she is wearing, as if listening closely |

| 表情 | 中文 | English |
|---|---|---|
| `neutral` | 平常、放松的表情，嘴角自然 | calm, relaxed neutral expression, mouth at rest |
| `smile` | 温柔的微笑，闭着嘴 | gentle closed-mouth smile |
| `laugh` | 开怀地笑，眼睛弯起，张着嘴 | laughing openly, eyes curved into crescents, mouth open |
| `shy` | 害羞，脸颊泛红，视线稍微移开 | shy, cheeks blushing, glancing slightly away |
| `pout` | 撒娇地鼓起一边脸颊，有点不服气 | pouting playfully, one cheek puffed, a little sulky |
| `surprised` | 惊讶，眼睛睁大，嘴微微张开 | surprised, eyes widened, lips slightly parted |
| `thinking` | 在想事情：视线移向一侧上方，嘴唇轻抿，可以把一根手指轻轻抵在下巴或嘴边（不影响姿势时） | thoughtful, eyes looking up and to the side, lips lightly pressed together (a finger may touch her chin if the pose allows) |
| `listening` | 闭着眼睛专心聆听，神情安静、满足 | eyes closed, listening intently, quiet and content |
| `sadsmile` | 勉强的笑：嘴角在笑，眉头和眼神却带着难过 | a forced smile: lips smiling while her brows and eyes look sad |
| `sad` | 难过，眉尾下垂，视线垂下 | sad, brows drooping, eyes cast down |
| `teary` | 眼眶含泪但没有流下来，忍着 | eyes brimming with tears that have not fallen, holding them back |
| `tired` | 疲惫，脸色有点苍白，眼皮略沉（只到憔悴为止，不要病态） | tired, slightly pale, heavy eyelids (only weary, nothing sickly or graphic) |
| `determined` | 坚定，目光直视前方，嘴唇抿紧 | determined, steady gaze straight ahead, lips set firmly |

## 日常服 `casual`（35 张）

**服装（中文）**：偏大的灰蓝色连帽拉链外套（拉链敞开，橘红色抽绳，下摆两侧有橘红色抽绳扣），米白色圆领 T 恤，藏青色直筒长裤，白色运动鞋

**Outfit (English)**: oversized slate-blue zip-up hooded jacket worn open, coral-orange drawstrings and toggle cords at the hem, off-white crew-neck T-shirt, navy straight wide-leg trousers, white sneakers

| # | 文件名 | 用到 | 中文追加描述 | English addition |
|---|---|---|---|---|
| 1 | `shio_casual_hold_neutral.png` | 剧本 51 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；平常、放松的表情，嘴角自然。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; calm, relaxed neutral expression, mouth at rest. |
| 2 | `shio_casual_hold_smile.png` | 剧本 42 次；第一章剧情、标题；**本地已有** | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；温柔的微笑，闭着嘴。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; gentle closed-mouth smile. |
| 3 | `shio_casual_stand_thinking.png` | 剧本 36 次 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；在想事情：视线移向一侧上方，嘴唇轻抿，可以把一根手指轻轻抵在下巴或嘴边（不影响姿势时）。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); thoughtful, eyes looking up and to the side, lips lightly pressed together (a finger may touch her chin if the pose allows). |
| 4 | `shio_casual_hold_thinking.png` | 剧本 35 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；在想事情：视线移向一侧上方，嘴唇轻抿，可以把一根手指轻轻抵在下巴或嘴边（不影响姿势时）。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; thoughtful, eyes looking up and to the side, lips lightly pressed together (a finger may touch her chin if the pose allows). |
| 5 | `shio_casual_lean_thinking.png` | 剧本 33 次 | 双手背在身后，上身微微前倾，带一点俏皮的姿态；在想事情：视线移向一侧上方，嘴唇轻抿，可以把一根手指轻轻抵在下巴或嘴边（不影响姿势时）。 | hands clasped behind her back, upper body leaning slightly forward, a playful posture; thoughtful, eyes looking up and to the side, lips lightly pressed together (a finger may touch her chin if the pose allows). |
| 6 | `shio_casual_lean_smile.png` | 剧本 32 次 | 双手背在身后，上身微微前倾，带一点俏皮的姿态；温柔的微笑，闭着嘴。 | hands clasped behind her back, upper body leaning slightly forward, a playful posture; gentle closed-mouth smile. |
| 7 | `shio_casual_lean_neutral.png` | 剧本 28 次 | 双手背在身后，上身微微前倾，带一点俏皮的姿态；平常、放松的表情，嘴角自然。 | hands clasped behind her back, upper body leaning slightly forward, a playful posture; calm, relaxed neutral expression, mouth at rest. |
| 8 | `shio_casual_stand_laugh.png` | 剧本 17 次；结算 S | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；开怀地笑，眼睛弯起，张着嘴。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); laughing openly, eyes curved into crescents, mouth open. |
| 9 | `shio_casual_headphones_neutral.png` | 剧本 13 次 | 一只手（或双手）轻轻按着头上的耳机，像在专心听；平常、放松的表情，嘴角自然。 | one hand (or both) gently pressed against the over-ear headphones she is wearing, as if listening closely; calm, relaxed neutral expression, mouth at rest. |
| 10 | `shio_casual_hold_laugh.png` | 剧本 12 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；开怀地笑，眼睛弯起，张着嘴。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; laughing openly, eyes curved into crescents, mouth open. |
| 11 | `shio_casual_headphones_smile.png` | 剧本 11 次 | 一只手（或双手）轻轻按着头上的耳机，像在专心听；温柔的微笑，闭着嘴。 | one hand (or both) gently pressed against the over-ear headphones she is wearing, as if listening closely; gentle closed-mouth smile. |
| 12 | `shio_casual_stand_surprised.png` | 剧本 11 次 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；惊讶，眼睛睁大，嘴微微张开。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); surprised, eyes widened, lips slightly parted. |
| 13 | `shio_casual_hold_sadsmile.png` | 剧本 10 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；勉强的笑：嘴角在笑，眉头和眼神却带着难过。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; a forced smile: lips smiling while her brows and eyes look sad. |
| 14 | `shio_casual_headphones_thinking.png` | 剧本 9 次 | 一只手（或双手）轻轻按着头上的耳机，像在专心听；在想事情：视线移向一侧上方，嘴唇轻抿，可以把一根手指轻轻抵在下巴或嘴边（不影响姿势时）。 | one hand (or both) gently pressed against the over-ear headphones she is wearing, as if listening closely; thoughtful, eyes looking up and to the side, lips lightly pressed together (a finger may touch her chin if the pose allows). |
| 15 | `shio_casual_lean_laugh.png` | 剧本 9 次 | 双手背在身后，上身微微前倾，带一点俏皮的姿态；开怀地笑，眼睛弯起，张着嘴。 | hands clasped behind her back, upper body leaning slightly forward, a playful posture; laughing openly, eyes curved into crescents, mouth open. |
| 16 | `shio_casual_lean_surprised.png` | 剧本 8 次 | 双手背在身后，上身微微前倾，带一点俏皮的姿态；惊讶，眼睛睁大，嘴微微张开。 | hands clasped behind her back, upper body leaning slightly forward, a playful posture; surprised, eyes widened, lips slightly parted. |
| 17 | `shio_casual_stand_pout.png` | 剧本 7 次；结算失败 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；撒娇地鼓起一边脸颊，有点不服气。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); pouting playfully, one cheek puffed, a little sulky. |
| 18 | `shio_casual_hold_surprised.png` | 剧本 6 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；惊讶，眼睛睁大，嘴微微张开。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; surprised, eyes widened, lips slightly parted. |
| 19 | `shio_casual_hold_pout.png` | 剧本 6 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；撒娇地鼓起一边脸颊，有点不服气。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; pouting playfully, one cheek puffed, a little sulky. |
| 20 | `shio_casual_hold_shy.png` | 剧本 6 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；害羞，脸颊泛红，视线稍微移开。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; shy, cheeks blushing, glancing slightly away. |
| 21 | `shio_casual_stand_determined.png` | 剧本 5 次 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；坚定，目光直视前方，嘴唇抿紧。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); determined, steady gaze straight ahead, lips set firmly. |
| 22 | `shio_casual_hold_sad.png` | 剧本 4 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；难过，眉尾下垂，视线垂下。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; sad, brows drooping, eyes cast down. |
| 23 | `shio_casual_hold_listening.png` | 剧本 3 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；闭着眼睛专心聆听，神情安静、满足。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; eyes closed, listening intently, quiet and content. |
| 24 | `shio_casual_headphones_shy.png` | 剧本 3 次 | 一只手（或双手）轻轻按着头上的耳机，像在专心听；害羞，脸颊泛红，视线稍微移开。 | one hand (or both) gently pressed against the over-ear headphones she is wearing, as if listening closely; shy, cheeks blushing, glancing slightly away. |
| 25 | `shio_casual_headphones_surprised.png` | 剧本 3 次 | 一只手（或双手）轻轻按着头上的耳机，像在专心听；惊讶，眼睛睁大，嘴微微张开。 | one hand (or both) gently pressed against the over-ear headphones she is wearing, as if listening closely; surprised, eyes widened, lips slightly parted. |
| 26 | `shio_casual_headphones_laugh.png` | 剧本 3 次 | 一只手（或双手）轻轻按着头上的耳机，像在专心听；开怀地笑，眼睛弯起，张着嘴。 | one hand (or both) gently pressed against the over-ear headphones she is wearing, as if listening closely; laughing openly, eyes curved into crescents, mouth open. |
| 27 | `shio_casual_hold_determined.png` | 剧本 3 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；坚定，目光直视前方，嘴唇抿紧。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; determined, steady gaze straight ahead, lips set firmly. |
| 28 | `shio_casual_headphones_pout.png` | 剧本 2 次 | 一只手（或双手）轻轻按着头上的耳机，像在专心听；撒娇地鼓起一边脸颊，有点不服气。 | one hand (or both) gently pressed against the over-ear headphones she is wearing, as if listening closely; pouting playfully, one cheek puffed, a little sulky. |
| 29 | `shio_casual_stand_listening.png` | 剧本 2 次 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；闭着眼睛专心聆听，神情安静、满足。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); eyes closed, listening intently, quiet and content. |
| 30 | `shio_casual_lean_listening.png` | 剧本 2 次 | 双手背在身后，上身微微前倾，带一点俏皮的姿态；闭着眼睛专心聆听，神情安静、满足。 | hands clasped behind her back, upper body leaning slightly forward, a playful posture; eyes closed, listening intently, quiet and content. |
| 31 | `shio_casual_headphones_determined.png` | 剧本 1 次 | 一只手（或双手）轻轻按着头上的耳机，像在专心听；坚定，目光直视前方，嘴唇抿紧。 | one hand (or both) gently pressed against the over-ear headphones she is wearing, as if listening closely; determined, steady gaze straight ahead, lips set firmly. |
| 32 | `shio_casual_lean_determined.png` | 剧本 1 次 | 双手背在身后，上身微微前倾，带一点俏皮的姿态；坚定，目光直视前方，嘴唇抿紧。 | hands clasped behind her back, upper body leaning slightly forward, a playful posture; determined, steady gaze straight ahead, lips set firmly. |
| 33 | `shio_casual_lean_shy.png` | 剧本 1 次 | 双手背在身后，上身微微前倾，带一点俏皮的姿态；害羞，脸颊泛红，视线稍微移开。 | hands clasped behind her back, upper body leaning slightly forward, a playful posture; shy, cheeks blushing, glancing slightly away. |
| 34 | `shio_casual_hold_teary.png` | 剧本 1 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；眼眶含泪但没有流下来，忍着。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; eyes brimming with tears that have not fallen, holding them back. |
| 35 | `shio_casual_stand_sadsmile.png` | 标题第二章、结算 C；**本地已有** | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；勉强的笑：嘴角在笑，眉头和眼神却带着难过。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); a forced smile: lips smiling while her brows and eyes look sad. |

## 病号服（通用款） `hospital`（28 张）

**服装（中文）**：普通医院的通用病号服：浅蓝白竖条纹的上衣和长裤，宽松、没有任何医院名称或标志，白色软底拖鞋；仍然戴着耳机。只表现到朴素、有点疲惫，不画输液管、病床、伤口等医疗画面

**Outfit (English)**: a standard generic hospital patient outfit: loose light-blue-and-white vertically striped top and trousers with no hospital name or logo, soft white slippers; she still wears her headphones. Keep it plain and gentle: no IV lines, no hospital bed, no wounds or medical equipment

| # | 文件名 | 用到 | 中文追加描述 | English addition |
|---|---|---|---|---|
| 36 | `shio_hospital_hold_neutral.png` | 剧本 51 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；平常、放松的表情，嘴角自然。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; calm, relaxed neutral expression, mouth at rest. |
| 37 | `shio_hospital_stand_neutral.png` | 剧本 27 次 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；平常、放松的表情，嘴角自然。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); calm, relaxed neutral expression, mouth at rest. |
| 38 | `shio_hospital_stand_thinking.png` | 剧本 23 次 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；在想事情：视线移向一侧上方，嘴唇轻抿，可以把一根手指轻轻抵在下巴或嘴边（不影响姿势时）。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); thoughtful, eyes looking up and to the side, lips lightly pressed together (a finger may touch her chin if the pose allows). |
| 39 | `shio_hospital_headphones_neutral.png` | 剧本 19 次 | 一只手（或双手）轻轻按着头上的耳机，像在专心听；平常、放松的表情，嘴角自然。 | one hand (or both) gently pressed against the over-ear headphones she is wearing, as if listening closely; calm, relaxed neutral expression, mouth at rest. |
| 40 | `shio_hospital_hold_sad.png` | 剧本 18 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；难过，眉尾下垂，视线垂下。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; sad, brows drooping, eyes cast down. |
| 41 | `shio_hospital_stand_smile.png` | 剧本 16 次 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；温柔的微笑，闭着嘴。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); gentle closed-mouth smile. |
| 42 | `shio_hospital_headphones_thinking.png` | 剧本 14 次 | 一只手（或双手）轻轻按着头上的耳机，像在专心听；在想事情：视线移向一侧上方，嘴唇轻抿，可以把一根手指轻轻抵在下巴或嘴边（不影响姿势时）。 | one hand (or both) gently pressed against the over-ear headphones she is wearing, as if listening closely; thoughtful, eyes looking up and to the side, lips lightly pressed together (a finger may touch her chin if the pose allows). |
| 43 | `shio_hospital_hold_thinking.png` | 剧本 13 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；在想事情：视线移向一侧上方，嘴唇轻抿，可以把一根手指轻轻抵在下巴或嘴边（不影响姿势时）。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; thoughtful, eyes looking up and to the side, lips lightly pressed together (a finger may touch her chin if the pose allows). |
| 44 | `shio_hospital_headphones_smile.png` | 剧本 12 次 | 一只手（或双手）轻轻按着头上的耳机，像在专心听；温柔的微笑，闭着嘴。 | one hand (or both) gently pressed against the over-ear headphones she is wearing, as if listening closely; gentle closed-mouth smile. |
| 45 | `shio_hospital_hold_smile.png` | 剧本 6 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；温柔的微笑，闭着嘴。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; gentle closed-mouth smile. |
| 46 | `shio_hospital_hold_sadsmile.png` | 剧本 6 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；勉强的笑：嘴角在笑，眉头和眼神却带着难过。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; a forced smile: lips smiling while her brows and eyes look sad. |
| 47 | `shio_hospital_stand_laugh.png` | 剧本 4 次 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；开怀地笑，眼睛弯起，张着嘴。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); laughing openly, eyes curved into crescents, mouth open. |
| 48 | `shio_hospital_stand_shy.png` | 剧本 3 次 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；害羞，脸颊泛红，视线稍微移开。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); shy, cheeks blushing, glancing slightly away. |
| 49 | `shio_hospital_stand_surprised.png` | 剧本 3 次 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；惊讶，眼睛睁大，嘴微微张开。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); surprised, eyes widened, lips slightly parted. |
| 50 | `shio_hospital_headphones_laugh.png` | 剧本 3 次 | 一只手（或双手）轻轻按着头上的耳机，像在专心听；开怀地笑，眼睛弯起，张着嘴。 | one hand (or both) gently pressed against the over-ear headphones she is wearing, as if listening closely; laughing openly, eyes curved into crescents, mouth open. |
| 51 | `shio_hospital_headphones_surprised.png` | 剧本 3 次 | 一只手（或双手）轻轻按着头上的耳机，像在专心听；惊讶，眼睛睁大，嘴微微张开。 | one hand (or both) gently pressed against the over-ear headphones she is wearing, as if listening closely; surprised, eyes widened, lips slightly parted. |
| 52 | `shio_hospital_headphones_shy.png` | 剧本 3 次 | 一只手（或双手）轻轻按着头上的耳机，像在专心听；害羞，脸颊泛红，视线稍微移开。 | one hand (or both) gently pressed against the over-ear headphones she is wearing, as if listening closely; shy, cheeks blushing, glancing slightly away. |
| 53 | `shio_hospital_stand_tired.png` | 剧本 3 次 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；疲惫，脸色有点苍白，眼皮略沉（只到憔悴为止，不要病态）。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); tired, slightly pale, heavy eyelids (only weary, nothing sickly or graphic). |
| 54 | `shio_hospital_hold_teary.png` | 剧本 3 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；眼眶含泪但没有流下来，忍着。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; eyes brimming with tears that have not fallen, holding them back. |
| 55 | `shio_hospital_stand_pout.png` | 剧本 2 次 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；撒娇地鼓起一边脸颊，有点不服气。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); pouting playfully, one cheek puffed, a little sulky. |
| 56 | `shio_hospital_hold_surprised.png` | 剧本 2 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；惊讶，眼睛睁大，嘴微微张开。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; surprised, eyes widened, lips slightly parted. |
| 57 | `shio_hospital_hold_determined.png` | 剧本 2 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；坚定，目光直视前方，嘴唇抿紧。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; determined, steady gaze straight ahead, lips set firmly. |
| 58 | `shio_hospital_hold_tired.png` | 剧本 2 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；疲惫，脸色有点苍白，眼皮略沉（只到憔悴为止，不要病态）。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; tired, slightly pale, heavy eyelids (only weary, nothing sickly or graphic). |
| 59 | `shio_hospital_headphones_listening.png` | 剧本 2 次 | 一只手（或双手）轻轻按着头上的耳机，像在专心听；闭着眼睛专心聆听，神情安静、满足。 | one hand (or both) gently pressed against the over-ear headphones she is wearing, as if listening closely; eyes closed, listening intently, quiet and content. |
| 60 | `shio_hospital_headphones_sadsmile.png` | 剧本 1 次 | 一只手（或双手）轻轻按着头上的耳机，像在专心听；勉强的笑：嘴角在笑，眉头和眼神却带着难过。 | one hand (or both) gently pressed against the over-ear headphones she is wearing, as if listening closely; a forced smile: lips smiling while her brows and eyes look sad. |
| 61 | `shio_hospital_headphones_tired.png` | 剧本 1 次 | 一只手（或双手）轻轻按着头上的耳机，像在专心听；疲惫，脸色有点苍白，眼皮略沉（只到憔悴为止，不要病态）。 | one hand (or both) gently pressed against the over-ear headphones she is wearing, as if listening closely; tired, slightly pale, heavy eyelids (only weary, nothing sickly or graphic). |
| 62 | `shio_hospital_headphones_pout.png` | 剧本 1 次 | 一只手（或双手）轻轻按着头上的耳机，像在专心听；撒娇地鼓起一边脸颊，有点不服气。 | one hand (or both) gently pressed against the over-ear headphones she is wearing, as if listening closely; pouting playfully, one cheek puffed, a little sulky. |
| 63 | `shio_hospital_stand_listening.png` | 剧本 1 次 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；闭着眼睛专心聆听，神情安静、满足。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); eyes closed, listening intently, quiet and content. |

## 夏装 `summer`（26 张）

**服装（中文）**：奶白色短袖翻领衬衫（下摆塞进裙子），浅蓝色高腰百褶中长裙，白色运动鞋

**Outfit (English)**: cream short-sleeved open-collar blouse tucked into a pale blue high-waisted pleated midi skirt, white sneakers

| # | 文件名 | 用到 | 中文追加描述 | English addition |
|---|---|---|---|---|
| 64 | `shio_summer_hold_neutral.png` | 剧本 31 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；平常、放松的表情，嘴角自然。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; calm, relaxed neutral expression, mouth at rest. |
| 65 | `shio_summer_lean_thinking.png` | 剧本 28 次 | 双手背在身后，上身微微前倾，带一点俏皮的姿态；在想事情：视线移向一侧上方，嘴唇轻抿，可以把一根手指轻轻抵在下巴或嘴边（不影响姿势时）。 | hands clasped behind her back, upper body leaning slightly forward, a playful posture; thoughtful, eyes looking up and to the side, lips lightly pressed together (a finger may touch her chin if the pose allows). |
| 66 | `shio_summer_hold_thinking.png` | 剧本 25 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；在想事情：视线移向一侧上方，嘴唇轻抿，可以把一根手指轻轻抵在下巴或嘴边（不影响姿势时）。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; thoughtful, eyes looking up and to the side, lips lightly pressed together (a finger may touch her chin if the pose allows). |
| 67 | `shio_summer_hold_smile.png` | 剧本 24 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；温柔的微笑，闭着嘴。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; gentle closed-mouth smile. |
| 68 | `shio_summer_lean_smile.png` | 剧本 24 次；标题第三章；**本地已有** | 双手背在身后，上身微微前倾，带一点俏皮的姿态；温柔的微笑，闭着嘴。 | hands clasped behind her back, upper body leaning slightly forward, a playful posture; gentle closed-mouth smile. |
| 69 | `shio_summer_lean_neutral.png` | 剧本 22 次 | 双手背在身后，上身微微前倾，带一点俏皮的姿态；平常、放松的表情，嘴角自然。 | hands clasped behind her back, upper body leaning slightly forward, a playful posture; calm, relaxed neutral expression, mouth at rest. |
| 70 | `shio_summer_stand_thinking.png` | 剧本 13 次 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；在想事情：视线移向一侧上方，嘴唇轻抿，可以把一根手指轻轻抵在下巴或嘴边（不影响姿势时）。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); thoughtful, eyes looking up and to the side, lips lightly pressed together (a finger may touch her chin if the pose allows). |
| 71 | `shio_summer_stand_smile.png` | 剧本 10 次；第三章结算 A/B | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；温柔的微笑，闭着嘴。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); gentle closed-mouth smile. |
| 72 | `shio_summer_stand_neutral.png` | 剧本 9 次 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；平常、放松的表情，嘴角自然。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); calm, relaxed neutral expression, mouth at rest. |
| 73 | `shio_summer_lean_shy.png` | 剧本 8 次 | 双手背在身后，上身微微前倾，带一点俏皮的姿态；害羞，脸颊泛红，视线稍微移开。 | hands clasped behind her back, upper body leaning slightly forward, a playful posture; shy, cheeks blushing, glancing slightly away. |
| 74 | `shio_summer_lean_pout.png` | 剧本 5 次 | 双手背在身后，上身微微前倾，带一点俏皮的姿态；撒娇地鼓起一边脸颊，有点不服气。 | hands clasped behind her back, upper body leaning slightly forward, a playful posture; pouting playfully, one cheek puffed, a little sulky. |
| 75 | `shio_summer_hold_surprised.png` | 剧本 4 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；惊讶，眼睛睁大，嘴微微张开。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; surprised, eyes widened, lips slightly parted. |
| 76 | `shio_summer_hold_laugh.png` | 剧本 4 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；开怀地笑，眼睛弯起，张着嘴。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; laughing openly, eyes curved into crescents, mouth open. |
| 77 | `shio_summer_hold_pout.png` | 剧本 3 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；撒娇地鼓起一边脸颊，有点不服气。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; pouting playfully, one cheek puffed, a little sulky. |
| 78 | `shio_summer_hold_shy.png` | 剧本 3 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；害羞，脸颊泛红，视线稍微移开。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; shy, cheeks blushing, glancing slightly away. |
| 79 | `shio_summer_lean_determined.png` | 剧本 3 次 | 双手背在身后，上身微微前倾，带一点俏皮的姿态；坚定，目光直视前方，嘴唇抿紧。 | hands clasped behind her back, upper body leaning slightly forward, a playful posture; determined, steady gaze straight ahead, lips set firmly. |
| 80 | `shio_summer_lean_surprised.png` | 剧本 3 次 | 双手背在身后，上身微微前倾，带一点俏皮的姿态；惊讶，眼睛睁大，嘴微微张开。 | hands clasped behind her back, upper body leaning slightly forward, a playful posture; surprised, eyes widened, lips slightly parted. |
| 81 | `shio_summer_stand_laugh.png` | 剧本 3 次；第三章结算 S | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；开怀地笑，眼睛弯起，张着嘴。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); laughing openly, eyes curved into crescents, mouth open. |
| 82 | `shio_summer_hold_determined.png` | 剧本 2 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；坚定，目光直视前方，嘴唇抿紧。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; determined, steady gaze straight ahead, lips set firmly. |
| 83 | `shio_summer_hold_listening.png` | 剧本 2 次 | 双手在胸前拿着一支小小的手持录音笔（银灰色，没有任何标志），像刚录完一段声音；闭着眼睛专心聆听，神情安静、满足。 | holding a small handheld voice recorder (plain silver-gray, no logo) in both hands at chest height, as if she has just recorded a sound; eyes closed, listening intently, quiet and content. |
| 84 | `shio_summer_lean_sadsmile.png` | 剧本 2 次 | 双手背在身后，上身微微前倾，带一点俏皮的姿态；勉强的笑：嘴角在笑，眉头和眼神却带着难过。 | hands clasped behind her back, upper body leaning slightly forward, a playful posture; a forced smile: lips smiling while her brows and eyes look sad. |
| 85 | `shio_summer_lean_teary.png` | 剧本 2 次 | 双手背在身后，上身微微前倾，带一点俏皮的姿态；眼眶含泪但没有流下来，忍着。 | hands clasped behind her back, upper body leaning slightly forward, a playful posture; eyes brimming with tears that have not fallen, holding them back. |
| 86 | `shio_summer_stand_shy.png` | 剧本 2 次 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；害羞，脸颊泛红，视线稍微移开。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); shy, cheeks blushing, glancing slightly away. |
| 87 | `shio_summer_stand_listening.png` | 剧本 2 次 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；闭着眼睛专心聆听，神情安静、满足。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); eyes closed, listening intently, quiet and content. |
| 88 | `shio_summer_stand_pout.png` | 剧本 1 次；第三章结算失败 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；撒娇地鼓起一边脸颊，有点不服气。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); pouting playfully, one cheek puffed, a little sulky. |
| 89 | `shio_summer_stand_surprised.png` | 剧本 1 次 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；惊讶，眼睛睁大，嘴微微张开。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); surprised, eyes widened, lips slightly parted. |

## 演出服（终章） `stage`（7 张）

**服装（中文）**：藏青色修身短外套（白色滚边、金色纽扣），里面是浅蓝色多层雪纺连衣裙（及膝），黑色系带短靴

**Outfit (English)**: fitted navy cropped jacket with white piping and gold buttons over a pale blue layered chiffon knee-length dress, black lace-up ankle boots

| # | 文件名 | 用到 | 中文追加描述 | English addition |
|---|---|---|---|---|
| 90 | `shio_stage_stand_neutral.png` | 剧本 28 次 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；平常、放松的表情，嘴角自然。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); calm, relaxed neutral expression, mouth at rest. |
| 91 | `shio_stage_stand_thinking.png` | 剧本 12 次 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；在想事情：视线移向一侧上方，嘴唇轻抿，可以把一根手指轻轻抵在下巴或嘴边（不影响姿势时）。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); thoughtful, eyes looking up and to the side, lips lightly pressed together (a finger may touch her chin if the pose allows). |
| 92 | `shio_stage_stand_shy.png` | 剧本 6 次 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；害羞，脸颊泛红，视线稍微移开。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); shy, cheeks blushing, glancing slightly away. |
| 93 | `shio_stage_stand_laugh.png` | 剧本 5 次；终章结算 S | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；开怀地笑，眼睛弯起，张着嘴。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); laughing openly, eyes curved into crescents, mouth open. |
| 94 | `shio_stage_stand_listening.png` | 剧本 3 次 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；闭着眼睛专心聆听，神情安静、满足。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); eyes closed, listening intently, quiet and content. |
| 95 | `shio_stage_stand_pout.png` | 剧本 1 次；终章结算失败 | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；撒娇地鼓起一边脸颊，有点不服气。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); pouting playfully, one cheek puffed, a little sulky. |
| 96 | `shio_stage_stand_sadsmile.png` | 终章结算 C | 基本站姿：身体正对画面，双臂自然下垂（日常服可以双手插在外套口袋里）；勉强的笑：嘴角在笑，眉头和眼神却带着难过。 | basic standing pose, facing the viewer, arms relaxed at her sides (hands may rest in the jacket pockets); a forced smile: lips smiling while her brows and eyes look sad. |

## 负面提示词

**中文（写在提示词最后）**

> 避免：多人、多余的手指或手臂、畸形的手、裁掉头顶或脚、背景场景、地面阴影、文字、水印、签名、品牌标志、写实照片风格、3D 渲染、厚涂油画风、过度高光、性感化或暴露的服装、血迹、医疗器械。

**English**

> multiple people, extra fingers, extra arms, deformed hands, cropped head, cropped feet, background scenery, floor shadow, text, watermark, signature, logo, photorealistic, 3d render, thick painterly oil style, harsh specular highlights, sexualized pose, revealing clothes, blood, medical equipment, low quality, blurry, jpeg artifacts

**Stable Diffusion 负面提示词**

```
lowres, bad anatomy, bad hands, extra fingers, missing fingers, extra arms, multiple people, cropped, out of frame, head out of frame, feet out of frame, background, scenery, floor shadow, text, watermark, signature, logo, photorealistic, 3d, painterly, oversaturated, nsfw, revealing clothes, blood, medical equipment, blurry, jpeg artifacts
```

## 另一种做法：分层立绘

引擎也支持身体和脸分开（`shio_{服装}_{姿势}_base.png` + `shio_{姿势}_face_{表情}.png`），身体 11 张 + 表情 46 张就能覆盖全部组合（见 `docs/ASSET_TODO.md`）。但生图工具很难让脸和身体逐像素对齐，所以用 AI 出图时建议按上面一张一张出整张图；如果之后请画师，再考虑分层。
