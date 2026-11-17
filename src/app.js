/*
 * 《汐声》客户端控制器 · UI 0.2
 * 画面：标题 → 剧情 → 关卡准备 → 演奏 → 结算 → …… → 终曲 → 结局；旁支：旅程 / 排行榜 / 设置 / 谱面编辑（开发）。
 * 所有周目与结局逻辑只经由 ShioRules（rules.js）。本文件不自行判定结局。
 */
(function(){
'use strict';
const R = window.ShioRules, D = window.ShioData, A = window.ShioAssets, stages = D.stages;
const $ = id => document.getElementById(id);
const stageEl = $('stage');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const store = {
  get(k, fallback){ try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const params = new URLSearchParams(location.search);
const DEV_AUTOPLAY = params.get('autoplay') === '1';

// ---------- 持久化状态 ----------
let fastLog = store.get('shio.fastlog.v1', {}); if (!fastLog || typeof fastLog !== 'object' || Array.isArray(fastLog)) fastLog = {};
let run = R.loadRun(store.get('shio.run.v2', null), fastLog) || R.loadRun(store.get('shio.run.v1', null), fastLog) || R.createRun();
let rank = store.get('shio.rank.v1', { total:[], single:[] });
if (!rank || !Array.isArray(rank.total) || !Array.isArray(rank.single)) rank = { total:[], single:[] };
const SETTINGS_DEFAULT = { playerName:'我', approach:2.1, offsetMs:0, volume:.8, textSpeed:40, autoDelay:1.6, reduceEffects:false };
let settings = { ...SETTINGS_DEFAULT, ...store.get('shio.settings.v1', {}) };
let seen = store.get('shio.endings.v1', { happy:0, bad:0, last:null }); if (!seen || typeof seen !== 'object') seen = { happy:0, bad:0, last:null };
let readSet = new Set(store.get('shio.read.v1', []));

function save(){
  run.lastSavedAt = new Date().toISOString();
  store.set('shio.run.v2', run); store.set('shio.fastlog.v1', fastLog); store.set('shio.rank.v1', rank);
}
const saveSettings = () => store.set('shio.settings.v1', settings);
const saveRead = () => store.set('shio.read.v1', [...readSet].slice(-2000));

// ---------- 会话状态 ----------
let screen = 'title', returnTo = 'title';
let customCharts = {};
let retryCount = 0;
let playAccelerated = false;
let currentSceneId = null;
const story = { stage:0, i:0, line:null, typing:false, typeTimer:0, autoTimer:0, auto:false, skip:false, log:[] };
const engine = new window.RhythmEngine($('rhythmCanvas'));

// ---------- 工具 ----------
function fmt(ms){ const t = Math.floor(Math.max(0, ms) / 1000), s = t % 60, m = Math.floor(t / 60) % 60, h = Math.floor(t / 3600); return (h ? `${String(h).padStart(2, '0')}:` : '') + `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`; }
const pct = () => Math.floor(run.currentStage / stages.length * 100);
const daysLeft = (s) => Math.max(0, 121 - s.day);
const pad3 = n => String(n).padStart(3, '0');
function hanNum(n){ const d = '零一二三四五六七八九'; if (n < 10) return d[n]; if (n < 20) return '十' + (n % 10 ? d[n % 10] : ''); if (n < 100) return d[Math.floor(n / 10)] + '十' + (n % 10 ? d[n % 10] : ''); const r = n % 100; return d[Math.floor(n / 100)] + '百' + (r === 0 ? '' : r < 10 ? '零' + d[r] : (r < 20 ? '一' : '') + hanNum(r)); }   // 竖排用汉字数字（1–999）
const playerName = () => (settings.playerName || '').trim() || '我';
let toastTimer = 0;
function toast(msg){ const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200); }
function applySettingsClasses(){ stageEl.classList.toggle('reduce-fx', !!settings.reduceEffects); }

function show(name){
  screen = name; stageEl.dataset.screen = name;
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.dataset.screen === name));
  if (name !== 'ending') stageEl.classList.remove('ending-happy', 'ending-bad');
}
const DARK_SCENES = new Set(['summer-night', 'stage-finale', 'empty-room']);
function tide(el, day, label){
  const x = Math.max(0, Math.min(1, (day - 1) / 119)) * 100;
  el.innerHTML = `<div class="tide-ticks"></div><i class="tide-fill" style="width:${x}%"></i><b class="tide-now ${x < 8 ? 'l' : x > 92 ? 'r' : ''}" style="left:${x}%">${label ? `<span>${esc(label)}</span>` : ''}</b>`;
}
function setScene(id){ stageEl.dataset.tone = DARK_SCENES.has(id) ? 'dark' : 'light'; if (id === currentSceneId) return; currentSceneId = id; A.buildSceneLayers($('bg'), id); }
function setSprite(spec){
  const el = $('sprite');
  if (!spec){ el.classList.remove('on'); return; }
  el.classList.add('swap'); A.renderSprite(el, spec); el.classList.add('on');
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('swap')));
}

