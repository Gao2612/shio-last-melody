# 剧情脚本语法

剧情写在 `src/data.js` 每首曲目的 `story` 数组里，一条事件一个对象，按顺序执行，最后必须是 `{t:'play'}`（进入演奏）。

## 文本

| 事件 | 说明 |
|---|---|
| `{t:'say', who:'汐', text:'…', voice?:'p01_003'}` | 台词。`who:'@player'` 是主人公（显示玩家设置的名字）。`voice` 是 `assets/voice/{id}.ogg` |
| `{t:'narr', text:'…', voice?}` | 旁白 |

## 演出

| 事件 | 说明 |
|---|---|
| `{t:'char', expr, pose?, outfit?, at?:'near'}` | 汐的表情 / 姿势 / 服装（可选值见 `docs/ART_ASSETS.md`） |
| `{t:'hide'}` | 隐藏立绘 |
| `{t:'bg', id}` | 背景（`src/assets.js` 的 SCENES） |
| `{t:'cam', zoom?, x?, y?, ms?}` · `{t:'fade', to:'black'|'clear', ms?}` · `{t:'shake'}` | 镜头 |
| `{t:'cg', id}` · `{t:'cgoff'}` | CG（`assets/cg/cg_{id}.webp`）。看过的 CG 会出现在档案的「回想」里 |
| `{t:'amb', id:'sea'|'rain'|null}` · `{t:'bgm', id|null}` | 环境音 / BGM |
| `{t:'wait', ms}` | 等待 |

## 分支（V0.5）

| 事件 | 说明 |
|---|---|
| `{t:'label', id:'yes'}` | 跳转目标 |
| `{t:'jump', to:'yes'}` | 跳转 |
| `{t:'set', flag:'affection', add:1}` 或 `value:3` | 剧情变量 |
| `{t:'if', flag:'affection', op:'>=', value:3, goto:'close'}` | 条件跳转。`op`：`>= > <= < == !=`，默认 `>=` |
| `{t:'choice', options:[{ text:'…', set:{affection:1}, goto:'yes', if:{flag, op, value} }]}` | 选项。`if` 满足时才显示该项 |

例：

```js
{t:'say', who:'汐', text:'今天的云有点像棉花糖。'},
{t:'choice', options:[
  { text:'嗯，真的很像。', set:{ affection:1 }, goto:'agree' },
  { text:'你今天已经说了三遍了。', goto:'tease' }
]},
{t:'label', id:'agree'}, {t:'say', who:'汐', text:'对吧！'}, {t:'jump', to:'next'},
{t:'label', id:'tease'}, {t:'char', expr:'pout', pose:'lean'}, {t:'say', who:'汐', text:'那你要陪我再看一遍。'},
{t:'label', id:'next'},
{t:'play'}
```

## 不可违反的规则

- **剧情变量不会影响结局。** 结局只由周目的加速记录决定（`src/rules.js`），剧情变量另存在 `shio.storyflags.v1`，不进入 RunState。有测试（`tests/story.test.cjs`）。
  好感度可以改变对白、演出、CG，但不能改变汐的生死。
- 终章前不要剧透加速与结局的因果（GDD）。
- 新文本要加进 `tools/i18n/strings.py` 并重新生成语言包，否则其他语言会显示中文原文。
- `tests/content.test.cjs` 会检查：事件类型、跳转目标存在、选项不为空、引用的表情 / 背景存在。

## 已读与快进

已读按「曲目 id + 事件序号」记录，所以**在已有脚本中间插入事件会让之后的台词变回未读**。上线后修改脚本时尽量追加，不要插入。
