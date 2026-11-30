#!/usr/bin/env node
/*
 * 剧本转换：story-drafts/（编剧稿，格式见 docs/STORY_BRIEF_CHATGPT.md）→ src/script.js（游戏读取的剧情事件）。
 * 用法：node tools/story/convert.cjs        转换并写入 src/script.js、tools/i18n/script_texts.json
 *       node tools/story/convert.cjs --check 只检查，不写文件（测试用）
 *
 * 规则（与 docs/STORY_SCRIPT.md 一致）：
 * - 每章 = 该章各场景按顺序拼接；章末的 [演奏] → {t:'play'}；结局末尾 → {t:'end'}。
 * - 〔男〕〔女〕（行内或成段）→ 事件带 route:'m' / 'f'，只在对应路线显示；没有标记的是两条线共用。
 * - [选项] / [分支 X] / [合流] → choice / label / jump；好感 +N → set affection。
 * - [插曲] 之后的选项里「一起弹」那一支开头插入 {t:'interlude', id}。
 * - [录音开始] … [录音结束] → {t:'rec'}；其间汐的台词只放声音、不显示立绘；[录音内环境音] → 旁白（括号）。
 * - 3-3 场「出现条件」→ 好感 < 2 时整场跳过（前面最多 3 次 +1）。
 * - CG 显示约 16 句后自动收起（剩余不足 20 句时保留到场景结束）；换背景时收起。
 * - 每个 say / narr / choice 带稳定编号 id（场景名 + 说话人与文本的哈希，见 tools/story/ids.cjs），已读记录按它保存。
 * 这里只转换剧情演出，不写任何结局判定（结局只由 src/rules.js 决定）。
 */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const { assignIds, TEXT_EVENTS, ID_RE } = require('./ids.cjs');
const ROOT = path.join(__dirname, '..', '..'), DRAFTS = path.join(ROOT, 'story-drafts');
const CHECK = process.argv.includes('--check');

const CHAPTERS = [
  { id:'prologue', scenes:['0-1', '0-2', '0-3'] },
  { id:'daily', scenes:['1-1', '1-2', '1-3', '1-4', '1-5'] },
  { id:'rain', scenes:['2-1', '2-2', '2-3', '2-4', '2-5'] },
  { id:'summer', scenes:['3-1', '3-2', '3-3', '3-4', '3-5'] },
  { id:'finale', scenes:['4-1', '4-2', '4-3', '4-4'] }
];
const ENDINGS = { HAPPY:'ending-happy', BAD:'ending-bad' };
const EXPR = new Set('neutral smile laugh shy pout surprised thinking listening sadsmile sad teary crying tired determined'.split(' '));
const POSE = new Set(['stand', 'headphones', 'lean', 'hold']);
const OUTFIT = new Set(['casual', 'summer', 'stage', 'spring', 'hospital']);
const NPC = { '陈砚舟':'chen', '林知衡':'lin', '许静禾':'xu' };
// 配角立绘的服装 / 姿势 / 表情（docs/CAST_SPRITES.md）。台词写「陈砚舟（smile）：」换表情；「出场」里写「许静禾（home / hold）」定这一场的服装和姿势
const CAST = {
  chen:{ outfit:['shop', 'out', 'backstage'], pose:['stand', 'arms'], expr:['neutral', 'smile', 'worried', 'sad'] },
  lin:{ outfit:['coat'], pose:['stand', 'chart'], expr:['neutral', 'gentle', 'serious', 'relieved'] },
  xu:{ outfit:['casual', 'home', 'summer', 'autumn'], pose:['stand', 'hold'], expr:['neutral', 'gentle', 'worried', 'sad', 'teary'] }
};
const AMB = { sea:'sea', rain:'rain' };
const CONDITIONAL = { '3-3':{ flag:'affection', value:2 } };
const CG_LINES = 16, CG_KEEP_TAIL = 20;
// 简报里的 ★ 台词：必须原样出现在对应场景
const ANCHORS = {
  '0-1':['你也听到了吗？'], '0-3':['是你在哼的歌？很好听。', '……那，要不要把它听到最后？'],
  '1-3':['今天的云有点像棉花糖。', '你今天已经说了三遍了。', '那你要陪我再看一遍。'],
  '2-2':['你为什么总说自己只是累了？', '……因为我想把今天，过得像普通的一天。', '不要现在就用告别的眼神看我，好吗？'],
  '3-4':['烟花是不是很狡猾？', '怎么说？', '明明只亮一瞬间，却让人记那么久。'],
  '4-4':['这是我们最后一首歌。', '可以答应我一件事吗？', '这次……不要松开我的手。'],
  'ending-happy':['这次不用数还剩多少天了。', '我们还有很多很多首歌，可以一起听。'],
  'ending-bad':['谢谢你陪我走到最后。', '只是……真希望我们能再多听几首歌。']
};