// ---------- 界面音效（WebAudio 合成，无素材） ----------
let uiAudio = null, lastHover = null;
function sfx(kind){
  const vol = Number(settings.volume); if (!(vol > 0)) return;
  try {
    uiAudio = uiAudio || new (window.AudioContext || window.webkitAudioContext)();
    if (uiAudio.state !== 'running'){ uiAudio.resume().catch(() => {}); return; }
    const t = uiAudio.currentTime, o = uiAudio.createOscillator(), g = uiAudio.createGain();
    const [f0, f1, dur, amp] = kind === 'ok' ? [660, 990, .12, .05] : kind === 'back' ? [520, 390, .1, .04] : [1320, 1320, .035, .02];
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(amp * vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(uiAudio.destination); o.start(t); o.stop(t + dur + .02);
  } catch {}
}
stageEl.addEventListener('click', e => { const b = e.target.closest('button'); if (b && screen !== 'play') sfx(b.matches('[data-back], .prep-back') ? 'back' : 'ok'); });
stageEl.addEventListener('mouseover', e => { const b = e.target.closest('button'); if (b && b !== lastHover && screen !== 'play') sfx('move'); lastHover = b; });

// ---------- 弹层 ----------
let modalCloseable = true;
function modal({ eyebrow = '', title = '', body = '', actions = [], wide = false, closeable = true }){
  $('modalEyebrow').textContent = eyebrow; $('modalTitle').textContent = title;
  const b = $('modalBody'); b.replaceChildren(); if (typeof body === 'string') b.innerHTML = body; else if (body) b.append(body);
  const zone = $('modalActions'); zone.replaceChildren();
  actions.forEach(a => { const btn = document.createElement('button'); btn.className = `btn ${a.kind || 'text'}`; btn.textContent = a.text; btn.onclick = () => a.action?.(); zone.append(btn); });
  document.querySelector('.modal').classList.toggle('wide', wide);
  modalCloseable = closeable; $('modalLayer').hidden = false;
  setTimeout(() => zone.querySelector('.primary, .danger')?.focus(), 30);
}
const closeModal = () => { $('modalLayer').hidden = true; };
const modalOpen = () => !$('modalLayer').hidden;

// =====================================================================
// 标题
// =====================================================================
function renderTitle(){
  stopStoryTimers();
  const after = seen.last;
  if (after === 'BAD'){ setScene('empty-room'); setSprite(null); }
  else if (after === 'HAPPY'){ setScene('seaside-spring'); setSprite({ outfit:'spring', pose:'stand', expr:'smile' }); }
  else { setScene('title'); setSprite({ outfit:'casual', pose:'headphones', expr:'listening' }); }

  const fresh = run.currentStage === 0 && !run.fastUsed && !story.log.length && !run.pendingAttemptMs;
  const items = [];
  if (run.completed){ items.push(['回顾结局', 'ENDING', showEnding]); items.push(['开始新周目', 'NEW GAME', confirmNewRun]); }
  else if (fresh){ items.push(['开始', 'START', () => startStory(0)]); }
  else { items.push(['继续', 'CONTINUE', continueRun]); items.push(['开始新周目', 'NEW GAME', confirmNewRun]); }
  items.push(['旅程', 'JOURNEY', () => openPanel('journey')]);
  items.push(['排行榜', 'RECORDS', () => openPanel('rank')]);
  items.push(['设置', 'SETTINGS', () => openPanel('settings')]);
  const menu = $('titleMenu'); menu.replaceChildren();
  items.forEach(([zh, en, fn]) => { const b = document.createElement('button'); b.textContent = zh; b.onclick = fn; menu.append(b); });
  const dev = document.createElement('button'); dev.className = 'dev'; dev.textContent = '谱面编辑（开发用）'; dev.onclick = showEditor; menu.append(dev);

  const st = $('titleStatus');
  if (after === 'HAPPY' && (run.completed || fresh)){ st.textContent = '距离下一次相遇：明天。'; tide($('titleTide'), 120); }
  else if (after === 'BAD' && (run.completed || fresh)){ st.textContent = '她的耳机还在。新的周目里，故事可以重新开始。'; tide($('titleTide'), 120); }
  else { const s = stages[Math.min(run.currentStage, stages.length - 1)]; st.innerHTML = `留给汐的时间，还有<b>${daysLeft(s)}</b>天`; tide($('titleTide'), s.day, `第 ${s.day} 天`); }
  $('buildTag').textContent = DEV_AUTOPLAY ? '开发版 0.4（自动演奏）' : '开发版 0.4';
  show('title');
  setTimeout(() => menu.querySelector('button')?.focus(), 60);
}

function continueRun(){
  if (run.completed){ showEnding(); return; }
  const i = run.currentStage;
  // 崩溃恢复：本关已确认加速但尚未结算
  if (R.isStageAccelerated(run, i)){
    if (i === R.FINALE_INDEX){ openPrep(i); return; }
    skipAccelerated(i); return;
  }
  startStory(i);
}

function confirmNewRun(){
  modal({ eyebrow:'NEW GAME', title:'开始新周目？',
    body:'<p>当前周目的进度会被覆盖，本周目的加速记录会清零。</p><p>已经见过的结局和排行榜记录不会删除。</p>',
    actions:[{ text:'取消', action:closeModal }, { text:'开始新周目', kind:'primary', action:() => { closeModal(); doNewRun(); } }] });
}
function doNewRun(){
  engine.stop(); run = R.resetForNewRun(); customCharts = {}; retryCount = 0; story.log = []; save();
  startStory(0);
}

// =====================================================================
// 剧情
// =====================================================================
function stopStoryTimers(){ clearInterval(story.typeTimer); clearTimeout(story.autoTimer); story.typing = false; }
function setAuto(on){ story.auto = on; $('btnAuto').classList.toggle('on', on); if (on && !story.typing && story.line) scheduleAuto(); if (!on) clearTimeout(story.autoTimer); }
function setSkip(on){ story.skip = on; $('btnSkipRead').classList.toggle('on', on); if (on && !story.typing && story.line) scheduleAuto(); }

function startStory(i){
  stopStoryTimers(); closeModal();
  const s = stages[i];
  Object.assign(story, { stage:i, i:0, line:null });
  if (story.auto) setAuto(false); if (story.skip) setSkip(false);
  $('storyChapter').textContent = s.chapter; $('storyDay').textContent = `第 ${s.day} 天`;
  tide($('storyTide'), s.day, `还剩 ${daysLeft(s)} 天`); $('storyPlace').textContent = s.place.replace(/ · /g, '　');
  $('ccDay').textContent = `第${hanNum(s.day)}天`; $('ccChapter').textContent = s.chapter; $('ccTitle').textContent = s.title;
  setScene(s.scene); setSprite(null);
  $('dlgText').textContent = ''; $('dlgName').textContent = '';
  show('story');
  const card = $('chapterCard'); card.classList.add('show');
  setTimeout(() => { card.classList.remove('show'); setTimeout(step, 350); }, settings.reduceEffects ? 900 : 1900);
}

function step(){
  if (screen !== 'story') return;
  const s = stages[story.stage];
  while (story.i < s.story.length){
    const idx = story.i++, ev = s.story[idx];
    if (ev.t === 'bg') setScene(ev.id);
    else if (ev.t === 'char'){ const cur = $('sprite').dataset.key?.split('/') || []; setSprite({ outfit:ev.outfit || cur[0] || 'casual', pose:ev.pose || cur[1] || 'stand', expr:ev.expr || 'neutral' }); }
    else if (ev.t === 'hide') setSprite(null);
    else if (ev.t === 'say' || ev.t === 'narr'){ showLine(ev, `${s.id}:${idx}`); return; }
    else if (ev.t === 'play'){ story.line = null; openPrep(story.stage); return; }
  }
}

function showLine(ev, key){
  const narr = ev.t === 'narr', who = ev.who === '@player' ? playerName() : ev.who;
  const wasRead = readSet.has(key);
  story.line = { key, wasRead };
  readSet.add(key); saveRead();
  story.log.push({ who:narr ? null : who, text:ev.text }); if (story.log.length > 200) story.log.shift();
  const dlg = $('dialog');
  dlg.classList.toggle('narr', narr); dlg.classList.remove('done');
  const np = $('dlgName'); np.textContent = who || ''; np.classList.toggle('player', ev.who === '@player');
  const el = $('dlgText'), text = narr ? ev.text : `「${ev.text}」`;
  clearInterval(story.typeTimer); clearTimeout(story.autoTimer);
  if (story.skip && !wasRead){ setSkip(false); toast('遇到未读文本，已停止快进'); }
  const cps = story.skip ? 0 : Number(settings.textSpeed);
  if (!cps){ el.textContent = text; lineDone(); return; }
  let n = 0; story.typing = true; el.textContent = '';
  story.typeTimer = setInterval(() => { n++; el.textContent = text.slice(0, n); if (n >= text.length) lineDone(); }, 1000 / cps);
}
function lineDone(){ clearInterval(story.typeTimer); story.typing = false; $('dialog').classList.add('done'); scheduleAuto(); }
function scheduleAuto(){
  clearTimeout(story.autoTimer);
  if (story.skip && story.line?.wasRead) story.autoTimer = setTimeout(advance, 90);
  else if (story.auto) story.autoTimer = setTimeout(advance, settings.autoDelay * 1000 + ($('dlgText').textContent.length * 35));
}
function advance(){
  if (screen !== 'story' || modalOpen() || $('chapterCard').classList.contains('show')) return;
  if (story.typing){ const s = stages[story.stage], ev = s.story[story.i - 1]; $('dlgText').textContent = ev.t === 'narr' ? ev.text : `「${ev.text}」`; lineDone(); return; }
  step();
}
function showLog(){
  const box = document.createElement('div'); box.className = 'log';
  if (!story.log.length) box.innerHTML = '<p>还没有文本记录。</p>';
  story.log.forEach(l => { const d = document.createElement('div'); if (l.who){ const b = document.createElement('b'); b.textContent = l.who; const t = document.createElement('span'); t.textContent = l.text; d.append(b, t); } else { const n = document.createElement('span'); n.className = 'n'; n.textContent = l.text; d.append(n); } box.append(d); });
  modal({ eyebrow:'BACKLOG', title:'文本记录', body:box, actions:[{ text:'关闭', kind:'primary', action:closeModal }] });
  setTimeout(() => { box.scrollTop = box.scrollHeight; }, 30);
}
function storyMenu(){
  setAuto(false); setSkip(false);
  modal({ eyebrow:'MENU', title:'菜单', body:'<p>进度会自动保存。回到标题后可以从这一章的开头继续。</p>', actions:[
    { text:'回到标题', action:() => { closeModal(); renderTitle(); } },
    { text:'设置', action:() => { closeModal(); openPanel('settings', 'story'); } },
    { text:'继续', kind:'primary', action:closeModal }
  ] });
}

// =====================================================================
// 关卡准备 / 加速
// =====================================================================
function openPrep(i){
  closeModal(); stopStoryTimers();
  const s = stages[i], chart = customCharts[i] || D.chartFor(i), final = i === R.FINALE_INDEX;
  const confirmed = R.isStageAccelerated(run, i);
  setScene(s.scene);
  $('prepEyebrow').textContent = `${s.chapter}　第 ${s.day} 天`;
  $('prepTitle').textContent = s.title; $('prepBlurb').textContent = s.blurb;
  $('prepJacket').style.setProperty('--c', s.color); $('prepNo').textContent = String(i + 1).padStart(2, '0'); $('prepJacketTitle').textContent = s.title;
  $('prepBpm').textContent = s.bpm;
  $('prepDiff').innerHTML = `<span class="pips">${[1, 2, 3, 4, 5].map(n => `<i class="${n <= s.difficulty ? 'on' : ''}"></i>`).join('')}</span>`;
  $('prepNotes').textContent = chart.length; $('prepLen').textContent = fmt((s.beats * 60 / s.bpm + 1) * 1000);
  let notice = '';
  if (confirmed) notice = '本周目已在这一关确认加速。<b>最后一首歌仍需完整演奏</b>，但不再设置成绩门槛。';
  else if (final) notice = '终章：无论选择哪种方式，<b>最后一首歌都必须完整演奏到结束</b>。';
  if (run.modifiedChart) notice += `${notice ? '<br>' : ''}本周目为开发测试（自定义谱面或自动演奏），成绩不进入排行榜。`;
  if (run.pendingAttemptMs) notice += `${notice ? '<br>' : ''}本关已累计失败用时 ${fmt(run.pendingAttemptMs)}，会计入本关有效用时。`;
  $('prepNotice').innerHTML = notice;
  const normal = $('btnPlayNormal'), acc = $('btnAccelerate');
  normal.hidden = confirmed; acc.hidden = false;
  acc.innerHTML = confirmed ? '继续终章演奏' : (final ? '加速演奏<small>不设成绩要求，可能改变结局</small>' : '加速<small>跳过这一首，可能改变结局</small>');
  acc.className = confirmed ? 'btn primary big' : 'link accel';
  acc.onclick = confirmed ? () => startPlay(true) : () => askAccelerate(i);
  normal.onclick = () => startPlay(false);
  $('btnPrepBack').onclick = () => startStory(i);
  $('btnPrepBack').hidden = confirmed;
  show('prep');
  setTimeout(() => (confirmed ? acc : normal).focus(), 60);
}

function askAccelerate(i){
  const final = i === R.FINALE_INDEX;
  modal({ eyebrow:'SPEED UP', title:'确认使用加速？',
    body:`<p>本次选择将被<strong>永久记录在当前周目中</strong>，并可能改变故事的最终结局。确认后不可在本周目撤销。</p>${final ? '<p class="warn">最终歌曲仍需完整演奏，但本次不再设置成绩门槛。</p>' : '<p>本关的演奏将被跳过。</p>'}<p class="fineprint">降低音符速度、延迟校准、已读快进都不算加速。</p>`,
    actions:[{ text:'取消', kind:'text', action:closeModal }, { text:'确认加速', kind:'danger', action:() => {
      closeModal();
      R.confirmAcceleration(run, i); fastLog[run.runId] = [...run.fastStages]; save();   // 先落盘，再执行
      if (final) startPlay(true); else skipAccelerated(i);
    } }] });
}

function skipAccelerated(i){
  const started = performance.now(), runId = run.runId;
  openPrep(i); $('prepNotice').innerHTML = '加速中……';
  $('btnPlayNormal').hidden = true; $('btnAccelerate').hidden = true; $('btnPrepBack').hidden = true;
  setTimeout(() => {
    if (run.runId !== runId || run.completed || run.currentStage !== i) return;
    finishStage({ clear:true, mode:'ACCELERATED', accelerated:true, durationMs:Math.max(1, Math.round(performance.now() - started)) + (run.pendingAttemptMs || 0), score:0, maxCombo:0, retryCount });
  }, 650);
}

// =====================================================================
// 演奏
// =====================================================================
function startPlay(accel){
  closeModal();
  if (run.completed) return;
  const i = run.currentStage, s = stages[i], chart = customCharts[i] || D.chartFor(i);
  if (DEV_AUTOPLAY && !run.modifiedChart){ run.modifiedChart = true; save(); }
  playAccelerated = accel;
  $('phChapter').textContent = `${s.chapter}　第 ${s.day} 天`; $('phTitle').textContent = s.title;
  $('phMode').hidden = !accel; $('phScore').textContent = '0000000'; $('phCombo').textContent = ''; $('phJudge').textContent = ''; $('phProgress').style.width = '0';
  setScene(s.scene); show('play');
  engine.configure({ approach:settings.approach, offsetMs:settings.offsetMs, volume:settings.volume, reduceEffects:settings.reduceEffects, autoplay:DEV_AUTOPLAY });
  engine.onAutoPause = () => pauseMenu();
  requestAnimationFrame(() => {
    $('rhythmCanvas').focus();
    engine.start(s, chart, accel, u => {
      $('phScore').textContent = String(u.score).padStart(7, '0');
      $('phCombo').textContent = u.combo >= 2 ? u.combo : '';
      const j = $('phJudge'); if (j.textContent !== (u.judge || '')){ j.textContent = u.judge || ''; j.dataset.j = u.judge || ''; j.classList.remove('pop'); void j.offsetWidth; if (u.judge) j.classList.add('pop'); }
      $('phProgress').style.width = `${u.progress * 100}%`;
    }, result => onPlayComplete(i, chart, result)).catch(err => {
      engine.stop(); openPrep(i);
      modal({ eyebrow:'ERROR', title:'音频或游戏启动失败', body:`<p>${esc(err.message || err)}</p>`, actions:[{ text:'知道了', kind:'primary', action:closeModal }] });
    });
  });
}

function onPlayComplete(i, chart, result){
  if (!result.clear){
    R.addAttemptTime(run, result.durationMs); retryCount++; save();
    showResult({ fail:true, stageIndex:i, result });
    return;
  }
  finishStage({ ...result, durationMs:result.durationMs + (run.pendingAttemptMs || 0), retryCount, chartHash:R.chartHash(chart) });
}

function pauseMenu(){
  if (screen !== 'play' || !engine.active) return;
  engine.pause();
  const i = run.currentStage;
  const abortTo = (fn) => { closeModal(); R.addAttemptTime(run, engine.abort()); retryCount++; save(); fn(); };
  modal({ eyebrow:'PAUSE', title:'暂停', closeable:false,
    body:`<p>《${esc(stages[i].title)}》暂停期间不计时。</p><p class="fineprint">重新开始或返回会把已演奏的时间计入本关有效用时。</p>`,
    actions:[
      { text:'返回准备', action:() => abortTo(() => openPrep(i)) },
      { text:'重新开始', action:() => abortTo(() => startPlay(playAccelerated)) },
      { text:'继续演奏', kind:'primary', action:() => { closeModal(); engine.resume(); $('rhythmCanvas').focus(); } }
    ] });
}

// =====================================================================
// 结算
// =====================================================================
function finishStage(result){
  const index = run.currentStage, fastBefore = run.fastUsed;
  let entry;
  try { entry = R.completeStage(run, index, { ...result, stageId:stages[index].id }); }
  catch (err){
    save(); openPrep(index);
    modal({ eyebrow:'RULE CHECK', title:'结算被拒绝', body:`<p>${esc(err.message || err)}</p>`, actions:[{ text:'知道了', kind:'primary', action:closeModal }] });
    return;
  }
  if (R.canSubmitLeaderboard(run)){
    R.addRankEntry(rank.single, { key:`${run.runId}:${index}`, runId:run.runId, stageIndex:index, time:entry.durationMs, score:entry.score, accelerated:entry.mode === 'ACCELERATED', fastUsed:fastBefore, at:Date.now() }, 400);
    if (run.completed) R.addRankEntry(rank.total, { key:run.runId, runId:run.runId, time:run.totalEffectiveMs, ending:run.ending, fastUsed:run.fastUsed, at:Date.now() }, 200);
  }
  if (run.completed){ seen[run.ending === 'HAPPY' ? 'happy' : 'bad']++; seen.last = run.ending; store.set('shio.endings.v1', seen); }
  retryCount = 0; save();
  showResult({ stageIndex:index, entry, result });
}

function showResult({ fail = false, stageIndex, entry, result }){
  const s = stages[stageIndex], accel = !fail && entry.mode === 'ACCELERATED', skipped = accel && stageIndex !== R.FINALE_INDEX;
  setScene(s.scene);
  $('resEyebrow').textContent = `${s.chapter}　${fail ? '还差一点' : skipped ? '已跳过' : '演奏完成'}`;
  $('resTitle').textContent = s.title;
  const mode = $('resMode');
  mode.className = `res-mode ${fail ? 'fail' : accel ? 'accel' : ''}`;
  mode.textContent = fail ? `命中 ${(result.accuracy * 100).toFixed(1)}%，通关需要 50%` : accel ? (skipped ? '加速，跳过了演奏' : '加速，不设成绩要求') : '完整演奏';
  const sc = result.score || 0, grade = $('resGrade');
  grade.textContent = fail || skipped ? '' : sc >= 950000 ? 'S' : sc >= 850000 ? 'A' : sc >= 700000 ? 'B' : 'C';   // 仅展示用，不参与任何规则
  grade.classList.remove('in'); void grade.offsetWidth; grade.classList.add('in');
  const scoreEl = $('resScore'), t0 = performance.now();
  if (skipped) scoreEl.textContent = '—';
  else if (settings.reduceEffects) scoreEl.textContent = String(sc).padStart(7, '0');
  else (function roll(){ const k = Math.min(1, (performance.now() - t0) / 800); scoreEl.textContent = String(Math.round(sc * (1 - Math.pow(1 - k, 3)))).padStart(7, '0'); if (k < 1 && screen === 'result') requestAnimationFrame(roll); else scoreEl.textContent = String(sc).padStart(7, '0'); })();
  $('resAcc').textContent = skipped ? '本关未演奏' : `命中率 ${((result.accuracy || 0) * 100).toFixed(1)}%`;
  const c = result.counts || { pure:0, far:0, good:0, lost:0 };
  $('resJudges').innerHTML = skipped ? '' : [['Pure', c.pure], ['Far', c.far], ['Good', c.good], ['Lost', c.lost]].map(([n, v]) => `<li style="--w:${Math.round(v / Math.max(1, result.total || 1) * 100)}%"><span>${n}</span><i></i><b>${v}</b></li>`).join('');
  $('resCombo').textContent = skipped ? '—' : (result.maxCombo || 0);
  $('resTime').textContent = fmt(fail ? run.pendingAttemptMs : entry.durationMs);
  $('resRetry').textContent = fail ? retryCount : entry.retryCount;
  const bar = $('resProgress'); bar.style.width = `${fail ? pct() : Math.floor(stageIndex / stages.length * 100)}%`;
  $('resProgressText').textContent = `${pct()}%`;
  requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = `${pct()}%`; }));
  const line = $('resLine');
  line.className = `res-line ${accel ? 'accel' : ''}`;
  line.textContent = fail ? '没关系，再来一次。失败的时间也会算进这一关。'
    : skipped ? '你跳过了一段本应亲自演奏的时光。'
    : accel ? '最后一首歌，你还是把它听完了。'
    : run.completed ? '最后一首歌，被完整地演奏完了。' : '这一段旋律，被完整地保留下来了。';
  const actions = $('resActions'); actions.replaceChildren();
  const mk = (text, kind, fn) => { const b = document.createElement('button'); b.className = `btn ${kind}`; b.textContent = text; b.onclick = fn; actions.append(b); return b; };
  let primary;
  if (fail){ mk('返回准备', 'text', () => openPrep(stageIndex)); primary = mk('再试一次', 'primary', () => startPlay(playAccelerated)); }
  else if (run.completed){ primary = mk('继续', 'primary', showEnding); }
  else { mk('回到标题', 'text', renderTitle); primary = mk('继续故事', 'primary', () => startStory(run.currentStage)); }
  show('result');
  setTimeout(() => primary.focus(), 80);
}

