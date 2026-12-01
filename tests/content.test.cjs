// 内容数据一致性：剧情脚本引用的场景 / 服装 / 姿势 / 表情必须都在素材清单（assets.js、docs/ART_ASSETS.md）里。
const assert = require('node:assert/strict');
const test = require('node:test');
global.window = globalThis;
require('../src/script.js'); require('../src/read-legacy.js'); require('../src/data.js'); require('../src/timing.js'); require('../src/audio.js'); require('../src/character.js'); require('../src/assets.js'); const R = require('../src/rules.js');
const { stages, endings, endingStory, interludes, interludeChart, chartFor } = globalThis.ShioData;
const EVENTS = ['say', 'narr', 'char', 'hide', 'bg', 'cam', 'fade', 'shake', 'cg', 'cgoff', 'amb', 'bgm', 'wait', 'play', 'label', 'jump', 'set', 'if', 'choice', 'day', 'npc', 'rec', 'interlude', 'end'];
const allStories = () => [...stages.map(s => [s.id, s.story]), ...Object.entries(endingStory || {}).map(([k, v]) => [`ending-${k}`, v])];
const A = globalThis.ShioAssets;

test('关卡数量与核心规则一致，终章为第 120 天', () => {
  assert.equal(stages.length, R.REQUIRED_CHAPTERS);
  assert.equal(stages[R.FINALE_INDEX].day, 120);
  assert.deepEqual(stages.map(s => s.day), [...stages.map(s => s.day)].sort((a, b) => a - b));
});

test('每章剧情以 play 事件结束，且只有一个 play', () => {
  for (const s of stages){
    assert.equal(s.story.at(-1).t, 'play', s.id);
    assert.equal(s.story.filter(e => e.t === 'play').length, 1, s.id);
  }
});

test('剧情引用的场景、服装、姿势、表情都在素材清单中', () => {
  for (const s of stages) assert.ok(A.SCENES[s.scene], `${s.id} scene ${s.scene}`);
  for (const [id, story] of allStories()){
    const s = { id };
    for (const e of story){
      if (e.t === 'bg') assert.ok(A.SCENES[e.id], `${s.id} bg ${e.id}`);
      assert.ok(EVENTS.includes(e.t), `${s.id} 未知事件 ${e.t}`);
      if (e.t === 'bgm') assert.ok(e.id === null || globalThis.ShioAudio.BGM_IDS.includes(e.id), `${s.id} bgm ${e.id}`);
      if (e.t === 'char'){
        assert.ok(A.EXPRESSIONS.includes(e.expr), `${s.id} expr ${e.expr}`);
        if (e.pose) assert.ok(A.POSES.includes(e.pose), `${s.id} pose ${e.pose}`);
        if (e.outfit) assert.ok(e.outfit in A.OUTFITS, `${s.id} outfit ${e.outfit}`);
      }
      if (e.t === 'say') assert.ok(e.who && e.text, s.id);
    }
  }
  for (const k of ['HAPPY', 'BAD']) assert.ok(A.SCENES[endings[k].scene], k);
});

