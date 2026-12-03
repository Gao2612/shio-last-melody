# 立绘需求：卡册小剧场（汐的新服装立绘）

先生 2026-12-02：卡册做成小剧场支线，需要重画立绘。小剧场的设计与分话见 `docs/THEATER.md`。

> 状态（2026-12-03）：Gemini 已交 40 张并入库（`assets/characters/shio/shio_<服装>_stand_<表情>.png/.webp`）——coat、rain、sport、studio、rider、backstage 各 6 张，yukata 4 张（neutral smile laugh surprised）。还缺 yukata 的 pout、shy 与 spring2 全套 6 张（Gemini 当日生图额度用完，重置后补）。抠绿幕后按 `shio_casual_stand_neutral` 的头顶与脚底对齐，同套表情按 neutral 统一颜色。眨眼帧未做；尚未接进小剧场播放。

## 统一规格（与现有立绘一致）

- 和 `assets/characters/shio/` 现有立绘同一画风、同一人物比例：汐，20 岁左右，银白长发、耳机（服装不适合时耳机挂在脖子上）。
- 站姿全身，透明底 PNG + WebP，画布尺寸、脚底位置、头顶留白与现有 `shio_casual_stand_*` 对齐（换服装时人物不跳动）。
- 每套 6 个表情：neutral、smile、laugh、surprised、pout、shy；带眨眼的套用现有眨眼帧的做法（`docs/art/SUPPLEMENT_2026-11-29.md`）。
- 文件名：`shio_<服装>_stand_<表情>.png/.webp`；交付后在 `assets/LICENSES.md` 登记生成工具，Claude 负责接入。
- 不画文字；不做性感化处理；校服是汐**高中时期的回忆照片**（相册里的旧照），不出现在小剧场立绘里。

## 要画的服装（按优先级）

| 优先 | 服装 id | 用在 | 参考卡面 | 说明 |
|---|---|---|---|---|
| 1 | `coat` | 第 1、2、13 话 | s01、s14 | 早春的短大衣 + 围巾，雾港清晨。 |
| 1 | `rain` | 第 5、8 话 | c01、s16 | 雨天：借来的皮夹克（沿用 c01 的造型）、湿发版本可选。 |
| 2 | `sport` | 第 6 话 | c10、c21 | 运动服：短袖 T 恤 + 运动外套，马尾。 |
| 2 | `studio` | 第 7 话 | c02、c03、c04 | 照相馆试衣：只画一套「试衣间里的浴袍式罩衫」作为换装之间的立绘，礼服本身用卡面 CG 展示，不另画立绘。 |
| 2 | `rider` | 第 10 话 | c08、c16 | 机车：皮夹克 + 牛仔裤 + 手里拿着头盔。 |
| 3 | `backstage` | 第 11 话 | c05、c07 | 后台帮忙：乐队 T 恤 + 工作证挂绳。 |
| 3 | `yukata` | 第 12 话 | s27 | 祭典浴衣（散场后，木屐拎在手上）。 |
| 3 | `spring2` | 第 14 话 | s05、s30 | Happy End 之后的春装，可与现有 `spring` 区分（更轻、更亮）。 |

- 第 3、9 话（旧相册）和第 4 话只用现有便服立绘（`casual`）。
- 你（主人公）没有立绘；陈砚舟沿用人影。