// =====================================================================
// 结局
// =====================================================================
function showEnding(){
  if (!run.completed || !run.ending) { renderTitle(); return; }
  const e = D.endings[run.ending], happy = run.ending === 'HAPPY';
  currentSceneId = null; setScene(e.scene); setSprite(null);
  A.tryImage([`assets/cg/cg_ending_${happy ? 'happy' : 'bad'}.webp`, `assets/cg/cg_ending_${happy ? 'happy' : 'bad'}.jpg`], (src) => {
    const img = document.createElement('div'); img.className = 'L L-image'; img.style.backgroundImage = `url("${src}")`; $('bg').append(img);
  });
  stageEl.classList.remove('ending-happy', 'ending-bad'); stageEl.classList.add(happy ? 'ending-happy' : 'ending-bad');
  $('endEyebrow').textContent = happy ? 'The Last Melody' : 'The Final Silence'; $('endTitle').textContent = e.title;
  const box = $('endLines'); box.replaceChildren();
  const step = settings.reduceEffects ? .3 : 1.6;
  e.lines.forEach((l, k) => { const p = document.createElement('p'); if (typeof l === 'string') p.textContent = l; else { p.className = 'voice'; p.textContent = l.text; } p.style.animationDelay = `${.6 + k * step}s`; box.append(p); });
  const t = .6 + e.lines.length * step;
  const tag = $('endTagline'); tag.textContent = e.tagline; tag.style.animationDelay = `${t}s`;
  const stats = $('endStats');
  stats.innerHTML = `<div><small>总有效用时</small><b>${fmt(run.totalEffectiveMs)}</b></div><div><small>加速关卡</small><b>${run.fastStages.length}</b></div><div><small>主线完成度</small><b>100%</b></div>`;
  stats.style.animationDelay = `${t + .8}s`;
  const actions = $('endActions'); actions.replaceChildren(); actions.style.animationDelay = `${t + 1.2}s`;
  [['回到标题', 'text', renderTitle], ['排行榜', 'text', () => openPanel('rank', 'ending')], ['开始新周目', 'primary', confirmNewRun]].forEach(([txt, kind, fn]) => {
    const b = document.createElement('button'); b.className = `btn ${kind}`; b.textContent = txt; b.onclick = fn; actions.append(b);
  });
  show('ending');
}

