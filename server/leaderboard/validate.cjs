/*
 * 《汐声》联网排行榜：成绩校验（服务端，纯函数，可测试）。
 *
 * 客户端成绩永远不可信。这里只做「物理上不可能」的拒绝与分类；更严格的反作弊（回放核验）见 docs/RANKING.md。
 *   - 单关有效用时 ≥ 该曲正式时长 × 0.98（正常演奏无法比乐曲更短；加速跳过演奏的关卡除外，它们不进演奏得分榜）
 *   - 总有效用时 ≥ 各关下限之和
 *   - 演奏得分 0 … 1,000,000，加速跳过的关卡不允许带得分
 *   - 谱面指纹必须是该版本的官方谱面（防止自定义谱面混入官方榜）
 *   - 加速过的周目只能进入「加速」分类；结局必须与加速记录一致（fastUsed ⇒ BAD）
 */
'use strict';
const MAX_SCORE = 1000000;
const KINDS = ['stage', 'total'];
const MODES = ['NORMAL', 'ACCELERATED'];

/** official：{ stages:{ [stageId]:{ minMs, hashes:{ [difficulty]:chartHash } } }, order:[stageId…], finale:stageId } */
function validate(e, official){
  const fail = (code, msg) => ({ ok:false, code, message:msg });
  if (!e || typeof e !== 'object') return fail('BAD_BODY', '请求格式错误');
  if (!KINDS.includes(e.kind)) return fail('BAD_KIND', 'kind 必须是 stage 或 total');
  if (typeof e.runId !== 'string' || !/^run-[\w-]{6,80}$/.test(e.runId)) return fail('BAD_RUN', 'runId 无效');
  if (!Number.isInteger(e.timeMs) || e.timeMs <= 0 || e.timeMs > 1000 * 3600 * 24) return fail('BAD_TIME', '用时无效');
  const name = typeof e.name === 'string' ? e.name.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 24) : '';

  if (e.kind === 'stage'){
    const st = official.stages[e.stageId]; if (!st) return fail('BAD_STAGE', '没有这首曲目');
    if (!MODES.includes(e.mode)) return fail('BAD_MODE', 'mode 无效');
    const skipped = e.mode === 'ACCELERATED' && e.stageId !== official.finale;
    if (skipped){
      if (e.score != null) return fail('SCORE_ON_SKIP', '跳过演奏的加速关卡不能带演奏得分');
    } else {
      if (!Number.isInteger(e.score) || e.score < 0 || e.score > MAX_SCORE) return fail('BAD_SCORE', '得分无效');
      if (e.timeMs < st.minMs * .98) return fail('TOO_FAST', '用时短于乐曲本身');
      if (!st.hashes || !Object.values(st.hashes).includes(e.chartHash)) return fail('UNOFFICIAL_CHART', '不是官方谱面');
    }
    return { ok:true, board:`stage:${e.stageId}`, category:e.mode === 'ACCELERATED' ? 'accel' : 'full', row:{ name, timeMs:e.timeMs, score:skipped ? null : e.score, mode:e.mode, difficulty:typeof e.difficulty === 'string' ? e.difficulty.slice(0, 8) : null } };
  }
  // total
  if (typeof e.fastUsed !== 'boolean') return fail('BAD_FAST', 'fastUsed 无效');
  if (e.ending !== (e.fastUsed ? 'BAD' : 'HAPPY')) return fail('ENDING_MISMATCH', '结局与加速记录不一致');
  const fast = Array.isArray(e.fastStages) ? e.fastStages : [];
  if (e.fastUsed !== fast.length > 0) return fail('BAD_FAST', 'fastStages 与 fastUsed 不一致');
  const min = official.order.reduce((sum, id, i) => sum + (fast.includes(i) && id !== official.finale ? 0 : official.stages[id].minMs), 0);
  if (e.timeMs < min * .98) return fail('TOO_FAST', '总用时短于必须演奏的乐曲总长');
  return { ok:true, board:'total', category:e.fastUsed ? 'accel' : 'full', row:{ name, timeMs:e.timeMs, ending:e.ending, mode:e.fastUsed ? 'ACCELERATED' : 'NORMAL' } };
}

/** 由谱面文件与时间轴推导官方数据（服务端启动时调用一次） */
function officialFrom(charts, stages, TimingMap){
  const out = { stages:{}, order:stages.map(s => s.id), finale:stages[stages.length - 1].id };
  for (const s of stages){
    const t = charts.timing?.[s.id] || s, tm = new TimingMap({ bpm:t.bpm, tempo:t.tempo, offsetMs:t.offsetMs });
    const hashes = {}; for (const [k, v] of Object.entries(charts.charts || {})) if (k.startsWith(`${s.id}/`)) hashes[k.split('/')[1]] = v.chartHash;
    out.stages[s.id] = { minMs:Math.round((tm.timeOf(s.beats) + 1) * 1000), hashes };
  }
  return out;
}
module.exports = { validate, officialFrom, MAX_SCORE };
