// CORE-001 回归测试：对应开发说明书第 11.1 节 T01–T12（T11 计时暂停属引擎层，见 ENGINE-001）。
const assert = require('node:assert/strict');
const test = require('node:test');
const R = require('../src/rules.js');

const N = R.REQUIRED_CHAPTERS, F = R.FINALE_INDEX;
const proof = { totalNotes: 40, judgedNotes: 40, songMs: 20000, playedMs: 20100 };
const normal = (i) => ({ clear: true, mode: 'NORMAL', durationMs: 20000, score: 800000, ...(i === F ? { finalePerformed: true, performance: proof } : {}) });
const accel = (i) => ({ clear: true, mode: 'ACCELERATED', durationMs: 650, score: 0, ...(i === F ? { finalePerformed: true, performance: proof } : {}) });
const roundtrip = (run, backup) => R.loadRun(JSON.parse(JSON.stringify(run)), backup);

function playThrough(accelAt = []){
  const run = R.createRun();
  for (let i = 0; i < N; i++){
    if (accelAt.includes(i)){ R.confirmAcceleration(run, i); R.completeStage(run, i, accel(i)); }
    else R.completeStage(run, i, normal(i));
  }
  return run;
}

test('T01 全关正常通关且完成终曲 → HAPPY', () => {
  const run = playThrough();
  assert.equal(run.completed, true);
  assert.equal(run.ending, 'HAPPY');
  assert.equal(run.fastUsed, false);
  assert.equal(run.totalEffectiveMs, 20000 * N);
});

test('T02 第 1~5 关分别加速一次 → 5 种情形均 BAD', () => {
  for (let x = 0; x < N; x++){
    const run = playThrough([x]);
    assert.equal(run.ending, 'BAD', `加速第 ${x + 1} 关`);
    assert.deepEqual(run.fastStages, [x]);
  }
});

test('T03 加速后继续正常打完所有关 → fastUsed 保持 true，BAD', () => {
  const run = R.createRun();
  R.confirmAcceleration(run, 0);
  R.completeStage(run, 0, accel(0));
  for (let i = 1; i < N; i++){ R.completeStage(run, i, normal(i)); assert.equal(run.fastUsed, true); }
  assert.equal(run.ending, 'BAD');
});

test('T04 打开加速确认后取消 → 状态不变（核心层只有确认才写入）', () => {
  const run = R.createRun();
  const before = JSON.stringify(run);
  // 取消 = 不调用 confirmAcceleration；直接提交"加速"结果必须被拒绝
  assert.throws(() => R.completeStage(run, 0, accel(0)), { code: 'ACCEL_NOT_CONFIRMED' });
  assert.equal(JSON.stringify(run), before);
  assert.equal(R.completeStage(run, 0, normal(0)).mode, 'NORMAL');
});

test('T05 确认加速后刷新/崩溃再恢复 → 标记不丢失，最终 BAD', () => {
  const run = R.createRun();
  R.confirmAcceleration(run, 0);              // 确认后、结算前崩溃
  const restored = roundtrip(run);
  assert.equal(restored.fastUsed, true);
  assert.equal(R.isStageAccelerated(restored, 0), true);
  R.completeStage(restored, 0, accel(0));
  for (let i = 1; i < N; i++) R.completeStage(restored, i, normal(i));
  assert.equal(restored.ending, 'BAD');
});

test('T05b 主存档加速字段被改写 → 独立加速日志仍能恢复标记', () => {
  const run = R.createRun();
  R.confirmAcceleration(run, 0);
  const tampered = JSON.parse(JSON.stringify(run));
  tampered.fastUsed = false; tampered.fastStages = [];
  const restored = R.loadRun(tampered, { [run.runId]: [0] });
  assert.equal(restored.fastUsed, true);
  assert.deepEqual(restored.fastStages, [0]);
});

test('T05c 已完成的加速结果在存档中被改写 → 读取时仍视为加速', () => {
  const run = R.createRun();
  R.confirmAcceleration(run, 0); R.completeStage(run, 0, accel(0));
  const tampered = JSON.parse(JSON.stringify(run));
  tampered.fastUsed = false; tampered.fastStages = [];
  const restored = R.loadRun(tampered);
  assert.equal(restored.fastUsed, true);
});