// =====================================================================
// 面板：旅程 / 排行榜 / 设置
// =====================================================================
function openPanel(name, from = 'title'){
  returnTo = from;
  if (name === 'journey') renderJourney();
  if (name === 'rank') renderRank();
  if (name === 'settings') renderSettings();
  show(name);
}
function goBack(){
  if (returnTo === 'story'){ show('story'); return; }
  if (returnTo === 'ending'){ show('ending'); return; }
  renderTitle();
}

function renderJourney(){
  const list = $('journeyList'); list.replaceChildren();
  stages.forEach((s, i) => {
    const li = document.createElement('li'); li.style.setProperty('--c', s.color);
    const done = i < run.currentStage, current = i === run.currentStage && !run.completed, accel = run.fastStages.includes(i);
    li.className = done ? (accel ? 'done accel' : 'done') : current ? 'current' : 'locked';
    const locked = !done && !current;
    const state = done ? (run.results[i]?.mode === 'ACCELERATED' ? '加速通过' : '完整演奏') : current ? (accel ? '已确认加速' : '现在') : '';
    li.innerHTML = `<div class="j-day">第 ${s.day} 天</div><div class="j-ch">${esc(s.chapter)}</div><div class="j-title">${locked ? '还没到的日子' : esc(s.title)}</div><div class="j-blurb">${locked ? '' : esc(s.blurb)}</div><div class="j-state">${state}</div>`;
    list.append(li);
  });
  const cur = stages[Math.min(run.currentStage, stages.length - 1)];
  tide($('journeyTide'), run.completed ? 120 : cur.day, run.completed ? '' : `第 ${cur.day} 天`);
  $('journeyFoot').textContent = run.completed
    ? `本周目已结束，${run.ending === 'HAPPY' ? 'Happy End' : 'Bad End'}。总有效用时 ${fmt(run.totalEffectiveMs)}。`
    : `主线进度 ${pct()}%，有效用时 ${fmt(run.totalEffectiveMs)}。${run.fastUsed ? `本周目已使用加速 ${run.fastStages.length} 次，可能影响结局。` : '本周目还没有使用加速。'}`;
}

