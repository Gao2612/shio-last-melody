# 配角立绘提示词（陈砚舟、林知衡、许静禾）

按 `docs/CAST_SPRITES.md` 的 P0 清单，一共 **18 张**（陈砚舟 8、林知衡 4、许静禾 6）。剧本和设定里只写了年龄、身份和性格，**发型、眼镜、衣服颜色等长相细节是这份提示词里提议的**，不合适可以直接改对应那一句。

规格：1500 × 3000 透明 PNG（比汐的画布高，给高个子留空间），全身画到脚，脚底离底边约 17 px；与汐同一个比例尺（约 16.6 px / cm），身高差只体现在头顶高低。文件名 `{id}_{服装}_{姿势}_{表情}.png`，放进 `assets/characters/{id}/`（`chen` / `lin` / `xu`）。生成工具做不到精确尺寸，出图后发给我，我按身高统一缩放、对齐地面线。

## 怎么用

每张图 = **基础提示词** + **服装** + **这一行的追加描述**，三段按顺序拼起来；负面提示词在文件末尾。每个人另有一段**人物描述**，接在基础提示词后面。参考图可以用汐的现有立绘（锁定画风），再用这个人第一张图（锁定长相）。

- **ChatGPT / OpenAI 生图**（汐现有的 14 张就是用它生成的，见 `assets/LICENSES.md`）：先把一张现有立绘作为参考图一起发过去，写「保持同一个角色、同样的画风和比例，只改姿势 / 表情」。它不认负面提示词这一栏，把「避免：……」那句放在提示词最后即可。可以直接要求透明背景。
- **Stable Diffusion**：英文三段拼成正向提示词，负面提示词用末尾的 SD 版；用参考图（IP-Adapter / reference）锁定长相。
- **Midjourney**：英文三段拼起来，后面加 `--ar 5:9`（配角用 `--ar 1:2`）和 `--no text, watermark, background`；用 `--cref` 加一张现有立绘锁定长相。Midjourney 不出透明背景，出纯灰底后再抠图。
- 先出一张最常用的（每节第一行），确认长相和服装后，再拿它当参考图出同一服装的其他差分，长相最稳。
- 同一个人所有差分的**头的位置和大小要一致**（切换时不跳动）。生成后发给我，我来统一抠图、对齐到规格画布和地面线，再接进游戏。

## 基础提示词（三个人共用）

**中文**

> 全身立绘，日系二次元视觉小说风格，与女主角「汐」的现有立绘同一画风：干净的现代动画插画，线条细而清晰，柔和的赛璐璐上色和轻微渐变，色调偏冷（蓝白、暮色），光从左上方来。单人，正面站立，身体微微转向画面中央；从头顶到鞋子完整入画，脚踩在画面底部，不要裁切。纯浅灰色背景（或透明背景），没有地面阴影，没有文字。竖版，宽高比 1:2。

**English**

> Full-body standing character sprite for a Japanese-style anime visual novel, in the same art style as the heroine Shio's existing sprites: clean modern anime illustration, thin crisp lineart, soft cel shading with subtle gradients, cool palette (blue-white, dusk tones), soft light from the upper left. Single character, front view, body turned slightly toward the center of the frame, entire figure visible from the top of the head to the shoes, feet near the bottom edge, nothing cropped. Plain flat light-gray background (or transparent), no floor shadow, no text. Vertical, 1:2 aspect ratio.

## 陈砚舟 `chen`（8 张）

38 岁，唱片店「潮间带」老板。身高 170 cm（普通身材，不要画成高个子）。

**人物描述（中文）**：38 岁的男性，海边小城一家唱片店的老板，身高 170 cm，普通身材，不高。深棕色短发，略有点乱，下巴有淡淡的胡茬，眼神温和、有点倦，笑起来眼角有细纹。会修唱机的一双手。性格安静，偶尔说干巴巴的冷笑话。

**Character (English)**: a 38-year-old man who owns a small seaside record shop, 170 cm, average build, not tall. Short slightly messy dark-brown hair, light stubble on the jaw, kind and slightly tired eyes, faint smile lines. The hands of someone who repairs turntables. Quiet, with a dry sense of humor.

**服装 `shop` 店里**：水洗灰蓝色衬衫，袖子挽到手肘，外面系一条深色帆布工作围裙（胸前口袋里插着一把小螺丝刀和一支软毛刷），深灰色长裤，旧皮鞋  
**Outfit `shop`**: a washed blue-gray work shirt with sleeves rolled to the elbows, a dark canvas work apron (a small screwdriver and a soft brush in the chest pocket), dark gray trousers, worn leather shoes

