/*
 * 《汐声》UISystem · V0.2
 * 画面：标题 → 剧情 → 选曲 → 演奏 → 结算 → …… → 终曲 → 结局；旁支：自由演奏 / 章节 / 排行榜 / 档案 / 设置。
 * 周目、加速与结局只经由 ShioRules（rules.js）；本文件不自行判定结局，也不根据成绩改动任何周目状态。
 */
(function(){
'use strict';
const R = window.ShioRules, S = window.ShioSave, D = window.ShioData, A = window.ShioAssets, Au = window.ShioAudio, stages = D.stages;
const $ = id => document.getElementById(id);
const stageEl = $('stage');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const DEV_AUTOPLAY = new URLSearchParams(location.search).get('autoplay') === '1';
const VERSION = '0.8.4';
const DESK = window.shioDesktop || null;   // 桌面版（Electron）提供；浏览器开发版为 null
const ANDROID = !DESK && window.Capacitor?.getPlatform?.() === 'android';   // 安卓测试版（mobile/ 的 Capacitor 套壳）：没有 Steam、排行榜，存档在本机 localStorage

// ---------- 持久化状态 ----------
let { run, fastLog, rank, settings, seen, read, best, progress, achv, achvAt, storyFlags, cgSeen, heard } = S.load();
const hear = key => { if (key && !heard.has(key)){ heard.add(key); S.saveHeard(heard); } };   // 档案「音乐」栏：第一次听到时解锁
const I18N = window.ShioI18n, t = I18N.t;
I18N.use(I18N.pick(settings.lang));   // 之后定义的常量与渲染都使用这个语言；切换语言时重新载入页面
let storageWarned = false;
function save(){ if (!S.saveRun(run, fastLog, rank) && !storageWarned){ storageWarned = true; toast('无法写入存档：浏览器禁止了本地存储，进度不会被保存', 'warn'); } checkAchievements(); }
// ---------- 成就（由存档状态推导；只读，不影响周目与结局） ----------
// 成就横幅：右下角滑入，一次一个（多个时排队）
const achvQueue = []; let achvBusy = false;
const ACHV_ICON = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="20" cy="20" r="11" fill="none" stroke="currentColor" stroke-width="1" opacity=".55"/><path d="M20 10.5l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L20 24.3l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" fill="currentColor"/></svg>';
function popAchievements(list){ achvQueue.push(...list); if (!achvBusy) nextAchievement(); }
function nextAchievement(){
  // 结局页的 CG 与片尾滚动期间先不弹：横幅会压在结局 CG 上、打断片尾；滚完（或跳过）再依次弹出
  const st = $('stage'); if (achvQueue.length && st.dataset.screen === 'ending' && !st.classList.contains('roll-done')){ achvBusy = true; setTimeout(nextAchievement, 800); return; }
  // 演奏中先不弹（计划 S14）：横幅会分散对音符的注意，等这一首结束再弹
  if (achvQueue.length && st.dataset.screen === 'play'){ achvBusy = true; setTimeout(nextAchievement, 800); return; }
  const a = achvQueue.shift(), el = $('achvPop');
  if (!a){ achvBusy = false; return; }
  achvBusy = true;
  el.innerHTML = `<i class="achv-ico" aria-hidden="true">${ACHV_ICON}</i><div><small>${esc(t('成就解锁'))}</small><b>${esc(t(a.name))}</b></div>`;
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); Au.sfx('ok');
  setTimeout(() => { el.classList.remove('show'); setTimeout(nextAchievement, 500); }, settings.reduceEffects ? 2600 : 3800);
}
const ACH = window.ShioAchievements;
function checkAchievements(silent){
  const fresh = ACH.diff({ progress, seen, best }, achv);
  if (fresh.length){ const now = Date.now(); achv = [...achv, ...fresh.map(a => a.id)]; fresh.forEach(a => { achvAt[a.id] = now; }); S.saveAchievements(achv, achvAt); }
  if (!fresh.length && !silent) return;
  // 启动时把本地记录同步到 Steam（离线时解锁的也会补上）。Steam 确认解锁、且开着 Steam 界面时，Steam 会弹出自己的提示，
  // 游戏就不再弹横幅，免得同一个成就在右下角出现两次；没有 Steam（或这个成就不在 Steam 上）时照旧弹横幅。
  const synced = DESK?.steam ? DESK.steam.unlock(achv).catch(() => []) : Promise.resolve([]);
  if (silent) return;
  Promise.all([synced, DESK?.steam ? DESK.steam.info().catch(() => null) : null]).then(([done, info]) => {
    const bySteam = new Set(info?.available && info.overlay ? done || [] : []);
    const mine = fresh.filter(a => !bySteam.has(a.id));
    if (mine.length) setTimeout(() => popAchievements(mine), 900);
  });
}
function bumpProgress(){ if (run.currentStage > progress.maxStage){ progress.maxStage = run.currentStage; S.saveProgress(progress); } }

// ---------- 会话状态 ----------
let screen = 'boot', returnTo = 'title';
let retryCount = 0;
const sel = { mode:'story', index:0, diff:settings.difficulty || 'normal', from:'title' };
let play = null;      // { mode, index, diff, accel, chart }
const engine = new window.RhythmEngine($('rhythmCanvas'));

// ---------- 工具 ----------
function fmt(ms){ const t = Math.floor(Math.max(0, ms) / 1000), s = t % 60, m = Math.floor(t / 60) % 60, h = Math.floor(t / 3600); return (h ? `${String(h).padStart(2, '0')}:` : '') + `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`; }
const pct = () => Math.floor(run.currentStage / stages.length * 100);
const daysLeft = (s) => Math.max(0, 121 - s.day);
function hanNum(n){ const d = '零一二三四五六七八九'; if (n < 10) return d[n]; if (n < 20) return '十' + (n % 10 ? d[n % 10] : ''); if (n < 100) return d[Math.floor(n / 10)] + '十' + (n % 10 ? d[n % 10] : ''); const r = n % 100; return d[Math.floor(n / 100)] + '百' + (r === 0 ? '' : r < 10 ? '零' + d[r] : (r < 20 ? '一' : '') + hanNum(r)); }
const playerName = () => (settings.playerName || '').trim() || '我';
// 分数显示（先生 11-30：不要固定七位的前导 0，也不要千位逗号）：直接显示整数（满分 1000000）；等宽数字，滚动时不跳
const score7 = (n) => String(Math.max(0, Math.round(n)));
const gradeOf = (sc) => sc >= 950000 ? 'S' : sc >= 850000 ? 'A' : sc >= 700000 ? 'B' : 'C';   // 仅展示
const stageOutfit = (i) => { const ev = [...stages[i].story].reverse().find(e => e.t === 'char' && e.outfit); return ev ? ev.outfit : 'casual'; };
const known = (i) => i <= Math.min(progress.maxStage, stages.length - 1);           // 标题与封面是否已经可以公开
const freePlayable = (i) => known(i);
const chartOf = (i, diff) => D.chartFor(i, diff);   // 官方谱面来自 assets/charts.js（谱面编辑器 → tools/build-charts.cjs）
let toastTimer = 0;
/** 提示条（计划 S14）：kind = 'info'（默认，本章色光点）/ 'ok'（完成，海色）/ 'warn'（出了问题，橙红 + 稍长停留） */
function toast(msg, kind = 'info'){ const t = $('toast'); t.textContent = msg; t.dataset.kind = kind; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), kind === 'warn' ? 4200 : 2600); }
function applySettings(){ stageEl.classList.toggle('reduce-fx', !!settings.reduceEffects); stageEl.style.setProperty('--text-scale', settings.textScale || 1);
  // 低演出模式：静态立绘
  if (window.ShioMotion && window.ShioMotion.enabled !== !settings.reduceEffects){ window.ShioMotion.enabled = !settings.reduceEffects; if (fx.spec) A.renderSprite($('sprite'), fx.spec); }
  Au.setVolumes({ master:settings.volume, music:settings.volMusic, bgm:settings.volBgm, sfx:settings.volSfx, voice:settings.volVoice }); }
function tide(el, day, label){
  const x = Math.max(0, Math.min(1, (day - 1) / 119)) * 100;
  el.innerHTML = `<div class="tide-ticks"></div><i class="tide-fill" style="width:${x}%"></i><b class="tide-now ${x < 8 ? 'l' : x > 92 ? 'r' : ''}" style="left:${x}%">${label ? `<span>${esc(label)}</span>` : ''}</b>`;
}
// Steam Rich Presence：好友列表中显示「在标题画面 / 在读剧情 / 正在演奏《…》」。文案在 steam/rich_presence/*.vdf
const PRESENCE = { title:'Menu', chapter:'Menu', rank:'Menu', archive:'Menu', settings:'Menu', story:'Story', select:'Select', play:'Playing', result:'Playing', ending:'Ending' };
function presence(name){
  const st = DESK?.steam; if (!st) return;
  const s = name === 'play' || name === 'result' ? stages[play?.index ?? sel.index] : name === 'story' ? stages[story.index ?? run.currentStage] : null;
  st.presence('song', s ? s.title : ''); st.presence('steam_display', `#Status_${PRESENCE[name] || 'Menu'}`);
}
function show(name){
  if (screen === 'result' && name !== 'result') Au.voice(null);   // 离开结算时停下汐的那句话
  if (screen === 'archive' && name !== 'archive'){ Au.room(null); roomNow = null; }   // 离开档案时停下音乐栏正在放的插曲
  screen = name; stageEl.dataset.screen = name; presence(name);
  stageEl.scrollTop = 0; stageEl.scrollLeft = 0;   // 2026-12-10：小屏幕上结算页的焦点曾把舞台滚下去 123px，进剧情后画面整体上移、顶栏出屏、底部露出一条底色（.stage 也改成 overflow:clip）
  if (name !== 'story'){ fx.npc(null); stageEl.classList.remove('recording', 'daycap'); }   // 人影与录音只属于剧情画面（插曲结束回到剧情时由剧情引擎恢复）
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.dataset.screen === name));
  if (name !== 'ending') stageEl.classList.remove('ending-happy', 'ending-bad');
  if (name !== 'ending' && endRoll) finishEndRoll(false);   // 离开结局页时结束滚动：从排行榜回来时按钮仍在
}

// =====================================================================
// 舞台：背景（双层交叉淡入）/ 镜头 / 立绘 / CG / 暗转
// =====================================================================
const MALE_PROTAGONIST_CG = new Set(['ending_happy']);   // 已交付的这张画的是男性主人公牵着汐的手
const fx = {
  sceneId:null, layer:0, spec:null,
  scene(id, instant){
    if (id === this.sceneId) return;
    this.sceneId = id; stageEl.dataset.tone = (A.SCENES[id] || A.SCENES.title).tone;
    const next = $(this.layer ? 'bgA' : 'bgB'), prev = $(this.layer ? 'bgB' : 'bgA'); this.layer ^= 1;
    next.innerHTML = A.sceneMarkup(id);
    if (instant){ next.style.transition = prev.style.transition = 'none'; void next.offsetWidth; }
    next.classList.add('on'); prev.classList.remove('on');
    if (instant) requestAnimationFrame(() => { next.style.transition = prev.style.transition = ''; });
    setTimeout(() => { if (!prev.classList.contains('on')) prev.innerHTML = ''; }, 1400);
  },
  cam({ zoom = 1, x = 0, y = 0, ms = 1200 } = {}){
    const c = $('cam'); if (settings.reduceEffects){ zoom = 1; x = 0; y = 0; ms = 0; }
    c.style.transition = ms ? `transform ${ms}ms cubic-bezier(.3,.1,.3,1)` : 'none'; if (!ms) void c.offsetWidth;
    c.style.transform = `scale(${zoom}) translate(${x}%, ${y}%)`; if (!ms) void c.offsetWidth;
  },
  fade(to, ms = 600){ const b = $('blackout'); b.style.transition = ms ? `opacity ${ms}ms ease` : 'none'; if (!ms) void b.offsetWidth; b.style.opacity = to === 'black' ? 1 : 0; },
  shake(){ if (settings.reduceEffects) return; const s = $('sprite'); s.classList.remove('shake'); void s.offsetWidth; s.classList.add('shake'); },
  sprite(spec, at){
    const el = $('sprite');
    if (!spec){ el.classList.remove('on'); this.spec = null; window.ShioCharacter.stop(el); window.ShioMotion?.detach(el); this.staging(); return; }
    const cur = this.spec || {}, next = { outfit:spec.outfit || cur.outfit || 'casual', pose:spec.pose || cur.pose || 'stand', expr:spec.expr || 'neutral' };
    if (el.classList.contains('on') && cur.outfit === next.outfit && cur.pose === next.pose && cur.expr === next.expr && el.classList.contains('near') === (at === 'near')) return;   // 没有变化：不重画
    this.spec = next; A.renderSprite(el, next);
    el.classList.toggle('near', at === 'near'); el.classList.add('on'); this.staging();
    el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap');
  },
  talk(on){ window.ShioCharacter.setTalking($('sprite'), on); window.ShioMotion?.setTalking($('sprite'), on); },
  /** 配角的人影：id:null 全部收起；最多三人，依次站在左侧、右侧、左后 */
  npc(id, on = true, look){
    const box = $('npcs');
    if (id == null){ box.querySelectorAll('.npc').forEach(n => { n.classList.remove('on'); setTimeout(() => n.remove(), 450); n.dataset.leaving = '1'; }); this.who = null; stageEl.classList.remove('spk-npc', 'spk-shio'); this.staging(); return; }
    let el = box.querySelector(`.npc[data-id="${id}"]:not([data-leaving])`);
    if (!on){ if (el){ el.classList.remove('on'); el.dataset.leaving = '1'; setTimeout(() => el.remove(), 450); } this.staging(); return; }
    if (el) return;
    el = document.createElement('div'); el.className = 'npc'; el.dataset.id = id;
    el.dataset.slot = String(box.querySelectorAll('.npc:not([data-leaving])').length);
    el._look = { ...(look || {}) }; el.innerHTML = A.npcMarkup(id, el._look); el.classList.toggle('img', !!A.npcImage(id)); box.append(el); requestAnimationFrame(() => el.classList.add('on')); this.staging();
  },
  /** 站位（三分法）：汐和一位配角同屏时，配角站左三分线、汐让到右三分线；两位配角时汐在中间、配角在两侧；配角离开后汐回到中间 */
  staging(){
    const n = $('npcs').querySelectorAll('.npc:not([data-leaving])').length;
    stageEl.classList.toggle('pair', n === 1 && $('sprite').classList.contains('on'));
  },
  /** 在场配角换服装 / 姿势 / 表情（只换立绘；人影没有表情） */
  npcLook(id, look){
    const el = $('npcs').querySelector(`.npc[data-id="${id}"]:not([data-leaving])`), img = el && el.querySelector('img'); if (!img) return;
    for (const k of ['outfit', 'pose', 'expr']) if (look && look[k]) el._look[k] = look[k];   // 没写的项保持上一次（和汐一样：不写表情就不换）
    const src = A.imgSrc(A.npcImage(id, el._look) || ''); if (!src || img.getAttribute('src') === src) return;
    if (settings.reduceEffects){ img.setAttribute('src', src); return; }
    // 和汐换表情一样交叉淡入（0.25 秒）：新图载入后叠在上面淡入，再移除旧图；连续换表情时只保留最后一张
    el.querySelectorAll('img.npc-in').forEach(x => x.remove());
    const nu = img.cloneNode(); nu.className = 'npc-in'; nu.setAttribute('src', src); img.after(nu);
    const done = () => { nu.classList.add('show'); setTimeout(() => { if (nu.isConnected){ img.remove(); nu.className = ''; } }, 260); };
    if (nu.complete) requestAnimationFrame(done); else nu.addEventListener('load', done, { once:true });
  },
  npcSpeaking(id){ $('npcs').querySelectorAll('.npc').forEach(n => n.classList.toggle('speaking', n.dataset.id === id)); },
  /** 多人同屏时谁在说话（'shio' 或配角 id）：说话的人正常亮度、其他人略暗；轮到新的人说话时，说话的人轻轻上跳一下。
   *  只剩一个人时没有变化；低演出模式只变暗不跳。左右震动留给惊讶等情绪（脚本的 shake） */
  speaker(who){
    const prev = this.who; this.who = who;
    stageEl.classList.toggle('spk-npc', !!who && who !== 'shio'); stageEl.classList.toggle('spk-shio', who === 'shio');
    const crowd = ($('sprite').classList.contains('on') ? 1 : 0) + $('npcs').querySelectorAll('.npc.on:not([data-leaving])').length;
    if (!who || who === prev || crowd < 2 || settings.reduceEffects) return;
    const el = who === 'shio' ? $('sprite') : $('npcs').querySelector(`.npc[data-id="${who}"]:not([data-leaving])`);
    if (el){ el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); }
  },
  /** 录音段落：汐的立绘收起，对白带「录音」标记 */
  rec(on){ stageEl.classList.toggle('recording', !!on); if (on) this.sprite(null); },
  cg(id){
    // 闺蜜线（女性主人公）：有 cg_{id}_f 就用它；画面里是男性主人公的 CG 没有专属版本时不显示（只显示背景）
    if (id && storyFlags.route === 'f'){ if (A.cgPath(`${id}_f`)) id = `${id}_f`; else if (MALE_PROTAGONIST_CG.has(id)) id = null; }
    if (id && !cgSeen.has(id)){ cgSeen.add(id); S.saveCgSeen(cgSeen); } const el = $('cg'), src = id ? A.cgPath(id) : null; if (src){ el.style.setProperty('--cg', `url('${new URL(src, document.baseURI).href}')`);   /* 变量里的 url() 按样式表的位置解析，所以写成绝对地址 */ el.classList.add('on'); } else el.classList.remove('on'); },
  amb(id){ Au.ambience(id); },
  voice(id){ Au.voice(id); },
  bgm(id){ Au.bgm(id); if (id) hear(`bgm:${id}`); }
};
stageEl.addEventListener('pointermove', (() => { let raf = 0, x = 0, y = 0; return e => { const r = stageEl.getBoundingClientRect(); x = (e.clientX - r.left) / r.width - .5; y = (e.clientY - r.top) / r.height - .5; if (!raf) raf = requestAnimationFrame(() => { raf = 0; stageEl.style.setProperty('--px', x.toFixed(3)); stageEl.style.setProperty('--py', y.toFixed(3)); }); }; })());