const rankState = { kind:'total', stage:0, mode:'all' };
function renderRank(){
  const sel = $('rankStage');
  if (!sel.options.length) stages.forEach((s, i) => { const o = document.createElement('option'); o.value = i; o.textContent = `${s.chapter}　${s.title}`; sel.append(o); });
  sel.hidden = rankState.kind !== 'stage'; sel.value = rankState.stage;
  document.querySelectorAll('#rankKind button').forEach(b => b.classList.toggle('on', b.dataset.v === rankState.kind));
  document.querySelectorAll('#rankMode button').forEach(b => b.classList.toggle('on', b.dataset.v === rankState.mode));
  const isAccel = r => rankState.kind === 'total' ? r.fastUsed : r.accelerated;
  let rows = (rankState.kind === 'total' ? rank.total : rank.single.filter(r => r && r.stageIndex === rankState.stage)).filter(r => r && Number.isFinite(r.time));
  if (rankState.mode === 'full') rows = rows.filter(r => !isAccel(r));
  if (rankState.mode === 'accel') rows = rows.filter(r => isAccel(r));
  rows.sort((a, b) => a.time - b.time);
  const wrap = $('rankTable');
  if (!rows.length){ wrap.innerHTML = '<div class="empty">还没有记录。完成一关或一个周目后，这里会出现你的成绩。</div>'; return; }
  const head = rankState.kind === 'total' ? '<tr><th>#</th><th>周目</th><th>有效用时</th><th>模式</th><th>结局</th><th>日期</th></tr>' : '<tr><th>#</th><th>周目</th><th>有效用时</th><th>模式</th><th>得分</th><th>日期</th></tr>';
  wrap.innerHTML = `<table><thead>${head}</thead><tbody>${rows.slice(0, 50).map((r, k) => {
    const modeBadge = isAccel(r) ? '<span class="badge rose">加速</span>' : '<span class="badge">完整演奏</span>';
    const last = rankState.kind === 'total' ? `<td>${r.ending === 'HAPPY' ? 'Happy End' : 'Bad End'}</td>` : `<td class="num">${r.accelerated && r.stageIndex !== R.FINALE_INDEX ? '—' : esc(r.score)}</td>`;
    return `<tr><td class="num">${k + 1}</td><td>${esc(String(r.runId).slice(-6))}</td><td class="num">${fmt(r.time)}</td><td>${modeBadge}</td>${last}<td>${new Date(r.at).toLocaleDateString()}</td></tr>`;
  }).join('')}</tbody></table>`;
}

