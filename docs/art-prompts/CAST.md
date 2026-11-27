# 配角立绘提示词（陈砚舟、林知衡、许静禾）

一共 **32 张**：陈砚舟 16、林知衡 4、许静禾 12。衣服按剧本里每个人出场的场景分开搭配，每一行都标了场景和服装。标「首批」的 18 张是 `docs/CAST_SPRITES.md` 原来的 P0 清单，先出这些；其余是按场景新增的服装，到位前游戏会先用同一个人最接近的那张。

**发型不做要求**，可以自由发挥，同一个人的所有图保持同一个发型就行。剧本和设定里只写了年龄、身份和性格，眼镜、衣服颜色等细节是这份提示词里提议的，不合适可以直接改对应那一句。

规格：1500 × 3000 透明 PNG（比汐的画布高，给高个子留空间），全身画到脚，脚底离底边约 17 px；与汐同一个比例尺（约 16.6 px / cm），身高差只体现在头顶高低。文件名 `{id}_{服装}_{姿势}_{表情}.png`，放进 `assets/characters/{id}/`（`chen` / `lin` / `xu`）。生成工具做不到精确尺寸，出图后发给我，我按身高统一缩放、对齐地面线。

## 怎么用

每张图 = **基础提示词** + **服装** + **这一行的追加描述**，三段按顺序拼起来；负面提示词在文件末尾。每个人另有一段**人物描述**，接在基础提示词后面。参考图可以用汐的现有立绘（锁定画风），再用这个人第一张图（锁定长相）；换一套衣服时，提示词里写「同一个人，只换衣服」。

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

## 陈砚舟 `chen`（16 张）

38 岁，唱片店「潮间带」老板。身高 170 cm（普通身材，不要画成高个子）。

**人物描述（中文）**：38 岁的男性，海边小城一家唱片店的老板，身高 170 cm，普通身材，不高。下巴有淡淡的胡茬，眼神温和、有点倦，笑起来眼角有细纹。会修唱机的一双手。性格安静，偶尔说干巴巴的冷笑话。发型不限，可以自由发挥，但同一个人的所有图要保持同一个发型。

**Character (English)**: a 38-year-old man who owns a small seaside record shop, 170 cm, average build, not tall. Light stubble on the jaw, kind and slightly tired eyes, faint smile lines. The hands of someone who repairs turntables. Quiet, with a dry sense of humor. Any hairstyle is fine, but keep the same hairstyle across all of this character's images.

**服装（按场景）**

| 服装 | 用在哪些场景 | 中文 | English |
|---|---|---|---|
| `shop` 店里工作服 | 第一章 1-1 唱片店上午、1-5 打烊后，第二章 2-1 唱片店，Bad End 最后回到唱片店（春末到初夏） | 水洗灰蓝色衬衫，袖子挽到手肘，外面系一条深色帆布工作围裙（胸前口袋里插着一把小螺丝刀和一支软毛刷），深灰色长裤，旧皮鞋 | a washed blue-gray work shirt with sleeves rolled to the elbows, a dark canvas work apron (a small screwdriver and a soft brush in the chest pocket), dark gray trousers, worn leather shoes |
| `out` 探望便服 | 终章 4-1 病房探望（初秋下午），Happy End 带唱片来探望 | 不系围裙；深褐色或藏青色的休闲夹克，里面浅色衬衫，深色长裤，旧皮鞋，看得出是特意换过的外出衣服 | no apron; a dark brown or navy casual jacket over a light shirt, dark trousers, worn leather shoes, clearly the clothes he changes into to go out |
| `backstage` 演出日后台 | 终章 4-3 Live House 后台（傍晚），两个结局开头的后台 | 方便干活的深色衣服：黑色长袖 T 恤或深色衬衫，袖子挽起，深色工装裤，运动鞋；脖子上挂着一张没有文字的工作证 | practical dark clothes for helping out: a black long-sleeved T-shirt or dark shirt with sleeves pushed up, dark work trousers, sneakers; a blank staff pass (no text) on a lanyard |

