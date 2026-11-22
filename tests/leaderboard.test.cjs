// V0.5 联网排行榜：服务端校验规则 + 参考服务端的 HTTP 往返（开发模式，不连 Steam）。
const assert = require('node:assert/strict');
const test = require('node:test');
process.env.ALLOW_UNVERIFIED = '1';
process.env.DATA_FILE = require('node:path').join(require('node:os').tmpdir(), `shio-board-${process.pid}.json`);
const { validate } = require('../server/leaderboard/validate.cjs');
const { server, official } = require('../server/leaderboard/server.cjs');

const st = official.stages.prologue, hash = st.hashes.normal;
const stage = (o) => ({ kind:'stage', runId:'run-abc12345', stageId:'prologue', timeMs:st.minMs + 2000, score:900000, mode:'NORMAL', difficulty:'normal', chartHash:hash, ...o });
const total = (o) => ({ kind:'total', runId:'run-abc12345', timeMs:Object.values(official.stages).reduce((a, s) => a + s.minMs, 0) + 5000, fastUsed:false, fastStages:[], ending:'HAPPY', ...o });

test('官方数据：每首歌都有时长下限与 3 个难度的谱面指纹', () => {
  assert.equal(official.order.length, 5); assert.equal(official.finale, 'finale');
  for (const s of Object.values(official.stages)){ assert.ok(s.minMs > 10000); assert.equal(Object.keys(s.hashes).length, 3); }
});

test('单关：正常成绩通过；比乐曲短、非官方谱面、越界得分被拒绝', () => {
  assert.equal(validate(stage(), official).ok, true);
  assert.equal(validate(stage({ timeMs:1000 }), official).code, 'TOO_FAST');
  assert.equal(validate(stage({ chartHash:'deadbeef' }), official).code, 'UNOFFICIAL_CHART');
  assert.equal(validate(stage({ score:1000001 }), official).code, 'BAD_SCORE');
  assert.equal(validate(stage({ stageId:'nope' }), official).code, 'BAD_STAGE');
  assert.equal(validate(stage({ runId:'x' }), official).code, 'BAD_RUN');
});

test('加速：跳过演奏的关卡没有得分、可以很短，归入加速分类；终章加速仍需演奏完整', () => {
  const v = validate(stage({ mode:'ACCELERATED', score:null, timeMs:800, chartHash:null }), official);
  assert.equal(v.ok, true); assert.equal(v.category, 'accel'); assert.equal(v.row.score, null);
  assert.equal(validate(stage({ mode:'ACCELERATED', score:500000, timeMs:800 }), official).code, 'SCORE_ON_SKIP');
  assert.equal(validate(stage({ stageId:'finale', mode:'ACCELERATED', timeMs:800, chartHash:official.stages.finale.hashes.normal }), official).code, 'TOO_FAST');
});

test('总时长：结局必须与加速记录一致，用时不能短于必须演奏的乐曲总长', () => {
  assert.equal(validate(total(), official).ok, true);
  assert.equal(validate(total({ ending:'BAD' }), official).code, 'ENDING_MISMATCH');
  assert.equal(validate(total({ fastUsed:true, fastStages:[1], ending:'HAPPY' }), official).code, 'ENDING_MISMATCH');
  assert.equal(validate(total({ timeMs:1000 }), official).code, 'TOO_FAST');
  const accel = validate(total({ fastUsed:true, fastStages:[1, 2, 3], ending:'BAD', timeMs:official.stages.prologue.minMs + official.stages.finale.minMs + 3000 }), official);
  assert.equal(accel.ok, true); assert.equal(accel.category, 'accel');
});

test('参考服务端：提交、只保留最好成绩、分类与得分榜', async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (body, user = 'a') => fetch(`${base}/v1/submit`, { method:'POST', headers:{ 'content-type':'application/json', 'x-dev-user':user }, body:JSON.stringify(body) }).then(r => r.json());
  const get = (q) => fetch(`${base}/v1/board?${q}`).then(r => r.json());
  try {
    assert.equal((await fetch(`${base}/v1/submit`, { method:'POST', body:'{}' })).status, 401, '没有身份 → 401');
    assert.equal((await post(stage({ name:'甲' }))).ok, true);
    await post(stage({ name:'甲', timeMs:st.minMs + 9000, score:950000 }));   // 更慢但得分更高
    await post(stage({ name:'乙', timeMs:st.minMs + 500, score:700000 }), 'b');
    assert.equal((await post(stage({ timeMs:5 }), 'c')).code, 'TOO_FAST');
    const byTime = await get('board=stage:prologue&category=full&metric=time');
    assert.deepEqual(byTime.rows.map(r => r.name), ['乙', '甲']);
    assert.equal(byTime.rows[1].timeMs, st.minMs + 2000, '用时取最好的一次');
    const byScore = await get('board=stage:prologue&metric=score');
    assert.deepEqual(byScore.rows.map(r => [r.name, r.score]), [['甲', 950000], ['乙', 700000]]);
    assert.equal((await get('board=../etc')).ok, false);
    // 带身份浏览：自己的行 me:true；不在当前范围内时仍返回自己的名次
    const getAs = (q, user) => fetch(`${base}/v1/board?${q}`, { headers:{ 'x-dev-user':user } }).then(r => r.json());
    const asA = await getAs('board=stage:prologue&category=full&metric=time', 'a');
    assert.deepEqual(asA.rows.map(r => r.me), [false, true]); assert.equal(asA.me.rank, 2);
    const top1 = await getAs('board=stage:prologue&category=full&metric=time&limit=1', 'a');
    assert.equal(top1.rows.length, 1); assert.equal(top1.rows[0].me, false); assert.equal(top1.me.rank, 2); assert.equal(top1.me.name, '甲');
    assert.equal((await getAs('board=stage:prologue&category=full&metric=time', 'nobody')).me, null);
    assert.equal(byTime.me, null, '不带身份时没有 me'); assert.equal('me' in byTime.rows[0], false, '不带身份时行里没有 me 字段');
    assert.equal(JSON.stringify(asA).includes('dev:'), false, '不泄露用户 id');
  } finally { server.close(); require('node:fs').rmSync(process.env.DATA_FILE, { force:true }); }
});