| # | 文件名 | 中文追加描述 | English addition |
|---|---|---|---|
| 1 | `chen_shop_stand_neutral.png` | 服装 `shop`；站立，双臂自然下垂；平常的表情，有点没睡醒。 | outfit `shop`; standing, arms relaxed at his sides; neutral, a little sleepy-looking. |
| 2 | `chen_shop_stand_smile.png` | 服装 `shop`；站立，双臂自然下垂；很淡的笑，像刚说完一个冷笑话。 | outfit `shop`; standing, arms relaxed at his sides; a very faint smile, as if he just told a dry joke. |
| 3 | `chen_shop_stand_worried.png` | 服装 `shop`；站立，双臂自然下垂；担心，眉头微皱，视线看向一侧。 | outfit `shop`; standing, arms relaxed at his sides; worried, brows slightly knitted, glancing to the side. |
| 4 | `chen_shop_stand_sad.png` | 服装 `shop`；站立，双臂自然下垂；难过，嘴角向下，视线垂下。 | outfit `shop`; standing, arms relaxed at his sides; sad, mouth turned down, eyes lowered. |
| 5 | `chen_shop_arms_neutral.png` | 服装 `shop`；双臂抱在胸前（也可以改成一只手把一张黑胶唱片抱在胸前，二选一，全组统一）；平常的表情，有点没睡醒。 | outfit `shop`; arms folded across his chest (alternative: holding a vinyl record against his chest with one arm; pick one and keep it for the whole set); neutral, a little sleepy-looking. |
| 6 | `chen_shop_arms_smile.png` | 服装 `shop`；双臂抱在胸前（也可以改成一只手把一张黑胶唱片抱在胸前，二选一，全组统一）；很淡的笑，像刚说完一个冷笑话。 | outfit `shop`; arms folded across his chest (alternative: holding a vinyl record against his chest with one arm; pick one and keep it for the whole set); a very faint smile, as if he just told a dry joke. |
| 7 | `chen_shop_arms_worried.png` | 服装 `shop`；双臂抱在胸前（也可以改成一只手把一张黑胶唱片抱在胸前，二选一，全组统一）；担心，眉头微皱，视线看向一侧。 | outfit `shop`; arms folded across his chest (alternative: holding a vinyl record against his chest with one arm; pick one and keep it for the whole set); worried, brows slightly knitted, glancing to the side. |
| 8 | `chen_shop_arms_sad.png` | 服装 `shop`；双臂抱在胸前（也可以改成一只手把一张黑胶唱片抱在胸前，二选一，全组统一）；难过，嘴角向下，视线垂下。 | outfit `shop`; arms folded across his chest (alternative: holding a vinyl record against his chest with one arm; pick one and keep it for the whole set); sad, mouth turned down, eyes lowered. |

P1 以后再出：外出服 `out`（同色系的休闲外套，病房探望、后台、结局用）× `stand` × 4 种表情。

## 林知衡 `lin`（4 张）

43 岁，汐的主治医生。身高 174 cm（全员最高，稳重靠站姿，不靠体格）。

**人物描述（中文）**：43 岁的男性医生，身材修长，站姿笔直，身高 174 cm。黑色短发梳得整齐，两鬓有少许白发，戴一副细框眼镜，目光沉稳、专注。说话克制、具体，给人可以信任的感觉。

**Character (English)**: a 43-year-old male attending physician, slim, upright posture, 174 cm. Neatly combed short black hair with a little gray at the temples, thin-framed glasses, calm and attentive eyes. Restrained, precise and trustworthy.

**服装 `coat` 白大褂**：干净的白大褂（敞开），里面浅蓝色衬衫，可以系一条深藏青色领带，灰色西裤，黑色皮鞋；胸前口袋别一支笔和一张没有文字的工作牌  
**Outfit `coat`**: a clean white doctor's coat worn open, light blue shirt, optional dark navy tie, gray slacks, black leather shoes; a pen and a blank ID badge (no text) on the chest pocket

| # | 文件名 | 中文追加描述 | English addition |
|---|---|---|---|
| 9 | `lin_coat_stand_neutral.png` | 服装 `coat`；站立，双手自然下垂或一只手插在白大褂口袋里；平静、克制的表情。 | outfit `coat`; standing, arms relaxed, or one hand in the coat pocket; calm, composed neutral expression. |
| 10 | `lin_coat_stand_gentle.png` | 服装 `coat`；站立，双手自然下垂或一只手插在白大褂口袋里；温和的微笑，让人安心。 | outfit `coat`; standing, arms relaxed, or one hand in the coat pocket; a gentle reassuring smile. |
| 11 | `lin_coat_stand_serious.png` | 服装 `coat`；站立，双手自然下垂或一只手插在白大褂口袋里；严肃，嘴唇抿紧，目光直视。 | outfit `coat`; standing, arms relaxed, or one hand in the coat pocket; serious, lips pressed together, looking straight ahead. |
| 12 | `lin_coat_stand_relieved.png` | 服装 `coat`；站立，双手自然下垂或一只手插在白大褂口袋里；如释重负，肩膀放松，眼神柔和，淡淡的笑（Happy End 用）。 | outfit `coat`; standing, arms relaxed, or one hand in the coat pocket; relieved, shoulders relaxed, softened eyes, a quiet smile. |