| # | 文件名 | 场景 / 服装 | 中文追加描述 | English addition |
|---|---|---|---|---|
| 1 | `chen_shop_stand_neutral.png`（首批，☑ 2026-11-27） | 店里工作服：第一章 1-1 唱片店上午、1-5 打烊后，第二章 2-1 唱片店，Bad End 最后回到唱片店（春末到初夏） | 穿「店里工作服」那套衣服；站立，双臂自然下垂；平常的表情，有点没睡醒。 | wearing the "shop" outfit; standing, arms relaxed at his sides; neutral, a little sleepy-looking. |
| 2 | `chen_shop_stand_smile.png`（首批） | 店里工作服：第一章 1-1 唱片店上午、1-5 打烊后，第二章 2-1 唱片店，Bad End 最后回到唱片店（春末到初夏） | 穿「店里工作服」那套衣服；站立，双臂自然下垂；很淡的笑，像刚说完一个冷笑话。 | wearing the "shop" outfit; standing, arms relaxed at his sides; a very faint smile, as if he just told a dry joke. |
| 3 | `chen_shop_stand_worried.png`（首批） | 店里工作服：第一章 1-1 唱片店上午、1-5 打烊后，第二章 2-1 唱片店，Bad End 最后回到唱片店（春末到初夏） | 穿「店里工作服」那套衣服；站立，双臂自然下垂；担心，眉头微皱，视线看向一侧。 | wearing the "shop" outfit; standing, arms relaxed at his sides; worried, brows slightly knitted, glancing to the side. |
| 4 | `chen_shop_stand_sad.png`（首批） | 店里工作服：第一章 1-1 唱片店上午、1-5 打烊后，第二章 2-1 唱片店，Bad End 最后回到唱片店（春末到初夏） | 穿「店里工作服」那套衣服；站立，双臂自然下垂；难过，嘴角向下，视线垂下。 | wearing the "shop" outfit; standing, arms relaxed at his sides; sad, mouth turned down, eyes lowered. |
| 5 | `chen_shop_arms_neutral.png`（首批） | 店里工作服：第一章 1-1 唱片店上午、1-5 打烊后，第二章 2-1 唱片店，Bad End 最后回到唱片店（春末到初夏） | 穿「店里工作服」那套衣服；双臂抱在胸前（也可以改成一只手把一张黑胶唱片抱在胸前，二选一，全组统一）；平常的表情，有点没睡醒。 | wearing the "shop" outfit; arms folded across his chest (alternative: holding a vinyl record against his chest with one arm; pick one and keep it for the whole set); neutral, a little sleepy-looking. |
| 6 | `chen_shop_arms_smile.png`（首批） | 店里工作服：第一章 1-1 唱片店上午、1-5 打烊后，第二章 2-1 唱片店，Bad End 最后回到唱片店（春末到初夏） | 穿「店里工作服」那套衣服；双臂抱在胸前（也可以改成一只手把一张黑胶唱片抱在胸前，二选一，全组统一）；很淡的笑，像刚说完一个冷笑话。 | wearing the "shop" outfit; arms folded across his chest (alternative: holding a vinyl record against his chest with one arm; pick one and keep it for the whole set); a very faint smile, as if he just told a dry joke. |
| 7 | `chen_shop_arms_worried.png`（首批） | 店里工作服：第一章 1-1 唱片店上午、1-5 打烊后，第二章 2-1 唱片店，Bad End 最后回到唱片店（春末到初夏） | 穿「店里工作服」那套衣服；双臂抱在胸前（也可以改成一只手把一张黑胶唱片抱在胸前，二选一，全组统一）；担心，眉头微皱，视线看向一侧。 | wearing the "shop" outfit; arms folded across his chest (alternative: holding a vinyl record against his chest with one arm; pick one and keep it for the whole set); worried, brows slightly knitted, glancing to the side. |
| 8 | `chen_shop_arms_sad.png`（首批） | 店里工作服：第一章 1-1 唱片店上午、1-5 打烊后，第二章 2-1 唱片店，Bad End 最后回到唱片店（春末到初夏） | 穿「店里工作服」那套衣服；双臂抱在胸前（也可以改成一只手把一张黑胶唱片抱在胸前，二选一，全组统一）；难过，嘴角向下，视线垂下。 | wearing the "shop" outfit; arms folded across his chest (alternative: holding a vinyl record against his chest with one arm; pick one and keep it for the whole set); sad, mouth turned down, eyes lowered. |
| 9 | `chen_out_stand_neutral.png` | 探望便服：终章 4-1 病房探望（初秋下午），Happy End 带唱片来探望 | 穿「探望便服」那套衣服；站立，双臂自然下垂；平常的表情，有点没睡醒。 | wearing the "out" outfit; standing, arms relaxed at his sides; neutral, a little sleepy-looking. |
| 10 | `chen_out_stand_smile.png` | 探望便服：终章 4-1 病房探望（初秋下午），Happy End 带唱片来探望 | 穿「探望便服」那套衣服；站立，双臂自然下垂；很淡的笑，像刚说完一个冷笑话。 | wearing the "out" outfit; standing, arms relaxed at his sides; a very faint smile, as if he just told a dry joke. |
| 11 | `chen_out_stand_worried.png` | 探望便服：终章 4-1 病房探望（初秋下午），Happy End 带唱片来探望 | 穿「探望便服」那套衣服；站立，双臂自然下垂；担心，眉头微皱，视线看向一侧。 | wearing the "out" outfit; standing, arms relaxed at his sides; worried, brows slightly knitted, glancing to the side. |
| 12 | `chen_out_stand_sad.png` | 探望便服：终章 4-1 病房探望（初秋下午），Happy End 带唱片来探望 | 穿「探望便服」那套衣服；站立，双臂自然下垂；难过，嘴角向下，视线垂下。 | wearing the "out" outfit; standing, arms relaxed at his sides; sad, mouth turned down, eyes lowered. |
| 13 | `chen_backstage_stand_neutral.png` | 演出日后台：终章 4-3 Live House 后台（傍晚），两个结局开头的后台 | 穿「演出日后台」那套衣服；站立，双臂自然下垂；平常的表情，有点没睡醒。 | wearing the "backstage" outfit; standing, arms relaxed at his sides; neutral, a little sleepy-looking. |
| 14 | `chen_backstage_stand_smile.png` | 演出日后台：终章 4-3 Live House 后台（傍晚），两个结局开头的后台 | 穿「演出日后台」那套衣服；站立，双臂自然下垂；很淡的笑，像刚说完一个冷笑话。 | wearing the "backstage" outfit; standing, arms relaxed at his sides; a very faint smile, as if he just told a dry joke. |
| 15 | `chen_backstage_stand_worried.png` | 演出日后台：终章 4-3 Live House 后台（傍晚），两个结局开头的后台 | 穿「演出日后台」那套衣服；站立，双臂自然下垂；担心，眉头微皱，视线看向一侧。 | wearing the "backstage" outfit; standing, arms relaxed at his sides; worried, brows slightly knitted, glancing to the side. |
| 16 | `chen_backstage_stand_sad.png` | 演出日后台：终章 4-3 Live House 后台（傍晚），两个结局开头的后台 | 穿「演出日后台」那套衣服；站立，双臂自然下垂；难过，嘴角向下，视线垂下。 | wearing the "backstage" outfit; standing, arms relaxed at his sides; sad, mouth turned down, eyes lowered. |

