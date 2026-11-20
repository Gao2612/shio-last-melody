// 内容数据一致性：剧情脚本引用的场景 / 服装 / 姿势 / 表情必须都在素材清单（assets.js、docs/ART_ASSETS.md）里。
const assert = require('node:assert/strict');
const test = require('node:test');
global.window = globalThis;
require('../src/data.js'); require('../src/timing.js'); require('../src/audio.js'); require('../src/character.js'); require('../src/assets.js'); const R = require('../src/rules.js');
const { stages, endings, chartFor } = globalThis.ShioData;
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
  for (const s of stages){
    assert.ok(A.SCENES[s.scene], `${s.id} scene ${s.scene}`);
    for (const e of s.story){
      if (e.t === 'bg') assert.ok(A.SCENES[e.id], `${s.id} bg ${e.id}`);
      assert.ok(['say', 'narr', 'char', 'hide', 'bg', 'cam', 'fade', 'shake', 'cg', 'cgoff', 'amb', 'bgm', 'wait', 'play', 'label', 'jump', 'set', 'if', 'choice'].includes(e.t), `${s.id} 未知事件 ${e.t}`);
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
  if ([...have].some(p => p.startsWith('assets/cg/'))) for (const s of stages) for (const e of s.story) if (e.t === 'cg') assert.ok(A2.cgPath(e.id), `${s.id} cg ${e.id} 没有文件`);
});