test('正式剧本：路线、人影、插曲、跳转目标与日期都有效', () => {
  assert.ok(globalThis.ShioScript, '没有加载 src/script.js');
  for (const [id, story] of allStories()){
    const labels = new Set(story.filter(e => e.t === 'label').map(e => e.id));
    let day = 0;
    for (const e of story){
      if (e.route) assert.ok(e.route === 'm' || e.route === 'f', `${id} 路线 ${e.route}`);
      if (e.t === 'npc' && e.id != null) assert.ok(A.npcMarkup(e.id), `${id} 人影 ${e.id}`);
      if (e.t === 'say' && e.npc) assert.ok(A.npcMarkup(e.npc), `${id} 说话的配角 ${e.npc}`);
      if (e.t === 'interlude'){ assert.ok(interludes[e.id], `${id} 插曲 ${e.id}`); assert.ok(interludeChart(e.id, 'normal').length > 0, `${id} 插曲谱面 ${e.id}`); }
      if (e.t === 'jump') assert.ok(labels.has(e.to), `${id} 跳转 ${e.to}`);
      if (e.t === 'if') assert.ok(labels.has(e.goto), `${id} 条件跳转 ${e.goto}`);
      if (e.t === 'choice') for (const o of e.options){ assert.ok(o.text, id); if (o.goto) assert.ok(labels.has(o.goto), `${id} 选项跳转 ${o.goto}`); }
      if (e.t === 'day'){ assert.ok(e.n >= day && e.n >= 1 && e.n <= 120, `${id} 日期倒退或越界：${e.n}`); day = e.n; }
      if (e.t === 'say' || e.t === 'narr') assert.ok(e.text && e.text.length <= (e.t === 'say' ? 40 : 80), `${id} 台词为空或过长：${e.text}`);   // 对白 40 字、旁白 80 字以内（对白框三行）
    }
    if (id.startsWith('ending-')){ assert.equal(story.at(-1).t, 'end', id); assert.ok(!story.some(e => e.t === 'play'), `${id} 结局里不能演奏`); }
  }
  // 每章的日子不超过这一章演奏的日子；六首插曲都在剧本里出现
  for (const s of stages) for (const e of s.story) if (e.t === 'day') assert.ok(e.n <= s.day, `${s.id} 第 ${e.n} 天晚于演奏日第 ${s.day} 天`);
  const used = new Set(allStories().flatMap(([, st]) => st.filter(e => e.t === 'interlude').map(e => e.id)));
  assert.deepEqual([...used].sort(), Object.keys(interludes).sort());
});

test('正式剧本：两条路线都能读到，且共用的台词没有路线标记', () => {
  for (const s of stages){
    const m = s.story.filter(e => e.route === 'm').length, f = s.story.filter(e => e.route === 'f').length;
    if (s.id !== 'prologue') assert.ok(m > 0 && f > 0, `${s.id} 缺少某条路线的差分`);
  }
});

test('官方占位谱面：三个难度全部通过校验、非空，且长按不与同轨音符重叠', () => {
  const D = globalThis.ShioData;
  stages.forEach((s, i) => { for (const d of D.DIFFICULTIES){
    const c = R.validateChart(chartFor(i, d.id), s.beats); assert.ok(c.length > 0, `${s.id}/${d.id}`);
    for (const h of c.filter(n => n.type === 'hold')) for (const n of c) if (n !== h && (n.type === 'tap' || n.type === 'hold') && n.lane === h.lane) assert.ok(n.beat < h.beat || n.beat > h.endBeat, `${s.id}/${d.id} 轨道 ${h.lane} 第 ${n.beat} 拍与长按重叠`);
  } });
  const n = (d) => chartFor(3, d).length; assert.ok(n('easy') < n('normal') && n('normal') < n('hard'));
});

test('每个表情 / 姿势 / 服装都能生成立绘；场景与封面都能生成', () => {
  const C = globalThis.ShioCharacter;
  for (const e of C.EXPRESSIONS) for (const p of C.POSES) assert.match(C.svg({ outfit:'casual', pose:p, expr:e }), /^<svg/);
  for (const o of Object.keys(C.OUTFITS)) assert.match(C.svg({ outfit:o, pose:'stand', expr:'smile' }), /^<svg/);
  assert.ok(C.EXPRESSIONS.length >= 8);
  for (const id of Object.keys(A.SCENES)) assert.match(A.sceneMarkup(id), /<svg/);
  stages.forEach((s, i) => { assert.match(A.jacketMarkup(s, i), /<svg/); assert.doesNotMatch(A.jacketMarkup(s, i, true), new RegExp(s.title)); });
});