test('T06 新周目 → 加速清零，可再次 HAPPY', () => {
  const bad = playThrough([1]);
  assert.equal(bad.ending, 'BAD');
  const run = R.resetForNewRun();
  assert.notEqual(run.runId, bad.runId);
  assert.equal(run.fastUsed, false);
  assert.deepEqual(run.fastStages, []);
  for (let i = 0; i < N; i++) R.completeStage(run, i, normal(i));
  assert.equal(run.ending, 'HAPPY');
});

test('T07 跳到未解锁关 / 非法结算 → 核心层拒绝且不改状态', () => {
  const run = R.createRun();
  assert.throws(() => R.completeStage(run, 2, normal(2)), { code: 'OUT_OF_ORDER' });
  assert.throws(() => R.confirmAcceleration(run, 3), { code: 'OUT_OF_ORDER' });
  assert.throws(() => R.completeStage(run, 0, { ...normal(0), clear: false }), { code: 'NOT_CLEAR' });
  assert.throws(() => R.completeStage(run, 0, { ...normal(0), durationMs: -1 }), { code: 'BAD_DURATION' });
  assert.throws(() => R.completeStage(run, 0, null), { code: 'NO_RESULT' });
  assert.equal(run.currentStage, 0);
  assert.equal(run.fastUsed, false);
  const done = playThrough();
  assert.throws(() => R.completeStage(done, F, normal(F)), { code: 'RUN_COMPLETED' });
  assert.throws(() => R.confirmAcceleration(done, F), { code: 'RUN_COMPLETED' });
});

test('T08 终章跳过演奏 / 伪造完成结果 → 拒绝，不输出结局', () => {
  const fakes = [
    { clear: true, mode: 'NORMAL', durationMs: 1 },                                         // 无凭证
    { clear: true, mode: 'NORMAL', durationMs: 1, finalePerformed: true },                  // 只有标记
    { clear: true, mode: 'NORMAL', durationMs: 1, finalePerformed: true, performance: { ...proof, judgedNotes: 39 } },
    { clear: true, mode: 'NORMAL', durationMs: 1, finalePerformed: true, performance: { ...proof, playedMs: 100 } },
    { clear: true, mode: 'NORMAL', durationMs: 1, finalePerformed: true, performance: { ...proof, totalNotes: 0, judgedNotes: 0 } },
    { clear: true, mode: 'NORMAL', durationMs: 1, finalePerformed: true, performance: { ...proof, songMs: NaN } }
  ];
  for (const accelerated of [false, true]){
    const run = R.createRun();
    for (let i = 0; i < F; i++) R.completeStage(run, i, normal(i));
    if (accelerated) R.confirmAcceleration(run, F);
    for (const fake of fakes){
      const f = accelerated ? { ...fake, mode: 'ACCELERATED' } : fake;
      assert.throws(() => R.completeStage(run, F, f), { code: 'FINALE_NOT_PERFORMED' });
      assert.equal(run.completed, false);
      assert.equal(run.ending, null);
    }
    // 终章加速：免分数门槛，但仍需完整演奏凭证
    R.completeStage(run, F, accelerated ? accel(F) : normal(F));
    assert.equal(run.ending, accelerated ? 'BAD' : 'HAPPY');
  }
});

test('T09 失败重试 / 已读快进 / 校准等不算加速；失败时间计入有效用时', () => {
  const run = R.createRun();
  R.addAttemptTime(run, 15000);          // 第一次失败
  R.addAttemptTime(run, 12000);          // 第二次失败
  assert.equal(run.fastUsed, false);
  const roundtripped = roundtrip(run);   // 中途刷新，失败时间保留
  assert.equal(roundtripped.pendingAttemptMs, 27000);
  R.completeStage(roundtripped, 0, { ...normal(0), durationMs: 20000 + roundtripped.pendingAttemptMs });
  assert.equal(roundtripped.results[0].durationMs, 47000);
  assert.equal(roundtripped.pendingAttemptMs, 0);
  for (let i = 1; i < N; i++) R.completeStage(roundtripped, i, normal(i));
  assert.equal(roundtripped.ending, 'HAPPY');
});