function renderSettings(){
  const f = $('settingsForm');
  for (const el of f.elements){
    if (!el.name) continue;
    if (el.type === 'checkbox') el.checked = !!settings[el.name]; else el.value = settings[el.name];
  }
  updateOutputs();
}
function updateOutputs(){
  const f = $('settingsForm');
  f.querySelectorAll('output').forEach(o => {
    const v = settings[o.dataset.for];
    o.textContent = o.dataset.for === 'approach' ? `${Number(v).toFixed(1)}s` : o.dataset.for === 'offsetMs' ? `${v > 0 ? '+' : ''}${v}` : o.dataset.for === 'volume' ? `${Math.round(v * 100)}%` : o.dataset.for === 'autoDelay' ? `${Number(v).toFixed(1)}s` : (Number(v) === 0 ? '立即' : v);
  });
}
$('settingsForm').addEventListener('input', e => {
  const el = e.target; if (!el.name) return;
  settings[el.name] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? Number(el.value) : el.value.slice(0, 12);
  saveSettings(); applySettingsClasses(); updateOutputs();
});

// =====================================================================
// 谱面编辑（开发预览，V0.1 JSON 编辑器）
// =====================================================================
function showEditor(){
  if (run.completed){ modal({ eyebrow:'CHART EDITOR', title:'本周目已完成', body:'<p>开始新周目后，可以编辑并试玩关卡谱面。</p>', actions:[{ text:'好的', kind:'primary', action:closeModal }] }); return; }
  const index = run.currentStage, s = stages[index], chart = customCharts[index] || D.chartFor(index);
  const wrap = document.createElement('div');
  wrap.innerHTML = `<p>${esc(s.title)} · ${s.bpm} BPM · ${s.beats} 拍。支持 tap（lane 0–3）、sky、arc（endBeat、fromX、toX）。<br>应用后本周目标记为开发测试，成绩不进入排行榜。图形化编辑器将在 EDITOR-001 实现。</p>`;
  const ta = document.createElement('textarea'); ta.spellcheck = false; ta.value = JSON.stringify(chart, null, 2);
  const err = document.createElement('p'); err.className = 'err';
  wrap.append(ta, err);
  const parse = () => { try { const c = R.validateChart(JSON.parse(ta.value), s.beats); err.textContent = ''; return c; } catch (e){ err.textContent = e.message; return null; } };
  modal({ eyebrow:'CHART EDITOR · DEV', title:'谱面编辑器（JSON）', body:wrap, wide:true, actions:[
    { text:'关闭', action:closeModal },
    { text:'导出 JSON', action:() => { const c = parse(); if (!c) return; const payload = { schemaVersion:1, stageId:s.id, bpm:s.bpm, beats:s.beats, chartHash:R.chartHash(c), notes:c }; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type:'application/json' })); a.download = `shio-${s.id}.chart.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); } },
    { text:'应用到本关', kind:'primary', action:() => { const c = parse(); if (!c) return; customCharts[index] = c; run.modifiedChart = true; save(); closeModal(); toast('自定义谱面已应用，本周目不进入排行榜'); } }
  ] });
}

// =====================================================================
// 输入
// =====================================================================
$('dialog').addEventListener('click', advance);
$('btnLog').onclick = showLog;
$('btnAuto').onclick = () => setAuto(!story.auto);
$('btnSkipRead').onclick = () => setSkip(!story.skip);
$('btnStoryMenu').onclick = storyMenu;
$('btnPause').onclick = pauseMenu;
document.querySelectorAll('[data-back]').forEach(b => b.onclick = goBack);
$('rankKind').onclick = e => { const v = e.target.dataset?.v; if (v){ rankState.kind = v; renderRank(); } };
$('rankMode').onclick = e => { const v = e.target.dataset?.v; if (v){ rankState.mode = v; renderRank(); } };
$('rankStage').onchange = e => { rankState.stage = Number(e.target.value); renderRank(); };
$('modalLayer').addEventListener('pointerdown', e => { if (e.target === $('modalLayer') && modalCloseable) closeModal(); });

window.addEventListener('keydown', e => {
  const k = e.key;
  if (modalOpen()){
    if (k === 'Escape'){
      if (screen === 'play' && engine.paused){ closeModal(); engine.resume(); }
      else if (modalCloseable) closeModal();
    }
    return;
  }
  if (screen === 'play'){ if (k === 'Escape' || k === 'p'){ e.preventDefault(); pauseMenu(); } return; }
  if (screen === 'story'){
    if (k === 'Enter' || k === ' '){ e.preventDefault(); advance(); }
    else if (k === 'Control' && !e.repeat) setSkip(true);
    else if (k.toLowerCase() === 'a') setAuto(!story.auto);
    else if (k.toLowerCase() === 'l') showLog();
    else if (k === 'Escape') storyMenu();
    return;
  }
  if (k === 'Escape' && ['journey', 'rank', 'settings'].includes(screen)){ sfx('back'); goBack(); }
  if (screen === 'title' && (k === 'ArrowDown' || k === 'ArrowUp')){
    e.preventDefault();
    const items = [...$('titleMenu').querySelectorAll('button')], at = items.indexOf(document.activeElement);
    items[(at + (k === 'ArrowDown' ? 1 : items.length - 1) + (at < 0 && k === 'ArrowUp' ? 1 : 0)) % items.length].focus(); sfx('move');
  }
});
window.addEventListener('keyup', e => { if (e.key === 'Control' && screen === 'story') setSkip(false); });

// ---------- 启动 ----------
applySettingsClasses();
save();
renderTitle();
window.__shio = { get run(){ return run; }, get screen(){ return screen; } };   // 只读调试句柄（E2E 测试用）
})();