## 林知衡 `lin`（4 张）

43 岁，女性，汐的主治医生。身高 165 cm（比汐高 7 cm；稳重靠站姿，不靠体格）。只在医院出场，所以只有一套衣服。

**人物描述（中文）**：43 岁的女性医生，身材修长，站姿笔直，身高 165 cm。戴一副细框眼镜，目光沉稳、专注；不化浓妆。说话克制、具体，给人可以信任的感觉。头发利落（例如低马尾或齐肩短发），同一个人的所有图要保持同一个发型。

**Character (English)**: a 43-year-old female attending physician, slim, upright posture, 165 cm. Thin-framed glasses, calm and attentive eyes, minimal makeup. Restrained, precise and trustworthy. Neat hair (e.g. a low ponytail or shoulder-length bob); keep the same hairstyle across all of this character's images.

**服装（按场景）**

| 服装 | 用在哪些场景 | 中文 | English |
|---|---|---|---|
| `coat` 白大褂 | 第二章 2-3 诊室、终章 4-2 病房（夜里）、Happy End 医院 | 干净的白大褂（敞开），里面浅蓝色衬衫或浅色针织衫，深灰色长裤，黑色低跟皮鞋；胸前口袋别一支笔和一张没有文字的工作牌 | a clean white doctor's coat worn open, light blue blouse or light knit top, dark gray trousers, black low-heeled shoes; a pen and a blank ID badge (no text) on the chest pocket |