// ---------- 界面音效 ----------
let lastHover = null;
stageEl.addEventListener('click', e => { const b = e.target.closest('button'); if (b && screen !== 'play' && !b.disabled) Au.sfx(b.matches('[data-back], #selBack') ? 'back' : 'ok'); if (b && e.detail === 0) ripple(b); });   // detail 0：键盘 / 手柄触发，水波从中心散开
// 输入方式：键盘 / 手柄操作时显示按钮的焦点光条，鼠标操作时不显示
// 手柄操作由 input.js 转成合成的键盘事件（isTrusted 为 false），所以只用真实按键切到键盘模式
window.addEventListener('keydown', e => { if (e.isTrusted) setInput('key'); }, true);
const toMouse = e => { if (e.type === 'pointermove' && !e.movementX && !e.movementY) return; setInput('mouse'); };   // 画面变化时浏览器会补发不动的 pointermove，忽略
window.addEventListener('pointerdown', toMouse, true); window.addEventListener('pointermove', toMouse, true);
if (window.ShioInput) window.ShioInput.onActivity = () => setInput('pad');
/** 按键提示跟随输入设备：键盘显示 ↑ ↓ Enter Esc，手柄显示十字键与 A / B（演奏画面的提示由引擎读取同一个开关） */
const GLYPHS = { key:{ up:'↑', down:'↓', left:'←', right:'→', ok:'Enter', back:'Esc', tabPrev:'PgUp', tabNext:'PgDn' }, pad:{ up:'▲', down:'▼', left:'◀', right:'▶', ok:'A', back:'B', tabPrev:'LB', tabNext:'RB' } };
function setInput(m){
  if (stageEl.dataset.input === m) return;
  const wasPad = stageEl.dataset.input === 'pad'; stageEl.dataset.input = m;
  if (m === 'pad' || wasPad) renderHints();   // 鼠标沿用键盘提示
}
function renderHints(){
  const pad = stageEl.dataset.input === 'pad', G = GLYPHS[pad ? 'pad' : 'key'];
  if (window.RhythmEngine) window.RhythmEngine.padHints = pad;
  document.querySelectorAll('kbd[data-k]').forEach(k => { k.textContent = G[k.dataset.k]; k.classList.toggle('pad-btn', pad && (k.dataset.k === 'ok' || k.dataset.k === 'back')); });
}
/** 按钮水波：从按下的位置散开到按钮外面（低演出模式不显示） */
function ripple(b, x, y){
  if (settings.reduceEffects || !b.matches('.btn:not(.text):not(:disabled)')) return;
  const r = b.getBoundingClientRect(), i = document.createElement('i');
  i.className = 'ripple'; i.setAttribute('aria-hidden', 'true');
  i.style.setProperty('--rx', `${(x ?? r.left + r.width / 2) - r.left}px`); i.style.setProperty('--ry', `${(y ?? r.top + r.height / 2) - r.top}px`);
  i.style.setProperty('--rd', `${Math.round(Math.max(r.width, r.height) * 1.3)}px`);
  b.append(i); i.addEventListener('animationend', () => i.remove(), { once:true });
}
stageEl.addEventListener('pointerdown', e => { const b = e.target.closest('.btn'); if (b && e.button === 0) ripple(b, e.clientX, e.clientY); });
stageEl.addEventListener('mouseover', e => { const b = e.target.closest('button'); if (b && b !== lastHover && screen !== 'play' && !b.disabled) Au.sfx('move'); lastHover = b; });
const unlockAudio = () => Au.unlock();
window.addEventListener('pointerdown', unlockAudio, { once:true }); window.addEventListener('keydown', unlockAudio, { once:true });

// ---------- 弹层 ----------
let modalCloseable = true, modalReturnFocus = null;
function modal({ title = '', body = '', actions = [], wide = false, closeable = true, cls = '' }){
  $('modalTitle').textContent = title;
  const b = $('modalBody'); b.replaceChildren(); if (typeof body === 'string') b.innerHTML = body; else if (body) b.append(body);
  const zone = $('modalActions'); zone.replaceChildren();
  actions.forEach(a => { const btn = document.createElement('button'); btn.className = `btn ${a.kind || 'text'}`; btn.textContent = a.text; btn.onclick = () => a.action?.(); zone.append(btn);
    if (a.action === closeModal && closeable) btn.prepend(keyMark('back')); });   // 只是关闭的按钮 = Esc
  document.querySelector('.modal').className = `modal${wide ? ' wide' : ''}${cls ? ` ${cls}` : ''}`;
  clearTimeout(modalCloseTimer); $('modalLayer').classList.remove('closing');
  b.querySelectorAll('input[type=range]').forEach(rangeFill);
  modalCloseable = closeable; if ($('modalLayer').hidden) modalReturnFocus = document.activeElement; $('modalLayer').hidden = false;
  setTimeout(() => (zone.querySelector('.primary') || zone.querySelector('button:not(.danger)') || zone.querySelector('button'))?.focus(), 30);   // 有危险按钮时默认焦点在安全的那个
}
/** 弹层按键提示（P27 D1）：确认键跟着焦点走，只有关闭作用的按钮标返回键；文字随键盘 / 手柄切换（renderHints） */
function keyMark(k, m = document.createElement('kbd')){ const pad = stageEl.dataset.input === 'pad'; m.className = 'mk'; m.dataset.k = k; m.setAttribute('aria-hidden', 'true'); m.textContent = GLYPHS[pad ? 'pad' : 'key'][k]; m.classList.toggle('pad-btn', pad && (k === 'ok' || k === 'back')); return m; }
const okMark = keyMark('ok');
$('modalActions').addEventListener('focusin', e => { const b = e.target.closest('.btn'); if (b) b.prepend(keyMark('ok', okMark)); });
let modalCloseTimer = 0;
/** 关闭弹层：缩小淡出 0.15 秒（比打开的 0.2 秒快），低演出模式直接关闭 */
function closeModal(){
  const L = $('modalLayer'); if (L.hidden) return;
  clearTimeout(modalCloseTimer);
  const done = () => { L.hidden = true; L.classList.remove('closing'); };
  if (settings.reduceEffects) done(); else { L.classList.add('closing'); modalCloseTimer = setTimeout(done, 150); }
  try { modalReturnFocus?.focus(); } catch {} modalReturnFocus = null;
}
const modalOpen = () => !$('modalLayer').hidden;
$('modalLayer').addEventListener('keydown', e => {   // 焦点圈在弹层内
  if (e.key !== 'Tab') return; const f = [...$('modalLayer').querySelectorAll('button, textarea, input, select, a[href], [tabindex]:not([tabindex="-1"])')].filter(x => !x.disabled && x.offsetParent !== null); if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
});

// =====================================================================
// 标题
// =====================================================================
function renderTitle(){
  story.stop(); engine.stop(); Au.preview(null); play = null;
  const fresh = run.currentStage === 0 && !run.fastUsed && !run.pendingAttemptMs, after = (run.completed || fresh) ? seen.last : null;
  fx.cam({ ms:0 }); fx.fade('clear', 0); fx.cg(null);
  const cs = Math.min(run.currentStage, stages.length - 1);
  if (after === 'BAD'){ fx.scene('empty-room'); fx.sprite(null); fx.amb(null); fx.bgm('silence'); }
  else if (after === 'HAPPY'){ fx.scene('seaside-spring'); fx.sprite({ outfit:'spring', pose:'stand', expr:'smile' }); fx.amb('sea'); fx.bgm('spring'); }
  else {
    fx.bgm(['morning', 'daily', 'rain', 'dusk', 'night'][cs]);   // 标题 BGM 随进度变化（临时合成音乐）
    fx.scene(['title-morning', 'title', 'title-rain', 'title-dusk', 'title-night'][cs]); fx.amb(cs === 2 ? 'rain' : 'sea');
    fx.sprite([{ outfit:'casual', pose:'headphones', expr:'listening' }, { outfit:'casual', pose:'hold', expr:'smile' }, { outfit:'casual', pose:'stand', expr:'sadsmile' }, { outfit:'summer', pose:'lean', expr:'smile' }, { outfit:'stage', pose:'stand', expr:'determined' }][cs]);
  }
  const items = [
    ['New Game', '新的周目', fresh && !run.completed ? () => startStory(0) : confirmNewRun],
    ['Continue', '继续', continueRun, fresh && !run.completed],
    ['Free Play', '自由演奏', () => openSelect('free', Math.min(run.currentStage, progress.maxStage, stages.length - 1), 'title'), progress.maxStage < 1],
    ['Chapter', '章节', () => openPage('chapter')], ['Ranking', '排行榜', () => openPage('rank')], ['Archive', '档案', () => openPage('archive')], ['Settings', '设置', () => openPage('settings')]
  ];
  if (DESK) items.push(['Exit', '退出游戏', () => { save(); DESK.quit(); }]);
  const menu = $('titleMenu'); menu.replaceChildren();
  items.forEach(([en, zh, fn, disabled]) => { const b = document.createElement('button'); b.innerHTML = `<b>${en}</b><small>${zh}</small>`; b.disabled = !!disabled; b.onclick = fn; menu.append(b); });
  const st = $('titleStatus');
  if (after === 'HAPPY'){ st.textContent = '距离下一次相遇：明天。'; tide($('titleTide'), 120); }
  else if (after === 'BAD'){ st.textContent = '她的耳机还在。'; tide($('titleTide'), 120); }
  else { const s = stages[cs]; st.innerHTML = t('留给汐的时间，还有<b>{n}</b>天', { n:daysLeft(s) }); tide($('titleTide'), s.day, `第 ${s.day} 天`); }
  accent(null);   // 标题与整页用默认的海色
  $('buildTag').textContent = `Ver ${VERSION}${DESK ? (DESK.isDev ? ' · 开发版' : '') : ANDROID ? ' · Android 测试版' : ' · 浏览器开发版'}${DEV_AUTOPLAY ? '（自动演奏）' : ''}`;
  show('title');
  setTimeout(() => (menu.querySelector(fresh && !run.completed ? 'button' : 'button:nth-child(2):not(:disabled)') || menu.querySelector('button')).focus(), 60);
}
function continueRun(){
  if (run.completed){ showEnding({ page:true }); return; }
  const i = run.currentStage;
  if (R.isStageAccelerated(run, i)){ if (i === R.FINALE_INDEX) openSelect('story', i, 'title'); else skipAccelerated(i); return; }   // 崩溃恢复
  startStory(i);
}
function confirmNewRun(){
  modal({ title:'开始新的周目？', body:'<p>当前周目的进度会被覆盖，加速记录会清零。</p><p>已经抵达过的结局、排行榜和个人最佳都会保留。</p>',
    actions:[{ text:'取消', action:closeModal }, { text:'开始新的周目', kind:'primary', action:() => { closeModal(); engine.stop(); run = R.resetForNewRun(); storyFlags = {}; S.saveStoryFlags(run.runId, storyFlags); retryCount = 0; story.log = []; save(); startStory(0); } }] });
}

// =====================================================================
// 剧情
// =====================================================================
const story = new window.StoryEngine({
  els:{ root:stageEl, dialog:$('dialog'), name:$('dlgName'), text:$('dlgText'), card:$('chapterCard'), btnAuto:$('btnAuto'), btnSkip:$('btnSkipRead') },
  fx, settings:() => settings, playerName, read, saveRead:() => S.saveRead(read), toast, onPlay:(i) => openSelect('story', i, 'story'),
  flags:() => storyFlags, saveFlags:() => S.saveStoryFlags(run.runId, storyFlags),
  choice:showChoices, onReplayEnd:() => { Au.voice(null); openPage('archive'); toast('回放结束'); },
  onDay:setStoryDay, onInterlude:playInterlude, onBg:(id) => { if (story.stage && story.stage.ending && A.SCENES[id]) $('storyPlace').textContent = A.SCENES[id].label.replace(/ · /g, '　'); }, onEnd:(st) => { if (st.ending) showEnding({ page:true }); }
});
/** 顶栏的日子与地点：正式剧本里一章会跨越多天（结局里不显示「还剩」）。
 *  换日发生在场景之间的黑场里时，画面中央打出一行「第 N 天 / 地点」，剧情停 DAY_HOLD 毫秒（P8）。
 *  章节开头由章节卡显示日期；结局、已读快进时不打字幕。返回剧情需要停留的毫秒数 */
