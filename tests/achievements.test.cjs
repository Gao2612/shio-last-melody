// V0.5 成就：由存档状态推导、幂等、隐藏成就、不影响周目状态。
const assert = require('node:assert/strict');
const test = require('node:test');
const A = require('../src/achievements.js');
const R = require('../src/rules.js');

test('成就 id 唯一，且都是 Steamworks 可用的 API 名称格式', () => {
  assert.equal(new Set(A.IDS).size, A.IDS.length);
  for (const id of A.IDS) assert.match(id, /^[A-Z0-9_]{1,64}$/);
  for (const id of ['ACH_END_HAPPY', 'ACH_END_BAD', 'ACH_BOTH_ENDINGS']) assert.ok(A.LIST.find(a => a.id === id).hidden, `${id} 应为隐藏成就（不预告结局）`);
});

test('章节成就按主线进度解锁', () => {
  assert.deepEqual([...A.achieved({ progress:{ maxStage:0 } })], []);
  assert.deepEqual([...A.achieved({ progress:{ maxStage:2 } })], ['ACH_PROLOGUE', 'ACH_CHAPTER1']);
  assert.ok(A.achieved({ progress:{ maxStage:5 } }).has('ACH_CHAPTER3'));
});

test('结局成就：分别抵达、两个都抵达', () => {
  assert.ok(A.achieved({ seen:{ happy:1, bad:0 } }).has('ACH_END_HAPPY'));
  assert.ok(!A.achieved({ seen:{ happy:1, bad:0 } }).has('ACH_BOTH_ENDINGS'));
  assert.ok(A.achieved({ seen:{ happy:2, bad:1 } }).has('ACH_BOTH_ENDINGS'));
});

test('演奏成就：Full Combo、全 PURE、Hard 终章、全部 Hard', () => {
  const best = { 'prologue:easy':{ score:900000, fullCombo:true } };
  assert.ok(A.achieved({ best }).has('ACH_FULL_COMBO'));
  assert.ok(!A.achieved({ best }).has('ACH_PURE_MEMORY'));
  best['daily:normal'] = { score:1000000, fullCombo:true };
  assert.ok(A.achieved({ best }).has('ACH_PURE_MEMORY'));
  best['finale:hard'] = { score:700000 };
  assert.ok(A.achieved({ best }).has('ACH_HARD_FINALE') && !A.achieved({ best }).has('ACH_ALL_HARD'));
  for (const id of ['prologue', 'daily', 'rain', 'summer']) best[`${id}:hard`] = { score:600000 };
  assert.ok(A.achieved({ best }).has('ACH_ALL_HARD'));
});

test('diff 幂等：已记录的不会再次解锁；推导不修改周目状态', () => {
  const run = R.createRun(), before = JSON.stringify(run), state = { progress:{ maxStage:3 }, seen:{ happy:1 }, best:{}, run };
  const first = A.diff(state, []).map(a => a.id);
  assert.deepEqual(first, ['ACH_PROLOGUE', 'ACH_CHAPTER1', 'ACH_CHAPTER2', 'ACH_END_HAPPY']);
  assert.deepEqual(A.diff(state, first), []);
  assert.equal(JSON.stringify(run), before);
});

test('每个成就都有 Steam 图标：64×64 JPG，解锁 / 未解锁各一张（steam/achievements/，上传 Steamworks 用）', () => {
  const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '..', 'steam', 'achievements');
  const jpgSize = buf => {   // 读 JPEG 的 SOF 段拿宽高
    for (let i = 2; i < buf.length - 9;){ if (buf[i] !== 0xff){ i++; continue; } const m = buf[i + 1], len = buf.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)]; i += 2 + len; }
    return null;
  };
  for (const id of globalThis.ShioAchievements.IDS) for (const state of ['locked', 'unlocked']){
    const f = path.join(dir, `${id}_${state}.jpg`);
    assert.ok(fs.existsSync(f), `缺少 ${id}_${state}.jpg`);
    assert.deepEqual(jpgSize(fs.readFileSync(f)), [64, 64], `${id}_${state}.jpg 不是 64×64`);
  }
});