| # | 文件名 | 场景 / 服装 | 中文追加描述 | English addition |
|---|---|---|---|---|
| 17 | `lin_coat_stand_neutral.png`（首批，☑ 2026-11-27） | 白大褂：第二章 2-3 诊室、终章 4-2 病房（夜里）、Happy End 医院 | 穿「白大褂」那套衣服；站立，双手自然下垂或一只手插在白大褂口袋里；平静、克制的表情。 | wearing the "coat" outfit; standing, arms relaxed, or one hand in the coat pocket; calm, composed neutral expression. |
| 18 | `lin_coat_stand_gentle.png`（首批） | 白大褂：第二章 2-3 诊室、终章 4-2 病房（夜里）、Happy End 医院 | 穿「白大褂」那套衣服；站立，双手自然下垂或一只手插在白大褂口袋里；温和的微笑，让人安心。 | wearing the "coat" outfit; standing, arms relaxed, or one hand in the coat pocket; a gentle reassuring smile. |
| 19 | `lin_coat_stand_serious.png`（首批） | 白大褂：第二章 2-3 诊室、终章 4-2 病房（夜里）、Happy End 医院 | 穿「白大褂」那套衣服；站立，双手自然下垂或一只手插在白大褂口袋里；严肃，嘴唇抿紧，目光直视。 | wearing the "coat" outfit; standing, arms relaxed, or one hand in the coat pocket; serious, lips pressed together, looking straight ahead. |
| 20 | `lin_coat_stand_relieved.png`（首批） | 白大褂：第二章 2-3 诊室、终章 4-2 病房（夜里）、Happy End 医院 | 穿「白大褂」那套衣服；站立，双手自然下垂或一只手插在白大褂口袋里；如释重负，肩膀放松，眼神柔和，淡淡的笑（Happy End 用）。 | wearing the "coat" outfit; standing, arms relaxed, or one hand in the coat pocket; relieved, shoulders relaxed, softened eyes, a quiet smile. |

## 许静禾 `xu`（12 张）

46 岁，汐的母亲，在社区图书室工作。身高 156 cm（比汐矮 2 cm）。

**人物描述（中文）**：46 岁的女性，汐的母亲，身材娇小，身高 156 cm，比女儿略矮。脸型和浅蓝灰色的眼睛和女儿有几分像；淡妆，神情安静、话少，有点疲惫但很温柔。照顾人的方式很具体。发型不限，可以自由发挥，但同一个人的所有图要保持同一个发型。

**Character (English)**: a 46-year-old woman, Shio's mother, petite, 156 cm, slightly shorter than her daughter. Her face shape and pale blue-gray eyes resemble her daughter's; light makeup; quiet and reserved, a little tired but very gentle. Any hairstyle is fine, but keep the same hairstyle across all of this character's images.