test('T10 自定义谱面周目 → 不得写入正式榜', () => {
  const run = R.createRun();
  assert.equal(R.canSubmitLeaderboard(run), true);
  run.modifiedChart = true;
  assert.equal(R.canSubmitLeaderboard(roundtrip(run)), false);
});

test('T12 同一成绩重复提交 → 幂等去重；无效时间拒绝', () => {
  const list = [];
  assert.equal(R.addRankEntry(list, { key: 'run-a:0', time: 1000 }), true);
  assert.equal(R.addRankEntry(list, { key: 'run-a:0', time: 900 }), false);
  assert.equal(R.addRankEntry(list, { key: 'run-a:1', time: -5 }), false);
  assert.equal(R.addRankEntry(list, { key: 'run-a:1', time: NaN }), false);
  assert.equal(list.length, 1);
  for (let i = 0; i < 5; i++) R.addRankEntry(list, { key: `k${i}`, time: i }, 3);
  assert.equal(list.length, 3);
});

test('存档迁移：V0.1（version 1）存档可读取，加速记录保持', () => {
  const v1 = { version: 1, runId: 'run-1700000000000', currentStage: 2, fastUsed: true, fastStages: [1], totalMs: 3000, completed: false, ending: null, modifiedChart: false,
    results: [{ stageIndex: 0, durationMs: 2000, score: 1, accelerated: false }, { stageIndex: 1, durationMs: 1000, score: 0, accelerated: true }] };
  const run = R.loadRun(v1);
  assert.equal(run.schemaVersion, 2);
  assert.equal(run.fastUsed, true);
  assert.equal(run.results[1].mode, 'ACCELERATED');
  assert.equal(run.totalEffectiveMs, 3000);
  assert.equal(run.totalMs, 3000);
  const done = { ...v1, currentStage: 5, fastUsed: false, fastStages: [], results: [0, 1, 2, 3, 4].map(i => ({ stageIndex: i, durationMs: 10, accelerated: false })) };
  assert.equal(R.loadRun(done).ending, 'HAPPY');
});

test('存档校验：畸形数据返回 null', () => {
  const good = JSON.parse(JSON.stringify(R.createRun()));
  const bad = [null, 42, 'x', {}, { ...good, schemaVersion: 9 }, { ...good, runId: '' }, { ...good, currentStage: 7 }, { ...good, currentStage: 1 },
    { ...good, fastUsed: 'yes' }, { ...good, fastStages: [9] }, { ...good, currentStage: 1, results: [{ stageIndex: 3, durationMs: 1 }] }];
  for (const b of bad) assert.equal(R.loadRun(b), null, JSON.stringify(b));
  assert.ok(R.loadRun(good));
});

test('结局只有 HAPPY / BAD 两种，未完成时为 null', () => {
  const run = R.createRun();
  assert.equal(R.resolveEnding(run), null);
  for (let i = 0; i < F; i++) R.completeStage(run, i, normal(i));
  assert.equal(R.resolveEnding(run), null);
  R.completeStage(run, F, normal(F));
  assert.ok(['HAPPY', 'BAD'].includes(run.ending));
});

test('谱面指纹稳定且区分不同谱面', () => {
  const a = [{ type: 'tap', beat: 1, lane: 0 }];
  assert.equal(R.chartHash(a), R.chartHash(JSON.parse(JSON.stringify(a))));
  assert.notEqual(R.chartHash(a), R.chartHash([{ type: 'tap', beat: 1, lane: 1 }]));
});

test('谱面校验：支持 hold，拒绝无效的长按', () => {
  const ok = R.validateChart([{ type:'hold', beat:2, endBeat:4, lane:1 }, { type:'sky', beat:1, x:5 }], 8);
  assert.deepEqual(ok[1], { type:'hold', beat:2, endBeat:4, lane:1 });
  assert.equal(ok[0].x, 1);
  assert.throws(() => R.validateChart([{ type:'hold', beat:2, endBeat:2, lane:1 }], 8));
  assert.throws(() => R.validateChart([{ type:'hold', beat:2, endBeat:4 }], 8));
});
