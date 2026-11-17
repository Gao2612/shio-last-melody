/*
 * 《汐声》核心规则（game-core）· CORE-001
 * 单一真相源：周目状态、加速记录、终曲演奏凭证、结局判定、存档迁移、谱面校验、本地榜写入规则。
 * 浏览器中挂载为 window.ShioRules；Node 中 module.exports，供 node --test 使用。
 *
 * P0（不可变）规则见 docs/GDD.md 与开发说明书第 4 节：
 *   - 任一关（含终章）确认加速 → fastUsed 永久 true → 终曲完成后只能 BAD
 *   - 全程未加速、正常完成全部关卡与终曲 → 只能 HAPPY
 *   - 终曲任何模式都必须完整演奏，不能直接跳到结局
 */
(function(root){
  'use strict';

  const SCHEMA_VERSION = 2;
  const REQUIRED_CHAPTERS = 5;
  const FINALE_INDEX = REQUIRED_CHAPTERS - 1;
  const MODE = Object.freeze({ NORMAL: 'NORMAL', ACCELERATED: 'ACCELERATED' });
  const ENDING = Object.freeze({ HAPPY: 'HAPPY', BAD: 'BAD' });

  class RuleError extends Error {
    constructor(code, message){ super(message); this.name = 'RuleError'; this.code = code; }
  }
  const fail = (code, message) => { throw new RuleError(code, message); };

  function newRunId(){
    const c = root.crypto || (typeof globalThis !== 'undefined' ? globalThis.crypto : undefined);
    if (c && typeof c.randomUUID === 'function') return `run-${c.randomUUID()}`;
    return `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }

  function withCompat(run){
    // V0.1 字段名兼容（只读、不写入存档）
    Object.defineProperty(run, 'totalMs', { get(){ return this.totalEffectiveMs; }, enumerable: false, configurable: true });
    return run;
  }

  function createRun(){
    const now = new Date().toISOString();
    return withCompat({
      schemaVersion: SCHEMA_VERSION,
      runId: newRunId(),
      currentStage: 0,
      fastUsed: false,          // 单调：false → true，同一周目不可回退
      fastStages: [],           // 已确认加速的关卡索引
      results: [],
      totalEffectiveMs: 0,
      pendingAttemptMs: 0,      // 当前关失败重试累计的有效时间（崩溃后不丢）
      completed: false,
      ending: null,
      modifiedChart: false,
      createdAt: now,
      lastSavedAt: now
    });
  }

  function assertActive(run, stageIndex){
    if (!run || typeof run !== 'object') fail('NO_RUN', '没有有效周目');
    if (run.completed) fail('RUN_COMPLETED', '周目已结束');
    if (!Number.isInteger(stageIndex) || stageIndex < 0 || stageIndex >= REQUIRED_CHAPTERS) fail('BAD_STAGE', '无效关卡');
    if (stageIndex !== run.currentStage) fail('OUT_OF_ORDER', '只能操作当前已解锁的主线关卡');
  }

  /** 二次确认后调用：原子写入加速记录。不可撤销。 */
  function confirmAcceleration(run, stageIndex){
    assertActive(run, stageIndex);
    run.fastUsed = true;
    if (!run.fastStages.includes(stageIndex)) run.fastStages.push(stageIndex);
    return run;
  }

  /** 当前关卡是否已确认加速（用于崩溃恢复时继续加速流程）。 */
  function isStageAccelerated(run, stageIndex){
    return !!run && Array.isArray(run.fastStages) && run.fastStages.includes(stageIndex);
  }

  function resultMode(result){
    if (result.mode === MODE.ACCELERATED || result.mode === MODE.NORMAL) return result.mode;
    return result.accelerated ? MODE.ACCELERATED : MODE.NORMAL;   // 兼容 V0.1 结果格式
  }

  /**
   * 终曲演奏凭证：由演奏引擎在整首歌播放结束时生成。
   * 要求：判定过的音符数 = 谱面音符总数 > 0，且实际播放时长 ≥ 歌曲时长。
   */
  function isValidFinaleProof(result){
    if (!result || result.finalePerformed !== true) return false;
    const p = result.performance;
    if (!p || typeof p !== 'object') return false;
    const ints = [p.totalNotes, p.judgedNotes].every(Number.isInteger);
    const nums = [p.songMs, p.playedMs].every(Number.isFinite);
    if (!ints || !nums) return false;
    return p.totalNotes > 0 && p.judgedNotes === p.totalNotes && p.songMs > 0 && p.playedMs >= p.songMs;
  }

  /** 由一周目状态计算结局；未合法完成时返回 null（真值表：不得出现第三种状态）。 */
  function resolveEnding(run){
    if (!run || run.results.length !== REQUIRED_CHAPTERS) return null;
    const finale = run.results[FINALE_INDEX];
    if (!finale || finale.finalePerformed !== true) return null;
    return run.fastUsed ? ENDING.BAD : ENDING.HAPPY;
  }

  /** 结算一关并推进。所有校验在写入前完成；任何失败都不改变状态。 */
  function completeStage(run, stageIndex, result){
    assertActive(run, stageIndex);
    if (!result || typeof result !== 'object') fail('NO_RESULT', '缺少结算结果');
    if (!result.clear) fail('NOT_CLEAR', '未满足通关要求');
    if (!Number.isFinite(result.durationMs) || result.durationMs < 0) fail('BAD_DURATION', '无效通关时长');

    const mode = resultMode(result);
    const confirmed = isStageAccelerated(run, stageIndex);
    if (mode === MODE.ACCELERATED && !(run.fastUsed && confirmed)) fail('ACCEL_NOT_CONFIRMED', '结果为加速，但本关没有经过二次确认的加速记录');
    // 反方向不禁止：已确认加速后仍正常演奏，本关结果可记为 NORMAL，但 fastUsed 保持 true（R-02）。

    const isFinale = stageIndex === FINALE_INDEX;
    if (isFinale && !isValidFinaleProof(result)) fail('FINALE_NOT_PERFORMED', '终曲必须完整演奏，缺少有效的演奏凭证');

    const entry = {
      stageIndex,
      stageId: typeof result.stageId === 'string' ? result.stageId : `stage-${stageIndex + 1}`,
      mode,
      clear: true,
      finalePerformed: isFinale ? true : !!result.finalePerformed,
      durationMs: Math.round(result.durationMs),
      score: Number.isFinite(result.score) ? Math.max(0, Math.round(result.score)) : 0,
      maxCombo: Number.isInteger(result.maxCombo) ? result.maxCombo : 0,
      retryCount: Number.isInteger(result.retryCount) ? result.retryCount : 0,
      chartHash: typeof result.chartHash === 'string' ? result.chartHash : '',
      difficultyId: typeof result.difficultyId === 'string' ? result.difficultyId : 'normal',
      at: new Date().toISOString()
    };

    run.results.push(entry);
    run.totalEffectiveMs += entry.durationMs;
    run.pendingAttemptMs = 0;
    run.currentStage += 1;
    if (run.currentStage === REQUIRED_CHAPTERS){
      const ending = resolveEnding(run);
      if (!ending) fail('ENDING_UNRESOLVED', '无法判定结局');
      run.completed = true;
      run.ending = ending;
    }
    return entry;
  }

  /** 失败/中断的演奏时间计入本关有效用时。 */
  function addAttemptTime(run, ms){
    if (!run || run.completed || !Number.isFinite(ms) || ms < 0) return run;
    run.pendingAttemptMs = (run.pendingAttemptMs || 0) + Math.round(ms);
    return run;
  }

  // ---------- 存档：严格校验 + 迁移 ----------

  const isIntArray = (a) => Array.isArray(a) && a.every(x => Number.isInteger(x) && x >= 0 && x < REQUIRED_CHAPTERS);

  /**
   * 读取任意来源的存档并返回合法的 schemaVersion 2 周目；无法识别则返回 null。
   * fastBackup：独立保存的加速日志（{runId: number[]}），用来防止主存档被改写/损坏后加速标记丢失。
   */
  function loadRun(raw, fastBackup){
    if (!raw || typeof raw !== 'object') return null;
    const v = raw.schemaVersion ?? raw.version;
    if (v !== 1 && v !== 2) return null;
    if (typeof raw.runId !== 'string' || !raw.runId) return null;
    if (!Number.isInteger(raw.currentStage) || raw.currentStage < 0 || raw.currentStage > REQUIRED_CHAPTERS) return null;
    if (!Array.isArray(raw.results) || !isIntArray(raw.fastStages || []) || typeof raw.fastUsed !== 'boolean') return null;
    if (raw.results.length !== raw.currentStage) return null;

    const run = createRun();
    run.runId = raw.runId;
    run.createdAt = typeof raw.createdAt === 'string' ? raw.createdAt : run.createdAt;
    run.currentStage = raw.currentStage;
    run.modifiedChart = !!raw.modifiedChart;
    run.fastStages = [...new Set(raw.fastStages || [])].sort((a, b) => a - b);
    run.pendingAttemptMs = Number.isFinite(raw.pendingAttemptMs) && raw.pendingAttemptMs >= 0 ? raw.pendingAttemptMs : 0;

    for (let i = 0; i < raw.results.length; i++){
      const r = raw.results[i];
      if (!r || r.stageIndex !== i || !Number.isFinite(r.durationMs) || r.durationMs < 0) return null;
      const mode = resultMode(r);
      if (mode === MODE.ACCELERATED && !run.fastStages.includes(i)) run.fastStages.push(i);
      run.results.push({
        stageIndex: i,
        stageId: typeof r.stageId === 'string' ? r.stageId : `stage-${i + 1}`,
        mode,
        clear: true,
        // V0.1 的终章只能通过 UI 演奏流程完成，迁移时视为已演奏
        finalePerformed: i === FINALE_INDEX ? (v === 1 ? true : r.finalePerformed === true) : !!r.finalePerformed,
        durationMs: Math.round(r.durationMs),
        score: Number.isFinite(r.score) ? r.score : 0,
        maxCombo: Number.isInteger(r.maxCombo) ? r.maxCombo : 0,
        retryCount: Number.isInteger(r.retryCount) ? r.retryCount : 0,
        chartHash: typeof r.chartHash === 'string' ? r.chartHash : '',
        difficultyId: typeof r.difficultyId === 'string' ? r.difficultyId : 'normal',
        at: typeof r.at === 'string' ? r.at : run.createdAt
      });
    }

    const backup = fastBackup && Array.isArray(fastBackup[run.runId]) ? fastBackup[run.runId].filter(x => Number.isInteger(x) && x >= 0 && x < REQUIRED_CHAPTERS) : [];
    run.fastStages = [...new Set([...run.fastStages, ...backup])].sort((a, b) => a - b);
    // 单调：任何一个来源出现过加速，都不能清零
    run.fastUsed = raw.fastUsed || run.fastStages.length > 0;

    run.totalEffectiveMs = run.results.reduce((s, r) => s + r.durationMs, 0);
    if (run.currentStage === REQUIRED_CHAPTERS){
      const ending = resolveEnding(run);
      if (!ending) return null;
      run.completed = true;
      run.ending = ending;
    }
    return run;
  }

  /** 新周目：独立 runId，加速清零；历史榜单与已见结局由调用方保留。 */
  function resetForNewRun(){ return createRun(); }

  // ---------- 本地榜写入规则 ----------

  function canSubmitLeaderboard(run){
    return !!run && !run.modifiedChart;
  }

  /** 幂等写入：同一 key 只保留一条；返回是否新增。 */
  function addRankEntry(list, entry, limit){
    if (!Array.isArray(list) || !entry || typeof entry.key !== 'string') return false;
    if (!Number.isFinite(entry.time) || entry.time < 0) return false;
    if (list.some(e => e && e.key === entry.key)) return false;
    list.push(entry);
    if (limit && list.length > limit) list.splice(0, list.length - limit);
    return true;
  }

  // ---------- 谱面校验（tap / hold / sky / arc） ----------

  function validateChart(chart, maxBeats){
    if (!Array.isArray(chart)) throw new Error('谱面必须是数组');
    if (chart.length > 300) throw new Error('单关音符超过300个');
    if (chart.length === 0) throw new Error('谱面不能为空');
    const unit = (v, d) => Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : d;
    return chart.map((n, i) => {
      if (!n || typeof n !== 'object' || !['tap', 'hold', 'sky', 'arc'].includes(n.type)) throw new Error(`第${i + 1}个音符类型错误`);
      if (!Number.isFinite(n.beat) || n.beat < 0 || n.beat > maxBeats) throw new Error(`第${i + 1}个音符拍号无效`);
      const result = { type: n.type, beat: n.beat };
      if (n.type === 'tap' || n.type === 'hold'){
        if (!Number.isInteger(n.lane) || n.lane < 0 || n.lane > 3) throw new Error(`第${i + 1}个地面音符轨道必须为0-3`);
        result.lane = n.lane;
      }
      if (n.type === 'hold' || n.type === 'arc'){
        if (!Number.isFinite(n.endBeat) || n.endBeat <= n.beat || n.endBeat > maxBeats) throw new Error(`第${i + 1}个${n.type === 'arc' ? '音弧' : '长按'}结束拍号无效`);
        result.endBeat = n.endBeat;
      }
      if (n.type === 'sky') result.x = unit(n.x, 0);
      if (n.type === 'arc'){ result.fromX = unit(n.fromX, -.5); result.toX = unit(n.toX, .5); }
      return result;
    }).sort((a, b) => a.beat - b.beat);
  }

  /** 稳定的谱面指纹（FNV-1a 32bit），用于区分官方/修改谱面；不是安全签名。 */
  function chartHash(chart){
    const s = JSON.stringify(chart);
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(16).padStart(8, '0');
  }

  const api = {
    SCHEMA_VERSION, REQUIRED_CHAPTERS, FINALE_INDEX, MODE, ENDING, RuleError,
    createRun, resetForNewRun, confirmAcceleration, isStageAccelerated,
    completeStage, addAttemptTime, resolveEnding, isValidFinaleProof,
    loadRun, canSubmitLeaderboard, addRankEntry, validateChart, chartHash,
    // V0.1 兼容别名
    useAcceleration: confirmAcceleration
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ShioRules = api;
})(typeof window !== 'undefined' ? window : globalThis);