P1 以后再出：`chart` 姿势（双手拿着病历夹或平板，屏幕上没有可读的文字）× 4 种表情。

## 许静禾 `xu`（6 张）

46 岁，汐的母亲，在社区图书室工作。身高 156 cm（比汐矮 2 cm）。

**人物描述（中文）**：46 岁的女性，汐的母亲，身材娇小，身高 156 cm，比女儿略矮。深色齐肩短发，在脑后松松地低扎起来，有几缕碎发；脸型和浅蓝灰色的眼睛和女儿有几分像；淡妆，神情安静、话少，有点疲惫但很温柔。照顾人的方式很具体。

**Character (English)**: a 46-year-old woman, Shio's mother, petite, 156 cm, slightly shorter than her daughter. Dark shoulder-length hair loosely tied low at the nape with a few loose strands; her face shape and pale blue-gray eyes resemble her daughter's; light makeup; quiet and reserved, a little tired but very gentle.

**服装 `casual` 外出**：朴素的燕麦色针织开衫，里面浅色衬衫，藏青色及踝长裙（或直筒长裤），平底鞋  
**Outfit `casual`**: a plain oatmeal knit cardigan over a light blouse, a navy ankle-length skirt (or straight trousers), flat shoes

**服装 `home` 家里**：柔软的灰色长袖家居上衣，宽松棉质长裤，室内拖鞋  
**Outfit `home`**: a soft gray long-sleeved home top, loose cotton trousers, house slippers

| # | 文件名 | 中文追加描述 | English addition |
|---|---|---|---|
| 13 | `xu_casual_stand_neutral.png` | 服装 `casual`；站立，双手轻轻交叠在身前；平常的表情，话少、安静。 | outfit `casual`; standing, hands lightly folded in front of her; quiet neutral expression. |
| 14 | `xu_casual_stand_gentle.png` | 服装 `casual`；站立，双手轻轻交叠在身前；温柔的微笑。 | outfit `casual`; standing, hands lightly folded in front of her; a gentle soft smile. |
| 15 | `xu_casual_stand_worried.png` | 服装 `casual`；站立，双手轻轻交叠在身前；担心，眉头微蹙，手指轻轻握紧。 | outfit `casual`; standing, hands lightly folded in front of her; worried, brows slightly knitted. |
| 16 | `xu_casual_stand_sad.png` | 服装 `casual`；站立，双手轻轻交叠在身前；难过，视线垂下。 | outfit `casual`; standing, hands lightly folded in front of her; sad, eyes lowered. |
| 17 | `xu_home_hold_sad.png` | 服装 `home`；双手捧着一个小小的布质抽绳袋放在胸前（里面装着录音笔，录音笔本身不要露出来）；难过，视线垂下。 | outfit `home`; holding a small cloth drawstring pouch in both hands at chest height (a voice recorder is inside; the recorder itself is not visible); sad, eyes lowered. |
| 18 | `xu_home_hold_teary.png` | 服装 `home`；双手捧着一个小小的布质抽绳袋放在胸前（里面装着录音笔，录音笔本身不要露出来）；含泪，眼眶红了但忍着，嘴角努力保持平静。 | outfit `home`; holding a small cloth drawstring pouch in both hands at chest height (a voice recorder is inside; the recorder itself is not visible); teary-eyed, eyes reddened, holding back tears, trying to keep her mouth steady. |

P1 以后再出：其余组合，例如外出服 × `hold`、家居服 × `stand`。

## 负面提示词

**中文（写在提示词最后）**

> 避免：多人、多余的手指或手臂、畸形的手、裁掉头顶或脚、背景场景、地面阴影、文字、水印、签名、品牌标志、写实照片风格、3D 渲染、厚涂油画风、过度高光、血迹、医疗器械。

**English**

> multiple people, extra fingers, extra arms, deformed hands, cropped head, cropped feet, background scenery, floor shadow, text, watermark, signature, logo, photorealistic, 3d render, thick painterly oil style, harsh specular highlights, sexualized pose, revealing clothes, blood, medical equipment, low quality, blurry, jpeg artifacts

**Stable Diffusion 负面提示词**

```
lowres, bad anatomy, bad hands, extra fingers, missing fingers, extra arms, multiple people, cropped, out of frame, head out of frame, feet out of frame, background, scenery, floor shadow, text, watermark, signature, logo, photorealistic, 3d, painterly, oversaturated, nsfw, revealing clothes, blood, medical equipment, blurry, jpeg artifacts
```
