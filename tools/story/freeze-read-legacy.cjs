#!/usr/bin/env node
/*
 * 一次性工具：生成 src/read-legacy.js —— 0.8.4 存档的已读记录迁移表（冻结的数据）。
 *
 * 0.8.4 及更早的存档按「曲目 id:事件序号」记录已读（shio.read.v1）。这张表记下 0.8.4 剧本里每个事件序号上
 * 那一句台词 / 选项的稳定编号，读档时 src/save.js 用它把旧记录换算成稳定编号（docs/STORY_SCRIPT.md「已读与快进」）。
 *
 * 表必须对应 0.8.4 发行时的剧本，所以只能在剧本还是 0.8.4 的样子时生成一次（加入稳定编号的那次提交）。
 * 之后剧本再怎么改，这张表都不要重新生成：旧存档里的序号永远指向 0.8.4 的位置。
 * 文件已存在时本工具拒绝覆盖。
 *
 * 用法：npm run story（先生成带 id 的 src/script.js），再 node tools/story/freeze-read-legacy.cjs
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(ROOT, 'src/read-legacy.js');
const { TEXT_EVENTS } = require('./ids.cjs');

if (fs.existsSync(OUT)){ console.error('src/read-legacy.js 已存在。它是冻结的 0.8.4 迁移表，不要重新生成。'); process.exit(1); }
const ctx = { window:{} }; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'src/script.js'), 'utf8'), ctx);
const S = ctx.window.ShioScript;
// 剧情引擎里的曲目 id：五章用章节 id，结局用 ending-happy / ending-bad（src/app.js 的 startEndingStory）
const stories = { ...S.stages, 'ending-happy':S.endings.HAPPY, 'ending-bad':S.endings.BAD };
const lines = [
  '// 0.8.4 存档的已读记录迁移表 —— 冻结的数据：不要手动编辑，剧本改动后也不要重新生成。',
  '// 0.8.4 及更早的存档按「曲目 id:事件序号」记录已读（shio.read.v1）。stages[曲目 id][事件序号] = 0.8.4 剧本里那个位置上的',
  '// 台词 / 选项的稳定编号（其他事件为 0）。src/save.js 读档时据此换算，见 docs/STORY_SCRIPT.md「已读与快进」。',
  '// 由 tools/story/freeze-read-legacy.cjs 从 0.8.4 的剧本生成。',
  '(function(root){',
  "root.ShioReadLegacy = { from:'0.8.4', stages:{"
];
let n = 0;
for (const [k, story] of Object.entries(stories)){
  const row = story.map(e => TEXT_EVENTS.has(e.t) ? (n++, JSON.stringify(e.id)) : '0');
  lines.push(`${JSON.stringify(k)}:[`);
  for (let i = 0; i < row.length; i += 12) lines.push(row.slice(i, i + 12).join(',') + (i + 12 < row.length ? ',' : ''));
  lines.push('],');
}
lines[lines.length - 1] = ']';
lines.push('}};', "})(typeof window !== 'undefined' ? window : globalThis);", '');
fs.writeFileSync(OUT, lines.join('\n'));
console.log(`已写入 src/read-legacy.js：${Object.keys(stories).length} 段剧情，${n} 句`);
