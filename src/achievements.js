/*
 * 《汐声》成就 · V0.5
 *
 * 成就完全由存档状态推导（progress / seen / best），所以是幂等的：重复计算不会重复解锁，
 * Steam 版启动时把本地已解锁的成就再同步一次即可（离线时解锁的也不会丢）。
 * 成就只读取状态，不写入、不影响周目 / 加速 / 结局。
 *
 * id 与 Steamworks 后台的「成就 API 名称」一一对应（docs/STEAM.md）。hidden = 在 Steam 和档案中解锁前隐藏。
 */
(function(root){
'use strict';
const STAGE_IDS = ['prologue', 'daily', 'rain', 'summer', 'finale'];
const LIST = [
  { id:'ACH_PROLOGUE',    name:'你听见了我的歌',   desc:'完成序章。' },
  { id:'ACH_CHAPTER1',    name:'平凡的每一天',     desc:'完成第一章。' },
  { id:'ACH_CHAPTER2',    name:'耳机里的雨声',     desc:'完成第二章。' },
  { id:'ACH_CHAPTER3',    name:'不该结束的夏天',   desc:'完成第三章。' },
  { id:'ACH_END_HAPPY',   name:'春天仍会到来',     desc:'抵达结局《春天仍会到来》。', hidden:true },
  { id:'ACH_END_BAD',     name:'无声的汐',         desc:'抵达结局《无声的汐》。', hidden:true },
  { id:'ACH_BOTH_ENDINGS',name:'两种余响',         desc:'抵达两个结局。', hidden:true },
  { id:'ACH_FULL_COMBO',  name:'一个音也没有落下', desc:'在任意曲目达成 Full Combo。' },
  { id:'ACH_PURE_MEMORY', name:'纯粹的记忆',       desc:'在任意曲目全部判定为 PURE。' },
  { id:'ACH_HARD_FINALE', name:'请听完最后一首歌', desc:'在 Hard 难度完整演奏并通过终章（不使用加速）。' },
  { id:'ACH_ALL_HARD',    name:'潮声不息',         desc:'在 Hard 难度通过全部曲目（自由演奏亦可）。' }
];
const IDS = LIST.map(a => a.id);

/** 由存档状态推导出已达成的成就 id 集合 */
function achieved({ progress = {}, seen = {}, best = {} } = {}){
  const out = new Set(), max = progress.maxStage | 0;
  ['ACH_PROLOGUE', 'ACH_CHAPTER1', 'ACH_CHAPTER2', 'ACH_CHAPTER3'].forEach((id, i) => { if (max > i) out.add(id); });
  if (seen.happy > 0) out.add('ACH_END_HAPPY');
  if (seen.bad > 0) out.add('ACH_END_BAD');
  if (seen.happy > 0 && seen.bad > 0) out.add('ACH_BOTH_ENDINGS');
  const rows = Object.values(best || {}).filter(r => r && typeof r === 'object');
  if (rows.some(r => r.fullCombo)) out.add('ACH_FULL_COMBO');
  if (rows.some(r => r.score >= 1000000)) out.add('ACH_PURE_MEMORY');
  if (best['finale:hard']) out.add('ACH_HARD_FINALE');
  if (STAGE_IDS.every(id => best[`${id}:hard`])) out.add('ACH_ALL_HARD');
  return out;
}
/** 与已记录的解锁列表比较，返回新解锁的成就（按 LIST 顺序） */
function diff(state, unlocked){ const have = new Set(unlocked || []), now = achieved(state); return LIST.filter(a => now.has(a.id) && !have.has(a.id)); }

const api = { LIST, IDS, achieved, diff };
root.ShioAchievements = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
