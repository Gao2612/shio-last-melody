#!/usr/bin/env node
/**
 * 导出配音台本：docs/audio/voice_lines.csv（UTF-8，带 BOM，Excel 直接打开）。
 * 每一行是一个要录的语音文件：汐的台词（手机消息不录）、录音里的环境声、结算画面汐的一句话。
 * 文件名就是游戏要找的名字（assets/voice/{文件名}.ogg），由台词的稳定编号生成，剧本改动后已录的不会对不上。
 * 用法：node tools/audio/export_voice_lines.cjs            导出台本
 *       node tools/audio/export_voice_lines.cjs --check    对照 assets/voice/：已录几条、还缺几条、哪些文件已经没有对应的台词（台词改过字，要重录）
 */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
global.window = global; require(path.join(ROOT, 'src/script.js')); require(path.join(ROOT, 'src/story.js'));
const S = global.ShioScript, voiceId = global.StoryEngine.voiceId;
const EXPR_ZH = { neutral:'平静', smile:'微笑', laugh:'笑', shy:'害羞', pout:'嘟嘴 / 不服气', surprised:'惊讶', thinking:'思考', listening:'专心听', sadsmile:'带着难过的笑', sad:'难过', teary:'含泪', crying:'哭', tired:'疲惫', determined:'坚定' };
const ROUTE = { m:'恋人线', f:'闺蜜线' };
const rows = [], seen = new Set();
function walk(events, where){
  let expr = 'neutral', prev = '';
  for (const e of events){
    if (!e || typeof e !== 'object') continue;
    if (e.t === 'char' && e.expr) expr = e.expr;
    if (e.t === 'say' || e.t === 'narr'){
      const id = voiceId(e);
      if (id && !seen.has(id)){
        seen.add(id);
        const scene = (e.id || '').split('#')[0], sc = S.scenes[scene] || {};
        const kind = e.t === 'narr' ? '录音里的环境声' : e.rec ? '录音（录音笔里传出的声音）' : '对白';
        rows.push([id, scene, sc.title || where, e.route ? ROUTE[e.route] || e.route : '共用', kind, e.t === 'narr' ? '' : e.rec ? '（录音）' : `${EXPR_ZH[expr] || expr}（${expr}）`, e.text, prev]);
      }
      prev = `${e.t === 'narr' ? '旁白' : e.who === '@player' ? '我' : e.who}：${e.text}`;
    }
    for (const k of ['options', 'then', 'else', 'events']) if (Array.isArray(e[k])) for (const o of e[k]) if (o && Array.isArray(o.events)) walk(o.events, where);
  }
}
for (const [id, ev] of Object.entries(S.stages)) walk(ev, id);
for (const [id, ev] of Object.entries(S.endings)) walk(Array.isArray(ev) ? ev : ev.events || [], id);
// 结算画面汐的一句话（src/data.js 的 reaction）
const KEYS = { S:'评级 S', A:'评级 A', B:'评级 B', C:'评级 C', fail:'失败', skip:'加速跳过' };
for (const [stage, set] of Object.entries(S.reactions || {})) for (const [k, list] of Object.entries(set))
  [].concat(list).forEach((text, n) => rows.push([`res_${stage}_${k}${n ? `_${n + 1}` : ''}`, `结算 ${stage}`, `结算画面（${KEYS[k] || k}${n ? `，变体 ${n + 1}` : ''}）`, '共用', '结算', '', text, '']));   // 变体：res_{曲目}_{条件}_2、_3
if (process.argv.includes('--check')){
  const dir = path.join(ROOT, 'assets/voice'), files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /\.(ogg|m4a|mp3|wav)$/.test(f)).map(f => f.replace(/\.(ogg|m4a|mp3|wav)$/, '')) : [];
  const want = new Set(rows.map(r => r[0])), have = new Set(files);
  const missing = rows.filter(r => !have.has(r[0])), orphan = files.filter(f => !want.has(f));
  console.log(`配音进度：已录 ${rows.length - missing.length} / ${rows.length}，还缺 ${missing.length}`);
  if (orphan.length) console.log(`这些文件没有对应的台词（台词改过字或删掉了，需要重录或删除）：\n  ${orphan.join('\n  ')}`);
  process.exit(0);
}
const head = ['文件名（.ogg）', '场景', '场景标题', '路线', '类型', '表情', '台词', '前一句（语境）'];
const esc = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
const out = path.join(ROOT, 'docs/audio/voice_lines.csv');
fs.writeFileSync(out, '﻿' + [head, ...rows].map(r => r.map(esc).join(',')).join('\n') + '\n');
const count = k => rows.filter(r => r[4] === k).length;
console.log(`已写入 ${path.relative(ROOT, out)}：共 ${rows.length} 条（对白 ${count('对白')}、录音 ${count('录音（录音笔里传出的声音）')}、环境声 ${count('录音里的环境声')}、结算 ${count('结算')}）`);
