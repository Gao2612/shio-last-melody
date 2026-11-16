// 内容数据一致性：剧情脚本引用的场景 / 服装 / 姿势 / 表情必须都在素材清单（assets.js、docs/ART_ASSETS.md）里。
const assert = require('node:assert/strict');
const test = require('node:test');
global.window = globalThis;
require('../src/data.js'); require('../src/assets.js'); const R = require('../src/rules.js');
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

test('官方占位谱面全部通过校验且非空', () => {
  stages.forEach((s, i) => { const c = R.validateChart(chartFor(i), s.beats); assert.ok(c.length > 0); });
});

test('占位立绘可为每个表情生成', () => {
  for (const e of A.EXPRESSIONS) assert.match(A.placeholderSprite('casual', 'stand', e), /^data:image\/svg\+xml/);
});
