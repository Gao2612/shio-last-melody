// SaveSystem / RankingSystem：本地榜的筛选与「加速跳过不产生演奏得分」
const assert = require('node:assert/strict');
const test = require('node:test');
const mem = {}; global.window = globalThis;
globalThis.localStorage = { getItem:k => (k in mem ? mem[k] : null), setItem:(k, v) => { mem[k] = String(v); }, removeItem:k => { delete mem[k]; } };
const R = require('../src/rules.js'); globalThis.ShioRules = R;
const S = require('../src/save.js');
const proof = { totalNotes:9, judgedNotes:9, songMs:9, playedMs:9 };

function playRun(rank, accelAt, scores){
  const run = R.createRun();
  for (let i = 0; i < 5; i++){
    const acc = accelAt.includes(i), before = run.fastUsed; if (acc) R.confirmAcceleration(run, i);
    const played = !acc || i === 4;
    const e = R.completeStage(run, i, { clear:true, mode:acc ? 'ACCELERATED' : 'NORMAL', durationMs:acc && i < 4 ? 700 : 20000 + i, score:played ? scores[i] : 0, finalePerformed:true, performance:proof });
    S.rankStage(rank, run, i, e, before, played);
  }
  S.rankTotal(rank, run); return run;
}

test('本地榜：总时长 / 单关时长 / 演奏得分与筛选', () => {
  const rank = { total:[], single:[] };
  const full = playRun(rank, [], [900000, 800000, 700000, 600000, 500000]);
  const fast = playRun(rank, [0, 4], [0, 950000, 1, 1, 400000]);
  assert.equal(full.ending, 'HAPPY'); assert.equal(fast.ending, 'BAD');
  assert.equal(S.rankRows(rank, 'total', 0, 'all').length, 2);
  assert.equal(S.rankRows(rank, 'total', 0, 'full')[0].runId, full.runId);
  assert.equal(S.rankRows(rank, 'total', 0, 'accel')[0].runId, fast.runId);
  // 第 1 关：加速跳过用时最短，但不出现在演奏得分榜
  assert.equal(S.rankRows(rank, 'stage', 0, 'all')[0].runId, fast.runId);
  const score0 = S.rankRows(rank, 'score', 0, 'all');
  assert.equal(score0.length, 1); assert.equal(score0[0].runId, full.runId);
  // 终章加速仍然真实演奏过 → 有演奏得分，且标为加速
  const score4 = S.rankRows(rank, 'score', 4, 'accel');
  assert.equal(score4.length, 1); assert.equal(score4[0].score, 400000);
  // 第 2 关按得分降序
  assert.deepEqual(S.rankRows(rank, 'score', 1, 'all').map(r => r.score), [950000, 800000]);
  // 自己最佳：完整 / 加速各保留一条
  assert.equal(S.rankRows(rank, 'total', 0, 'best').length, 2);
  // 幂等
  assert.equal(S.rankTotal(rank, full), false);
});

test('自定义谱面周目不进榜；个人最佳只在更高分时更新', () => {
  const rank = { total:[], single:[] }, run = R.createRun(); run.modifiedChart = true;
  const e = R.completeStage(run, 0, { clear:true, mode:'NORMAL', durationMs:1, score:1 });
  assert.equal(S.rankStage(rank, run, 0, e, false, true), false);
  const best = {};
  assert.equal(S.recordBest(best, 'daily', 'normal', { score:500, accuracy:.5, maxCombo:3 }), 'first');
  assert.equal(S.recordBest(best, 'daily', 'normal', { score:400, accuracy:.4, maxCombo:2, fullCombo:true }), null);
  assert.equal(best['daily:normal'].score, 500); assert.equal(best['daily:normal'].fullCombo, true);
  assert.equal(S.recordBest(best, 'daily', 'normal', { score:900, accuracy:.9, maxCombo:9 }), 'new');
});

test('读档：损坏的本地数据不会让游戏崩溃', () => {
  mem['shio.run.v2'] = '{bad json'; mem['shio.rank.v1'] = '"x"'; mem['shio.settings.v1'] = '[1]'; mem['shio.best.v1'] = 'null';
  const st = S.load();
  assert.equal(st.run.currentStage, 0); assert.deepEqual(st.rank, { total:[], single:[] });
  assert.equal(st.settings.approach, 2.1); assert.deepEqual(st.best, {});
});