**服装（按场景）**

| 服装 | 用在哪些场景 | 中文 | English |
|---|---|---|---|
| `casual` 医院陪护 | 第二章 2-3 诊室、病房（初夏雨季，第一次登场） | 朴素的燕麦色薄针织开衫，里面浅色衬衫，藏青色及踝长裙（或直筒长裤），平底鞋，肩上一个帆布包 | a plain thin oatmeal knit cardigan over a light blouse, a navy ankle-length skirt (or straight trousers), flat shoes, a canvas shoulder bag |
| `summer` 夏天海边 | 第三章 3-1 海边步道（上午）、3-3 海边休息区（晚上） | 轻薄的白色或浅米色亚麻短袖衬衫，浅色宽松长裤，平底凉鞋，可以戴一顶宽檐草帽 | a light white or beige short-sleeved linen blouse, loose light trousers, flat sandals, optionally a wide-brimmed straw hat |
| `autumn` 秋天外套 | 终章 4-1 病房、4-3 后台、演出观众席，两个结局的医院和后台（天气转凉） | 深灰色或驼色的及膝薄外套，里面高领针织衫，深色长裙或长裤，低跟短靴；剧本里她常把外套放在膝头，也可以画成外套搭在手臂上 | a knee-length thin charcoal or camel coat over a turtleneck knit, a dark long skirt or trousers, low-heeled ankle boots (the script often has her holding her coat; it may be draped over one arm instead) |
| `home` 家里 | Bad End 汐的房间，把录音交给主人公那一段 | 柔软的灰色长袖家居上衣，宽松棉质长裤，室内拖鞋 | a soft gray long-sleeved home top, loose cotton trousers, house slippers |

