/*
 * 《汐声》SaveSystem + RankingSystem · V0.4（桌面版存档文件）
 * - 所有本地持久化集中在这里（localStorage）。周目的合法性由 rules.js 的 loadRun 负责。
 * - 存档只有一个自动存档位：加速记录必须不可撤销，所以不提供可以回到「加速之前」的手动读档。
 * - 排行榜是【本地榜】。联网榜需要服务端校验，接口形状见 docs/RANKING.md。
 * - 已读记录（shio.read.v2）按台词的稳定编号保存；0.8.4 及更早的按序号记录（shio.read.v1）读档时换算，见 migrateRead。
 */
(function(root){
'use strict';
const R = root.ShioRules;
const K = { run:'shio.run.v2', runV1:'shio.run.v1', fast:'shio.fastlog.v1', rank:'shio.rank.v1', settings:'shio.settings.v1', endings:'shio.endings.v1', read:'shio.read.v2', readV1:'shio.read.v1', best:'shio.best.v1', progress:'shio.progress.v1', achv:'shio.achievements.v1', achvAt:'shio.achievements.at.v1', flags:'shio.storyflags.v1', cg:'shio.cg.v1', heard:'shio.heard.v1' };
let writable = true;
// 桌面版：存档是用户数据目录下的 JSON 文件（主进程原子写入并保留一份备份，见 desktop/main.cjs）。
// 浏览器开发版：localStorage。两者接口相同；桌面版第一次启动时会把 localStorage 里的旧存档迁移过去。
const desk = root.shioDesktop && root.shioDesktop.store ? root.shioDesktop.store : null;
let cache = null;
if (desk){
  try { cache = desk.getAll() || {}; } catch { cache = null; }
  if (cache && !Object.keys(cache).length){
    try { for (const k of Object.values(K)){ const v = root.localStorage.getItem(k); if (v != null){ cache[k] = v; desk.set(k, v); } } } catch {}
  }
}
const store = {
  get(k, fallback){
    try { const v = cache ? cache[k] : root.localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
  },
  set(k, v){
    try { const text = JSON.stringify(v); if (cache){ cache[k] = text; desk.set(k, text); } else root.localStorage.setItem(k, text); return true; }
    catch { writable = false; return false; }
  },
  del(k){ try { if (cache){ delete cache[k]; desk.del(k); } else root.localStorage.removeItem(k); } catch {} }
};
const obj = (v, d) => (v && typeof v === 'object' && !Array.isArray(v)) ? v : d;
const strings = (v) => Array.isArray(v) ? v.filter(x => typeof x === 'string') : [];

/**
 * 0.8.4 及更早的已读记录 → 稳定编号。旧记录是「曲目 id:事件序号」（台词 / 旁白）和「曲目 id:事件序号:第几项」（选项），
 * 序号指向 0.8.4 剧本里的位置，所以按冻结的 0.8.4 迁移表（src/read-legacy.js）换算，而不是按当前剧本：
 * 剧本之后插入或删掉台词，旧存档照样换算到正确的句子。
 * - 表里那个位置不是台词 / 选项（更早的试玩剧本留下的记录）→ 丢弃；
 * - 不是旧格式，或表里没有这个曲目 → 原样保留；
 * - 没有加载迁移表 → 不换算（返回空；旧记录仍留在存档里，下次有表时再换算）。
 */
function migrateRead(keys, legacy){
  const table = legacy && legacy.stages, out = [];
  if (!table) return out;
  for (const k of strings(keys)){
    const m = k.match(/^([a-z-]+):(\d+)(?::(\d+))?$/), row = m && Object.prototype.hasOwnProperty.call(table, m[1]) ? table[m[1]] : null;
    if (!row){ out.push(k); continue; }
    const id = row[Number(m[2])];
    if (typeof id === 'string' && id) out.push(m[3] == null ? id : `${id}:${m[3]}`);
  }
  return out;
}

const SETTINGS_DEFAULT = { playerName:'我', approach:2.1, offsetMs:0, volume:.8, volMusic:1, volBgm:.7, volSfx:.8, volVoice:1, textSpeed:40, textScale:1, autoDelay:1.6, reduceEffects:false, arcAssist:false, difficulty:'normal', keys:null, lang:null };

function load(){
  const fastLog = obj(store.get(K.fast, {}), {});
  const run = R.loadRun(store.get(K.run, null), fastLog) || R.loadRun(store.get(K.runV1, null), fastLog) || R.createRun();
  const rk = obj(store.get(K.rank, null), {});
  const rank = { total:Array.isArray(rk.total) ? rk.total.filter(r => r && Number.isFinite(r.time)) : [], single:Array.isArray(rk.single) ? rk.single.filter(r => r && Number.isFinite(r.time)) : [] };
  const settings = { ...SETTINGS_DEFAULT, ...obj(store.get(K.settings, {}), {}) };
  const seen = { happy:0, bad:0, last:null, ...obj(store.get(K.endings, {}), {}) };
  // 旧记录（v1）每次读档都换算后并进来：v1 本身不改不删（退回 0.8.4 时还能用），换算结果相同，重复并入不影响
  const read = new Set([...migrateRead(store.get(K.readV1, []), root.ShioReadLegacy), ...strings(store.get(K.read, []))]);
  const best = obj(store.get(K.best, {}), {});
  const progress = { maxStage:0, ...obj(store.get(K.progress, {}), {}) };
  const achv = Array.isArray(store.get(K.achv, [])) ? store.get(K.achv, []).filter(x => typeof x === 'string') : [];
  const achvAt = Object.fromEntries(Object.entries(obj(store.get(K.achvAt, {}), {})).filter(([k, v]) => achv.includes(k) && Number.isFinite(v)));   // 解锁时间（V0.8.4 起记录；更早解锁的没有日期）
  progress.maxStage = Math.max(progress.maxStage | 0, run.currentStage, (seen.happy || seen.bad) ? R.REQUIRED_CHAPTERS : 0);
  const fl = obj(store.get(K.flags, {}), {});
  const storyFlags = fl.runId === run.runId ? obj(fl.flags, {}) : {};   // 剧情变量属于当前周目；新周目自动清空
  const cgSeen = new Set(Array.isArray(store.get(K.cg, [])) ? store.get(K.cg, []).filter(x => typeof x === 'string') : []);
  const heard = new Set(strings(store.get(K.heard, [])));   // 听过的曲目（档案「音乐」栏；只读进度，不影响周目）：'bgm:{id}'、'il:{编号}'
  return { run, fastLog, rank, settings, seen, read, best, progress, achv, achvAt, storyFlags, cgSeen, heard };
}

const api = {
  SETTINGS_DEFAULT, load, migrateRead,
  get backend(){ return cache ? 'file' : 'localStorage'; },
  get writable(){ return writable; },
  saveRun(run, fastLog, rank){ run.lastSavedAt = new Date().toISOString(); return store.set(K.run, run) & store.set(K.fast, fastLog) & store.set(K.rank, rank); },
  saveSettings(s){ store.set(K.settings, s); },
  saveSeen(s){ store.set(K.endings, s); },
  saveRead(set){ store.set(K.read, [...set].slice(-4000)); },
  saveBest(b){ store.set(K.best, b); },
  saveProgress(p){ store.set(K.progress, p); },
  saveAchievements(list, at){ store.set(K.achv, list); if (at) store.set(K.achvAt, at); },
  saveStoryFlags(runId, flags){ store.set(K.flags, { runId, flags }); },
  saveCgSeen(set){ store.set(K.cg, [...set]); },
  saveHeard(set){ store.set(K.heard, [...set]); },
  wipe(){ Object.values(K).forEach(store.del); },

  // ---------- 个人最佳（按 曲目 × 难度） ----------
  recordBest(best, stageId, diff, result){
    const key = `${stageId}:${diff}`, prev = best[key], better = !prev || result.score > prev.score;
    if (better) best[key] = { score:result.score, accuracy:result.accuracy, maxCombo:result.maxCombo, fullCombo:!!result.fullCombo || !!(prev && prev.fullCombo), at:Date.now() };
    else if (result.fullCombo && !prev.fullCombo) prev.fullCombo = true;
    return better && !!prev ? 'new' : better ? 'first' : null;
  },

  // ---------- 本地榜 ----------
  rankStage(rank, run, index, entry, fastBefore, played){
    if (!R.canSubmitLeaderboard(run)) return false;
    return R.addRankEntry(rank.single, { key:`${run.runId}:${index}`, runId:run.runId, stageIndex:index, time:entry.durationMs, score:played ? entry.score : null, played:!!played,
      accelerated:entry.mode === 'ACCELERATED', fastUsed:fastBefore, difficultyId:entry.difficultyId, at:Date.now() }, 400);
  },
  rankTotal(rank, run){
    if (!run.completed || !R.canSubmitLeaderboard(run)) return false;
    return R.addRankEntry(rank.total, { key:run.runId, runId:run.runId, time:run.totalEffectiveMs, ending:run.ending, fastUsed:run.fastUsed, at:Date.now() }, 200);
  },
  /** kind: total | stage | score；mode: all | full | accel | best */
  rankRows(rank, kind, stageIndex, mode){
    const accel = (r) => kind === 'total' ? !!r.fastUsed : !!r.accelerated;
    const played = (r) => r.played ?? !(r.accelerated && r.stageIndex !== R.FINALE_INDEX);
    let rows = kind === 'total' ? [...rank.total] : rank.single.filter(r => r.stageIndex === stageIndex);
    if (kind === 'score') rows = rows.filter(r => played(r) && Number.isFinite(r.score));   // 跳过演奏的加速没有演奏得分
    if (mode === 'full') rows = rows.filter(r => !accel(r));
    if (mode === 'accel') rows = rows.filter(accel);
    rows.sort(kind === 'score' ? (a, b) => b.score - a.score || a.time - b.time : (a, b) => a.time - b.time);
    if (mode === 'best'){ const seen = new Set(); rows = rows.filter(r => { const k = accel(r) ? 'a' : 'f'; if (seen.has(k)) return false; seen.add(k); return true; }); }
    return rows.map(r => ({ ...r, isAccel:accel(r), isPlayed:kind === 'total' ? true : played(r) }));
  }
};
root.ShioSave = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