test('成就解锁时间：只保留已解锁成就的有效时间，旧存档没有时间也能读', () => {
  for (const k of Object.keys(mem)) delete mem[k];
  mem['shio.achievements.v1'] = JSON.stringify(['ACH_A', 'ACH_B']);
  mem['shio.achievements.at.v1'] = JSON.stringify({ ACH_A:1763700000000, ACH_B:'坏数据', ACH_X:1763700000000 });
  const d = S.load();
  assert.deepEqual(d.achvAt, { ACH_A:1763700000000 });
  delete mem['shio.achievements.at.v1'];
  assert.deepEqual(S.load().achvAt, {});
  S.saveAchievements(['ACH_A', 'ACH_B'], { ACH_A:1, ACH_B:2 });
  assert.deepEqual(S.load().achvAt, { ACH_A:1, ACH_B:2 });
});

// ---------- 已读记录：0.8.4 的序号记录 → 稳定编号 ----------
require('../src/script.js'); require('../src/read-legacy.js');
test('读档迁移：0.8.4 的已读序号按冻结的迁移表换成稳定编号，与当前剧本的位置无关', () => {
  for (const k of Object.keys(mem)) delete mem[k];
  const L = globalThis.ShioReadLegacy.stages, at = (stage, pred) => L[stage].findIndex(pred);
  const cur = new Map(globalThis.ShioScript.stages.prologue.map(x => [x.id, x])), p = at('prologue', v => v && cur.has(v)), dailyNow = new Map(globalThis.ShioScript.stages.daily.map(x => [x.id, x])), c = at('daily', v => v && dailyNow.get(v)?.t === 'choice'), e = at('ending-bad', Boolean), n = at('rain', v => v === 0);
  const old = [`prologue:${p}`, `daily:${c}:1`, `ending-bad:${e}`, `rain:${n}`, 'rain:999999', 'something-else'];
  mem['shio.read.v1'] = JSON.stringify(old);
  mem['shio.read.v2'] = JSON.stringify(['4-4#0123abcd']);
  const read = S.load().read;
  assert.deepEqual([...read], [L.prologue[p], `${L.daily[c]}:1`, L['ending-bad'][e], 'something-else', '4-4#0123abcd'],
    '台词 / 选项换成编号；指向非文本事件或越界的旧序号丢弃；不认识的原样保留；新记录并在后面');
  // 换算出来的编号就是那一句（加入编号时剧本还是 0.8.4 的样子：同一位置上的那一句）
  assert.ok(['narr', 'say'].includes(globalThis.ShioScript.stages.prologue.find(x => x.id === L.prologue[p]).t));   // 挑一句剧本改写后仍原样保留的（如 ★ 台词）
  assert.equal(dailyNow.get(L.daily[c]).t, 'choice');
  // 只看迁移表，不看当前剧本：剧本之后插入 / 删除台词，旧存档照样换算到同一句
  const saved = globalThis.ShioScript; globalThis.ShioScript = { stages:{ prologue:[{ t:'narr', text:'插入的一句', id:'0-1#ffffffff' }, ...saved.stages.prologue] } };
  try { assert.deepEqual([...S.load().read], [...read]); } finally { globalThis.ShioScript = saved; }
  // 保存只写新格式；旧记录不改（退回 0.8.4 仍可用），再次读档结果相同
  S.saveRead(read);
  assert.deepEqual(JSON.parse(mem['shio.read.v2']), [...read]);
  assert.deepEqual(JSON.parse(mem['shio.read.v1']), old);
  assert.deepEqual([...S.load().read], [...read]);
  // 没有迁移表时不换算，也不把旧序号混进新记录
  assert.deepEqual(S.migrateRead(old, null), []);
  // 损坏的数据不会崩溃
  mem['shio.read.v1'] = '{"x":1}'; mem['shio.read.v2'] = '[1,null,"1-1#aaaaaaaa"]';
  assert.deepEqual([...S.load().read], ['1-1#aaaaaaaa']);
  S.wipe(); assert.equal('shio.read.v1' in mem, false); assert.equal('shio.read.v2' in mem, false);
});

test('听过的曲目（档案「音乐」栏）：旧存档没有这一项也能读；坏数据只保留字符串；保存后读回', () => {
  for (const k of Object.keys(mem)) delete mem[k];
  assert.deepEqual([...S.load().heard], []);
  mem['shio.heard.v1'] = JSON.stringify(['bgm:rain', 3, null, 'il:I-2']);
  assert.deepEqual([...S.load().heard], ['bgm:rain', 'il:I-2']);
  S.saveHeard(new Set(['bgm:dusk']));
  assert.deepEqual([...S.load().heard], ['bgm:dusk']);
  const run = S.load().run; assert.equal(run.fastUsed, false, '听过的曲目与周目无关');
});