| # | 文件名 | 场景 / 服装 | 中文追加描述 | English addition |
|---|---|---|---|---|
| 21 | `xu_casual_stand_neutral.png`（首批） | 医院陪护：第二章 2-3 诊室、病房（初夏雨季，第一次登场） | 穿「医院陪护」那套衣服；站立，双手轻轻交叠在身前；平常的表情，话少、安静。 | wearing the "casual" outfit; standing, hands lightly folded in front of her; quiet neutral expression. |
| 22 | `xu_casual_stand_gentle.png`（首批） | 医院陪护：第二章 2-3 诊室、病房（初夏雨季，第一次登场） | 穿「医院陪护」那套衣服；站立，双手轻轻交叠在身前；温柔的微笑。 | wearing the "casual" outfit; standing, hands lightly folded in front of her; a gentle soft smile. |
| 23 | `xu_casual_stand_worried.png`（首批） | 医院陪护：第二章 2-3 诊室、病房（初夏雨季，第一次登场） | 穿「医院陪护」那套衣服；站立，双手轻轻交叠在身前；担心，眉头微蹙。 | wearing the "casual" outfit; standing, hands lightly folded in front of her; worried, brows slightly knitted. |
| 24 | `xu_casual_stand_sad.png`（首批） | 医院陪护：第二章 2-3 诊室、病房（初夏雨季，第一次登场） | 穿「医院陪护」那套衣服；站立，双手轻轻交叠在身前；难过，视线垂下。 | wearing the "casual" outfit; standing, hands lightly folded in front of her; sad, eyes lowered. |
| 25 | `xu_summer_stand_neutral.png` | 夏天海边：第三章 3-1 海边步道（上午）、3-3 海边休息区（晚上） | 穿「夏天海边」那套衣服；站立，双手轻轻交叠在身前；平常的表情，话少、安静。 | wearing the "summer" outfit; standing, hands lightly folded in front of her; quiet neutral expression. |
| 26 | `xu_summer_stand_gentle.png` | 夏天海边：第三章 3-1 海边步道（上午）、3-3 海边休息区（晚上） | 穿「夏天海边」那套衣服；站立，双手轻轻交叠在身前；温柔的微笑。 | wearing the "summer" outfit; standing, hands lightly folded in front of her; a gentle soft smile. |
| 27 | `xu_autumn_stand_neutral.png` | 秋天外套：终章 4-1 病房、4-3 后台、演出观众席，两个结局的医院和后台（天气转凉） | 穿「秋天外套」那套衣服；站立，双手轻轻交叠在身前；平常的表情，话少、安静。 | wearing the "autumn" outfit; standing, hands lightly folded in front of her; quiet neutral expression. |
| 28 | `xu_autumn_stand_gentle.png` | 秋天外套：终章 4-1 病房、4-3 后台、演出观众席，两个结局的医院和后台（天气转凉） | 穿「秋天外套」那套衣服；站立，双手轻轻交叠在身前；温柔的微笑。 | wearing the "autumn" outfit; standing, hands lightly folded in front of her; a gentle soft smile. |
| 29 | `xu_autumn_stand_worried.png` | 秋天外套：终章 4-1 病房、4-3 后台、演出观众席，两个结局的医院和后台（天气转凉） | 穿「秋天外套」那套衣服；站立，双手轻轻交叠在身前；担心，眉头微蹙。 | wearing the "autumn" outfit; standing, hands lightly folded in front of her; worried, brows slightly knitted. |
| 30 | `xu_autumn_stand_sad.png` | 秋天外套：终章 4-1 病房、4-3 后台、演出观众席，两个结局的医院和后台（天气转凉） | 穿「秋天外套」那套衣服；站立，双手轻轻交叠在身前；难过，视线垂下。 | wearing the "autumn" outfit; standing, hands lightly folded in front of her; sad, eyes lowered. |
| 31 | `xu_home_hold_sad.png`（首批） | 家里：Bad End 汐的房间，把录音交给主人公那一段 | 穿「家里」那套衣服；双手捧着一个小小的布质抽绳袋放在胸前（里面装着录音笔，录音笔本身不要露出来）；难过，视线垂下。 | wearing the "home" outfit; holding a small cloth drawstring pouch in both hands at chest height (a voice recorder is inside; the recorder itself is not visible); sad, eyes lowered. |
| 32 | `xu_home_hold_teary.png`（首批） | 家里：Bad End 汐的房间，把录音交给主人公那一段 | 穿「家里」那套衣服；双手捧着一个小小的布质抽绳袋放在胸前（里面装着录音笔，录音笔本身不要露出来）；含泪，眼眶红了但忍着，嘴角努力保持平静。 | wearing the "home" outfit; holding a small cloth drawstring pouch in both hands at chest height (a voice recorder is inside; the recorder itself is not visible); teary-eyed, eyes reddened, holding back tears, trying to keep her mouth steady. |

以后需要时再加：林知衡拿病历夹或平板的姿势（屏幕上没有可读的文字），许静禾秋天外套 × 捧袋子等组合。

## 负面提示词

**中文（写在提示词最后）**

> 避免：多人、多余的手指或手臂、畸形的手、裁掉头顶或脚、背景场景、地面阴影、文字、水印、签名、品牌标志、写实照片风格、3D 渲染、厚涂油画风、过度高光、血迹、医疗器械。

**English**

> multiple people, extra fingers, extra arms, deformed hands, cropped head, cropped feet, background scenery, floor shadow, text, watermark, signature, logo, photorealistic, 3d render, thick painterly oil style, harsh specular highlights, sexualized pose, revealing clothes, blood, medical equipment, low quality, blurry, jpeg artifacts

**Stable Diffusion 负面提示词**

```
lowres, bad anatomy, bad hands, extra fingers, missing fingers, extra arms, multiple people, cropped, out of frame, head out of frame, feet out of frame, background, scenery, floor shadow, text, watermark, signature, logo, photorealistic, 3d, painterly, oversaturated, nsfw, revealing clothes, blood, medical equipment, blurry, jpeg artifacts
```