const errors = [];
const err = (file, n, msg) => errors.push(`${file}:${n} ${msg}`);
const first = (v) => String(v || '').split('→')[0].trim();
const word = (v) => (String(v || '').match(/[a-z][a-z-]*/) || [null])[0];

function parseScene(name){
  const file = `${name}.md`, lines = fs.readFileSync(path.join(DRAFTS, file), 'utf8').split('\n');
  const head = {}; let title = '';
  for (const l of lines){
    const t = l.match(/^## 场景 \S+｜(.+)$/); if (t) title = t[1].trim();
    const h = l.match(/^- (日期|地点|出场|出现条件|分流说明)：(.*)$/); if (h) head[h[1]] = h[2].trim();
  }
  const loc = (head['地点'] || '').match(/^(.*?)\s+背景：(\S+)(?:\s*→[^　]*)?\s+BGM：(.*?)\s+环境音：(.*)$/);
  if (!loc) err(file, 0, `「地点」行格式不对：${head['地点']}`);
  const dateStr = head['日期'] || '', main = dateStr.match(/主体第\s*(\d+)/), any = dateStr.match(/第\s*(\d+)/);
  const day = main ? Number(main[1]) : any ? Number(any[1]) : null, tod = (dateStr.split('·')[1] || '').trim();
  const place = loc ? `${loc[1].trim()}${tod ? ` · ${tod}` : ''}` : '';
  let shio = null;
  const cast = head['出场'] || '', sm = cast.match(/汐（([^）]*)）/);
  if (sm && !/汐不在场/.test(cast)){
    const [o, p, e] = sm[1].split('/').map(word);
    shio = { outfit:o, pose:p, expr:e };
    if (!OUTFIT.has(o) || !POSE.has(p) || !EXPR.has(e)) err(file, 0, `「出场」里汐的服装 / 姿势 / 表情不在列表里：${sm[1]}`);
  }
  const castLook = {};   // 这一场配角的服装 / 姿势：「出场」里的「许静禾（home / hold）」；写「人影」或不写就用默认
  for (const [nm, id] of Object.entries(NPC)){
    const cm = cast.match(new RegExp(`${nm}（([^）]*)）`)); if (!cm || !cm[1].includes('/')) continue;
    const [o, p] = cm[1].split('/').map(word);
    if (!CAST[id].outfit.includes(o) || (p && !CAST[id].pose.includes(p))) err(file, 0, `「出场」里${nm}的服装 / 姿势不在列表里：${cm[1]}（服装 ${CAST[id].outfit.join('、')}；姿势 ${CAST[id].pose.join('、')}）`);
    castLook[id] = { outfit:o, ...(p ? { pose:p } : {}) };
  }
  const scene = { id:name, title, day, place, bg:loc ? first(loc[2]) : null, bgm:loc ? word(first(loc[3])) : null, amb:loc ? AMB[word(first(loc[4]))] || null : null, shio, meta:{}, events:[] };
  // 正文的说话行总数（CG 收起时机用）
  const speakRe = /^(\S+?)(〔([男女])〕)?(〔消息〕)?(（([a-z]+)）)?：(.*)$/;   // 〔消息〕：手机消息（不显示立绘与人影，名字旁标「消息」）
  const total = lines.filter(l => speakRe.test(l.trim()) && !/^- /.test(l) && !/^本场字数/.test(l.trim())).length;
  const ev = [], push = (e, route) => { if (route) e.route = route; ev.push(e); return e; };
  let block = null, rec = false, cgLeft = 0, spoken = 0, pendingInterlude = null, opts = null, curBg = scene.bg, curPose = shio && shio.pose;
  const groups = [];   // { merge, targets:Set, done:Set }
  const branchOf = {}; let curBranch = null, gid = 0;
  const L = (x) => `${name}:${x}`;
  const flushOpts = (n) => {
    if (!opts) return;
    const g = { merge:L(`merge${++gid}`), targets:new Set(opts.map(o => o.goto)), done:new Set() };
    groups.push(g); for (const o of opts) branchOf[o.goto] = g;
    const choice = { t:'choice', options:opts.map(o => ({ text:o.text, goto:L(o.goto), ...(o.add ? { set:{ affection:o.add } } : {}) })) };
    if (pendingInterlude){
      const yes = opts.find(o => /一起弹/.test(o.text));
      if (!yes) err(file, n, `[插曲] ${pendingInterlude} 之后的选项里没有「一起弹」`); else pendingInterlude = { id:pendingInterlude, yes:yes.goto };
    }
    push(choice, block); opts = null;
  };
  for (let n = 1; n <= lines.length; n++){
    const raw = lines[n - 1], s = raw.trim();
    if (/^本场字数/.test(s)) break;
    if (opts){
      const m = s.match(/^([A-Z])「(.+?)」好感([+-]\d+)\s*→\s*(\S+)$/);
      if (m){ opts.push({ text:m[2], add:Number(m[3]), goto:m[4] }); continue; }
      flushOpts(n);
    }
    if (!s || /^## /.test(s) || /^- /.test(s)) continue;
    if (s === '〔男〕' || s === '〔女〕'){ if (block) err(file, n, '路线段落没有关闭就开始了新的段落'); block = s === '〔男〕' ? 'm' : 'f'; continue; }
    if (s === '〔/男〕' || s === '〔/女〕'){ if (block !== (s === '〔/男〕' ? 'm' : 'f')) err(file, n, '路线段落的结束标记不配对'); block = null; continue; }
    let m;
    if (s === '[选项]'){ opts = []; continue; }
    if ((m = s.match(/^\[分支 (\S+)\]$/))){
      curBranch = m[1]; push({ t:'label', id:L(m[1]) }, block);
      if (pendingInterlude && typeof pendingInterlude === 'object' && pendingInterlude.yes === m[1]){ push({ t:'interlude', id:pendingInterlude.id }, block); pendingInterlude = null; }
      continue;
    }
    if (s === '[合流]'){
      const g = branchOf[curBranch]; if (!g){ err(file, n, '[合流] 前面没有对应的 [分支]'); continue; }
      push({ t:'jump', to:g.merge }, block); g.done.add(curBranch); curBranch = null;
      if (g.done.size === g.targets.size){ push({ t:'label', id:g.merge }, block); groups.splice(groups.indexOf(g), 1); }
      continue;
    }
    if ((m = s.match(/^\[背景\]\s*([a-z][a-z-]*)/))){
      if (m[1] === curBg && spoken < 4) continue;   // 场景开头重复声明的背景
      if (cgLeft) push({ t:'cgoff' }, block); cgLeft = 0;
      push({ t:'npc', id:null }, block); push({ t:'bg', id:m[1] }, block); curBg = m[1]; continue;
    }
    if ((m = s.match(/^\[表情\]\s*汐\s+([a-z]+)\s*\/\s*([a-z]+)/))){
      if (!EXPR.has(m[1]) || !POSE.has(m[2])) err(file, n, `[表情] 不在列表里：${s}`);
      if (!rec) push({ t:'char', expr:m[1], pose:m[2] }, block); curPose = m[2]; continue;
    }
    if ((m = s.match(/^\[CG\]\s*([a-z0-9_]+)/))){ push({ t:'cg', id:m[1] }, block); cgLeft = total - spoken > CG_KEEP_TAIL ? CG_LINES : 0; if (!cgLeft) cgLeft = -1; continue; }
    if ((m = s.match(/^\[插曲\]\s*(I-\d)/))){ pendingInterlude = m[1]; continue; }
    if ((m = s.match(/^\[配角\]\s*(\S+)\s+([a-z]+)\s*(?:\/\s*([a-z]+))?$/))){   // [配角] 许静禾 home / hold：从这里起这个配角换服装 / 姿势（同一场里换地点时用）
      const id = NPC[m[1]]; if (!id){ err(file, n, `[配角] 不认识的人：${m[1]}`); continue; }
      if (!CAST[id].outfit.includes(m[2]) || (m[3] && !CAST[id].pose.includes(m[3]))) err(file, n, `[配角] ${m[1]}的服装 / 姿势不在列表里：${m[2]}${m[3] ? ' / ' + m[3] : ''}`);
      castLook[id] = { outfit:m[2], ...(m[3] ? { pose:m[3] } : {}) }; continue;
    }
    if (s === '[汐离场]'){ push({ t:'hide' }, block); continue; }   // 汐不在场（例如只在发消息）：收起立绘；下一个 [表情] 再出现
    if (s === '[演奏]'){ if (cgLeft) push({ t:'cgoff' }); push({ t:'play' }); continue; }
    if (/^\[录音开始\]/.test(s)){ rec = true; push({ t:'rec', on:true }, block); continue; }
    if (s === '[录音结束]'){ rec = false; push({ t:'rec', on:false }, block); continue; }
    if ((m = s.match(/^\[录音内环境音\]\s*(.+)$/))){ push({ t:'narr', text:`（${m[1].replace(/。$/, '')}）`, rec:true }, block); continue; }
    if ((m = s.match(/^\[(结局标题|标题画面文案)\]\s*(.+)$/))){ scene.meta[m[1]] = m[2]; continue; }
    if (/^\[/.test(s)){ err(file, n, `不认识的标记：${s}`); continue; }
    if ((m = s.match(speakRe))){
      const [, who, , inl, msgTag, , expr, text] = m, route = inl ? (inl === '男' ? 'm' : 'f') : block, msg = !!msgTag;
      if (msg && who === '旁白') err(file, n, '旁白不能标〔消息〕');
      if (block && inl && route !== block) err(file, n, '行内路线标记与所在段落矛盾');
      if (!text.trim()){ err(file, n, '空台词'); continue; }
      if (who !== '旁白' && text.length > 40) err(file, n, `台词超过 40 字（${text.length}）`);
      if (expr && NPC[who]){ if (!CAST[NPC[who]].expr.includes(expr)) err(file, n, `${who}的表情不在列表里：${expr}（可用：${CAST[NPC[who]].expr.join('、')}）`); }
      else if (expr && !EXPR.has(expr)) err(file, n, `表情不在列表里：${expr}`);
      if (who === '旁白') push({ t:'narr', text, ...(rec ? { rec:true } : {}) }, route);
      else if (who === '我') push({ t:'say', who:'@player', text, ...(msg ? { msg:true } : {}) }, route);
      else if (who === '汐'){
        if (expr && !rec && !msg) push({ t:'char', expr }, route);
        push({ t:'say', who:'汐', text, ...(rec ? { rec:true } : {}), ...(msg ? { msg:true } : {}) }, route);
      } else if (NPC[who]){ if (msg) push({ t:'say', who, text, msg:true }, route); else { push({ t:'npc', id:NPC[who], on:true, ...(castLook[NPC[who]] || {}), ...(expr ? { expr } : {}) }, route); push({ t:'say', who, npc:NPC[who], text }, route); } }
      else { err(file, n, `不认识的说话人：${who}`); continue; }
      spoken++;
      if (cgLeft > 0 && --cgLeft === 0) push({ t:'cgoff' });
      continue;
    }
    err(file, n, `无法识别的一行：${s.slice(0, 40)}`);
  }
  if (opts) flushOpts(lines.length);
  if (block) err(file, 'EOF', '路线段落没有关闭');
  if (rec) err(file, 'EOF', '[录音开始] 没有对应的 [录音结束]');
  for (const g of groups) err(file, 'EOF', `选项分支没有全部合流（${[...g.targets].filter(t => !g.done.has(t)).join('、')}）`);
  const labels = new Set(ev.filter(e => e.t === 'label').map(e => e.id));
  for (const e of ev) if (e.t === 'choice') for (const o of e.options) if (!labels.has(o.goto)) err(file, 'EOF', `选项跳转到不存在的分支：${o.goto}`);
  for (const a of ANCHORS[name] || []) if (!ev.some(e => (e.t === 'say' || e.t === 'narr') && e.text === a)) err(file, 'EOF', `★ 台词缺失或被改动：${a}`);
  scene.events = assignIds(name, ev);
  return scene;
}

/** 一个场景开头：收起上一场的人影 / CG / 录音，换日期、地点、背景、音乐与立绘（同一章的第二场起加黑场转场） */
function intro(sc, transition){
  const out = [];
  if (transition) out.push({ t:'fade', to:'black', ms:500 }, { t:'wait', ms:520 });   // 先暗下来，再换景（快进时跳过）
  out.push({ t:'npc', id:null }, { t:'cgoff' });
  if (sc.day) out.push({ t:'day', n:sc.day, place:sc.place });
  if (sc.bg) out.push({ t:'bg', id:sc.bg });
  out.push({ t:'bgm', id:sc.bgm || null }, { t:'amb', id:sc.amb });
  out.push(sc.shio ? { t:'char', ...sc.shio } : { t:'hide' });
  if (transition) out.push({ t:'fade', to:'clear', ms:600 });
  return out;
}

const scenes = {}, out = { stages:{}, endings:{}, reactions:{}, blurbs:{}, scenes:{} };
for (const ch of CHAPTERS){
  const story = [];
  ch.scenes.forEach((id, k) => {
    const sc = scenes[id] = parseScene(id), cond = CONDITIONAL[id];
    if (cond) story.push({ t:'if', flag:cond.flag, op:'<', value:cond.value, goto:`${id}:skip` });
    story.push(...intro(sc, k > 0), ...sc.events);
    if (cond) story.push({ t:'label', id:`${id}:skip` });
    out.scenes[id] = { title:sc.title, day:sc.day, place:sc.place };
  });
  if (story.filter(e => e.t === 'play').length !== 1 || story[story.length - 1].t !== 'play') errors.push(`${ch.id}：每章必须只有一个 [演奏]，并且在最后`);
  out.stages[ch.id] = story;
}
for (const [k, name] of Object.entries(ENDINGS)){
  const sc = scenes[name] = parseScene(name);
  if (sc.events.some(e => e.t === 'play')) errors.push(`${name}：结局里不能有 [演奏]`);
  // 结局跨越好几个地方：顶栏的地点跟着背景走（游戏按场景名显示），开头不显示合并的地点列表
  out.endings[k] = [...intro({ ...sc, place:'' }, false), ...sc.events, { t:'end' }];
  out.scenes[name] = { title:sc.meta['结局标题'] || sc.title, day:sc.day || 120, place:sc.place, titleText:sc.meta['标题画面文案'] || null };
}

// 结算台词与选曲页简介（extras-reactions.md）：按章节顺序
{
  const md = fs.readFileSync(path.join(DRAFTS, 'extras-reactions.md'), 'utf8'), parts = md.split(/^## /m).slice(1, 1 + CHAPTERS.length);
  const KEY = { S:'S', A:'A', B:'B', C:'C', '失败':'fail', '加速跳过':'skip' };
  parts.forEach((p, k) => {
    const id = CHAPTERS[k].id, r = {};
    for (const m of p.matchAll(/^\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|$/gm)){ const key = KEY[m[1].replace(/〔.*?〕/g, '').trim()]; if (key) (r[key] = r[key] || []).push(m[2].trim()); }   // 同一条件可以有多条（〔变体〕），结算时随机换
    if (Object.keys(r).length !== 6) errors.push(`extras-reactions.md：${id} 的结算台词不是 6 条`);
    for (const v of Object.values(r).flat()) if (v.length > 30) errors.push(`extras-reactions.md：结算台词超过 30 字：${v}`);
    out.reactions[id] = r;
    const b = p.match(/^选曲页简介：(.+)$/m); if (b) out.blurbs[id] = b[1].trim();
  });
}

// 稳定编号：全剧唯一（场景名作前缀，场景内重复的句子加序号；这里再整体核对一遍）
{
  const ids = new Set();
  for (const e of [...Object.values(out.stages).flat(), ...Object.values(out.endings).flat()]){
    if (!TEXT_EVENTS.has(e.t)) continue;
    if (!ID_RE.test(e.id || '')) errors.push(`稳定编号格式不对：${e.id}（${e.text || e.t}）`);
    else if (ids.has(e.id)) errors.push(`稳定编号重复：${e.id}`);
    ids.add(e.id);
  }
}

if (errors.length){ console.error(`剧本转换失败（${errors.length} 处）：\n  ${errors.join('\n  ')}`); process.exit(1); }

// 文本清单（繁体中文由 tools/i18n/build.py 自动转换；英文 / 日文待翻译）
const texts = new Set();
const collect = (list) => { for (const e of list){ if (e.text) texts.add(e.text); if (e.options) for (const o of e.options) texts.add(o.text); } };
Object.values(out.stages).forEach(collect); Object.values(out.endings).forEach(collect);
Object.values(out.reactions).forEach(r => Object.values(r).flat().forEach(v => texts.add(v))); Object.values(out.blurbs).forEach(v => texts.add(v));
Object.values(out.scenes).forEach(s => { if (s.place) texts.add(s.place); if (s.title) texts.add(s.title); });

const count = (list, route) => list.filter(e => (e.t === 'say' || e.t === 'narr') && (!e.route || e.route === route)).reduce((a, e) => a + e.text.length, 0);
const all = [...Object.values(out.stages).flat(), ...out.endings.HAPPY];
const stats = { events:Object.values(out.stages).reduce((a, s) => a + s.length, 0) + out.endings.HAPPY.length + out.endings.BAD.length, texts:texts.size,
  shioLines:[...Object.values(out.stages).flat(), ...out.endings.HAPPY, ...out.endings.BAD].filter(e => e.t === 'say' && e.who === '汐').length,
  routeM:count(all, 'm'), routeF:count(all, 'f'), ...legacyStats() };

/** 0.8.4 存档的已读迁移表（src/read-legacy.js，冻结）里还有多少句在当前剧本中：改动过的台词迁移过来会是「未读」，这里只是告知 */
function legacyStats(){
  const file = path.join(ROOT, 'src/read-legacy.js');
  if (!fs.existsSync(file)) return {};
  const ctx = { window:{} }; require('node:vm').runInNewContext(fs.readFileSync(file, 'utf8'), ctx);
  const now = new Set([...Object.values(out.stages).flat(), ...Object.values(out.endings).flat()].filter(e => TEXT_EVENTS.has(e.t)).map(e => e.id));
  const old = Object.values(ctx.window.ShioReadLegacy.stages).flat().filter(Boolean);
  return { readLegacy:`${old.filter(id => now.has(id)).length}/${old.length}` };
}

if (CHECK){ console.log(`剧本检查通过：${JSON.stringify(stats)}`); process.exit(0); }

const lines = ['// 由 tools/story/convert.cjs 从 story-drafts/ 生成（中文审阅稿）。不要手动编辑：改剧本请改 story-drafts/，再运行 node tools/story/convert.cjs',
  '(function(root){', 'root.ShioScript = {'];
const emit = (k, list) => { lines.push(`  ${JSON.stringify(k)}:[`); list.forEach((e, i) => lines.push(`    ${JSON.stringify(e)}${i < list.length - 1 ? ',' : ''}`)); lines.push('  ],'); };
lines.push('stages:{'); for (const [k, v] of Object.entries(out.stages)) emit(k, v); lines.push('},');
lines.push('endings:{'); for (const [k, v] of Object.entries(out.endings)) emit(k, v); lines.push('},');
lines.push(`reactions:${JSON.stringify(out.reactions)},`, `blurbs:${JSON.stringify(out.blurbs)},`, `scenes:${JSON.stringify(out.scenes)}`);
lines.push('};', "})(typeof window !== 'undefined' ? window : globalThis);", '');
fs.writeFileSync(path.join(ROOT, 'src/script.js'), lines.join('\n'));
fs.writeFileSync(path.join(ROOT, 'tools/i18n/script_texts.json'), JSON.stringify([...texts], null, 0) + '\n');
console.log(`已写入 src/script.js：${JSON.stringify(stats)}`);