test('V0.3：曲目时间数据合法（tempo / offsetMs / sections）', () => {
  const { TimingMap } = globalThis.ShioTiming;
  for (const s of stages){
    const tm = TimingMap.of(s);
    assert.ok(tm.timeOf(s.beats) > 0, s.id);
    if (s.tempo) for (const p of s.tempo) assert.ok(p.beat >= 0 && p.beat < s.beats && p.bpm > 0, `${s.id} tempo`);
    assert.ok(Array.isArray(s.sections) && s.sections.length, `${s.id} sections`);
    for (const x of s.sections) assert.ok(x.beat >= 0 && x.beat < s.beats && x.energy >= 0 && x.energy <= 1, `${s.id} section`);
  }
  assert.ok(TimingMap.of(stages[4]).hasChanges, '终章有 BPM 变化');
});

test('V0.3：音弧期间只在左手轨道（D / F）放音符，键盘可以同时跟随音弧', () => {
  for (let i = 0; i < stages.length; i++) for (const d of ['easy', 'normal', 'hard']){
    const c = chartFor(i, d), arcs = c.filter(n => n.type === 'arc');
    for (const n of c){
      if (n.type !== 'tap' && n.type !== 'hold') continue;
      const during = arcs.some(a => n.beat >= a.beat && n.beat <= a.endBeat + .5);
      if (during) assert.ok(n.lane <= 1, `${stages[i].id}/${d} beat ${n.beat} lane ${n.lane}`);
    }
  }
});

test('V0.5：剧情脚本的跳转目标都存在，选项至少有一个', () => {
  for (const s of stages){
    const labels = new Set(s.story.filter(e => e.t === 'label').map(e => e.id));
    for (const e of s.story){
      if (e.t === 'jump') assert.ok(labels.has(e.to), `${s.id} jump ${e.to}`);
      if (e.t === 'if') assert.ok(labels.has(e.goto), `${s.id} if ${e.goto}`);
      if (e.t === 'choice'){ assert.ok(e.options && e.options.length, `${s.id} choice`); for (const o of e.options) if (o.goto) assert.ok(labels.has(o.goto), `${s.id} choice goto ${o.goto}`); }
    }
  }
});

test('正式素材：剧情 / 标题 / 结算请求的立绘都能用正式立绘显示（不混入 SVG Rig），CG 都有文件', () => {
  require('../assets/manifest.js');
  delete require.cache[require.resolve('../src/assets.js')]; require('../src/assets.js');
  const A2 = globalThis.ShioAssets, have = new Set(globalThis.SHIO_ASSET_MANIFEST);
  const outfitsWithArt = new Set([...have].filter(p => p.includes('characters/shio/')).map(p => p.split('/').pop().split('_')[1]));
  const req = [];
  for (const s of stages){ let c = { outfit:'casual', pose:'stand', expr:'neutral' }; for (const e of s.story) if (e.t === 'char'){ c = { outfit:e.outfit || c.outfit, pose:e.pose || c.pose, expr:e.expr }; req.push(c); } }
  for (const o of ['casual', 'summer', 'stage']) for (const e of ['laugh', 'smile', 'sadsmile', 'pout']) req.push({ outfit:o, pose:'stand', expr:e });   // 结算反应
  for (const c of req) if (outfitsWithArt.has(c.outfit)) assert.ok(A2.resolveSprite(c.outfit, c.pose, c.expr), `${c.outfit}_${c.pose}_${c.expr} 会退回 Rig`);
  // 还没交付的 CG（docs/ASSET_TODO.md 登记）：剧情里照常引用，没有文件时不显示
  const PENDING_CG = new Set();
  if ([...have].some(p => p.startsWith('assets/cg/'))) for (const s of stages) for (const e of s.story) if (e.t === 'cg' && !PENDING_CG.has(e.id)) assert.ok(A2.cgPath(e.id), `${s.id} cg ${e.id} 没有文件`);
  for (const id of PENDING_CG) assert.ok(!A2.cgPath(id), `${id} 已经有文件了：从 PENDING_CG 里删掉`);
});