const DAY_HOLD = 1900;
let storyDayNow = 0, dayCaptionTimer = 0;
function setStoryDay(n, place, fast){
  const ending = !!(story.stage && story.stage.ending), changed = n !== storyDayNow; storyDayNow = n;
  $('storyDay').textContent = `第 ${n} 天`; tide($('storyTide'), n); $('storyLeft').textContent = ending ? '' : `还剩 ${Math.max(0, 121 - n)} 天`;
  if (place) $('storyPlace').textContent = place.replace(/ · /g, '　');
  if (!changed || ending || fast || $('blackout').style.opacity !== '1') return 0;
  $('dcDay').textContent = I18N.lang.startsWith('zh') ? `第${hanNum(n)}天` : `第 ${n} 天`;
  $('dcPlace').textContent = place ? place.replace(/ · /g, '　') : '';
  const c = $('dayCaption'); clearTimeout(dayCaptionTimer); c.classList.add('on'); stageEl.classList.add('daycap');   // 字幕期间收起对白框与顶栏
  dayCaptionTimer = setTimeout(() => { c.classList.remove('on'); stageEl.classList.remove('daycap'); }, DAY_HOLD - 480);
  return DAY_HOLD;
}
/** 周目开始时选择主人公的性别：男性 = 恋人线，女性 = 闺蜜线。存在剧情变量里（只影响对白，不影响结局），周目内不变 */
function chooseRoute(then){
  const pick = (r) => { storyFlags.route = r; S.saveStoryFlags(run.runId, storyFlags); closeModal(); setTimeout(then, 160); };
  modal({ title:'这一周目的你', cls:'route-modal', closeable:false,
    body:'<p>主人公的性别会决定你和汐的关系：选择男性时，你们会成为恋人；选择女性时，你们会成为挚友。</p><p class="fineprint">这一周目内不会改变，开始新的周目时可以重新选择。两种选择都不影响结局。</p>',
    actions:[{ text:'男性 · 恋人', kind:'primary', action:() => pick('m') }, { text:'女性 · 挚友', kind:'primary', action:() => pick('f') }] });
}
/** 剧情选项：按钮列表，键盘 ↑ ↓ / 手柄十字键移动，Enter / A 确认 */
function showChoices(options, done){
  const box = $('choices'); box.replaceChildren(); box.hidden = false; $('dialog').classList.add('idle');
  options.forEach((text, k) => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.textContent = text;
    b.onclick = (e) => {
      e.stopPropagation(); if (box.classList.contains('picked')) return;
      box.classList.add('picked'); b.classList.add('chosen'); Au.sfx('ok');
      setTimeout(() => { box.hidden = true; box.classList.remove('picked'); box.replaceChildren(); done(k); }, settings.reduceEffects ? 0 : 280);
    };
    box.append(b);
  });
  setTimeout(() => box.querySelector('button')?.focus(), 30);
}
$('choices').addEventListener('keydown', e => {
  if (/^[1-9]$/.test(e.key)){ const b = $('choices').querySelectorAll('button')[+e.key - 1]; if (b){ e.preventDefault(); e.stopPropagation(); b.focus(); b.click(); } return; }   // 数字键直接选
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  e.preventDefault(); e.stopPropagation();
  const items = [...$('choices').querySelectorAll('button')], at = items.indexOf(document.activeElement);
  items[(at + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus(); Au.sfx('move');
});
/** 章节卡：本章第一个场景虚化压暗做底图，竖排标题放在深色玻璃竖条里，标题逐字浮现（REDESIGN C1 / C2） */
//  专门画的背景 assets/chapter/card_{id}.webp 与标题美术字 title_{id}.png 到位后自动使用（要求见 docs/art-briefs/CHAPTER_CARDS.md）；
//  美术字只有简体（繁体另有 title_{id}.zh-TW.png 时才用），其他语言用字体
// 演奏远景：每章一张，插曲用所属章节那张（docs/art-briefs/PLAY_BACKGROUNDS.md）；没有图时返回 null，引擎照旧画程序背景
const playBgPath = st => { const id = st.interlude ? st.stage : st.id, p = `assets/stage/play_${id}.webp`; return A.has(p) ? p : null; };
const playBgLoop = st => { const id = st.interlude ? st.stage : st.id, p = `assets/stage/loop_${id}.webp`, m = window.ShioStageLoops && window.ShioStageLoops[id]; return m && A.has(p) ? { ...m, src:p } : null; };
function chapterCard(id, chapter, title, day, scene){
  const card = $('chapterCard'), lang = I18N.lang, bg = A.has(`assets/chapter/card_${id}.webp`) ? `assets/chapter/card_${id}.webp` : null;
  const art = lang === 'zh-CN' ? `assets/chapter/title_${id}.png` : lang === 'zh-TW' ? `assets/chapter/title_${id}.zh-TW.png` : '';
  $('ccChapter').textContent = chapter; $('ccDay').textContent = day;
  // 先翻译整句再拆开（拆成单字后翻译表就查不到了）；中日文逐字浮现，英文逐词
  const tt = $('ccTitle'), shown = t(title); tt.textContent = ''; tt.setAttribute('data-no-i18n', ''); tt.setAttribute('aria-label', shown);
  const typeset = () => { tt.textContent = ''; card.classList.remove('lettered'); (/^(zh|ja)/.test(lang) ? [...shown] : shown.split(/(?<= )/)).forEach((ch, k) => { const sp = document.createElement('span'); sp.textContent = ch; sp.style.setProperty('--i', k); sp.setAttribute('aria-hidden', 'true'); tt.append(sp); }); };
  // 素材缺失时的退路：清单里登记了、但文件读不出来（损坏或打包时漏掉）时，标题退回字体、背景退回本章场景，章节卡不会变成空白
  if (art && A.has(art)){ const im = new Image(); im.alt = ''; im.className = 'cc-art'; im.onerror = typeset; im.src = art; tt.append(im); card.classList.add('lettered'); }
  else typeset();
  card.classList.toggle('painted', !!bg);
  const fallbackBg = () => { card.classList.remove('painted'); $('ccBg').innerHTML = scene ? A.sceneMarkup(scene) : ''; };
  if (bg){ $('ccBg').innerHTML = `<div class="scene-img" style="background-image:url('${bg}')"></div>`; const probe = new Image(); probe.onerror = fallbackBg; probe.src = bg; }
  else fallbackBg();
}
function startStory(i){
  if (!storyFlags.route){ chooseRoute(() => startStory(i)); return; }
  closeModal(); Au.preview(null); Au.bgm(null);   // 剧情的 BGM 由脚本的 {t:'bgm'} 事件决定
  const s = stages[i];
  $('storyChapter').textContent = s.chapter; $('storyDay').textContent = `第 ${s.day} 天`;
  tide($('storyTide'), s.day); $('storyLeft').textContent = `还剩 ${daysLeft(s)} 天`; $('storyPlace').textContent = s.place.replace(/ · /g, '　');
  chapterCard(s.id, s.chapter, s.title, I18N.lang.startsWith('zh') ? `第${hanNum(s.day)}天` : `第 ${s.day} 天`, s.scene);
  $('choices').hidden = true; fx.scene(s.scene); accent(s); show('story'); story.start(s, i);
}
function startEndingStory(k){
  const e = D.endings[k], key = k === 'HAPPY' ? 'ending-happy' : 'ending-bad', info = D.scenes[key] || {}, last = stages[stages.length - 1];
  const st = { id:key, ending:k, chapter:k === 'HAPPY' ? 'Happy End' : 'Bad End', title:e.title, day:120, place:info.place || '', scene:e.scene, story:D.endingStory[k] };
  closeModal(); Au.preview(null); Au.bgm(null); story.stage = st;
  $('storyChapter').textContent = st.chapter; setStoryDay(120, st.place);
  chapterCard(key, t('尾声'), st.title, st.chapter, st.scene);
  $('choices').hidden = true; fx.scene(st.scene); accent(last); show('story'); story.start(st, stages.length);
}
/** 档案 → 剧情回放：不影响周目、已读记录与剧情变量 */
function replayStory(i){
  const s = stages[i];
  $('storyChapter').textContent = `${s.chapter}　回放`; $('storyDay').textContent = `第 ${s.day} 天`;
  tide($('storyTide'), s.day); $('storyLeft').textContent = `还剩 ${daysLeft(s)} 天`; $('storyPlace').textContent = s.place.replace(/ · /g, '　');
  chapterCard(s.id, s.chapter, s.title, I18N.lang.startsWith('zh') ? `第${hanNum(s.day)}天` : `第 ${s.day} 天`, s.scene);
  Au.bgm(null); $('choices').hidden = true; fx.scene(s.scene); accent(s); show('story'); story.start(s, i, { replay:true });
}
function showLog(){
  const box = document.createElement('div'); box.className = 'log';
  if (!story.log.length) box.innerHTML = '<p>还没有文本记录。</p>';
  story.log.forEach(l => { const d = document.createElement('div'); if (l.who){ const b = document.createElement('b'); b.textContent = l.who; const t = document.createElement('span'); t.textContent = l.text; d.append(b, t); } else { const n = document.createElement('span'); n.className = 'n'; n.textContent = l.text; d.append(n); }
    // 有语音文件的台词可以重播（没有语音文件时不显示按钮）
    if (l.voice && Au.hasVoice(l.voice)){ const v = document.createElement('button'); v.type = 'button'; v.className = 'log-voice'; v.setAttribute('aria-label', t('重播语音')); v.title = t('重播语音');
      v.onclick = () => { box.querySelectorAll('.log-voice.playing').forEach(x => x.classList.remove('playing')); if (Au.voice(l.voice)) v.classList.add('playing'); }; d.append(v); }
    box.append(d); });
  modal({ title:'文本记录', body:box, wide:true, cls:'log-modal', actions:[{ text:'关闭', kind:'primary', action:closeModal }] });
  setTimeout(() => { box.scrollTop = box.scrollHeight; }, 30);
}
function storyMenu(){
  story.setAuto(false); story.setSkip(false);
  modal({ title:'菜单', body:`<p>进度在每一关结算后自动保存（上次保存：${esc(new Date(run.lastSavedAt).toLocaleString(I18N.lang, { dateStyle:'medium', timeStyle:'short' }))}）。回到标题后，可以从这一章的开头继续。</p><p class="fineprint">本作只有一个自动存档：加速的选择一旦确认就不能撤销，所以没有可以回到更早时间点的手动读档。</p>`, actions:[
    { text:'回到标题', action:() => { closeModal(); renderTitle(); } },
    { text:'设置', action:() => { closeModal(); openPage('settings', 'story'); } },
    { text:'继续', kind:'primary', action:closeModal } ] });
}

// =====================================================================
// 选曲（剧情模式 / 自由演奏）
// =====================================================================
function openSelect(mode, index, from){
  closeModal(); story.stop(); engine.stop();
  Object.assign(sel, { mode, index, from:from || sel.from });
  fx.sprite(null); fx.cg(null); fx.cam({ ms:0 }); fx.fade('clear', 0); fx.amb(null); fx.bgm(null);
  $('selMode').innerHTML = mode === 'story' ? `<b>${esc(stages[index].chapter)}</b><span>第 ${stages[index].day} 天</span>` : '<b>自由演奏</b><span>不影响周目与结局</span>';
  const deck = $('deck'); deck.replaceChildren();
  stages.forEach((s, i) => {
    const c = document.createElement('button'); c.className = 'card'; c.setAttribute('role', 'option'); c.dataset.i = i;
    // 卡面奖励分两级（P25，先生 12-01）：任一难度 FULL COMBO → 珠光卡（淡珠光边与箔）；Normal 或 Hard 拿到 ALL PURE → 全息卡（彩色箔片 + 细闪 + 流动边框）。
    // Easy 的 ALL PURE 只给珠光，不给全息：最高一级留给真正的挑战。
    if (known(i)){
      const recs = D.DIFFICULTIES.map(d => [d.id, best[`${s.id}:${d.id}`]]).filter(([, r]) => r);
      if (recs.some(([id, r]) => id !== 'easy' && r.score >= 1000000)) c.classList.add('holo');
      else if (recs.some(([, r]) => r.fullCombo || r.score >= 1000000)) c.classList.add('pearl');
    }
    const state = cardState(i);
    c.innerHTML = `<span class="jk" data-no-i18n lang="zh-CN">${A.jacketMarkup(s, i, !known(i))}</span>${state ? `<span class="card-state ${state[0]}">${state[1]}</span>` : ''}`;
    c.setAttribute('aria-label', known(i) ? s.title : '尚未抵达的曲目');
    c.onclick = () => { if (i === sel.index) startFromSelect(); else pick(i); };
    deck.append(c);
  });
  show('select'); pick(index, true);
  setTimeout(() => $('selPlay').focus(), 60);
}
function cardState(i){
  if (!known(i)) return ['locked', '未抵达'];
  if (sel.mode === 'free') return null;
  if (i < run.currentStage) return run.results[i]?.mode === 'ACCELERATED' ? ['accel', '加速通过'] : ['done', '已演奏'];
  if (i === run.currentStage && !run.completed) return ['now', '现在'];
  return ['locked', '未抵达'];
}
function canPlay(i){ return sel.mode === 'story' ? (i === run.currentStage && !run.completed) : freePlayable(i); }
function pick(i, silent){
  i = Math.max(0, Math.min(stages.length - 1, i));
  const changed = i !== sel.index || silent, dir = Math.sign(i - sel.index); sel.index = i;
  document.querySelectorAll('#deck .card').forEach(c => { const o = Number(c.dataset.i) - i; const ab = Math.abs(o), sg = Math.sign(o); c.style.setProperty('--a', ab); c.style.setProperty('--x', `${sg * (ab ? 9 + ab * 5.2 : 0)}em`); c.style.setProperty('--z', `${ab ? -(8 + ab * 4) : 0}em`); c.style.setProperty('--r', `${sg * -26}deg`); c.classList.toggle('on', o === 0); c.setAttribute('aria-selected', o === 0); c.tabIndex = o === 0 ? 0 : -1; });
  $('deckPrev').disabled = i === 0; $('deckNext').disabled = i === stages.length - 1;
  const s = stages[i], k = known(i);
  if (k) fx.scene(s.scene);
  accent(k ? s : null);
  if (changed){ if (!silent) Au.sfx('page'); Au.preview(k ? s : null); }
  renderSelInfo();
  if (changed && !silent && dir){ const info = document.querySelector('.sel-info'); info.classList.remove('swap-l', 'swap-r'); void info.offsetWidth; info.classList.add(dir > 0 ? 'swap-r' : 'swap-l'); }
}
/** 本章色调（stage.color）：剧情、选曲、演奏、结算的按钮、线条、面板都取这个颜色（styles.css 的 --tint / --wash） */
function accent(s){ if (s) stageEl.style.setProperty('--acc', s.color); else stageEl.style.removeProperty('--acc'); }
function renderSelInfo(){
  const i = sel.index, s = stages[i], k = known(i), playable = canPlay(i), confirmed = sel.mode === 'story' && R.isStageAccelerated(run, i) && i === run.currentStage, final = i === R.FINALE_INDEX;
  $('selNo').textContent = `${String(i + 1).padStart(2, '0')} / ${String(stages.length).padStart(2, '0')}`;
  $('selTitle').textContent = k ? s.title : '？？？';
  $('selArtist').textContent = k ? `${s.artist}　${s.chapter}` : '继续故事后解锁';
  $('selBlurb').textContent = k ? s.blurb : '';
  const chart = k ? chartOf(i, sel.diff) : [];
  const tm = window.ShioTiming.TimingMap.of(s), bpms = tm.segments.map(g => g.bpm), bpmText = tm.hasChanges ? `${Math.min(...bpms)}–${Math.max(...bpms)}` : s.bpm;
  $('selMeta').innerHTML = k ? `<div><dt>BPM</dt><dd>${bpmText}</dd></div><div><dt>长度</dt><dd>${fmt((tm.timeOf(s.beats) + 1) * 1000)}</dd></div><div><dt>音符</dt><dd>${chart.length}</dd></div><div><dt>等级</dt><dd>${D.level(i, sel.diff)}</dd></div>` : '';
  const diffs = $('selDiffs'); diffs.replaceChildren();
  if (k) D.DIFFICULTIES.forEach(d => { const b = document.createElement('button'); b.className = `diff ${d.id}${d.id === sel.diff ? ' on' : ''}`; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', d.id === sel.diff); b.innerHTML = `<b>${d.label}</b><small>${d.zh}</small><i>${D.level(i, d.id)}</i>`; b.onclick = () => setDiff(d.id); diffs.append(b); });
  const pb = best[`${s.id}:${sel.diff}`];
  $('selBest').innerHTML = !k ? '' : pb ? `<span>最高得分</span><b>${score7(pb.score)}</b><em class="g g-${gradeOf(pb.score)}">${gradeOf(pb.score)}</em><span>${(pb.accuracy * 100).toFixed(1)}%${pb.fullCombo ? `　<i class="fc">${pb.score >= 1000000 ? 'ALL PURE' : 'FULL COMBO'}</i>` : ''}</span>` : '<span>最高得分</span><b class="none">—</b><span>还没有演奏记录</span>';
  let notice = '';
  if (sel.mode === 'story'){
    if (confirmed) notice = '本周目已在这一首确认加速。<b>最后一首歌仍需完整演奏</b>，但不再设置成绩门槛。';
    else if (!playable && k && i < run.currentStage) notice = '这一首在本周目已经结束。想再演奏一次，可以去「自由演奏」。';
    else if (!playable) notice = '还没有走到这一天。';
    else if (final) notice = '无论选择哪种方式，<b>最后一首歌都必须完整演奏到结束</b>。';
    if (playable && run.pendingAttemptMs) notice += `${notice ? '<br>' : ''}这一首已累计 ${fmt(run.pendingAttemptMs)} 的失败用时，会计入有效用时。`;
    if (playable && run.modifiedChart) notice += `${notice ? '<br>' : ''}本周目使用了自定义谱面或自动演奏，成绩不进入排行榜。`;
  } else if (!playable) notice = '继续故事后解锁。';
  $('selNotice').innerHTML = notice;
  const pbtn = $('selPlay'), abtn = $('selAccel');
  pbtn.classList.toggle('is-disabled', !playable); pbtn.setAttribute('aria-disabled', String(!playable)); pbtn.textContent = confirmed ? '继续演奏' : '演奏';
  abtn.hidden = !(sel.mode === 'story' && playable && !confirmed);
  abtn.innerHTML = final ? '加速演奏<small>不设成绩要求。这个选择可能改变结局</small>' : '加速<small>跳过这一首。这个选择可能改变结局</small>';
}
function setDiff(id){ if (id === sel.diff) return; sel.diff = id; settings.difficulty = id; S.saveSettings(settings); Au.sfx('move'); renderSelInfo(); }
/** 不能执行的操作：按钮摇头 + 拒绝音（不弹窗） */
function deny(el){ Au.sfx('back'); if (settings.reduceEffects || !el) return; el.classList.remove('deny'); void el.offsetWidth; el.classList.add('deny'); }
function startFromSelect(){
  if (!canPlay(sel.index)){ deny($('selPlay')); return; }
  const confirmed = sel.mode === 'story' && R.isStageAccelerated(run, sel.index);
  startPlay({ mode:sel.mode, index:sel.index, diff:sel.diff, accel:confirmed });
}
function backFromSelect(){
  Au.preview(null);
  if (sel.mode === 'story' && sel.from === 'story' && !R.isStageAccelerated(run, run.currentStage) && !run.completed) startStory(run.currentStage);
  else if (sel.from === 'chapter') openPage('chapter'); else renderTitle();
}
function askAccelerate(){
  const i = sel.index, final = i === R.FINALE_INDEX;
  if (sel.mode !== 'story' || !canPlay(i)) return;
  Au.sfx('warn');
  modal({ title:'确认使用加速？', cls:'accel-modal',
    body:`<p>这个选择会被<strong>永久记录在当前周目中</strong>，并可能改变故事的最终结局。确认后，本周目内无法撤销。</p>${final ? '<p class="warn">最后一首歌仍需完整演奏，只是不再设置成绩门槛。</p>' : '<p class="warn">这一首的演奏将被跳过，不会获得演奏得分。</p>'}<p class="fineprint">降低难度、调整音符速度、延迟校准、低演出模式和已读快进都不算加速。</p>`,
    actions:[{ text:'取消', action:closeModal }, { text:'确认加速', kind:'danger', action:() => {
      closeModal();
      R.confirmAcceleration(run, i); fastLog[run.runId] = [...run.fastStages]; save();   // 先落盘，再执行
      if (final) startPlay({ mode:'story', index:i, diff:sel.diff, accel:true }); else skipAccelerated(i);
    } }] });
}
function skipAccelerated(i){
  const started = performance.now(), runId = run.runId;
  Au.preview(null); fx.scene(stages[i].scene); fx.fade('black', 500);
  setTimeout(() => {
    fx.fade('clear', 500);
    if (run.runId !== runId || run.completed || run.currentStage !== i) return;
    finishStage({ clear:true, mode:'ACCELERATED', accelerated:true, durationMs:Math.max(1, Math.round(performance.now() - started)) + (run.pendingAttemptMs || 0), score:0, maxCombo:0, retryCount }, { index:i, diff:sel.diff, played:false });
  }, 700);
}

// =====================================================================
// 演奏
// =====================================================================
function startPlay(p){
  closeModal(); Au.preview(null); fx.amb(null); fx.bgm(null);
  if (p.mode === 'story' && run.completed) return;
  const il = p.mode === 'interlude', s = il ? D.interludes[p.no] : stages[p.index];
  if (il) hear(`il:${p.no}`);
  play = { ...p, chart:il ? D.interludeChart(p.no, p.diff) : chartOf(p.index, p.diff) };
  if (p.mode === 'story' && DEV_AUTOPLAY && !run.modifiedChart){ run.modifiedChart = true; save(); }
  const d = D.DIFFICULTIES.find(x => x.id === p.diff) || D.DIFFICULTIES[1];
  $('phTitle').textContent = s.title; $('phChapter').innerHTML = `<span class="res-diff d-${d.id}">${esc(d.label)}${il ? '' : ` ${D.level(p.index, p.diff)}`}</span><span>${esc(p.mode === 'free' ? '自由演奏' : il ? `${t('插曲')} · ${t(s.chapter)}` : s.chapter)}</span>`;
  $('phJacket').innerHTML = A.jacketMarkup(stages[p.index], p.index, false); accent(stages[p.index]);
  $('phMode').hidden = !p.accel; $('phScore').textContent = '0'; $('phCombo').textContent = ''; $('phJudge').textContent = ''; $('phProgress').style.width = '0'; $('phRemain').textContent = ''; $('phCount').textContent = '';
  fx.scene(s.scene); fx.sprite(null); show('play');
  engine.configure({ approach:settings.approach, offsetMs:settings.offsetMs, volume:settings.volume, reduceEffects:settings.reduceEffects, arcAssist:!!settings.arcAssist, keys:settings.keys, autoplay:DEV_AUTOPLAY });
  engine.onAutoPause = () => pauseMenu();
  let lastScore = -1, lastCombo = -1;
  requestAnimationFrame(async () => {
    $('rhythmCanvas').focus();
    let st = s;
    if (il){   // 插曲有正式乐曲时：按曲子长度生成谱面（否则音符只铺到前 20 秒左右）
      const buf = await Au.prepare(s).catch(() => null);
      if (buf && screen === 'play'){ st = D.interludeForDuration(p.no, buf.duration); if (st !== s) play.chart = D.interludeChart(p.no, p.diff, st); }
    }
    engine.start(st, play.chart, !!p.accel, u => {
      if (u.score !== lastScore){ const el = $('phScore'); lastScore = u.score; el.textContent = score7(u.score); if (!settings.reduceEffects && u.score > 0){ el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } }   // 加分时数字轻轻一跳（微交互）
      if (u.combo !== lastCombo){ lastCombo = u.combo; $('phCombo').textContent = u.combo >= 2 ? u.combo : ''; }
      const j = $('phJudge'); if (j.textContent !== (u.judge || '')){ j.textContent = u.judge || ''; j.dataset.j = u.judge || ''; j.classList.remove('pop'); void j.offsetWidth; if (u.judge) j.classList.add('pop'); }
      $('phProgress').style.width = `${u.progress * 100}%`;
      $('phRemain').textContent = `−${fmt(u.remain * 1000)}`;
      const cnt = $('phCount'), ct = u.countdown > .05 ? 'Ready' : ''; if (cnt.textContent !== ct) cnt.textContent = ct;
    }, onPlayComplete, { bg:playBgPath(st), loop:playBgLoop(st) }).catch(err => {
      engine.stop(); openSelect(p.mode, p.index);
      modal({ title:'无法开始演奏', body:`<p>${esc(err && err.message || err)}</p>`, actions:[{ text:'知道了', kind:'primary', action:closeModal }] });
    });
  });
}
let prevBest = null;   // 本次演奏之前的个人最佳（结算显示差值用）
function recordBest(result){
  prevBest = null;
  if (DEV_AUTOPLAY || play.accel) return null;
  prevBest = best[`${stages[play.index].id}:${play.diff}`]?.score ?? null;
  const r = S.recordBest(best, stages[play.index].id, play.diff, result); S.saveBest(best); checkAchievements(); return r;
}
function onPlayComplete(result){
  const p = play;
  if (p.mode === 'interlude'){ showInterludeResult(result); return; }
  if (p.mode === 'free'){ const nb = result.clear ? recordBest(result) : null; showResult({ free:true, fail:!result.clear, stageIndex:p.index, result, newBest:nb }); return; }
  if (!result.clear){ R.addAttemptTime(run, result.durationMs); retryCount++; save(); showResult({ fail:true, stageIndex:p.index, result }); return; }
  finishStage({ ...result, durationMs:result.durationMs + (run.pendingAttemptMs || 0), retryCount, chartHash:R.chartHash(p.chart), difficultyId:p.diff }, { index:p.index, diff:p.diff, played:true, newBest:recordBest(result) });
}
/** 插曲：剧情中选择「一起弹」时演奏，结束后回到剧情原处。成绩只记个人最佳，不进周目与排行榜 */
let interludeDone = null;
function playInterlude(no, done){
  const d = D.interludes[no]; if (!d){ done(); return; }
  interludeDone = done;
  startPlay({ mode:'interlude', no, index:Math.max(0, stages.findIndex(s => s.id === d.stage)), diff:settings.difficulty || 'normal' });
}
function showInterludeResult(result){
  const d = D.interludes[play.no], prev = best[`${d.id}:${play.diff}`]?.score;
  const nb = result.clear ? S.recordBest(best, d.id, play.diff, result) : null;
  if (result.clear){ S.saveBest(best); checkAchievements(); }
  // 和正式结算一样：刷新纪录时给金色标签，否则写出个人最佳，让「再来一次」有个目标
  const mark = nb ? `<em class="chip new">${nb === 'first' ? '首次记录' : '新纪录'}</em>` : prev != null ? `<small class="il-best">个人最佳 <b>${score7(prev)}</b></small>` : '';
  modal({ title:d.title, cls:'interlude-modal', closeable:false,
    body:ilCard(d, result, mark),
    actions:[{ text:'再来一次', kind:'ghost', action:() => { closeModal(); startPlay(play); } }, { text:'继续故事', kind:'primary', action:finishInterlude }] });
  const m = document.querySelector('.modal'), img = m.querySelector('.il-jk img');
  if (img) m.style.setProperty('--il-cover', `url('${new URL(img.getAttribute('src'), document.baseURI).href}')`); else m.style.removeProperty('--il-cover');
  const note = document.createElement('p'); note.className = 'il-note'; note.textContent = t('插曲不影响周目与结局。'); $('modalActions').prepend(note);
}
// P26（先生 2026-12-02 选 V1 + A）：封面贴卡片左边、整高，评级菱形徽章压在封面右下角；右边「插曲 · 章节」、曲名、大分数、命中率与最大连击、判定四等分格；
// 卡片底色是这张封面虚化压暗（没有封面图片时退回深色），说明文字放在底栏左边
function ilCard(d, result, mark){
  const c = result.counts || { pure:0, far:0, good:0, lost:0 }, g = result.clear ? gradeOf(result.score) : 'F';
  const J = [['pure', 'PURE', c.pure], ['far', 'FAR', c.far], ['good', 'GOOD', c.good], ['lost', 'LOST', c.lost]];
  const acc = Math.floor((result.accuracy || 0) * 1000 + 1e-6) / 10;
  return `<div class="il-card"><div class="il-cover"><div class="il-jk" aria-hidden="true">${A.jacketMarkup(stages[play.index], play.index, false)}</div><span class="il-grade g-${g}" data-no-i18n aria-label="${esc(t('评级'))} ${g}"><b>${g}</b></span></div>
    <div class="il-info"><small class="il-kicker">${esc(t('插曲'))} · ${esc(t(d.chapter))}</small><h3 class="il-title">${esc(t(d.title))}</h3>
      <p class="il-score"><b data-no-i18n>${score7(result.score)}</b>${mark}</p>
      <p class="il-meta"><span>${esc(t('命中率'))}</span><b data-no-i18n>${acc.toFixed(1)}%</b><span>${esc(t('最大连击'))}</span><b data-no-i18n>${result.maxCombo || 0}</b></p>
      <ul class="il-judges" data-no-i18n>${J.map(([k, n, v]) => `<li class="j-${k}"><span>${n}</span><b>${v}</b></li>`).join('')}</ul></div></div>`;
}
function finishInterlude(){
  closeModal(); engine.stop(); const done = interludeDone; interludeDone = null;
  accent(stages[play.index]); show('story'); done && done();
}
let resumeTimer = 0;
function pauseMenu(){
  if (screen !== 'play' || !engine.active) return;
  clearInterval(resumeTimer); engine.pause(); $('phCount').textContent = '';
  const p = play;
  const leave = (fn) => { closeModal(); const ms = engine.abort(); if (p.mode === 'story'){ R.addAttemptTime(run, ms); retryCount++; save(); } fn(); };
  const d = D.DIFFICULTIES.find(x => x.id === p.diff) || D.DIFFICULTIES[1], il = p.mode === 'interlude', song = il ? D.interludes[p.no] : stages[p.index];
  modal({ title:'暂停', closeable:false, cls:'pause-modal',
    body:`<p class="pz-song"><b>${esc(song.title)}</b><span class="res-diff d-${d.id}">${esc(d.label)}${il ? '' : ` ${D.level(p.index, p.diff)}`}</span></p><p>${il ? '插曲不影响周目与结局。' : '暂停期间不计时。'}</p>${p.mode === 'story' ? '<p class="fineprint">重新开始或返回选曲时，已经演奏的时间会计入这一首的有效用时。</p>' : ''}<div class="pz-vol">${[['volMusic', '乐曲'], ['volSfx', '音效']].map(([k, n]) => `<label><span>${esc(t(n))}</span><input type="range" min="0" max="1" step="0.05" data-vol="${k}" value="${settings[k]}"><output>${Math.round(settings[k] * 100)}%</output></label>`).join('')}</div>
      <div class="pz-offset"><span>${esc(t('判定偏移'))}</span><button type="button" class="pz-step" data-step="-5" aria-label="${esc(t('判定更早 5 ms'))}">−</button><output id="pzOffset">${fmtOffset(settings.offsetMs)}</output><button type="button" class="pz-step" data-step="5" aria-label="${esc(t('判定更晚 5 ms'))}">+</button><small>${esc(t('正值让判定更晚，继续演奏后生效'))}</small></div>`,
    actions:[il ? { text:'回到剧情', kind:'ghost', action:() => leave(finishInterlude) } : { text:'返回选曲', kind:'ghost', action:() => leave(() => openSelect(p.mode, p.index)) },
      { text:'重新开始', kind:'ghost', action:() => leave(() => startPlay(p)) }, { text:'继续演奏', kind:'primary', action:resumePlay }] });
  $('modalBody').querySelectorAll('[data-vol]').forEach(r => { r.oninput = () => { settings[r.dataset.vol] = Number(r.value); S.saveSettings(settings); applySettings(); r.nextElementSibling.textContent = `${Math.round(r.value * 100)}%`; }; });
  // 判定偏移：与设置页同一个值（−150…150 ms，步长 5）。引擎每次判定时读取，继续演奏后的下一个音符起生效；成绩照常计算
  $('modalBody').querySelectorAll('.pz-step').forEach(b => { b.onclick = () => {
    const v = Math.max(-150, Math.min(150, (settings.offsetMs || 0) + Number(b.dataset.step)));
    if (v === (settings.offsetMs || 0)){ deny(b); return; }
    settings.offsetMs = v; S.saveSettings(settings); if (engine.settings) engine.settings.offsetMs = v; $('pzOffset').textContent = fmtOffset(v); Au.sfx('move');
  }; });
}
const fmtOffset = v => `${v > 0 ? '+' : ''}${v || 0} ms`;
// 2026-12-11：窗口失去焦点（Alt-Tab、Steam 覆盖层 Shift+Tab、最小化）时自动打开暂停菜单。引擎自己只在最小化时暂停，
// 切到别的窗口时音符照走；「继续」的 3 秒倒数里失焦也回到暂停菜单，不在玩家看不到时开始。自动演奏（调试）不受影响
const autoPause = () => { if (screen === 'play' && engine.active && (!modalOpen() || $('modalLayer').classList.contains('closing')) && !DEV_AUTOPLAY) pauseMenu(); };
window.addEventListener('blur', autoPause);
document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause(); });
function resumePlay(){
  closeModal(); $('rhythmCanvas').focus();
  let n = 3; const c = $('phCount'), tick = () => { c.classList.remove('tick'); void c.offsetWidth; c.classList.add('tick'); };
  c.textContent = n; tick(); clearInterval(resumeTimer);
  resumeTimer = setInterval(() => { n--; if (n > 0){ c.textContent = n; tick(); Au.sfx('move'); } else { clearInterval(resumeTimer); c.textContent = ''; if (screen === 'play') engine.resume(); } }, 600);
}

// =====================================================================
// 结算
// =====================================================================
function finishStage(result, ctx){
  const index = run.currentStage, fastBefore = run.fastUsed;
  let entry;
  try { entry = R.completeStage(run, index, { ...result, stageId:stages[index].id }); }
  catch (err){
    save(); openSelect('story', index);
    modal({ title:'结算被拒绝', body:`<p>${esc(err.message || err)}</p>`, actions:[{ text:'知道了', kind:'primary', action:closeModal }] });
    return;
  }
  const rs = S.rankStage(rank, run, index, entry, fastBefore, ctx.played), rt = S.rankTotal(rank, run);
  // 联网榜：本地榜接受的成绩才提交（规则相同：自定义谱面 / 自动演奏不提交）。失败不影响游戏
  if (DESK?.board && rs) DESK.board.submit({ kind:'stage', runId:run.runId, stageId:stages[index].id, timeMs:entry.durationMs, score:ctx.played ? entry.score : null, mode:entry.mode, difficulty:ctx.diff, chartHash:D.officialHash(index, ctx.diff), name:playerName() }).catch(() => {});
  if (DESK?.board && rt) DESK.board.submit({ kind:'total', runId:run.runId, timeMs:run.totalEffectiveMs, fastUsed:run.fastUsed, fastStages:[...run.fastStages], ending:run.ending, name:playerName() }).catch(() => {});
  if (run.completed){ seen[run.ending === 'HAPPY' ? 'happy' : 'bad']++; seen.last = run.ending; S.saveSeen(seen); }
  retryCount = 0; bumpProgress(); save();
  showResult({ stageIndex:index, entry, result, newBest:ctx.newBest });
}
function showResult({ free = false, fail = false, stageIndex, entry, result, newBest }){
  const s = stages[stageIndex], accel = !free && !fail && entry.mode === 'ACCELERATED', skipped = accel && stageIndex !== R.FINALE_INDEX;
  const sc = result.score || 0, grade = fail || skipped ? '' : gradeOf(sc), low = settings.reduceEffects;
  const diff = D.DIFFICULTIES.find(d => d.id === (play?.diff || 'normal')) || D.DIFFICULTIES[1];
  fx.scene(s.scene); accent(s);
  const root = document.querySelector('.screen[data-screen="result"]');   // 只取结算页本身（舞台元素也带 data-screen，已经在结算页时会先匹配到舞台）
  root.dataset.kind = skipped ? 'skip' : fail ? 'fail' : 'clear';
  // 页眉：章节 / 状态 / 曲名 / 难度
  $('resEyebrow').textContent = free ? '自由演奏' : s.chapter;
  const st = $('resStatus'); st.textContent = fail ? '还差一点' : skipped ? '已跳过' : '演奏完成'; st.className = `res-status ${fail ? 'fail' : accel ? 'accel' : 'clear'}`;
  $('resTitle').textContent = s.title;
  const dBadge = `<span class="res-diff d-${diff.id}">${esc(diff.label)} ${D.level(stageIndex, diff.id)}</span>`;
  $('resMode').innerHTML = skipped ? '<span class="accel">加速，跳过了演奏</span>' : accel ? `${dBadge}<span class="accel">加速，不设成绩要求</span>` : fail ? `${dBadge}<span>未通关</span>` : `${dBadge}<span>完整演奏</span>`;
  // 评级与得分（跳过演奏时整块隐藏）
  $('resMain').hidden = skipped; $('resJudges').hidden = skipped; $('resStats').hidden = skipped || fail; $('resSkip').hidden = !skipped;
  const g = $('resGrade'), gShown = fail ? 'F' : grade; g.textContent = gShown; g.dataset.g = gShown;   // 失败显示灰蓝色的 F（先生 11-30），跳过不显示评级
  $('resNew').hidden = !newBest; $('resNew').textContent = newBest === 'first' ? '首次记录' : '新纪录';
  $('resAcc').textContent = '';   // P19-V2：命中率改成页面的主角（resAccBig），这里不再重复
  const acc10 = Math.floor((result.accuracy || 0) * 1000 + 1e-6);   // 命中率（千分之一，显示一位小数）；向下取整，99.96% 不会显示成 100.0%（break-ui 2026-12-02）
  // 与之前的个人最佳比较（首次记录、失败、跳过时不显示）
  const pbEl = $('resBest'), showPb = !skipped && !fail && newBest !== undefined && prevBest != null;
  pbEl.hidden = !showPb;
  if (showPb){ const d = sc - prevBest; pbEl.innerHTML = `<span>${esc(t('个人最佳'))}</span><b>${score7(Math.max(sc, prevBest))}</b><em class="${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d)}</em>`; }
  const fc = $('resFC'); fc.hidden = fail || !result.fullCombo; fc.textContent = sc >= 1000000 ? 'ALL PURE' : 'FULL COMBO'; fc.classList.toggle('ap', sc >= 1000000);
  const c = result.counts || { pure:0, far:0, good:0, lost:0 }, total = Math.max(1, result.total || 1);
  const J = [['pure', 'Pure', c.pure], ['far', 'Far', c.far], ['good', 'Good', c.good], ['lost', 'Lost', c.lost]];
  $('resJudges').innerHTML = `<ul class="jrow">${J.map(([k, n, v]) => `<li class="j-${k}"><b class="num" data-to="${v}">${v}</b><span>${n.toUpperCase()}</span></li>`).join('')}</ul>`;   // P23：数字在上、名称在下
  $('resCombo').textContent = result.maxCombo || 0;
  $('resTime').textContent = fmt(free ? result.durationMs : fail ? run.pendingAttemptMs : entry.durationMs);
  const rt = free ? 0 : fail ? retryCount : entry.retryCount; $('resRetry').textContent = rt; $('resRetry').parentElement.hidden = !rt;   // 重试为 0 时不占位
  const tm = result.timing; $('resOffset').textContent = !tm ? '—' : `${tm.meanMs > 0 ? '+' : ''}${tm.meanMs} ms`;
  $('resFL').innerHTML = tm ? `<span class="fast">FAST ${tm.early}</span><span class="late">LATE ${tm.late}</span>` : '';
  $('resOffset').title = tm ? `偏早 ${tm.early}　偏晚 ${tm.late}　时钟：${tm.clock === 'audio' ? '音频' : '系统'}` : '';
  // 失败：命中率与 50% 通关线
  $('resNeed').hidden = !fail;
  if (fail){
    $('resNeedFill').style.setProperty('--p', Math.min(1, result.accuracy || 0)); $('resNeedText').textContent = `命中 ${(Math.floor((result.accuracy || 0) * 1000 + 1e-6) / 10).toFixed(1)}%，通关需要 50%`;   // 向下取整：49.96% 不显示成 50.0%
    $('resNeedGap').textContent = t('还差 {p}%', { p:Math.max(0.1, 50 - (result.accuracy || 0) * 100).toFixed(1) });   // 失败页：一眼看出离通关线差多少
    // 失败页说明原因并给一条对应的建议（只是提示，不改变任何设置）
    const lostShare = c.lost / total, bias = tm && Math.abs(tm.meanMs) >= 30 ? tm.meanMs : 0;
    $('resTip').textContent = bias > 0 ? t('按键普遍偏晚 {ms} ms：可以在「设置」里做一次延迟校准', { ms:Math.round(bias) })
      : bias < 0 ? t('按键普遍偏早 {ms} ms：可以在「设置」里做一次延迟校准', { ms:Math.round(-bias) })
      : lostShare > .4 ? '漏掉的音符较多：可以换一个更低的难度，或在「设置」里把音符速度调慢' : '差一点就通关了，再来一次吧';
  }
  // 主线进度：五章节点（自由演奏不显示）
  const route = $('resRoute'); route.hidden = free;
  if (!free){
    const before = fail ? pct() : Math.floor(stageIndex / stages.length * 100), after = pct();
    route.innerHTML = `<div class="rp-head"><span>主线进度</span><b>${after}%</b></div><ol class="rp-nodes" style="--s0:${before / 100};--s1:${after / 100}">${stages.map((x, i) => {
      const r = run.results.find(e => e.stageIndex === i), cls = [r ? 'done' : '', r && r.mode === 'ACCELERATED' ? 'accel' : '', i === stageIndex && !fail ? 'just' : '', i === run.currentStage && !run.completed ? 'next' : ''].filter(Boolean).join(' ');
      return `<li class="${cls}"><i></i><span>${esc(x.chapter)}</span></li>`; }).join('')}</ol>`;
  }
  // 汐的一句话：只是演出，不读取也不改变周目状态
  const re = D.reaction(stageIndex, fail ? 'fail' : skipped ? 'skip' : grade);
  fx.sprite({ outfit:stageOutfit(stageIndex), pose:'stand', expr:re.expr }); $('resVoiceText').textContent = `「${re.text}」`; Au.voice(re.voice);   // 有结算语音文件时念出来
  const actions = $('resActions'); actions.replaceChildren();
  // P23 按钮（先生 11-30：发光胶囊有网页感）：细描边 + 微弱底色的方按钮；主按钮右侧标出确认键（键盘 Enter / 手柄 A，跟着输入设备切换）
  const mk = (text, kind, fn) => { const b = document.createElement('button'); b.className = `btn res-btn ${kind === 'primary' ? 'is-primary' : 'is-secondary'}`; const l = document.createElement('span'); l.textContent = text; b.append(l);
    if (kind === 'primary'){ const k = document.createElement('kbd'); k.dataset.k = 'ok'; k.setAttribute('aria-hidden', 'true'); b.append(k); }
    b.onclick = fn; actions.append(b); return b; };
  let primary;
  if (free){ primary = mk('再来一次', 'primary', () => startPlay(play)); mk('返回选曲', 'text', () => openSelect('free', stageIndex)); mk('回到标题', 'text', renderTitle); }
  else if (fail){ primary = mk('再试一次', 'primary', () => startPlay(play)); mk('返回选曲', 'text', () => openSelect('story', stageIndex)); }
  else if (run.completed) primary = mk('继续', 'primary', showEnding);
  else { primary = mk('继续故事', 'primary', () => startStory(run.currentStage)); mk('回到标题', 'text', renderTitle); }
  renderHints();
  // 顺序演出：评级 → 分数滚动 → 判定 → 统计 → 进度 → 操作
  root.classList.remove('play-seq'); $('stage').classList.remove('seq-skip'); void root.offsetWidth; root.classList.add('play-seq');
  show('result');
  const scoreEl = $('resScore');
  const accEl = $('resAccBig');
  // P23 演出（约 1 秒）：评级先出现 → 分数滚动 → 落定后才亮出新纪录 / 满连标记；满连落定时一次暖金光晕；失败只淡入，不抖动
  $('resMain').closest('.screen').dataset.mood = fail ? 'fail' : sc >= 1000000 ? 'ap' : result.fullCombo ? 'fc' : 'clear';
  const flags = $('resStats').parentElement.querySelector('.res-flags'); flags.classList.remove('on');
  if (skipped){ scoreEl.textContent = '—'; accEl.innerHTML = ''; flags.classList.add('on'); }
  else if (low){ scoreEl.textContent = score7(sc); accEl.innerHTML = fmtAcc(acc10); flags.classList.add('on'); }
  else {
    rollNum(scoreEl, sc, 250, 650, score7, () => { scoreEl.classList.remove('land'); void scoreEl.offsetWidth; scoreEl.classList.add('land'); flags.classList.add('on'); });
    rollNum(accEl, acc10, 300, 600, fmtAcc);
    rollNum($('resCombo'), result.maxCombo || 0, 350, 550, String);
    $('resJudges').querySelectorAll('b[data-to]').forEach((b, k) => rollNum(b, Number(b.dataset.to), 450 + k * 40, 450, String));
  }
  if (grade && !low) setTimeout(() => { if (screen === 'result') Au.sfx('rank'); }, 120);
  resSeq = { done:false, primary }; resSeq.timer = setTimeout(() => finishResultSeq(false), low ? 60 : 1150);
}
// 计划 S9：结算的顺序演出可以跳过——演出中第一次按 Enter / 空格 / 点击，所有数字直接到位、按钮出现并获得焦点（第二次才执行按钮）
let resSeq = { done:true };
function finishResultSeq(skip = true){
  if (resSeq.done) return; resSeq.done = true; clearTimeout(resSeq.timer);
  if (!skip){ if (screen === 'result') resSeq.primary?.focus(); return; }   // 自然播完：只给焦点
  $('stage').classList.add('seq-skip'); rollSkip = true;
  requestAnimationFrame(() => { rollSkip = false; if (screen === 'result') resSeq.primary?.focus(); });
}
document.addEventListener('keydown', e => { if (screen === 'result' && !resSeq.done && ['Enter', ' ', 'Escape'].includes(e.key)){ e.preventDefault(); e.stopPropagation(); finishResultSeq(); } }, true);
$('stage').addEventListener('pointerdown', e => { if (screen === 'result' && !resSeq.done){ e.preventDefault(); finishResultSeq(); } }, true);
let rollSkip = false;

/** 数字从 0 滚到目标值（先快后慢），结束时可以回调；离开结算画面后停止 */
function rollNum(el, to, delayMs, durMs, fmt, onLand){
  const t0 = performance.now() + delayMs, put = v => { el[fmt.html ? 'innerHTML' : 'textContent'] = fmt(v); }; put(0);
  (function step(){
    const k = rollSkip ? 1 : Math.max(0, Math.min(1, (performance.now() - t0) / durMs));
    put(Math.round(to * (1 - Math.pow(1 - k, 3))));
    if (k < 1 && screen === 'result') requestAnimationFrame(step); else { put(to); if (k >= 1) onLand?.(); }
  })();
}
/** 结算页的命中率：整数部分大、小数和百分号小（P19-V2） */
function fmtAcc(v){ return `${Math.floor(v / 10)}.${v % 10}<i>%</i>`; }
fmtAcc.html = true;

// =====================================================================
// 结局
// =====================================================================
/** 结局：正式剧本先播放一段结局剧情（{t:'end'} 结束后回到这里显示结局画面）；从标题「继续」时直接显示结局画面 */
function showEnding(opts = {}){
  if (!run.completed || !run.ending){ renderTitle(); return; }
  if (!opts.page && D.endingStory && D.endingStory[run.ending]){ startEndingStory(run.ending); return; }
  const e = D.endings[run.ending], happy = run.ending === 'HAPPY';
  story.stop(); fx.sprite(null); fx.cam({ ms:0 }); fx.scene(e.scene); fx.cg(happy ? 'ending_happy' : 'ending_bad'); fx.amb(happy ? 'sea' : null); fx.bgm(happy ? 'spring' : 'silence');
  stageEl.classList.remove('ending-happy', 'ending-bad'); stageEl.classList.add(happy ? 'ending-happy' : 'ending-bad');
  $('endEyebrow').textContent = e.en; $('endTitle').textContent = e.title;
  const box = $('endLines'); box.replaceChildren();
  e.lines.forEach(l => { const p = document.createElement('p'); if (typeof l === 'string') p.textContent = l; else { p.className = 'voice'; p.textContent = l.text; } box.append(p); });
  $('endTagline').textContent = e.tagline;
  $('endStats').innerHTML = `<div><small>总有效用时</small><b>${fmt(run.totalEffectiveMs)}</b></div><div><small>加速的曲目</small><b>${run.fastStages.length}</b></div><div><small>主线完成度</small><b>100%</b></div>`;
  const actions = $('endActions'); actions.replaceChildren();
  [['回到标题', 'text', renderTitle], ['排行榜', 'text', () => openPage('rank', 'ending')], ['开始新的周目', 'primary', confirmNewRun]].forEach(([txt, kind, fn]) => { const b = document.createElement('button'); b.className = `btn ${kind}`; b.textContent = txt; b.onclick = fn; actions.append(b); });
  show('ending'); startEndRoll();
}

/** 结局页的片尾滚动（P9）：CG 先单独停 ROLL_DELAY，标题、汐的话与署名从下往上匀速滚过，滚完后底部出现结尾一句、统计与按钮。
 *  按 Enter / 空格 / Esc、点击画面或「跳过」都直接到最后；低演出模式不滚动（文字静止在上半部分，按钮立即出现） */
const ROLL_DELAY = 2400, ROLL_SPEED = .07;   // 速度：每秒滚过画面高度的 7%
let endRoll = null, endRollAt = 0, endRollRaf = 0;
function startEndRoll(){
  if (endRoll){ endRoll.onfinish = null; endRoll.cancel(); endRoll = null; }
  cancelAnimationFrame(endRollRaf); stageEl.classList.remove('roll-done');
  const inner = $('endRollInner');
  if (settings.reduceEffects){ inner.style.transform = ''; finishEndRoll(); return; }
  const H = $('endRoll').clientHeight; inner.style.transform = `translateY(${H}px)`;   // 先放到可见区域正下方：CG 单独停留时一个字也不露出
  endRollAt = performance.now();
  // 下一帧再量高度：界面文字在插入后才换成译文（英文标题会换行，比中文高）
  endRollRaf = requestAnimationFrame(() => {
    if (screen !== 'ending') return;
    const h = inner.offsetHeight;
    endRoll = inner.animate([{ transform:`translateY(${H}px)` }, { transform:'translateY(-100%)' }],
      { duration:(H + h) / (stageEl.clientHeight * ROLL_SPEED) * 1000, delay:Math.max(0, ROLL_DELAY - (performance.now() - endRollAt)), easing:'linear', fill:'both' });
    endRoll.onfinish = () => finishEndRoll();
  });
}
/** 滚完或跳过：底部出现结尾一句、统计与按钮。跳过时滚动的文字先淡出（CSS），再归位到最后 */
function finishEndRoll(focus = true){
  cancelAnimationFrame(endRollRaf);
  const a = endRoll; endRoll = null;
  if (a){ a.onfinish = null; setTimeout(() => a.finish(), 700); }
  stageEl.classList.add('roll-done');
  if (focus && screen === 'ending') $('endActions').querySelector('.btn.primary')?.focus({ preventScroll:true });
}
/** 刚进入结局页的一小段时间里不接受跳过：避免推进最后一句台词的那次按键（或长按）直接把片尾跳掉 */
function skipEndRoll(){ if (endRoll && performance.now() - endRollAt > 700) finishEndRoll(); }

// =====================================================================
// 整页：章节 / 排行榜 / 档案 / 设置
// =====================================================================
function openPage(name, from = 'title'){
  returnTo = from; story.setAuto(false); Au.preview(null);
  if (name === 'chapter') renderChapter();
  if (name === 'rank') renderRank();
  if (name === 'archive') renderArchive();
  if (name === 'settings') renderSettings();
  if (from === 'title' || from === 'chapter') fx.sprite(null);
  show(name);
}
function goBack(){
  if (returnTo === 'story'){ show('story'); return; }
  if (returnTo === 'ending'){ show('ending'); return; }
  renderTitle();
}

let chSel = 0;
function renderChapter(pickIndex){
  chSel = pickIndex ?? Math.min(run.currentStage, stages.length - 1);
  const tl = $('timeline'); tl.replaceChildren();
  const ruler = document.createElement('div'); ruler.className = 'tide tl-tide'; tl.append(ruler);
  const cur = stages[Math.min(run.currentStage, stages.length - 1)];
  tide(ruler, run.completed ? 120 : cur.day, run.completed ? '' : '今天');
  stages.forEach((s, i) => {
    const k = known(i), done = i < run.currentStage, now = i === run.currentStage && !run.completed, accel = run.fastStages.includes(i) && done;
    const b = document.createElement('button'); b.className = `node${i === chSel ? ' on' : ''}${done ? ' done' : now ? ' now' : ''}${k ? '' : ' locked'}`;
    b.style.left = `${(s.day - 1) / 119 * 100}%`; b.style.setProperty('--n', i);
    b.innerHTML = `<span class="jk" data-no-i18n lang="zh-CN">${A.jacketMarkup(s, i, !k)}</span><span class="node-day">第 ${s.day} 天</span><span class="node-ch">${esc(s.chapter)}</span>${done ? `<span class="node-mark${accel ? ' accel' : ''}">${accel ? '加速' : '已演奏'}</span>` : now ? '<span class="node-mark now">现在</span>' : ''}`;
    b.setAttribute('aria-label', `${s.chapter}，第 ${s.day} 天${k ? '，' + s.title : ''}`);
    b.onclick = () => { Au.sfx('page'); renderChapter(i); };
    tl.append(b);
  });
  $('chBar').style.setProperty('--p', pct() / 100); $('chPct').textContent = `${run.currentStage} / ${stages.length}`;
  const s = stages[chSel], k = known(chSel), done = chSel < run.currentStage, now = chSel === run.currentStage && !run.completed;
  if (k) fx.scene(s.scene);
  const d = $('chDetail');
  const bests = k ? D.DIFFICULTIES.map(df => { const pb = best[`${s.id}:${df.id}`]; return `<li><span>${df.label}</span><b>${pb ? score7(pb.score) : '—'}</b></li>`; }).join('') : '';
  d.innerHTML = `<div class="ch-text"><div class="eyebrow">${esc(s.chapter)}　第 ${s.day} 天</div><h3>${k ? esc(s.title) : '还没到的日子'}</h3><p>${k ? esc(s.blurb) : '继续故事，就会走到这一天。'}</p>
      <div class="ch-state">${done ? (run.results[chSel]?.mode === 'ACCELERATED' ? '本周目：加速通过' : '本周目：完整演奏') : now ? (R.isStageAccelerated(run, chSel) ? '本周目：已确认加速' : '本周目：进行中') : '本周目：尚未抵达'}</div></div>
    ${k ? `<ul class="ch-bests">${bests}</ul>` : ''}<div class="ch-actions"></div>`;
  const za = d.querySelector('.ch-actions');
  const mk = (text, kind, fn) => { const b = document.createElement('button'); b.className = `btn ${kind}`; b.textContent = text; b.onclick = fn; za.append(b); };
  if (now) mk('继续故事', 'primary', continueRun);
  if (freePlayable(chSel) && progress.maxStage >= 1) mk('自由演奏', now ? '' : 'primary', () => openSelect('free', chSel, 'chapter'));
}

const rankState = { kind:'total', stage:0, mode:'all', online:false };
let boardInfo = null;
DESK?.board?.info().then(i => { boardInfo = i; $('rankSource').hidden = !i.enabled; }).catch(() => {});
function renderRank(){
  document.querySelectorAll('#rankSource button').forEach(b => b.classList.toggle('on', b.dataset.v === (rankState.online ? 'online' : 'local')));
  $('rankLocalTag').textContent = rankState.online ? '联网排行榜' : '本地记录';
  $('rankNote').hidden = rankState.online; $('rankNoteOnline').hidden = !rankState.online;   // 本地榜与联网榜的说明不同
  if (rankState.online) return renderOnlineRank();
  const selEl = $('rankStage');
  if (!selEl.options.length) stages.forEach((s, i) => { const o = document.createElement('option'); o.value = i; selEl.append(o); });
  [...selEl.options].forEach((o, i) => { o.textContent = known(i) ? `${stages[i].chapter}　${stages[i].title}` : `${stages[i].chapter}　？？？`; });
  selEl.hidden = rankState.kind === 'total'; selEl.value = rankState.stage;
  document.querySelectorAll('#rankKind button').forEach(b => { const on = b.dataset.v === rankState.kind; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  document.querySelectorAll('#rankMode button').forEach(b => b.classList.toggle('on', b.dataset.v === rankState.mode));
  const rows = S.rankRows(rank, rankState.kind, rankState.stage, rankState.mode), wrap = $('rankTable'), kind = rankState.kind;
  const head = kind === 'total' ? '<th>#</th><th>周目</th><th>总有效用时</th><th>方式</th><th>结局</th><th>日期</th>' : kind === 'stage' ? '<th>#</th><th>周目</th><th>有效用时</th><th>方式</th><th>得分</th><th>日期</th>' : '<th>#</th><th>周目</th><th>得分</th><th>难度</th><th>方式</th><th>日期</th>';
  // 空状态（2026-12-03 夜间）：保留表头 + 四行淡淡的占位条，先让人看到这里将来会列出什么，再在下面说怎样才会有记录
  if (!rows.length){ const W = [[30, 62, 48, 40, 52, 44], [30, 54, 56, 40, 46, 44], [30, 60, 44, 40, 50, 44], [30, 50, 52, 40, 42, 44]];
    wrap.innerHTML = `<table class="ghost" aria-hidden="true"><thead><tr>${head}</tr></thead><tbody>${W.map((r, k) => `<tr style="--o:${(1 - k * .22).toFixed(2)}">${r.map(w => `<td><i style="width:${w}%"></i></td>`).join('')}</tr>`).join('')}</tbody></table>`
      + `<div class="empty">${kind === 'score' ? '这一首还没有演奏得分。跳过演奏的加速不会留下得分。' : '还没有记录。完成一首歌或一个周目后，这里会出现你的成绩。'}</div>`; return; }
  wrap.innerHTML = `<table><thead><tr>${head}</tr></thead><tbody>${rows.slice(0, 50).map((r, k) => {
    const way = r.isAccel ? '<span class="badge rose">加速</span>' : '<span class="badge">完整演奏</span>', id = esc(String(r.runId).slice(-6)), date = new Date(r.at).toLocaleDateString();
    const scoreCell = r.isPlayed && Number.isFinite(r.score) ? score7(r.score) : '—';
    const cells = kind === 'total' ? `<td class="num">${fmt(r.time)}</td><td>${way}</td><td>${r.ending === 'HAPPY' ? 'Happy End' : 'Bad End'}</td>`
      : kind === 'stage' ? `<td class="num">${fmt(r.time)}</td><td>${way}</td><td class="num">${scoreCell}</td>`
      : `<td class="num">${scoreCell}</td><td>${esc((D.DIFFICULTIES.find(d => d.id === r.difficultyId) || D.DIFFICULTIES[1]).label)}</td><td>${way}</td>`;
    return `<tr><td class="num">${k + 1}</td><td>${id}</td>${cells}<td>${date}</td></tr>`;
  }).join('')}</tbody></table>`;
}

/** 联网榜：数据来自服务端（桌面版主进程代为请求） */
let onlineToken = 0;
function renderOnlineRank(){
  const selEl = $('rankStage'), kind = rankState.kind, wrap = $('rankTable'), token = ++onlineToken;
  if (!selEl.options.length) stages.forEach((s, i) => { const o = document.createElement('option'); o.value = i; o.textContent = `${s.chapter}　${s.title}`; selEl.append(o); });
  selEl.hidden = kind === 'total'; selEl.value = rankState.stage;
  document.querySelectorAll('#rankKind button').forEach(b => b.classList.toggle('on', b.dataset.v === kind));
  document.querySelectorAll('#rankMode button').forEach(b => b.classList.toggle('on', b.dataset.v === rankState.mode));
  wrap.innerHTML = '<div class="empty">正在读取……</div>';
  const board = kind === 'total' ? 'total' : `stage:${stages[rankState.stage].id}`, category = rankState.mode === 'best' ? 'all' : rankState.mode;
  DESK.board.fetch({ board, category, metric:kind === 'score' ? 'score' : 'time' }).then(r => {
    if (token !== onlineToken || screen !== 'rank') return;
    if (!r || !r.ok){ wrap.innerHTML = `<div class="empty">${r && r.code === 'NETWORK' ? '无法连接排行榜服务器。' : '联网排行榜暂时不可用。'}</div>`; return; }
    if (!r.rows.length){ wrap.innerHTML = '<div class="empty">还没有记录。</div>'; return; }
    const head = kind === 'score' ? '<th>#</th><th>玩家</th><th>得分</th><th>方式</th>' : '<th>#</th><th>玩家</th><th>有效用时</th><th>方式</th>';
    // 自己的行：淡晕 + 「你」；不在前 50 名里时，把自己的名次固定在表尾
    const row = (x, cls = '') => `<tr class="${[x.me ? 'me' : '', cls].filter(Boolean).join(' ')}"><td class="num">${x.rank}</td><td><span data-no-i18n>${esc(x.name)}</span>${x.me ? `<small class="me-tag">${esc(t('你'))}</small>` : ''}</td><td class="num">${kind === 'score' ? score7(x.score) : fmt(x.timeMs)}</td><td>${x.mode === 'ACCELERATED' ? '<span class="badge rose">加速</span>' : '<span class="badge">完整演奏</span>'}</td></tr>`;
    const pinned = r.me && !r.rows.some(x => x.me) ? `<tfoot><tr class="gap"><td colspan="4">⋯</td></tr>${row(r.me, 'pinned')}</tfoot>` : '';
    wrap.innerHTML = `<table><thead><tr>${head}</tr></thead><tbody>${r.rows.map(x => row(x)).join('')}</tbody>${pinned}</table>`;
  });
}
/** 全部 CG（按剧情顺序，结局 CG 在最后）与所在章节：从各章剧本里的 {t:'cg'} 事件收集 */
const CG_STAGE = {};
const CG_ALL = (() => { const out = []; const walk = (v, si) => { if (Array.isArray(v)) v.forEach(x => walk(x, si)); else if (v && typeof v === 'object'){ if (v.t === 'cg' && v.id && !out.includes(v.id)){ out.push(v.id); CG_STAGE[v.id] = si; } Object.values(v).forEach(x => walk(x, si)); } };
  stages.forEach((s, i) => walk(s.story, i)); for (const id of ['ending_happy', 'ending_happy_f', 'ending_bad']) if (!out.includes(id)) out.push(id); return out; })();
const cgCaption = id => (id === 'ending_happy' || id === 'ending_happy_f') ? D.endings.HAPPY.title : id === 'ending_bad' ? D.endings.BAD.title : CG_STAGE[id] != null ? stages[CG_STAGE[id]].chapter : '';
function renderArchive(){
  const ends = [];   // 只列出已经抵达过的结局，不预告还没见过的
  if (seen.happy) ends.push(`<li><b>${esc(D.endings.HAPPY.title)}</b><span>Happy End　抵达 ${seen.happy} 次</span></li>`);
  if (seen.bad) ends.push(`<li><b>${esc(D.endings.BAD.title)}</b><span>Bad End　抵达 ${seen.bad} 次</span></li>`);
  const songs = stages.map((s, i) => !known(i) ? '' : `<tr><td>${esc(s.title)}</td>${D.DIFFICULTIES.map(d => { const pb = best[`${s.id}:${d.id}`]; return `<td class="num">${pb ? `${score7(pb.score)} <small>${gradeOf(pb.score)}${pb.fullCombo ? ' FC' : ''}</small>` : '—'}</td>`; }).join('')}</tr>`).join('');
  // 成就：金色实心点 = 已解锁（带解锁日期），空心圈 = 未解锁；隐藏成就解锁前不显示名字
  const achDate = ms => `<time data-no-i18n>${esc(new Date(ms).toLocaleDateString(I18N.lang, { year:'numeric', month:'short', day:'numeric' }))}</time>`;
  const achRows = ACH.LIST.map(a => { const on = achv.includes(a.id); return `<li class="${on ? 'on' : ''}"><b>${on || !a.hidden ? esc(a.name) : '？？？'}</b><span>${on || !a.hidden ? esc(a.desc) : '隐藏成就'}</span>${on && achvAt[a.id] ? achDate(achvAt[a.id]) : ''}</li>`; }).join('');
  const achPct = Math.round(100 * achv.filter(id => ACH.IDS.includes(id)).length / ACH.LIST.length);
  // 回想（P16-R1，先生 2026-11-30 选定）：5 张章节卡竖排，用章节卡的专用背景和连笔标题；还没走到的章节是不剧透的占位卡
  const reached = i => i < Math.max(progress.maxStage, run.currentStage + (run.completed ? 1 : 0)) || (i === 0 && read.size);
  const anyReplay = stages.some((s, i) => reached(i));
  const replays = !anyReplay ? '' : stages.map((s, i) => {
    const cc = `--cc:${s.color}`;
    if (!reached(i)) return `<div class="rc lock" style="${cc}" aria-hidden="true"><span class="rc-q">?</span><span class="rc-m"><i></i><b>${esc(s.chapter)}</b><small>未抵达</small></span></div>`;
    const bg = A.has(`assets/chapter/card_${s.id}.webp`) ? `background-image:url('assets/chapter/card_${s.id}.webp');` : '';
    const lang = I18N.lang, art = lang === 'zh-CN' ? `assets/chapter/title_${s.id}.png` : lang === 'zh-TW' ? `assets/chapter/title_${s.id}.zh-TW.png` : '';
    const title = art && A.has(art) ? `<img class="rc-art" src="${art}" alt="">` : `<span class="rc-title${/^(zh|ja)/.test(lang) ? ' v' : ''}">${esc(s.title)}</span>`;
    const place = esc(t(s.place || '').split('·')[0].trim());
    return `<button type="button" class="rc" data-replay="${i}" style="${cc};${bg}">${title}${title.startsWith('<img') ? `<span class="rc-sr">${esc(s.title)}</span>` : ''}<span class="rc-m"><i></i><b>${esc(s.chapter)}</b><small><span>第 ${s.day} 天</span> · <span data-no-i18n>${place}</span></small></span></button>`;
  }).join('');
  // CG：列出全部格子；看过的显示缩略图与所在章节，没看过的是不剧透的占位格
  const cgSeenN = CG_ALL.filter(id => cgSeen.has(id)).length;
  const cgs = CG_ALL.map(id => { if (!cgSeen.has(id)) return '<figure class="cg-thumb locked"><div class="cg-lock" aria-hidden="true"></div><figcaption>？？？</figcaption></figure>';
    const src = A.cgPath(id); return `<figure class="cg-thumb"${src ? ` data-cg="${id}" tabindex="0" role="button" aria-label="${esc(cgCaption(id))}"` : ''}>${src ? `<img src="${src}" alt="" loading="lazy" />` : '<div class="cg-missing">CG 素材未收录</div>'}<figcaption>${esc(cgCaption(id))}</figcaption></figure>`; }).join('');
  // 侧边栏分类（V0.9，REDESIGN A1 / A5）：一次只显示一类，不再三栏 × 两排挤在一页里
  const sec = {
    replay:['回想', '', `<div class="replays">${replays || '<p class="empty">还没有可以回放的剧情。</p>'}</div>`],
    cg:['CG', `${cgSeenN} / ${CG_ALL.length}`, `<div class="cg-grid">${cgs}</div>`],
    cards:['卡册', '', ''],
    achv:['成就', `${achv.length} / ${ACH.LIST.length}`, `<div class="achv-meter" aria-hidden="true"><i style="width:${achPct}%"></i></div><ul class="achv">${achRows}</ul>`],
    ends:['抵达过的结局', `${ends.length} / 2`, ends.length ? `<ul class="ends">${ends.join('')}</ul>` : '<p class="empty">还没有抵达任何结局。</p>'],
    songs:['曲目记录', '', songs ? `<table><thead><tr><th>曲目</th>${D.DIFFICULTIES.map(d => `<th>${d.label}</th>`).join('')}</tr></thead><tbody>${songs}</tbody></table>` : '<p class="empty">还没有演奏记录。</p>'],
    music:['音乐', `${MUSIC.filter(m => heard.has(m.key)).length} / ${MUSIC.length}`, musicRows()],
    facts:['足迹', '', `<ul class="facts"><li><span>完成的周目</span><b>${seen.happy + seen.bad}</b></li><li><span>读过的台词</span><b>${read.size}</b></li><li><span>本周目有效用时</span><b>${fmt(run.totalEffectiveMs)}</b></li></ul>`]
  };
  { const g = hcGrid(); sec.cards[1] = `${HC.length} / ${HC_TOTAL}`; sec.cards[2] = `<div class="hc-eps">${g}</div>`; }
  const keys = Object.keys(sec); if (!keys.includes(arcTab)) arcTab = 'replay'; arcShown = arcTab;
  $('archiveBody').innerHTML = `<nav class="side-nav" role="tablist" aria-label="档案分类" style="--at:${keys.indexOf(arcTab)}">${keys.map(k => `<button type="button" role="tab" id="arc-tab-${k}" aria-controls="arc-sec-${k}" data-arc="${k}" class="${k === arcTab ? 'on' : ''}${k === 'music' && roomNow ? ' playing' : ''}" aria-selected="${k === arcTab}" tabindex="${k === arcTab ? 0 : -1}"><span>${sec[k][0]}</span>${sec[k][1] ? `<small data-no-i18n>${sec[k][1]}</small>` : ''}</button>`).join('')}<i class="side-ind" aria-hidden="true"></i></nav>`
    + `<div class="arc-panel glass">${keys.map(k => `<section class="arc-sec${k === 'music' ? ' music-room' : ''}${k === arcTab ? ' on' : ''}" id="arc-sec-${k}" aria-labelledby="arc-tab-${k}" data-arc="${k}" role="tabpanel"><h3>${sec[k][0]}${sec[k][1] ? ` <small data-no-i18n>${sec[k][1]}</small>` : ''}</h3>${sec[k][2]}</section>`).join('')}</div>`;
  navKeys($('archiveBody').querySelector('.side-nav'));
}
let arcTab = 'replay';
function setArcTab(k, focus){
  arcTab = k; const nav = $('archiveBody').querySelector('.side-nav'); if (!nav) return;
  const keys = [...nav.querySelectorAll('[data-arc]')].map(b => b.dataset.arc); nav.style.setProperty('--at', keys.indexOf(k));
  nav.querySelectorAll('[data-arc]').forEach(b => { const on = b.dataset.arc === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
  const p = $('archiveBody').querySelector('.arc-panel'); if (p) arcScroll.set(arcShown, p.scrollTop);
  $('archiveBody').querySelectorAll('.arc-sec').forEach(x => x.classList.toggle('on', x.dataset.arc === k));
  arcShown = k; if (p) p.scrollTop = arcScroll.get(k) || 0;   // 计划 S12：切回长列表时回到上次看的位置
}
const arcScroll = new Map(); let arcShown = 'replay';
$('archiveBody').addEventListener('click', e => {
  const tab = e.target.closest('.side-nav [data-arc]'); if (tab){ if (tab.dataset.arc !== arcTab){ setArcTab(tab.dataset.arc); Au.sfx('page'); } return; }
  const b = e.target.closest('[data-replay]'); if (b){ Au.room(null); roomNow = null; replayStory(Number(b.dataset.replay)); return; }
  const m = e.target.closest('[data-track]'); if (m) playRoom(m.dataset.track);
  const c = e.target.closest('[data-cg]'); if (c) openCg(c.dataset.cg, c);
});
$('archiveBody').addEventListener('keydown', e => { const c = e.target.closest && e.target.closest('[data-cg]'); if (c && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); openCg(c.dataset.cg, c); } });
// ---------- 档案「卡册」（2026-12-01 先生）：30 张场景 + 29 张汐的服装 CG 做成的闪卡，参考 RuiC-card-skill / holo-card-studio 的交互原则。
// 平时是珠光卡，倾斜时才出现全息光泽（和选曲页的全息卡同一规则）；鼠标跟随 ±24°，拖动 ±40°，阻尼追随；停手后轻摆；可翻面。低演出模式：不轻摆、光泽减弱。
// 小剧场支线（2026-12-02 先生）：卡按 src/theater-data.js 分成 14 话，剧情走到对应位置（跨周目的 progress.maxStage，或抵达过的结局）才解锁；编号按话的顺序固定，没解锁的卡也占着编号
// 退路：没有写进任何一话的卡（以后新加的卡、或 theater-data.js 没读到）放进最后一组「其他」，直接可见，不会凭空消失
const TH_EPS = (() => { const eps = [...(window.ShioTheater || [])], has = new Set(eps.flatMap(e => e.cards)), rest = (window.ShioCards || []).filter(c => !has.has(c.id)).map(c => c.id);
  if (rest.length) eps.push({ id:'th-rest', title:'其他', unlock:{ stage:0 }, cards:rest }); return eps; })();
const TH = TH_EPS.map((ep, n) => ({ ...ep, n:n + 1, cards:ep.cards.map(id => (window.ShioCards || []).find(c => c.id === id)).filter(c => c && A.has(`assets/cards/${c.id}.webp`)) }));   // 只列图片真的在的卡
TH.flatMap(ep => ep.cards).forEach((c, i) => { c.no = i + 1; });
const HC_TOTAL = TH.reduce((a, ep) => a + ep.cards.length, 0);
const thOpen = ep => ep.unlock.ending ? !!seen[ep.unlock.ending] : progress.maxStage >= ep.unlock.stage;
const thHint = ep => ep.unlock.ending ? t('抵达某个结局之后') : t('「{ch}」开始后', { ch:t(stages[ep.unlock.stage].chapter) });
let HC = [];
function hcGrid(){
  HC = TH.filter(thOpen).flatMap(ep => ep.cards);
  return TH.map(ep => { const open = thOpen(ep), head = `<h4 class="hc-ep${open ? '' : ' locked'}"><span class="num">${t('第 {n} 话', { n:ep.n })}</span><b>${open ? esc(t(ep.title)) : '？？？'}</b><small>${open ? `${ep.cards.length}` : esc(thHint(ep))}</small></h4>`;
    return head + `<div class="hc-grid">${ep.cards.map(c => open ? `<button type="button" class="hc-thumb" data-hc="${HC.indexOf(c)}" style="background-image:url('assets/cards/th/${c.id}.jpg')" aria-label="${esc(t(c.title))}"><span class="hc-cap"><b>${esc(t(c.title))}</b><span class="num">No.${String(c.no).padStart(2, '0')}</span></span></button>`
      : `<div class="hc-thumb locked" aria-hidden="true"><span class="hc-cap"><b>？？？</b><span class="num">No.${String(c.no).padStart(2, '0')}</span></span></div>`).join('')}</div>`; }).join('');
}
let hcAt = 0, hcFrom = null, hcRaf = 0, hcRX = 0, hcRY = 0, hcTX = 0, hcTY = 0, hcBase = 0, hcDrag = null, hcMove = 0, hcLast = 0;
// 角度：hcBase 是当前停靠的面（0 正面 / 180 背面，可以累积转很多圈），hcTX / hcTY 是在这个面上的倾斜。
// 鼠标悬停：±35° / ±25°；拖动：左右可以一直转（看得到卡的厚度和背面），上下 ±55°；松手后停到最近的一面。
function openHc(i, from){ if (!HC.length) return; hcFrom = from || document.activeElement; $('hcView').hidden = false; stageEl.classList.add('hc-open'); showHc(i); Au.sfx('ok'); setTimeout(() => $('hcClose').focus(), 30); if (!hcRaf){ hcLast = performance.now(); hcRaf = requestAnimationFrame(hcFrame); } }
function showHc(i){
  hcAt = (i + HC.length) % HC.length; const c = HC[hcAt], img = $('hcImg');
  img.src = `assets/cards/${c.id}.webp`; $('hcTitle').textContent = t(c.title);
  $('hcCard').style.setProperty('--hc-img', `url('${new URL(`assets/cards/th/${c.id}.jpg`, document.baseURI).href}')`);   // 侧边很窄，用缩略图就够；变量里的 url() 按样式表位置解析，所以写成绝对地址（soak 测试 2026-12-02 发现之前 404）
  const no = `${c.kind === 'scene' ? t('场景') : t('汐')} · No.${String(c.no).padStart(2, '0')} / ${HC_TOTAL}`; $('hcNo').textContent = no; $('hcBackNo').textContent = no;
  hcBase = Math.round(hcBase / 360) * 360; $('hcCard').classList.remove('in'); void $('hcCard').offsetWidth; $('hcCard').classList.add('in');
}
function closeHc(){ $('hcView').hidden = true; stageEl.classList.remove('hc-open'); cancelAnimationFrame(hcRaf); hcRaf = 0; Au.sfx('back'); try { hcFrom?.focus(); } catch {} }
function hcFrame(now){
  hcRaf = requestAnimationFrame(hcFrame);
  const dt = Math.min((now - hcLast) / 1000, .06); hcLast = now; const low = settings.reduceEffects;
  if (!hcDrag && now - hcMove > 1500 && !low){ const tt = now / 1000; hcTY = Math.sin(tt * .42) * 6; hcTX = Math.sin(tt * .53) * 3.5; }
  const k = 1 - Math.exp(-dt * (hcDrag ? 14 : 7)); hcRX += (hcTX - hcRX) * k; hcRY += (hcBase + hcTY - hcRY) * k;
  const el = $('hcCard'), off = ((hcRY % 180) + 270) % 180 - 90, tilt = Math.max(0, Math.min(1, (Math.hypot(hcRX, off) - 8) / 30));
  el.style.setProperty('--rx', `${hcRX.toFixed(2)}deg`); el.style.setProperty('--ry', `${hcRY.toFixed(2)}deg`);
  el.style.setProperty('--tilt', (low ? tilt * .4 : tilt).toFixed(3)); el.style.setProperty('--mx', `${(50 + off * 1.3).toFixed(1)}%`); el.style.setProperty('--my', `${(45 - hcRX * 1.3).toFixed(1)}%`);
}
$('hcStage').addEventListener('pointerdown', e => { hcDrag = [e.clientX, e.clientY]; $('hcStage').setPointerCapture(e.pointerId); hcMove = performance.now(); hcBase += hcTY; hcTY = 0; });
$('hcStage').addEventListener('pointermove', e => {
  const r = $('hcStage').getBoundingClientRect(), u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height;
  if (hcDrag){ hcBase += (e.clientX - hcDrag[0]) * .45; hcTX = Math.max(-55, Math.min(55, hcTX - (e.clientY - hcDrag[1]) * .4)); hcDrag = [e.clientX, e.clientY]; }
  else { hcTY = (u - .5) * 70; hcTX = -(v - .5) * 50; }
  hcMove = performance.now();
});
const hcRelease = () => { if (!hcDrag) return; hcDrag = null; hcBase = Math.round(hcBase / 180) * 180; hcTX *= .4; };   // 松手：停到最近的一面
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => $('hcStage').addEventListener(ev, hcRelease));
$('hcStage').addEventListener('pointerleave', () => { hcMove = 0; });
$('hcStage').addEventListener('dblclick', () => { hcBase += 180; });
$('hcPrev').onclick = () => { showHc(hcAt - 1); Au.sfx('move'); }; $('hcNext').onclick = () => { showHc(hcAt + 1); Au.sfx('move'); };
$('hcFlip').onclick = () => { hcBase += 180; Au.sfx('move'); }; $('hcClose').onclick = closeHc;
$('hcView').addEventListener('click', e => { if (e.target === $('hcView')) closeHc(); });
document.addEventListener('keydown', e => {
  if ($('hcView').hidden) return;
  if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); closeHc(); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight'){ e.preventDefault(); e.stopPropagation(); showHc(hcAt + (e.key === 'ArrowLeft' ? -1 : 1)); Au.sfx('move'); }
  else if (e.key === 'ArrowUp' || e.key === 'ArrowDown'){ e.preventDefault(); e.stopPropagation(); hcTX += e.key === 'ArrowUp' ? 8 : -8; hcMove = performance.now(); }   // 键盘 / 手柄：↑↓ 倾斜，F 翻面
  else if (e.key === 'f' || e.key === 'F'){ e.preventDefault(); hcBase += 180; }
  else if (e.key === 'Tab'){ const f = [...$('hcView').querySelectorAll('button:not([hidden])')], at = f.indexOf(document.activeElement); e.preventDefault(); f[(at + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); }
}, true);
$('archiveBody').addEventListener('click', e => { const b = e.target.closest('[data-hc]'); if (b) openHc(Number(b.dataset.hc), b); });
// 卡册缩略图（先生 2026-12-02：缩略图也要倾斜与厚度）：悬停时朝指针倾斜 ±14° / ±10°，侧边厚度跟着倾斜方向露出；低演出模式不倾斜
$('archiveBody').addEventListener('pointermove', e => {
  const b = e.target.closest('.hc-thumb'); if (!b || stageEl.classList.contains('reduce-fx')) return;
  const r = b.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
  b.style.setProperty('--ry', (x * 28).toFixed(2) + 'deg'); b.style.setProperty('--rx', (-y * 20).toFixed(2) + 'deg');
  b.style.setProperty('--ex', (-x * 2).toFixed(3)); b.style.setProperty('--ey', (1 - y * 1.6).toFixed(3));
  b.style.setProperty('--gx', ((x + .5) * 100).toFixed(1) + '%'); b.style.setProperty('--gy', ((y + .5) * 100).toFixed(1) + '%');
});
$('archiveBody').addEventListener('pointerout', e => { const b = e.target.closest('.hc-thumb'); if (b && !b.contains(e.relatedTarget)) for (const k of ['--rx', '--ry', '--ex', '--ey', '--gx', '--gy']) b.style.removeProperty(k); });
// ---------- 档案：CG 大图查看（计划 S12）：只列看过、且有图的 CG；← → 切换，Esc / B / 点空白处关闭，关闭后焦点回到原来的格子 ----------
let cgList = [], cgAt = 0, cgFrom = null;
function openCg(id, from){
  cgList = CG_ALL.filter(x => cgSeen.has(x) && A.cgPath(x)); cgAt = Math.max(0, cgList.indexOf(id)); if (!cgList.length) return;
  cgFrom = from || document.activeElement; $('cgView').hidden = false; showCg(0); Au.sfx('ok'); setTimeout(() => $('cgClose').focus(), 30);
}
function showCg(step){
  cgAt = (cgAt + step + cgList.length) % cgList.length; const id = cgList[cgAt], img = $('cgViewImg');
  img.classList.remove('in'); img.src = A.cgPath(id); void img.offsetWidth; img.classList.add('in');
  $('cgViewCap').textContent = t(cgCaption(id)); $('cgViewN').textContent = `${cgAt + 1} / ${cgList.length}`;
  $('cgPrev').hidden = $('cgNext').hidden = cgList.length < 2;
}
function closeCg(){ $('cgView').hidden = true; Au.sfx('back'); try { cgFrom?.focus(); } catch {} }
$('cgPrev').onclick = () => { showCg(-1); Au.sfx('move'); }; $('cgNext').onclick = () => { showCg(1); Au.sfx('move'); }; $('cgClose').onclick = closeCg;
$('cgView').addEventListener('click', e => { if (e.target === $('cgView') || e.target === $('cgViewImg')) closeCg(); });
document.addEventListener('keydown', e => {
  if ($('cgView').hidden) return;
  if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); closeCg(); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight'){ e.preventDefault(); e.stopPropagation(); showCg(e.key === 'ArrowLeft' ? -1 : 1); Au.sfx('move'); }
  else if (e.key === 'Tab'){ const f = [...$('cgView').querySelectorAll('button:not([hidden])')], at = f.indexOf(document.activeElement); e.preventDefault(); f[(at + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); }
}, true);
// ---------- 档案「音乐」栏：重听剧情里听过的 BGM 与插曲（没听过的显示「？？？」，不剧透） ----------
const BGM_NAMES = { morning:'清晨', daily:'日常', rain:'雨', dusk:'黄昏', night:'夜', spring:'春天', silence:'静默' };
const MUSIC = [...Object.entries(BGM_NAMES).map(([id, name]) => ({ key:`bgm:${id}`, kind:'bgm', id, name, group:'剧情 BGM' })),
  ...Object.entries(D.interludes).map(([no, il]) => ({ key:`il:${no}`, kind:'il', id:il.id, name:il.title, group:'插曲' }))];
let roomNow = null;
function musicRows(){
  const groups = [...new Set(MUSIC.map(m => m.group))];
  return groups.map(g => `<h4 class="music-sub">${esc(g)}</h4><ul class="music-list">${MUSIC.filter(m => m.group === g).map(m => heard.has(m.key)
    ? `<li><button type="button" class="music-track${roomNow === m.key ? ' on' : ''}" data-track="${m.key}" aria-pressed="${roomNow === m.key}"><i class="music-ico" aria-hidden="true"></i><span>${esc(m.name)}</span></button></li>`
    : '<li><span class="music-track locked"><i class="music-ico" aria-hidden="true"></i><span>？？？</span></span></li>').join('')}</ul>`).join('');
}
function playRoom(key){
  const m = MUSIC.find(x => x.key === key); if (!m || !heard.has(key)) return;
  if (roomNow === key){ roomNow = null; Au.room(null); Au.bgm(null); }   // 再点一下：停止
  else {
    roomNow = key; Au.preview(null);
    if (m.kind === 'bgm'){ Au.room(null); Au.bgm(m.id); } else { Au.bgm(null); if (!Au.room(m.id)) toast('这首插曲的正式乐曲还没有收录', 'warn'); }
  }
  const sec = document.querySelector('.music-room'); if (sec) sec.innerHTML = `<h3>${esc(t('音乐'))} <small>${MUSIC.filter(x => heard.has(x.key)).length} / ${MUSIC.length}</small></h3>${musicRows()}`;
  document.querySelector('.side-nav [data-arc="music"]')?.classList.toggle('playing', !!roomNow);   // 计划 S12：切到别的分类时也看得出正在试听
  document.querySelector(`[data-track="${key}"]`)?.focus();
}

function renderSettings(){
  const f = $('settingsForm');
  if (DESK) DESK.isFullscreen().then(v => { $('optFullscreen').checked = !!v; });
  const ls = $('optLang'); if (!ls.options.length) for (const [k, v] of Object.entries(I18N.LANGS)){ const o = document.createElement('option'); o.value = k; o.textContent = v; ls.append(o); }
  for (const el of f.elements){ if (!el.name) continue; if (el.type === 'checkbox') el.checked = !!settings[el.name]; else el.value = settings[el.name] ?? ''; }
  ls.value = I18N.lang;
  updateOutputs(); renderKeybinds(); renderPreview();
}
// ---------- 设置分页 ----------
function setTab(name){
  document.querySelectorAll('.set-tabs [data-tab]').forEach(b => { const on = b.dataset.tab === name; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  document.querySelectorAll('.set-panel').forEach(p => p.classList.toggle('on', p.dataset.tab === name));
  const nav = document.querySelector('.set-tabs'), tabs = [...nav.querySelectorAll('[data-tab]')]; nav.style.setProperty('--at', tabs.findIndex(b => b.dataset.tab === name));
  tabs.forEach(b => { b.tabIndex = b.dataset.tab === name ? 0 : -1; });
}
// 侧边栏（设置、档案）：↑ ↓ 切换分类，→ 进入右边的内容
document.addEventListener('keydown', e => {
  const nav = e.target.closest && e.target.closest('.side-nav'); if (!nav || !['ArrowUp', 'ArrowDown', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  e.preventDefault(); e.stopPropagation();
  const tabs = [...nav.querySelectorAll('[role=tab]')], at = tabs.indexOf(e.target);
  if (e.key === 'ArrowRight'){ const panel = nav.classList.contains('set-tabs') ? document.querySelector('.set-panel.on') : $('archiveBody').querySelector('.arc-sec.on'); panel?.querySelector('input,select,button,[tabindex]:not([tabindex="-1"])')?.focus(); return; }
  const nx = e.key === 'Home' ? tabs[0] : e.key === 'End' ? tabs[tabs.length - 1] : tabs[(at + (e.key === 'ArrowDown' ? 1 : tabs.length - 1)) % tabs.length]; nx.click(); nx.focus(); Au.sfx('move');
}, true);
document.querySelectorAll('.set-tabs [data-tab]').forEach(b => { b.onclick = () => setTab(b.dataset.tab); });
/** 设置、档案：PgUp / PgDn（手柄 LB / RB）在任何位置切换分类，不用先回到侧边栏（参考 Xbox 无障碍指南：肩键在各处一致地切换分页）。侧边栏底部标出这两个键 */
function navKeys(nav){ if (!nav || nav.querySelector('.nav-keys')) return; const d = document.createElement('div'); d.className = 'nav-keys'; d.setAttribute('aria-hidden', 'true'); d.append(keyMark('tabPrev'), keyMark('tabNext')); nav.append(d); }
navKeys(document.querySelector('.set-tabs'));
document.addEventListener('keydown', e => {
  if ((e.key !== 'PageUp' && e.key !== 'PageDown') || modalOpen() || !['settings', 'archive'].includes(screen)) return;
  const a = document.activeElement; if (keyWait || a?.tagName === 'TEXTAREA' || a?.tagName === 'SELECT' || (a?.tagName === 'INPUT' && !['range', 'checkbox'].includes(a.type))) return;   // 正在输入文字时不抢键；滑条、开关上照常切换
  const nav = document.querySelector(screen === 'settings' ? '.set-tabs' : '#archiveBody .side-nav'); if (!nav) return;
  e.preventDefault(); e.stopPropagation();
  const tabs = [...nav.querySelectorAll('[role=tab]')], at = tabs.findIndex(b => b.classList.contains('on'));
  const nx = tabs[(at + (e.key === 'PageDown' ? 1 : tabs.length - 1)) % tabs.length]; nx.click(); nx.focus(); Au.sfx('page');
}, true);
// ---------- 改键 ----------
const KEY_ACTIONS = [['lane0', '轨道 1'], ['lane1', '轨道 2'], ['lane2', '轨道 3'], ['lane3', '轨道 4'], ['sky', '天空音符'], ['arc', '音弧（按住）'], ['arcLeft', '音弧光标 ←'], ['arcRight', '音弧光标 →']];
const RESERVED_KEYS = ['escape', 'p', 'enter', 'tab', 'f11', 'f12', 'meta', 'contextmenu'];
const curKeys = () => window.RhythmEngine.normKeys(settings.keys);
const keyOf = (K, act) => act.startsWith('lane') ? K.lanes[+act.slice(4)] : K[act];
function setKeyOf(K, act, key){ if (act.startsWith('lane')) K.lanes[+act.slice(4)] = key; else K[act] = key; }
let keyWait = null;
function renderKeybinds(){
  const box = $('keybinds'), K = curKeys(), name = window.RhythmEngine.keyName; box.replaceChildren();
  for (const [act, label] of KEY_ACTIONS){
    const row = document.createElement('div'); row.className = 'kb-row';
    const b = document.createElement('button'); b.type = 'button'; b.dataset.act = act; b.textContent = keyWait === act ? '请按键…' : name(keyOf(K, act)); b.classList.toggle('wait', keyWait === act);
    b.onclick = () => { keyWait = keyWait === act ? null : act; renderKeybinds(); };
    row.innerHTML = `<span>${label}</span>`; row.append(b); box.append(row);
  }
  const r = document.createElement('button'); r.type = 'button'; r.className = 'btn text kb-reset'; r.textContent = '恢复默认按键';
  r.onclick = () => { settings.keys = null; keyWait = null; S.saveSettings(settings); renderKeybinds(); toast('已恢复默认按键', 'ok'); }; box.append(r);
}
window.addEventListener('keydown', e => {
  if (!keyWait || screen !== 'settings') return;
  e.preventDefault(); e.stopImmediatePropagation();
  const k = e.key.toLowerCase();
  if (k === 'escape'){ keyWait = null; renderKeybinds(); return; }
  if (RESERVED_KEYS.includes(k)){ toast(`${window.RhythmEngine.keyName(k)} 是保留键`, 'warn'); return; }
  const K = curKeys(), old = keyOf(K, keyWait), other = KEY_ACTIONS.map(a => a[0]).find(a => a !== keyWait && keyOf(K, a) === k);
  setKeyOf(K, keyWait, k); if (other) setKeyOf(K, other, old);   // 冲突时互换
  settings.keys = K; S.saveSettings(settings); Au.sfx('ok'); keyWait = null; renderKeybinds();
}, true);
// 滑条已填充的部分（V0.9 自定义滑条）：--fill = 当前值在范围里的百分比
const rangeFill = el => { const a = Number(el.min || 0), b = Number(el.max || 100); el.style.setProperty('--fill', `${b > a ? (100 * (Number(el.value) - a) / (b - a)) : 0}%`); };
document.addEventListener('input', e => { if (e.target.type === 'range') rangeFill(e.target); }, true);
function updateOutputs(){
  document.querySelectorAll('input[type=range]').forEach(rangeFill);
  $('settingsForm').querySelectorAll('output').forEach(o => { const v = settings[o.dataset.for], k = o.dataset.for;
    o.textContent = k === 'approach' ? `${Number(v).toFixed(1)}s` : k === 'offsetMs' ? `${v > 0 ? '+' : ''}${v} ms` : /^vol/.test(k) ? `${Math.round(v * 100)}%` : k === 'autoDelay' ? `${Number(v).toFixed(1)}s` : k === 'textScale' ? `${Math.round(v * 100)}%` : (Number(v) === 0 ? '立即' : v); });
}
/** 设置预览（游戏分页）：示例台词按当前的文字速度与文字大小逐字出现；音符按当前的音符速度落到判定线。改动立即反映 */
const PREVIEW_LINE = '海风里，夹着一段很轻、很轻的旋律。';   // 序章的旁白：不剧透，三种语言都已有译文
let previewTimer = 0;
function renderPreview(){
  const el = $('spText'); if (!el) return;
  clearTimeout(previewTimer);
  $('settingsForm').style.setProperty('--sp-dur', `${Number(settings.approach) || 2.1}s`);
  const full = t(PREVIEW_LINE), cps = Number(settings.textSpeed) || 0; let n = 0;
  if (!cps){ el.textContent = full; return; }
  const step = () => { if (screen !== 'settings') return; n++; el.textContent = full.slice(0, n); previewTimer = setTimeout(n < full.length ? step : renderPreview, n < full.length ? 1000 / cps : 2400); };
  el.textContent = ''; previewTimer = setTimeout(step, 350);
}
$('settingsForm').addEventListener('submit', e => e.preventDefault());
$('settingsForm').addEventListener('input', e => {
  const el = e.target; if (!el.name) return;
  if (el.name === 'lang'){ settings.lang = el.value; S.saveSettings(settings); save(); try { sessionStorage.setItem('shio.reopen', 'settings'); } catch {} location.reload(); return; }
  settings[el.name] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? Number(el.value) : el.value.slice(0, 12);
  S.saveSettings(settings); applySettings(); updateOutputs();
  if (el.name === 'textSpeed' || el.name === 'textScale' || el.name === 'approach') renderPreview();
});

/** 延迟校准：跟着节拍按空格，取平均偏差写入「判定偏移」。 */
function calibrate(){
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC){ toast('这个浏览器不支持音频校准', 'warn'); return; }
  const ctx = new AC(), beat = .6, N = 12, lat = ctx.outputLatency || ctx.baseLatency || 0, taps = [];
  const body = document.createElement('div'); body.innerHTML = '<p>听到节拍后，跟着每一下按 <kbd>空格</kbd>（或任意演奏键）。前四下用来适应，不计入结果。</p><p class="calib" id="calibState">准备……</p>';
  let t0 = 0, done = false;
  const finish = () => { done = true; window.removeEventListener('keydown', onKey, true); ctx.close().catch(() => {}); };
  const K = curKeys(), calibKeys = new Set([' ', K.sky, ...K.lanes]);
  const onKey = (e) => { if (!calibKeys.has(e.key.toLowerCase()) || done) return; e.preventDefault(); e.stopPropagation(); const t = ctx.currentTime - lat - t0, k = Math.round(t / beat); if (k >= 4 && k < N) taps.push(t - k * beat); body.querySelector('#calibState').textContent = `已记录 ${taps.length} / ${N - 4}`; };
  modal({ title:'延迟校准', body, closeable:false, actions:[{ text:'取消', action:() => { finish(); closeModal(); } }] });
  ctx.resume().then(() => {
    t0 = ctx.currentTime + .8; for (let i = 0; i < N; i++) Au.click(ctx, t0 + i * beat, i % 4 === 0);
    window.addEventListener('keydown', onKey, true);
    setTimeout(() => {
      if (done) return; finish();
      if (taps.length < 4){ modal({ title:'延迟校准', body:'<p>按键次数太少，没有得到结果。</p>', actions:[{ text:'关闭', kind:'primary', action:closeModal }] }); return; }
      const mean = taps.reduce((a, b) => a + b, 0) / taps.length, ms = Math.max(-150, Math.min(150, Math.round(mean * 1000 / 5) * 5));
      modal({ title:'延迟校准', body:`<p>${t(ms >= 0 ? '你的按键平均比节拍晚 <strong>{ms} ms</strong>。' : '你的按键平均比节拍早 <strong>{ms} ms</strong>。', { ms:Math.abs(ms) })}</p><p>${t('要把「判定偏移」设为 {ms} ms 吗？', { ms:`${ms > 0 ? '+' : ''}${ms}` })}</p>`, actions:[{ text:'不用了', action:closeModal }, { text:'应用', kind:'primary', action:() => { settings.offsetMs = ms; S.saveSettings(settings); renderSettings(); closeModal(); toast('判定偏移已更新', 'ok'); } }] });
    }, (.8 + N * beat + .4) * 1000);
  });
}

/** 谱面编辑器（EDITOR-001）：桌面开发版打开编辑器窗口；浏览器开发版在新标签页打开 editor.html。正式发行版不提供。 */
function showEditor(){
  if (DESK){ if (DESK.openEditor) DESK.openEditor(); return; }
  window.open('editor.html', '_blank');
}
function confirmWipe(){
  modal({ title:'删除全部存档？', body:'<p>当前周目、抵达过的结局、排行榜、个人最佳和设置都会被删除。<strong>这个操作无法撤销。</strong></p>',
    actions:[{ text:'取消', kind:'primary', action:closeModal }, { text:'全部删除', kind:'danger', action:() => { S.wipe(); location.reload(); } }] });
}

// =====================================================================
// 输入
// =====================================================================
$('dialog').addEventListener('click', () => story.advance());
$('btnLog').onclick = showLog;
$('btnAuto').onclick = () => story.setAuto(!story.auto);
$('btnSkipRead').onclick = () => story.setSkip(!story.skip);
$('btnHide').onclick = () => story.setHidden(true);
$('btnStoryMenu').onclick = storyMenu;
$('btnPause').onclick = pauseMenu;
$('endSkip').onclick = () => skipEndRoll(); document.querySelector('.screen[data-screen="ending"]').addEventListener('click', e => { if (endRoll && !e.target.closest('button')) skipEndRoll(); });
$('selBack').onclick = backFromSelect; $('selPlay').onclick = startFromSelect; $('selAccel').onclick = askAccelerate;
$('deckPrev').onclick = () => pick(sel.index - 1); $('deckNext').onclick = () => pick(sel.index + 1);
$('btnCalibrate').onclick = calibrate; $('btnEditor').onclick = showEditor; $('btnWipe').onclick = confirmWipe;
$('btnEditor').hidden = (!!DESK && !DESK.openEditor) || ANDROID;   // 发行版与安卓版不显示开发工具
if (DESK){
  $('optFullscreen').closest('label').hidden = false;
  $('optFullscreen').onchange = e => { DESK.setFullscreen(e.target.checked); };
  DESK.onChartsUpdated?.(() => toast('谱面已更新：之后开始的演奏会使用新谱面（时间轴改动需重启游戏）', 'ok'));
}
document.querySelectorAll('[data-back]').forEach(b => b.onclick = goBack);
$('rankKind').onclick = e => { const v = e.target.closest('button')?.dataset.v; if (v){ rankState.kind = v; renderRank(); } };
$('rankMode').onclick = e => { const v = e.target.closest('button')?.dataset.v; if (v){ rankState.mode = v; renderRank(); } };
$('rankSource').onclick = e => { const v = e.target.closest('button')?.dataset.v; if (v){ rankState.online = v === 'online'; renderRank(); } };
$('rankStage').onchange = e => { rankState.stage = Number(e.target.value); renderRank(); };
$('modalLayer').addEventListener('pointerdown', e => { if (e.target === $('modalLayer') && modalCloseable) closeModal(); });
stageEl.addEventListener('contextmenu', e => { if (screen === 'story'){ e.preventDefault(); story.setHidden(!story.hidden); } });
stageEl.addEventListener('click', e => { if (screen === 'story' && story.hidden && !e.target.closest('button')) story.setHidden(false); });

window.addEventListener('keydown', e => {
  const k = e.key, typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
  if (modalOpen()){
    if (k === 'Escape'){ if (screen === 'play' && engine.paused) resumePlay(); else if (modalCloseable) closeModal(); }
    return;
  }
  if (screen === 'ending' && endRoll){ if (!e.repeat && (k === 'Enter' || k === ' ' || k === 'Escape')){ e.preventDefault(); skipEndRoll(); } return; }
  if (screen === 'play'){ if (k === 'Escape' || k.toLowerCase() === 'p'){ e.preventDefault(); pauseMenu(); } return; }
  if (screen === 'story'){
    if (document.activeElement?.closest('#choices')) return;   // 选项按钮自己处理 Enter / 空格 / ↑ ↓
    if (k === 'Enter' || k === ' '){ e.preventDefault(); story.advance(); }
    else if (k === 'Control' && !e.repeat) story.setSkip(true);
    else if (k.toLowerCase() === 'a') story.setAuto(!story.auto);
    else if (k.toLowerCase() === 'l') showLog();
    else if (k.toLowerCase() === 'h') story.setHidden(!story.hidden);
    else if (k === 'Escape'){ if (story.hidden) story.setHidden(false); else storyMenu(); }
    return;
  }
  if (screen === 'select'){
    if (k === 'ArrowLeft'){ e.preventDefault(); pick(sel.index - 1); }
    else if (k === 'ArrowRight'){ e.preventDefault(); pick(sel.index + 1); }
    else if (k === 'ArrowUp' || k === 'ArrowDown'){ e.preventDefault(); if (!known(sel.index)) return; const ids = D.DIFFICULTIES.map(d => d.id), at = ids.indexOf(sel.diff); setDiff(ids[Math.max(0, Math.min(ids.length - 1, at + (k === 'ArrowUp' ? 1 : -1)))]); }
    else if (k === 'Enter' && document.activeElement?.tagName !== 'BUTTON'){ e.preventDefault(); startFromSelect(); }
    else if (k === 'Escape'){ Au.sfx('back'); backFromSelect(); }
    return;
  }
  if (screen === 'title' && (k === 'ArrowDown' || k === 'ArrowUp')){
    e.preventDefault();
    const items = [...$('titleMenu').querySelectorAll('button:not(:disabled)')], at = items.indexOf(document.activeElement);
    items[(at < 0 ? 0 : at + (k === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus(); Au.sfx('move');
    return;
  }
  if (screen === 'chapter' && (k === 'ArrowLeft' || k === 'ArrowRight')){ e.preventDefault(); Au.sfx('page'); renderChapter(Math.max(0, Math.min(stages.length - 1, chSel + (k === 'ArrowRight' ? 1 : -1)))); return; }
  if (k === 'Escape' && !typing && ['chapter', 'rank', 'archive', 'settings'].includes(screen)){ Au.sfx('back'); goBack(); }
});
window.addEventListener('keyup', e => { if (e.key === 'Control' && screen === 'story') story.setSkip(false); });
/** 安卓返回键（mobile/ 的 MainActivity 调用）：等同 Esc（暂停、关闭弹层、返回上一页）。在标题画面返回 false，交给系统退到后台 */
if (ANDROID) window.shioBack = () => {
  if (screen === 'title' && !modalOpen()) return false;
  window.dispatchEvent(new KeyboardEvent('keydown', { key:'Escape', bubbles:true, cancelable:true }));
  return true;
};

// ---------- 启动 ----------
window.addEventListener('error', e => { console.error(e.error || e.message); DESK?.log?.('error', `${e.message} @ ${e.filename}:${e.lineno}:${e.colno}\n${e.error && e.error.stack || ''}`); toast('发生了一个错误。进度已自动保存，可以回到标题后继续。', 'warn'); });
window.addEventListener('unhandledrejection', e => { console.error(e.reason); DESK?.log?.('rejection', String(e.reason && e.reason.stack || e.reason)); });
window.addEventListener('beforeunload', () => { if (screen === 'play' && engine.active && play?.mode === 'story'){ R.addAttemptTime(run, engine.abort()); save(); } });
applySettings(); bumpProgress(); save(); checkAchievements(true);
I18N.observe(stageEl); document.title = t('汐声 · SHIO / LAST MELODY');
{ const lp = A.logoPath(); if (lp){ const h = document.querySelector('.title-head'); h.classList.add('has-art'); h.querySelector('.logo').innerHTML = `<img src="${lp}" alt="汐声 SHIO · Last Melody">`; } }   // 正式字标（含拉丁文字）
renderTitle();
try { if (sessionStorage.getItem('shio.reopen') === 'settings'){ sessionStorage.removeItem('shio.reopen'); openPage('settings'); } } catch {}
// Steam Deck：屏幕键盘输入名字、打上 .deck 标记（样式可据此放大触控目标）
let steamInfo = null;
DESK?.steam?.info().then(i => { steamInfo = i; if (i && i.deck) stageEl.classList.add('deck'); }).catch(() => {});
document.querySelector('input[name="playerName"]')?.addEventListener('focus', async e => {
  if (!steamInfo?.deck) return;
  const v = await DESK.steam.textInput('你的名字', e.target.value, 12);
  if (v != null){ e.target.value = v.slice(0, 12); e.target.dispatchEvent(new Event('input', { bubbles:true })); }
});
if (DESK?.openLogFolder){ $('btnLogs').hidden = false; $('btnLogs').onclick = () => DESK.openLogFolder(); }
if (window.ShioInput) window.ShioInput.isPlaying = () => screen === 'play' && engine.active && !engine.paused && !modalOpen();
window.__shio = { get run(){ return run; }, get screen(){ return screen; }, get clock(){ return engine.clockSource; }, get engine(){ return engine; } };   // 只读调试句柄（E2E 测试用）
// =====================================================================
// 选曲卡片的立体手感（2026-12-01 先生：卡片转动优化；参考 RuiC-card-skill 与 holo-card-studio 的交互原则，MIT，未拷贝代码）：
// 1) 当前卡跟着鼠标倾斜（±9° / ±7°），目标值用指数阻尼追随（1 - e^(-dt·8)），不是直接跳到位；
// 2) 鼠标停下 1.5 秒后进入很轻的待机摆动（两条不同频率的正弦），用键盘 / 手柄时也有；
// 3) 一层跟着鼠标位置走的柔光（--mx / --my），倾斜越大投影越往反方向偏；
// 4) 状态标签浮在卡面之上（translateZ），倾斜时有一点前后层次。低演出模式全部关闭。
// =====================================================================
(function cardTilt(){
  const deck = $('deck'); if (!deck) return;
  let tx = 0, ty = 0, gx = 0, gy = 0, mx = 50, my = 50, lastMove = 0, last = performance.now(), raf = 0, cur = null, switchAt = 0;
  const reset = (c) => { if (!c) return; c.classList.remove('tilting'); ['--tx', '--ty', '--mx', '--my', '--sx', '--sy', '--tilt'].forEach(k => c.style.removeProperty(k)); };
  deck.addEventListener('pointermove', e => {
    const c = deck.querySelector('.card.on'); if (!c) return;
    const r = c.getBoundingClientRect(), u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height;
    const near = u > -.25 && u < 1.25 && v > -.25 && v < 1.25;   // 指针在当前卡附近才跟随
    if (!near){ gx = gy = 0; return; }
    gy = Math.max(-1, Math.min(1, (u - .5) * 2)) * 13; gx = -Math.max(-1, Math.min(1, (v - .5) * 2)) * 10;
    mx = Math.round(Math.max(0, Math.min(1, u)) * 100); my = Math.round(Math.max(0, Math.min(1, v)) * 100); lastMove = performance.now();
  });
  deck.addEventListener('pointerleave', () => { gx = gy = 0; lastMove = 0; });
  function frame(now){
    raf = 0;
    if (screen !== 'select' || settings.reduceEffects){ reset(cur); cur = null; tx = ty = 0; return; }
    const c = deck.querySelector('.card.on');
    if (c !== cur){ reset(cur); cur = c; tx = ty = 0; switchAt = now; }   // 换卡时从正面开始，不把上一张的角度带过去
    if (c && now - switchAt < 520){ last = now; raf = requestAnimationFrame(frame); return; }   // 等滑动过渡（0.5 秒）走完再接管 transform，换卡不会一下子跳过去
    if (c){
      const dt = Math.min((now - last) / 1000, .06); last = now;
      let ax = gx, ay = gy;
      if (now - lastMove > 1500){ const t = now / 1000; ax = Math.sin(t * .53) * 2.2; ay = Math.sin(t * .42) * 3.4; }   // 待机摆动
      const k = 1 - Math.exp(-dt * 8); tx += (ax - tx) * k; ty += (ay - ty) * k;
      c.classList.add('tilting');
      c.style.setProperty('--tx', `${tx.toFixed(2)}deg`); c.style.setProperty('--ty', `${ty.toFixed(2)}deg`);
      c.style.setProperty('--mx', `${now - lastMove > 1500 ? 50 + ty * 4 : mx}%`); c.style.setProperty('--my', `${now - lastMove > 1500 ? 40 - tx * 4 : my}%`);
      c.style.setProperty('--tilt', Math.max(0, Math.min(1, (Math.hypot(tx, ty) - 3.5) / 8)).toFixed(3));   // 倾斜程度 0–1：待机轻摆（≤3.5°）时为 0，全息卡只在真正倾斜时出彩
      c.style.setProperty('--sx', `${(-ty * .12).toFixed(2)}em`); c.style.setProperty('--sy', `${(1 + tx * .08).toFixed(2)}em`);
    } else last = now;
    raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf){ last = performance.now(); raf = requestAnimationFrame(frame); } };
  new MutationObserver(() => { if (screen === 'select') kick(); }).observe(document.getElementById('stage') || document.body, { attributes:true, attributeFilter:['data-screen'] });
  deck.addEventListener('pointerenter', kick); kick();
})();
})();
