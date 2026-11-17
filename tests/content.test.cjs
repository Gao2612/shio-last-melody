// 内容数据一致性：剧情脚本引用的场景 / 服装 / 姿势 / 表情必须都在素材清单（assets.js、docs/ART_ASSETS.md）里。
const assert = require('node:assert/strict');
const test = require('node:test');
global.window = globalThis;
require('../src/data.js'); require('../src/character.js'); require('../src/assets.js'); const R = require('../src/rules.js');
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
      assert.ok(['say', 'narr', 'char', 'hide', 'bg', 'cam', 'fade', 'shake', 'cg', 'cgoff', 'amb', 'wait', 'play'].includes(e.t), `${s.id} 未知事件 ${e.t}`);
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