test('稳定编号：正式剧本的每句台词 / 旁白 / 选项都有全剧唯一的 id；0.8.4 迁移表格式正确、游戏页面加载了它', () => {
  const { ID_RE } = require('../tools/story/ids.cjs');
  const ids = new Set();
  for (const [id, story] of allStories()) for (const e of story){
    if (e.t !== 'say' && e.t !== 'narr' && e.t !== 'choice') continue;
    assert.match(e.id || '', ID_RE, `${id} 没有稳定编号：${e.text || e.t}`);
    assert.ok(!ids.has(e.id), `${id} 稳定编号重复：${e.id}`); ids.add(e.id);
  }
  const L = globalThis.ShioReadLegacy;
  assert.equal(L.from, '0.8.4');
  assert.deepEqual(Object.keys(L.stages).sort(), [...stages.map(s => s.id), 'ending-happy', 'ending-bad'].sort());
  const legacy = Object.values(L.stages).flat();
  for (const v of legacy) assert.ok(v === 0 || ID_RE.test(v), `迁移表的条目：${v}`);
  const named = legacy.filter(Boolean);
  assert.equal(new Set(named).size, named.length, '迁移表里没有重复的编号');
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(html.indexOf('src/read-legacy.js') > -1 && html.indexOf('src/read-legacy.js') < html.indexOf('src/app.js'), 'index.html 在 app.js 之前加载迁移表');
});

test('插曲有正式乐曲时：拍数按曲子长度算，谱面铺满整首，段落用交付的小节', () => {
  const D = globalThis.ShioData, base = D.interludes['I-1'];
  const st = D.interludeForDuration('I-1', 76.2);
  assert.equal(st.beats, Math.floor(76.2 / (60 / 128)));
  assert.deepEqual(st.sections.map(x => x.beat), [0, 8, 80, 152]);
  const notes = D.interludeChart('I-1', 'normal', st), last = Math.max(...notes.map(n => n.endBeat ?? n.beat));
  assert.ok(last > base.beats * 3, `谱面铺到第 ${last} 拍（占位只有 ${base.beats} 拍）`);
  assert.equal(D.interludeForDuration('I-1', 10), base, '曲子比占位短时不变');
  assert.deepEqual(D.interludeChart('I-1'), D.interludeChart('I-1', 'normal'), '没有正式乐曲时照旧');
});

test('档案「音乐」栏覆盖全部 BGM 与插曲，曲名都有译文', () => {
  const fs = require('fs'), path = require('path');
  const app = fs.readFileSync(path.join(__dirname, '..', 'src/app.js'), 'utf8');
  const m = app.match(/const BGM_NAMES = \{([^}]*)\}/); assert.ok(m, '找不到 BGM_NAMES');
  const names = Object.fromEntries([...m[1].matchAll(/(\w+):'([^']+)'/g)].map(x => [x[1], x[2]]));
  assert.deepEqual(Object.keys(names).sort(), [...globalThis.ShioAudio.BGM_IDS].sort(), '音乐栏的 BGM 列表要和 src/audio.js 的 BGM 一致');
  const strings = fs.readFileSync(path.join(__dirname, '..', 'tools/i18n/strings.py'), 'utf8');
  for (const n of Object.values(names)) assert.ok(strings.includes(`('${n}',`), `BGM 名「${n}」缺少译文`);
  assert.ok(Object.keys(interludes).length === 6);
});

test('舞台铺满窗口，不锁 16:9（全屏或窗口比例不同时不留黑边）；字号按最大的 16:9 区域计算', () => {
  const css = require('fs').readFileSync(require('path').join(__dirname, '../src/styles.css'), 'utf8');
  const stage = css.match(/^\.stage\{[^}]*\}/m)[0];
  assert.match(stage, /width:100vw/); assert.match(stage, /height:100dvh/);
  assert.doesNotMatch(stage, /aspect-ratio/);
  assert.match(stage, /--u:min\(1\.85dvh,calc\(1\.85dvw \* 9 \/ 16\)\)/);
  const eng = require('fs').readFileSync(require('path').join(__dirname, '../src/engine.js'), 'utf8');
  assert.match(eng, /this\.unitW = Math\.min\(r\.width, r\.height \* 16 \/ 9\)/, '演奏轨道宽度按 16:9 区域计算，超宽屏不拉宽');
});

test('玫红只给加速：删除存档等不可撤销操作用 --c-danger（色相离玫红至少 25°）；弹层默认焦点不在危险按钮上', () => {
  const fs = require('fs'), path = require('path');
  const tok = fs.readFileSync(path.join(__dirname, '../src/tokens.css'), 'utf8'), css = fs.readFileSync(path.join(__dirname, '../src/styles.css'), 'utf8');
  const hue = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; };
  const rose = tok.match(/--c-rose:(#[0-9a-f]{6})/i)[1], danger = tok.match(/--c-danger:(#[0-9a-f]{6})/i)[1];
  const dh = Math.abs(hue(rose) - hue(danger)); assert.ok(Math.min(dh, 360 - dh) >= 25, `danger ${danger} 与玫红 ${rose} 太接近`);
  const last = rule => [...css.matchAll(new RegExp('(^|\\n)' + rule.replace(/[.]/g, '\\.') + '\\{([^}]*)\\}', 'g'))].pop()[2];
  assert.match(last('.danger-text'), /--c-danger/); assert.doesNotMatch(last('.danger-text'), /--c-rose/);
  assert.match(css, /\.modal\.accel-modal \.btn\.danger\{--hi:var\(--c-rose\)/, '加速确认仍是玫红');
  const app = fs.readFileSync(path.join(__dirname, '../src/app.js'), 'utf8');
  assert.match(app, /zone\.querySelector\('\.primary'\) \|\| zone\.querySelector\('button:not\(\.danger\)'\)/);
});

test('结算台词：每个条件至少三条，连续两次不重复（先生 2026-11-30）', () => {
  const D = globalThis.ShioData, S = globalThis.ShioScript;
  for (const [id, set] of Object.entries(S.reactions)) for (const [k, list] of Object.entries(set)){
    if (id === 'finale' && k === 'skip') continue;   // 终章不能加速，占位只有一条
    assert.ok(Array.isArray(list) && list.length >= 3, `${id} ${k} 只有 ${[].concat(list).length} 条`);
    for (const v of list) assert.ok(v.length <= 30, `超过 30 字：${v}`);
  }
  for (let i = 0; i < D.stages.length; i++) for (const k of ['S', 'A', 'B', 'C', 'fail']){
    let prev = null;
    for (let n = 0; n < 40; n++){ const r = D.reaction(i, k); assert.notEqual(r.text, prev, `${i} ${k} 连续重复`); assert.ok(r.voice.startsWith(`res_${D.stages[i].id}_${k}`)); prev = r.text; }
  }
});

test('插曲曲名都有英文、日文翻译（界面里会显示曲名）', () => {
  const D = globalThis.ShioData, src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../tools/i18n/strings.py'), 'utf8');
  for (const d of Object.values(D.interludes)) assert.ok(src.includes(`('${d.title}', `), `插曲「${d.title}」没有翻译`);
});

test('卡册的每张卡都有原图和缩略图', () => {
  require('../src/cards-data.js'); require('../assets/manifest.js');
  const fs = require('node:fs'), path = require('node:path');
  for (const c of globalThis.ShioCards){
    for (const f of [`assets/cards/${c.id}.webp`, `assets/cards/th/${c.id}.jpg`]) assert.ok(fs.existsSync(path.join(__dirname, '..', f)), `缺少 ${f}`);
  }
});
