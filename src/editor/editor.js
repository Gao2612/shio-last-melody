/*
 * 《汐声》谱面编辑器 · EDITOR-001
 *
 * - 纵向时间轴（时间向上，与演奏画面中音符的来向一致）。左：刻度 / BPM 变化 / 乐段；中：天空列（x -1…1）；右：D F J K 四条轨道。
 * - 工具：选择 / Tap / Hold / Sky / Arc / 删除。吸附 1–1/16 拍；天空 X 吸附。撤销 / 重做、复制 / 粘贴。
 * - 时间轴：起始 BPM、BPM 变化、Offset、乐段强度。
 * - 检查：rules.lintChart（音弧期间右手轨道无音符、重叠、长按内音符、音弧重叠、过密、结尾余量）+ 文件结构校验，实时显示，点击跳转。
 * - 回放：合成乐曲 + 节拍器 + 打击音，播放头跟随音频时钟。试玩：用游戏的 RhythmEngine 从播放头所在小节开始。
 * - 保存：桌面开发版直接写入 content/charts/ 并重新构建 assets/charts.js（同一首歌的其他难度自动同步时间轴）；
 *         浏览器中用文件保存对话框或下载，之后运行 node tools/build-charts.cjs。
 * 编辑器不接触周目存档，试玩不产生任何成绩。
 */
(function(){
'use strict';
const R = window.ShioRules, D = window.ShioData, T = window.ShioTiming, Au = window.ShioAudio;
const $ = id => document.getElementById(id);
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const r6 = v => Math.round(v * 1e6) / 1e6;
const fmtB = b => (Math.round(b * 1000) / 1000).toString();
const fmtT = s => { const m = Math.floor(Math.max(0, s) / 60), x = Math.max(0, s) - m * 60; return `${m}:${x.toFixed(2).padStart(5, '0')}`; };
const desk = window.shioDesktop?.charts?.available ? window.shioDesktop.charts : null;
const fileName = (id, diff) => `${id}.${diff}.chart.json`;
const BASE = { gutter:104, wave:64, skyW:300, gap:26, laneW:80, padTop:34, padBottom:40 }, G = { ...BASE };
const LANE_COL = ['#4ac6ef', '#4ac6ef', '#59d8ff', '#59d8ff'];

// =====================================================================
// 文档状态
// =====================================================================
let doc = null, tm = null, uid = 1;
let sel = new Set(), undo = [], redo = [], savedSnap = '', issues = [], issueIds = new Map(), clip = null;
let tool = 'select', div = 4, xSnap = .1, ppb = 110, scroll = -1, playhead = 0;
const withIds = notes => notes.map(n => ({ ...n, _id:uid++ }));
const strip = n => { const o = {}; for (const [k, v] of Object.entries(n)) if (k !== '_id' && v !== undefined) o[k] = v; return o; };
const sortedNotes = () => [...doc.notes].sort((a, b) => a.beat - b.beat || (a.lane ?? 9) - (b.lane ?? 9));
const snapshot = () => JSON.stringify({ timing:doc.timing, sections:doc.sections, notes:sortedNotes().map(strip) });
function restore(snap){ const s = JSON.parse(snap); doc.timing = s.timing; doc.sections = s.sections; doc.notes = withIds(s.notes); sel = new Set(); changed(); }
function edit(fn){ const before = snapshot(); fn(); const after = snapshot(); if (after !== before){ undo.push(before); if (undo.length > 300) undo.shift(); redo = []; } changed(); }
function doUndo(){ if (!undo.length) return; redo.push(snapshot()); restore(undo.pop()); toast('撤销'); }
function doRedo(){ if (!redo.length) return; undo.push(snapshot()); restore(redo.pop()); toast('重做'); }
const dirty = () => doc && snapshot() !== savedSnap;

function normTiming(t, fallbackBpm){
  const tempo = (t?.tempo || []).map(p => ({ beat:+p.beat, bpm:+p.bpm })).sort((a, b) => a.beat - b.beat);
  let bpm = +t?.bpm || fallbackBpm || 120;
  if (tempo.length && tempo[0].beat === 0){ bpm = tempo[0].bpm; tempo.shift(); }   // 第 0 拍的条目并入起始 BPM
  return { bpm, tempo, offsetMs:+t?.offsetMs || 0 };
}
function setDoc(stageIndex, diff, file, source){
  const s = D.stages[stageIndex];
  doc = { stageIndex, stageId:s.id, difficulty:diff, beats:file.beats ?? s.beats, source,
    timing:normTiming(file.timing, s.bpm), sections:(file.sections || []).map(x => ({ beat:+x.beat, energy:+x.energy })), notes:withIds(file.notes || []) };
  sel = new Set(); undo = []; redo = []; savedSnap = snapshot(); playhead = 0; scroll = -1;
  $('selStage').value = stageIndex; $('selDiff').value = diff;
  changed(); loadWave();
}
async function loadStage(stageIndex, diff){
  stopPlayback();
  const s = D.stages[stageIndex];
  if (desk){
    try {
      const text = await desk.read(fileName(s.id, diff));
      if (text){ const f = R.parseChartFile(text); setDoc(stageIndex, diff, f, f.placeholder ? 'placeholder' : 'official'); return; }
    } catch (e){ toast(`读取谱面文件失败：${e.message}`); }
  }
  const src = D.chartSource(stageIndex, diff);
  setDoc(stageIndex, diff, { beats:s.beats, timing:{ bpm:s.bpm, tempo:s.tempo || [], offsetMs:s.offsetMs || 0 }, sections:s.sections || [], notes:D.chartFor(stageIndex, diff) }, src);
}
function fileObject(){
  return { format:R.CHART_FORMAT, schemaVersion:R.CHART_SCHEMA, stageId:doc.stageId, difficulty:doc.difficulty, beats:doc.beats,
    timing:{ bpm:doc.timing.bpm, tempo:doc.timing.tempo, offsetMs:doc.timing.offsetMs }, sections:doc.sections, notes:sortedNotes().map(strip) };
}
/** 与 tools/build-charts.cjs 相同的格式：每个音符一行，便于 git diff */
function serialize(file){
  const head = { ...file }; delete head.notes;
  return `${JSON.stringify(head, null, 2).replace(/\n}$/, '')},\n  "notes": [\n${file.notes.map(n => '    ' + JSON.stringify(n)).join(',\n')}\n  ]\n}\n`;
}

// =====================================================================
// 派生数据：时间表、检查、面板
// =====================================================================
function changed(){
  try { tm = new T.TimingMap({ bpm:doc.timing.bpm, tempo:doc.timing.tempo, offsetMs:doc.timing.offsetMs }); } catch { tm = new T.TimingMap({ bpm:120 }); }
  lint(); renderPanels(); draw();
  $('dirtyTag').textContent = dirty() ? '● 未保存' : '';
  $('btnUndo').disabled = !undo.length; $('btnRedo').disabled = !redo.length;
}
function lint(){
  const sorted = sortedNotes(); issues = []; issueIds = new Map();
  try { R.parseChartFile(fileObject()); } catch (e){ issues.push({ level:'error', code:'STRUCT', message:e.message, beat:0 }); }
  for (const x of R.lintChart(sorted, { beats:doc.beats })){ const n = sorted[x.index]; issues.push({ ...x, id:n?._id }); if (n) issueIds.set(n._id, issueIds.get(n._id) === 'error' ? 'error' : x.level); }
}
function renderPanels(){
  const s = D.stages[doc.stageIndex], count = t => doc.notes.filter(n => n.type === t).length;
  let hash = '—'; try { hash = R.parseChartFile(fileObject()).chartHash; } catch {}
  const srcText = { official:'正式谱面', placeholder:'占位谱面（文件）', generated:'占位谱面（未建文件）', file:'外部文件' }[doc.source] || doc.source;
  $('srcTag').textContent = srcText; $('srcTag').className = `ed-source ${doc.source}`;
  $('stats').innerHTML = `<dt>曲目</dt><dd>${esc(s.title)}</dd><dt>文件</dt><dd>${fileName(doc.stageId, doc.difficulty)}</dd>
    <dt>长度</dt><dd>${doc.beats} 拍 · ${fmtT(tm.timeOf(doc.beats))}</dd><dt>音符</dt><dd>${doc.notes.length}（Tap ${count('tap')} · Hold ${count('hold')} · Sky ${count('sky')} · Arc ${count('arc')}）</dd>
    <dt>等级</dt><dd>${D.level(doc.stageIndex, doc.difficulty)}</dd><dt>指纹</dt><dd>${hash}</dd>`;
  // 时间轴
  if (document.activeElement !== $('inBpm')) $('inBpm').value = doc.timing.bpm;
  if (document.activeElement !== $('inOffset')) $('inOffset').value = doc.timing.offsetMs;
  listEditor($('tempoList'), doc.timing.tempo, [['beat', '拍', .25], ['bpm', 'BPM', .01]], (i, k, v) => edit(() => { doc.timing.tempo[i][k] = v; doc.timing.tempo.sort((a, b) => a.beat - b.beat); }), i => edit(() => doc.timing.tempo.splice(i, 1)), '没有 BPM 变化');
  listEditor($('sectionList'), doc.sections, [['beat', '拍', 1], ['energy', '强度', .05]], (i, k, v) => edit(() => { doc.sections[i][k] = k === 'energy' ? clamp(v, 0, 1) : v; doc.sections.sort((a, b) => a.beat - b.beat); }), i => edit(() => doc.sections.splice(i, 1)), '没有乐段（画面使用默认强度 0.5）');
  renderProps(); renderIssues();
}
function listEditor(box, list, fields, onSet, onDel, empty){
  if (box.contains(document.activeElement)) return;   // 正在输入时不重建
  box.replaceChildren();
  if (!list.length){ box.innerHTML = `<div class="empty">${empty}</div>`; return; }
  list.forEach((row, i) => {
    const it = document.createElement('div'); it.className = 'item';
    for (const [k, label, step] of fields){
      const l = document.createElement('label'); l.className = 'ed-field'; l.innerHTML = `<span>${label}</span>`;
      const inp = document.createElement('input'); inp.type = 'number'; inp.step = step; inp.value = row[k];
      inp.onchange = () => { const v = Number(inp.value); if (Number.isFinite(v)) onSet(i, k, v); };
      l.append(inp); it.append(l);
    }
    const jump = document.createElement('button'); jump.textContent = '↦'; jump.title = '跳到这里'; jump.onclick = () => { playhead = row.beat; reveal(row.beat); draw(); };
    const del = document.createElement('button'); del.textContent = '✕'; del.title = '删除'; del.onclick = () => onDel(i);
    it.append(jump, del); box.append(it);
  });
}
function renderProps(){
  const box = $('props'); if (box.contains(document.activeElement)) return;
  const list = doc.notes.filter(n => sel.has(n._id));
  if (!list.length){ box.innerHTML = '<p class="muted">点击音符以编辑。Shift+点击多选，Ctrl+A 全选，Ctrl+C / Ctrl+V 复制到播放头。</p>'; return; }
  if (list.length > 1){ box.innerHTML = `<p>选中 ${list.length} 个音符。↑ ↓ 按吸附移动，← → 换轨道 / 移动 X，Delete 删除。</p>`; return; }
  const n = list[0], names = { tap:'Tap · 地面', hold:'Hold · 长按', sky:'Sky · 天空', arc:'Arc · 音弧' };
  const fields = [['beat', '拍', 1 / div]];
  if (n.type === 'tap' || n.type === 'hold') fields.push(['lane', '轨道 0–3（D F J K）', 1]);
  if (n.type === 'hold' || n.type === 'arc') fields.push(['endBeat', '结束拍', 1 / div]);
  if (n.type === 'sky') fields.push(['x', 'X（-1…1）', xSnap]);
  if (n.type === 'arc'){ fields.push(['fromX', '起点 X', xSnap]); fields.push(['toX', '终点 X', xSnap]); }
  box.innerHTML = `<div class="kind">${names[n.type]}</div>`;
  for (const [k, label, step] of fields){
    const l = document.createElement('label'); l.className = 'ed-field'; l.innerHTML = `<span>${label}</span>`;
    const inp = document.createElement('input'); inp.type = 'number'; inp.step = step; inp.value = n[k] ?? 0;
    inp.onchange = () => { const v = Number(inp.value); if (!Number.isFinite(v)) return; edit(() => { n[k] = k === 'lane' ? clamp(Math.round(v), 0, 3) : /x/i.test(k) ? clamp(v, -1, 1) : Math.max(0, r6(v)); }); };
    l.append(inp); box.append(l);
  }
  const t = document.createElement('p'); t.className = 'muted small'; t.textContent = `时刻 ${fmtT(tm.timeOf(n.beat))}${n.endBeat != null ? ` – ${fmtT(tm.timeOf(n.endBeat))}` : ''}`; box.append(t);
}
function renderIssues(){
  const box = $('issues'), e = issues.filter(x => x.level === 'error').length, w = issues.length - e;
  $('issueCount').innerHTML = issues.length ? `<span class="e">${e} 错误</span> · <span class="w">${w} 提醒</span>` : '';
  box.replaceChildren();
  if (!issues.length){ box.innerHTML = '<div class="ok">✓ 没有问题。音弧期间右手轨道（J / K）无音符。</div>'; return; }
  // 计划 S15：错误在前、提醒在后，两组之间有小标题（同组内按拍号排）
  const ordered = [...issues].sort((a, b) => (a.level === 'error' ? 0 : 1) - (b.level === 'error' ? 0 : 1) || (a.beat || 0) - (b.beat || 0)).slice(0, 200);
  let lastLevel = null;
  for (const x of ordered){
    if (x.level !== lastLevel){ lastLevel = x.level; const h = document.createElement('div'); h.className = 'grp ' + x.level; h.textContent = x.level === 'error' ? '错误（必须修）' : '提醒'; box.append(h); }
    const b = document.createElement('button'); b.className = x.level;
    b.innerHTML = `<i>${x.level === 'error' ? '✕' : '!'}</i><span>${esc(x.message)}</span>`;
    b.onclick = () => { if (x.id){ sel = new Set([x.id]); } playhead = x.beat; reveal(x.beat); renderProps(); draw(); };
    box.append(b);
  }
}
function esc(s){ return String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' })[c]); }

// =====================================================================
// 时间轴画布
// =====================================================================
const cv = $('tl'), c = cv.getContext('2d');
let W = 0, H = 0, ox = 0;
function resize(){
  const r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const k = clamp((W - 200) / (BASE.gutter + BASE.skyW + BASE.gap + BASE.laneW * 4), .8, 1.7);   // 宽屏时放大列宽
  G.skyW = Math.round(BASE.skyW * k); G.laneW = Math.round(BASE.laneW * k);
  ox = Math.max(8, Math.round((W - 120 - (G.gutter + G.wave + G.skyW + G.gap + G.laneW * 4)) / 2));
  draw();
}
const waveL = () => ox + G.gutter, skyL = () => ox + G.gutter + G.wave, laneL = () => ox + G.gutter + G.wave + G.skyW + G.gap;
const yOf = b => H - G.padBottom - (b - scroll) * ppb;
const bOf = y => scroll + (H - G.padBottom - y) / ppb;
const xOfSky = x => skyL() + (x + 1) / 2 * G.skyW;
const skyXAt = px => clamp((px - skyL()) / G.skyW * 2 - 1, -1, 1);
const snapB = b => r6(Math.round(b * div) / div);
const snapX = x => r6(clamp(Math.round(x / xSnap) * xSnap, -1, 1));
function region(px){
  if (px < skyL() - 4) return { kind:'gutter' };
  if (px <= skyL() + G.skyW + 4) return { kind:'sky', x:skyXAt(px) };
  const l = Math.floor((px - laneL()) / G.laneW);
  if (l >= 0 && l < 4) return { kind:'lane', lane:l };
  return { kind:'none' };
}
const arcPath = (n, steps = 24) => { const pts = []; for (let i = 0; i <= steps; i++){ const k = i / steps, ez = k * k * (3 - 2 * k), b = n.beat + (n.endBeat - n.beat) * k; pts.push([xOfSky((n.fromX ?? -.5) + ((n.toX ?? .5) - (n.fromX ?? -.5)) * ez), yOf(b)]); } return pts; };

function draw(){
  if (!doc || !W) return;
  const b0 = bOf(H), b1 = bOf(0), sl = skyL(), ll = laneL(), right = ll + G.laneW * 4;
  c.fillStyle = '#0b0f18'; c.fillRect(0, 0, W, H);
  // 波形（正式乐曲或载入的本地音频）：每一行像素对应的时间段内的峰值
  const wl = waveL();
  c.fillStyle = 'rgba(143,208,239,.05)'; c.fillRect(wl, 0, G.wave - 6, H);
  if (wave){
    c.fillStyle = 'rgba(143,208,239,.55)';
    for (let y = 0; y < H; y += 2){
      const t0 = tm.timeOf(bOf(y + 2)), t1 = tm.timeOf(bOf(y)); if (t1 < 0 || t0 > wave.dur) continue;
      let pk = 0; for (let i = Math.max(0, Math.floor(t0 / WAVE_STEP)), e = Math.min(wave.peaks.length - 1, Math.ceil(t1 / WAVE_STEP)); i <= e; i++) if (wave.peaks[i] > pk) pk = wave.peaks[i];
      const w = (G.wave - 10) * pk / wave.max; c.fillRect(wl + (G.wave - 6 - w) / 2, y, Math.max(1, w), 2);
    }
  } else { c.save(); c.translate(wl + (G.wave - 6) / 2, H / 2); c.rotate(-Math.PI / 2); c.fillStyle = '#4a5768'; c.font = '12px system-ui'; c.textAlign = 'center'; c.fillText('合成音频（无波形）· 「载入音频」可显示波形', 0, 4); c.restore(); }
  // 列背景
  c.fillStyle = 'rgba(255,122,200,.05)'; c.fillRect(sl, 0, G.skyW, H);
  for (let l = 0; l < 4; l++){ c.fillStyle = l % 2 ? 'rgba(110,190,255,.045)' : 'rgba(110,190,255,.075)'; c.fillRect(ll + l * G.laneW, 0, G.laneW, H); }
  // 音弧期间的右手禁区
  for (const n of doc.notes){ if (n.type !== 'arc') continue; const ya = yOf(n.endBeat + .5), yb = yOf(n.beat); if (yb < 0 || ya > H) continue;
    c.fillStyle = 'rgba(217,86,111,.13)'; c.fillRect(ll + G.laneW * 2, ya, G.laneW * 2, yb - ya);
    c.save(); c.beginPath(); c.rect(ll + G.laneW * 2, ya, G.laneW * 2, yb - ya); c.clip(); c.strokeStyle = 'rgba(217,86,111,.22)'; c.lineWidth = 1;
    for (let x = ll + G.laneW * 2 - (yb - ya); x < right; x += 12){ c.beginPath(); c.moveTo(x, yb); c.lineTo(x + (yb - ya), ya); c.stroke(); } c.restore(); }
  // 网格
  const sub = 1 / div;
  if (ppb * sub >= 7) for (let b = Math.ceil(b0 / sub) * sub; b <= b1; b += sub){ const y = yOf(b); c.fillStyle = 'rgba(255,255,255,.045)'; c.fillRect(sl, Math.round(y), right - sl, 1); }
  c.textAlign = 'right'; c.textBaseline = 'middle';
  for (let b = Math.max(0, Math.ceil(b0)); b <= Math.min(doc.beats, b1); b++){
    const y = Math.round(yOf(b)), bar = b % 4 === 0;
    c.fillStyle = bar ? 'rgba(255,255,255,.34)' : 'rgba(255,255,255,.14)'; c.fillRect(sl, y, right - sl, bar ? 2 : 1);
    c.fillStyle = bar ? '#cfd8e3' : '#6f7c8c'; c.font = bar ? '600 12px system-ui' : '11px system-ui';
    c.fillText(bar ? `${b / 4 + 1} 小节 · ${b}` : String(b), sl - 10, y);
  }
  // 乐曲结束
  { const y = yOf(doc.beats); c.strokeStyle = '#d9566f'; c.setLineDash([6, 5]); c.lineWidth = 2; c.beginPath(); c.moveTo(sl, y); c.lineTo(right, y); c.stroke(); c.setLineDash([]); c.fillStyle = '#d9566f'; c.textAlign = 'left'; c.font = '12px system-ui'; c.fillText('乐曲结束', right + 8, y); }
  // 乐段强度带（刻度左侧）
  for (let y = 0; y < H; y += 3){ const b = bOf(y); if (b < 0 || b > doc.beats) continue; const e = T.energyAt(doc.sections, b); c.fillStyle = `rgba(160,77,255,${(.1 + e * .75).toFixed(2)})`; c.fillRect(ox + 4, y, 8 * (.3 + e), 3); }
  c.textAlign = 'left'; c.font = '11px system-ui';
  for (const s of doc.sections){ const y = yOf(s.beat); if (y < -10 || y > H + 10) continue; c.fillStyle = '#b48cff'; c.fillRect(ox + 4, y - 1, 26, 2); c.fillText(`强度 ${s.energy}`, ox + 16, y - 8); }
  // BPM 变化
  const tempoRows = [{ beat:0, bpm:doc.timing.bpm }, ...doc.timing.tempo];
  for (const p of tempoRows){ const y = yOf(p.beat); if (y < -10 || y > H + 10) continue; c.fillStyle = '#ffb36b'; c.fillRect(ox + 34, y - 1, right - ox - 34, p.beat ? 2 : 1); c.font = '600 11px system-ui'; c.fillText(`♩ ${p.bpm}`, ox + 34, y + 10); }
  if (doc.timing.offsetMs){ c.fillStyle = '#ffb36b'; c.font = '11px system-ui'; c.fillText(`Offset ${doc.timing.offsetMs} ms`, ox + 34, yOf(0) + 22); }

  // 音符
  const order = { hold:0, arc:1, tap:2, sky:3 };
  const notes = doc.notes.filter(n => (n.endBeat ?? n.beat) >= b0 - .5 && n.beat <= b1 + .5).sort((a, b) => order[a.type] - order[b.type]);
  for (const n of notes){
    const on = sel.has(n._id), bad = issueIds.get(n._id);
    const outline = () => { if (bad){ c.strokeStyle = bad === 'error' ? '#ff5a78' : '#ffd36b'; c.lineWidth = 2; c.stroke(); } if (on){ c.strokeStyle = '#ffffff'; c.lineWidth = 2.5; c.stroke(); } };
    if (n.type === 'tap' || n.type === 'hold'){
      const x = ll + n.lane * G.laneW, y = yOf(n.beat);
      if (n.type === 'hold'){ const ye = yOf(n.endBeat); c.beginPath(); c.rect(x + G.laneW * .28, ye, G.laneW * .44, y - ye); c.fillStyle = 'rgba(74,198,239,.38)'; c.fill(); outline();
        c.fillStyle = '#bff1ff'; c.fillRect(x + G.laneW * .22, ye - 2, G.laneW * .56, 4); }
      c.beginPath(); c.rect(x + 6, y - 6, G.laneW - 12, 12); c.fillStyle = LANE_COL[n.lane]; c.fill(); c.fillStyle = '#f2ffff'; c.fillRect(x + 6, y + 3, G.laneW - 12, 3); outline();
    } else if (n.type === 'sky'){
      const x = xOfSky(n.x ?? 0), y = yOf(n.beat), w = G.skyW * .16;
      c.beginPath(); c.rect(x - w / 2, y - 6, w, 12); c.fillStyle = '#ff7ac8'; c.fill(); c.fillStyle = '#ffe6f4'; c.fillRect(x - w / 2, y + 3, w, 3); outline();
    } else if (n.type === 'arc'){
      const pts = arcPath(n);
      c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
      c.strokeStyle = 'rgba(255,143,208,.55)'; c.lineWidth = 14; c.lineCap = 'round'; c.stroke();
      if (bad || on){ c.strokeStyle = on ? '#ffffff' : bad === 'error' ? '#ff5a78' : '#ffd36b'; c.lineWidth = 2; c.stroke(); }
      c.lineCap = 'butt';
      for (const [p, k] of [[pts[0], 0], [pts.at(-1), 1]]){ c.beginPath(); c.arc(p[0], p[1], 6, 0, Math.PI * 2); c.fillStyle = k ? '#ffe6f4' : '#ff7ac8'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); }
    }
  }
  // 拖动中的框选 / 悬停预览
  if (ghost){ c.globalAlpha = .45; c.fillStyle = ghost.type === 'sky' || ghost.type === 'arc' ? '#ff7ac8' : '#4ac6ef';
    if (ghost.type === 'sky' || ghost.type === 'arc') c.fillRect(xOfSky(ghost.x) - G.skyW * .08, yOf(ghost.beat) - 6, G.skyW * .16, 12);
    else c.fillRect(ll + ghost.lane * G.laneW + 6, yOf(ghost.beat) - 6, G.laneW - 12, 12);
    c.globalAlpha = 1; }
  // 列标题
  c.fillStyle = 'rgba(11,15,24,.92)'; c.fillRect(sl, 0, right - sl, G.padTop - 6);
  c.textAlign = 'center'; c.font = '600 12px system-ui';
  c.fillStyle = '#ffb0dc'; c.fillText('天空 · 音弧　−1 ← X → +1', sl + G.skyW / 2, 14);
  for (let l = 0; l < 4; l++){ c.fillStyle = l >= 2 ? '#9fdcf2' : '#cfeffa'; c.fillText(`${'DFJK'[l]}${l >= 2 ? '（右手）' : ''}`, ll + l * G.laneW + G.laneW / 2, 14); }
  // 播放头
  { const y = yOf(playhead); c.fillStyle = '#8fd0ef'; c.fillRect(ox, y - 1, right - ox + 6, 2); c.beginPath(); c.moveTo(ox, y - 7); c.lineTo(ox + 10, y); c.lineTo(ox, y + 7); c.fill();
    c.textAlign = 'left'; c.font = '600 12px system-ui'; c.fillText(`${fmtB(playhead)} 拍 · ${fmtT(tm.timeOf(playhead))}`, right + 8, y - 10); }
  // 框选
  if (drag && drag.kind === 'box'){ const x0 = Math.min(drag.x0, drag.x1), y0 = Math.min(drag.y0, drag.y1); c.strokeStyle = '#8fd0ef'; c.setLineDash([4, 3]); c.lineWidth = 1; c.strokeRect(x0, y0, Math.abs(drag.x1 - drag.x0), Math.abs(drag.y1 - drag.y0)); c.setLineDash([]); }
}
function reveal(beat){ const top = bOf(G.padTop + 20), bottom = bOf(H - 20); if (beat > top || beat < bottom){ scroll = beat - (H * .35) / ppb; clampScroll(); } }
function clampScroll(){ scroll = clamp(scroll, -1.5, Math.max(-1.5, doc.beats - (H - G.padTop - G.padBottom) / ppb * .5)); }

// ---------- 命中测试 ----------
function hitTest(px, py){
  const ll = laneL();
  for (const n of [...doc.notes].reverse()){
    if (n.type === 'arc'){
      const pts = arcPath(n), s = pts[0], e = pts.at(-1);
      if (Math.hypot(px - e[0], py - e[1]) <= 9) return { n, part:'end' };
      if (Math.hypot(px - s[0], py - s[1]) <= 9) return { n, part:'start' };
      for (let i = 1; i < pts.length; i++) if (segDist(px, py, pts[i - 1], pts[i]) <= 8) return { n, part:'body' };
    }
  }
  for (const n of [...doc.notes].reverse()){
    if (n.type === 'tap' || n.type === 'hold'){
      const x = ll + n.lane * G.laneW, y = yOf(n.beat);
      if (px >= x && px <= x + G.laneW){
        if (Math.abs(py - y) <= 8) return { n, part:'body' };
        if (n.type === 'hold'){ const ye = yOf(n.endBeat); if (Math.abs(py - ye) <= 6) return { n, part:'end' }; if (py < y && py > ye && Math.abs(px - (x + G.laneW / 2)) < G.laneW * .25) return { n, part:'body' }; }
      }
    } else if (n.type === 'sky'){
      const x = xOfSky(n.x ?? 0), y = yOf(n.beat);
      if (Math.abs(px - x) <= G.skyW * .09 && Math.abs(py - y) <= 8) return { n, part:'body' };
    }
  }
  return null;
}
function segDist(px, py, a, b){ const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1, k = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / L, 0, 1); return Math.hypot(px - a[0] - k * dx, py - a[1] - k * dy); }

// ---------- 鼠标 ----------
let drag = null, ghost = null;
const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  if (!doc) return; cv.focus(); const [px, py] = pos(e), reg = region(px), beat = snapB(bOf(py)), hit = hitTest(px, py);
  try { cv.setPointerCapture(e.pointerId); } catch {}
  if (e.button === 2){ if (hit) edit(() => { doc.notes = doc.notes.filter(n => n !== hit.n); sel.delete(hit.n._id); }); return; }
  if (reg.kind === 'gutter'){ stopPlayback(); playhead = Math.max(0, beat); drag = { kind:'playhead' }; draw(); return; }
  if (tool === 'erase'){ if (hit) edit(() => { doc.notes = doc.notes.filter(n => n !== hit.n); sel.delete(hit.n._id); }); return; }
  const before = snapshot();
  if (hit){
    if (e.shiftKey && hit.part === 'body'){ sel.has(hit.n._id) ? sel.delete(hit.n._id) : sel.add(hit.n._id); renderProps(); draw(); return; }
    if (!sel.has(hit.n._id)) sel = new Set([hit.n._id]);
    if (hit.part === 'end' || hit.part === 'start') drag = { kind:hit.part, n:hit.n, before };
    else drag = { kind:'move', before, b0:bOf(py), x0:px, lane0:reg.lane, sx0:reg.kind === 'sky' ? reg.x : null, orig:doc.notes.filter(n => sel.has(n._id)).map(n => [n, { ...n }]) };
    renderProps(); draw(); return;
  }
  const add = (n) => { n._id = uid++; doc.notes.push(n); sel = new Set([n._id]); return n; };
  if (tool === 'tap' && reg.kind === 'lane'){ const n = add({ type:'tap', beat:Math.max(0, beat), lane:reg.lane }); drag = { kind:'move', before, b0:bOf(py), lane0:reg.lane, orig:[[n, { ...n }]] }; }
  else if (tool === 'hold' && reg.kind === 'lane'){ const b = Math.max(0, beat), n = add({ type:'hold', beat:b, endBeat:r6(b + Math.max(1 / div, .5)), lane:reg.lane }); drag = { kind:'end', n, before }; }
  else if (tool === 'sky' && reg.kind === 'sky'){ const n = add({ type:'sky', beat:Math.max(0, beat), x:snapX(reg.x) }); drag = { kind:'move', before, b0:bOf(py), sx0:reg.x, orig:[[n, { ...n }]] }; }
  else if (tool === 'arc' && reg.kind === 'sky'){ const b = Math.max(0, beat), x = snapX(reg.x), n = add({ type:'arc', beat:b, endBeat:r6(b + 1), fromX:x, toX:x }); drag = { kind:'end', n, before, fresh:true }; }
  else { if (!e.shiftKey) sel = new Set(); drag = { kind:'box', x0:px, y0:py, x1:px, y1:py, base:new Set(sel) }; }
  renderProps(); draw();
});
cv.addEventListener('pointermove', e => {
  if (!doc) return; const [px, py] = pos(e), reg = region(px);
  if (!drag){
    const beat = Math.max(0, snapB(bOf(py)));
    ghost = !hitTest(px, py) && ((['tap', 'hold'].includes(tool) && reg.kind === 'lane') ? { type:'tap', beat, lane:reg.lane } : (['sky', 'arc'].includes(tool) && reg.kind === 'sky') ? { type:'sky', beat, x:snapX(reg.x) } : null);
    $('hint').textContent = hintText(reg, beat); draw(); return;
  }
  ghost = null;
  const beat = snapB(bOf(py));
  if (drag.kind === 'playhead'){ playhead = clamp(beat, 0, doc.beats); draw(); return; }
  if (drag.kind === 'box'){ drag.x1 = px; drag.y1 = py; boxSelect(); draw(); return; }
  if (drag.kind === 'end'){
    const n = drag.n, minLen = 1 / div;
    n.endBeat = r6(Math.min(doc.beats, Math.max(n.beat + minLen, beat)));
    if (n.type === 'arc' && reg.kind === 'sky') n.toX = snapX(reg.x);
    else if (n.type === 'arc') n.toX = snapX(skyXAt(px));
  } else if (drag.kind === 'start'){
    const n = drag.n; n.beat = r6(Math.max(0, Math.min(n.endBeat - 1 / div, beat))); n.fromX = snapX(skyXAt(px));
  } else if (drag.kind === 'move'){
    const dB = snapB(bOf(py) - drag.b0), dLane = reg.kind === 'lane' && drag.lane0 != null ? reg.lane - drag.lane0 : 0;
    const dX = drag.sx0 != null ? Math.round((skyXAt(px) - drag.sx0) / xSnap) * xSnap : 0;
    const minB = Math.min(...drag.orig.map(([, o]) => o.beat)), maxE = Math.max(...drag.orig.map(([, o]) => o.endBeat ?? o.beat));
    const db = clamp(dB, -minB, doc.beats - maxE);
    for (const [n, o] of drag.orig){
      n.beat = r6(o.beat + db); if (o.endBeat != null) n.endBeat = r6(o.endBeat + db);
      if (o.lane != null) n.lane = clamp(o.lane + dLane, 0, 3);
      if (o.type === 'sky') n.x = snapX(o.x + dX);
      if (o.type === 'arc'){ n.fromX = snapX(o.fromX + dX); n.toX = snapX(o.toX + dX); }
    }
  }
  lint(); draw();
});
cv.addEventListener('pointerup', () => {
  if (!drag) return; const d = drag; drag = null;
  if (d.before){ const after = snapshot(); if (after !== d.before){ undo.push(d.before); redo = []; } }
  changed();
});
cv.addEventListener('pointerleave', () => { ghost = null; draw(); });
function boxSelect(){
  const x0 = Math.min(drag.x0, drag.x1), x1 = Math.max(drag.x0, drag.x1), y0 = Math.min(drag.y0, drag.y1), y1 = Math.max(drag.y0, drag.y1), ll = laneL();
  sel = new Set(drag.base);
  for (const n of doc.notes){
    const y = yOf(n.beat), x = n.type === 'tap' || n.type === 'hold' ? ll + n.lane * G.laneW + G.laneW / 2 : xOfSky(n.type === 'sky' ? n.x ?? 0 : n.fromX ?? 0);
    if (x >= x0 && x <= x1 && y >= y0 && y <= y1) sel.add(n._id);
  }
}
cv.addEventListener('wheel', e => {
  e.preventDefault(); if (!doc) return;
  if (e.ctrlKey || e.metaKey){ const [, py] = pos(e), at = bOf(py); ppb = clamp(ppb * Math.exp(-e.deltaY * .0015), 30, 400); $('zoom').value = Math.round(ppb); scroll = at - (H - G.padBottom - py) / ppb; }
  else scroll -= e.deltaY / ppb * .9;
  clampScroll(); draw();
}, { passive:false });
function hintText(reg, beat){
  const base = '滚轮：滚动　Ctrl+滚轮：缩放　点击左侧刻度：设置播放头　右键：删除　空白处拖动：框选';
  const t = { select:'选择：点击 / 拖动移动；拖动 Hold 顶端或 Arc 端点改变长度', tap:'Tap：在 D F J K 轨道上点击', hold:'Hold：在轨道上按下并向上拖动', sky:'Sky：在天空列点击，左右位置即 X', arc:'Arc：在天空列按下，拖到终点（拍号与 X）', erase:'删除：点击音符' }[tool];
  const where = reg.kind === 'lane' ? `轨道 ${'DFJK'[reg.lane]}` : reg.kind === 'sky' ? `X ${snapX(reg.x)}` : '';
  return `${t}　·　${fmtB(beat)} 拍 ${where}　·　${base}`;
}

// =====================================================================
// 波形
// =====================================================================
const WAVE_STEP = .005;   // 5 ms 一格
let wave = null;
function setWave(buf){
  if (!buf){ wave = null; updateAudioTag(); draw(); return; }
  const n = Math.ceil(buf.duration / WAVE_STEP), peaks = new Float32Array(n), sr = buf.sampleRate, ch = [];
  for (let k = 0; k < buf.numberOfChannels; k++) ch.push(buf.getChannelData(k));
  const step = Math.max(1, Math.floor(sr * WAVE_STEP)); let max = 1e-6;
  for (let i = 0; i < n; i++){ let pk = 0; const a = i * step, e = Math.min(ch[0].length, a + step); for (const d of ch) for (let j = a; j < e; j += 4){ const v = Math.abs(d[j]); if (v > pk) pk = v; } peaks[i] = pk; if (pk > max) max = pk; }
  wave = { peaks, max, dur:buf.duration }; updateAudioTag(); draw();
}
function updateAudioTag(){
  const src = Au.musicSource(doc.stageId), el = $('audioTag');
  el.textContent = { file:'正式乐曲文件', local:'本地音频（仅编辑器）', synth:'合成音频' }[src]; el.className = `ed-source ${src === 'synth' ? 'placeholder' : 'official'}`;
}
function loadWave(){ Au.musicBuffer(stageLike()).then(setWave).catch(() => setWave(null)); }
/** 第一个明显声音（峰值的 15%）出现的时刻 */
function firstOnset(){ if (!wave) return null; const th = wave.max * .15; for (let i = 0; i < wave.peaks.length; i++) if (wave.peaks[i] >= th) return i * WAVE_STEP; return null; }

// =====================================================================
// 回放（合成乐曲 + 节拍器 + 打击音）
// =====================================================================
let pb = null;
function stageLike(){
  const s = D.stages[doc.stageIndex];
  return { ...s, bpm:doc.timing.bpm, tempo:doc.timing.tempo, offsetMs:doc.timing.offsetMs, sections:doc.sections, beats:doc.beats };
}
async function startPlayback(){
  const ctx = Au && Au.gameCtx(); if (!ctx){ toast('没有可用的音频设备'); return; }
  try { await ctx.resume(); } catch {}
  const st = stageLike(), fb = Math.max(0, Math.floor(playhead)), t0 = ctx.currentTime + .12;
  const song = Au.createSong(st); song.start(t0, fb);
  pb = { ctx, song, t0, tStart:tm.timeOf(fb), sched:tm.timeOf(fb) - .001, raf:0 };
  $('btnPlay').textContent = '■ 停止';
  const loop = () => {
    if (!pb) return;
    const now = pb.tStart + (ctx.currentTime - pb.t0), ahead = now + .2;
    playhead = Math.max(fb, tm.beatOf(now));
    for (const n of doc.notes){ const t = tm.timeOf(n.beat); if (t > pb.sched && t <= ahead && $('optHits').checked) Au.hitAt(ctx, pb.t0 + t - pb.tStart, n.type); }
    if ($('optMetro').checked) for (let b = Math.ceil(tm.beatOf(pb.sched + .0005)); tm.timeOf(b) <= ahead; b++){ const t = tm.timeOf(b); if (t > pb.sched && b >= 0 && b <= doc.beats) Au.click(ctx, pb.t0 + t - pb.tStart, b % 4 === 0); }
    pb.sched = ahead;
    const yp = yOf(playhead); if (yp < H * .3) { scroll = playhead - (H * .6) / ppb; clampScroll(); }
    draw();
    if (playhead >= doc.beats + .5){ stopPlayback(); return; }
    pb.raf = requestAnimationFrame(loop);
  };
  loop();
}
function stopPlayback(){ if (!pb) return; cancelAnimationFrame(pb.raf); pb.song.stop(.1); pb = null; $('btnPlay').textContent = '▶ 回放'; draw(); }

// =====================================================================
// 试玩（游戏的 RhythmEngine）
// =====================================================================
let eng = null, testFrom = 0;
async function startTest(){
  stopPlayback();
  const bad = issues.filter(x => x.code === 'STRUCT'); if (bad.length){ toast(`谱面结构有错误，无法试玩：${bad[0].message}`); return; }
  testFrom = Math.max(0, Math.floor(playhead / 4) * 4);
  const notes = sortedNotes().filter(n => n.beat >= testFrom).map(strip);
  $('test').hidden = false; $('tScore').textContent = '0000000'; $('tCombo').textContent = ''; $('tJudge').textContent = '';
  eng = eng || new window.RhythmEngine($('testCanvas'));
  eng.configure({ approach:2.1, offsetMs:0, volume:.8, autoplay:$('optAuto').checked, arcAssist:false });
  eng.onAutoPause = () => endTest();
  await new Promise(r => requestAnimationFrame(r));
  eng.start(stageLike(), notes, false, u => {
    $('tScore').textContent = String(u.score).padStart(7, '0'); $('tCombo').textContent = u.combo >= 2 ? u.combo : ''; $('tJudge').textContent = u.judge || (u.countdown > .05 ? 'READY' : '');
  }, res => {
    $('test').hidden = true;
    toast(`试玩结束（第 ${testFrom} 拍起）：${String(res.score).padStart(7, '0')} · PURE ${res.counts.pure} / FAR ${res.counts.far} / GOOD ${res.counts.good} / LOST ${res.counts.lost} · 平均偏移 ${res.timing.meanMs} ms`, 6000);
  }, { fromBeat:testFrom }).catch(e => { $('test').hidden = true; toast(`无法试玩：${e.message || e}`); });
}
function endTest(){ if (eng) eng.stop(); $('test').hidden = true; cv.focus(); }

// =====================================================================
// 文件
// =====================================================================
async function save(){
  let file; try { file = R.parseChartFile(fileObject()); } catch (e){ toast(`无法保存：${e.message}`); return; }
  const errors = issues.filter(x => x.level === 'error').length;
  if (errors && !confirm(`有 ${errors} 个错误（例如音弧期间右手轨道有音符）。\n保存后构建会拒绝更新游戏内的谱面，直到修正为止。\n\n仍然保存吗？`)) return;
  delete file.placeholder;   // 经编辑器保存 = 谱师确认过的谱面
  const text = serialize(file);
  if (desk){
    // 时间轴属于整首歌：同步写入同一首歌的其他难度
    const out = [{ name:fileName(doc.stageId, doc.difficulty), text }];
    for (const d of R.DIFFICULTY_IDS){
      if (d === doc.difficulty) continue;
      try {
        const t = await desk.read(fileName(doc.stageId, d)); if (!t) continue;
        const f = R.parseChartFile(t);
        if (JSON.stringify(f.timing) === JSON.stringify(file.timing) && JSON.stringify(f.sections) === JSON.stringify(file.sections)) continue;
        f.timing = file.timing; f.sections = file.sections; const g = R.parseChartFile(f); if (f.placeholder) g.placeholder = true;
        out.push({ name:fileName(doc.stageId, d), text:serialize(g) });
      } catch (e){ toast(`同步 ${d} 的时间轴失败：${e.message}`); }
    }
    const r = await desk.saveMany(out);
    savedSnap = snapshot(); doc.source = 'official'; changed();
    const synced = out.length > 1 ? `（同步了 ${out.slice(1).map(o => o.name.split('.')[1]).join(' / ')} 的时间轴）` : '';
    toast(r.ok ? `已保存 ${out[0].name}${synced}，游戏谱面已重新构建` : `已保存${synced}，但构建被拒绝：${r.problems.filter(p => p.level === 'error')[0]?.message || ''}`, 5000);
    return;
  }
  const name = fileName(doc.stageId, doc.difficulty);
  if (window.showSaveFilePicker){
    try {
      const h = await window.showSaveFilePicker({ suggestedName:name, types:[{ description:'汐声谱面', accept:{ 'application/json':['.json'] } }] });
      const w = await h.createWritable(); await w.write(text); await w.close();
      savedSnap = snapshot(); changed(); toast(`已保存 ${h.name}。放到 content/charts/ 后运行 node tools/build-charts.cjs 才会进入游戏`, 6000); return;
    } catch (e){ if (e.name === 'AbortError') return; }
  }
  download(name, text); savedSnap = snapshot(); changed();
  toast('已下载。放到 content/charts/ 后运行 node tools/build-charts.cjs 才会进入游戏', 6000);
}
function download(name, text){ const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type:'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
function openFile(f){
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const file = R.parseChartFile(String(rd.result)), i = D.stages.findIndex(s => s.id === file.stageId);
      if (i < 0) throw new Error(`没有这首曲目：${file.stageId}`);
      if (dirty() && !confirm('当前谱面有未保存的修改，要放弃吗？')) return;
      setDoc(i, file.difficulty, file, 'file'); savedSnap = ''; changed(); toast(`已打开 ${f.name}`);
    } catch (e){ toast(`无法打开：${e.message}`, 5000); }
  };
  rd.readAsText(f);
}

// =====================================================================
// 键盘、工具栏
// =====================================================================
function setTool(t){ tool = t; document.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === t)); $('hint').textContent = hintText({ kind:'none' }, playhead); }
document.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => { setTool(b.dataset.tool); cv.focus(); });
function nudge(dBeat, dSide){
  const list = doc.notes.filter(n => sel.has(n._id)); if (!list.length) return false;
  edit(() => { for (const n of list){
    if (dBeat){ const lo = -Math.min(...list.map(x => x.beat)), hi = doc.beats - Math.max(...list.map(x => x.endBeat ?? x.beat)), d = clamp(dBeat, lo, hi); n.beat = r6(n.beat + d); if (n.endBeat != null) n.endBeat = r6(n.endBeat + d); }
    if (dSide){ if (n.lane != null) n.lane = clamp(n.lane + dSide, 0, 3); else if (n.type === 'sky') n.x = snapX((n.x ?? 0) + dSide * xSnap); else { n.fromX = snapX(n.fromX + dSide * xSnap); n.toX = snapX(n.toX + dSide * xSnap); } }
  } });
  return true;
}
window.addEventListener('keydown', e => {
  if (!$('test').hidden){ if (e.key === 'Escape'){ e.preventDefault(); endTest(); } return; }
  const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName || ''), k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (mod && k === 's'){ e.preventDefault(); save(); return; }
  if (mod && k === 'o'){ e.preventDefault(); $('fileIn').click(); return; }
  if (typing) return;
  if (mod && k === 'z'){ e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); return; }
  if (mod && k === 'y'){ e.preventDefault(); doRedo(); return; }
  if (mod && k === 'a'){ e.preventDefault(); sel = new Set(doc.notes.map(n => n._id)); renderProps(); draw(); return; }
  if (mod && k === 'c'){ const list = sortedNotes().filter(n => sel.has(n._id)).map(strip); if (list.length){ clip = list; toast(`已复制 ${list.length} 个音符`); } return; }
  if (mod && k === 'v'){ if (!clip) return; const base = clip[0].beat, at = snapB(playhead); edit(() => { sel = new Set(); for (const o of clip){ const n = { ...o, beat:r6(o.beat - base + at), _id:uid++ }; if (o.endBeat != null) n.endBeat = r6(o.endBeat - base + at); if ((n.endBeat ?? n.beat) <= doc.beats){ doc.notes.push(n); sel.add(n._id); } } }); return; }
  if (mod) return;
  const tools = { v:'select', 1:'tap', 2:'hold', 3:'sky', 4:'arc', e:'erase' };
  if (tools[k]){ setTool(tools[k]); return; }
  if (k === ' '){ e.preventDefault(); pb ? stopPlayback() : startPlayback(); return; }
  if (k === 't'){ e.preventDefault(); startTest(); return; }
  if (k === 'delete' || k === 'backspace'){ if (sel.size) edit(() => { doc.notes = doc.notes.filter(n => !sel.has(n._id)); sel = new Set(); }); return; }
  if (k === 'escape'){ sel = new Set(); renderProps(); draw(); return; }
  if (k === 'arrowup' || k === 'arrowdown'){ e.preventDefault(); if (!nudge((k === 'arrowup' ? 1 : -1) / div, 0)){ scroll += (k === 'arrowup' ? 1 : -1); clampScroll(); draw(); } return; }
  if (k === 'arrowleft' || k === 'arrowright'){ e.preventDefault(); nudge(0, k === 'arrowright' ? 1 : -1); return; }
  if (k === 'pageup' || k === 'pagedown'){ e.preventDefault(); scroll += k === 'pageup' ? 4 : -4; clampScroll(); draw(); return; }
  if (k === 'home'){ scroll = -1.5; playhead = 0; draw(); return; }
  if (k === 'end'){ scroll = doc.beats - (H * .6) / ppb; clampScroll(); draw(); return; }
});

$('btnUndo').onclick = doUndo; $('btnRedo').onclick = doRedo; $('btnSave').onclick = save;
$('btnExport').onclick = () => { try { const f = R.parseChartFile(fileObject()); delete f.placeholder; download(fileName(doc.stageId, doc.difficulty), serialize(f)); } catch (e){ toast(`无法导出：${e.message}`); } };
$('btnOpen').onclick = () => $('fileIn').click();
$('fileIn').onchange = () => { const f = $('fileIn').files[0]; if (f) openFile(f); $('fileIn').value = ''; };
$('btnPlay').onclick = () => (pb ? stopPlayback() : startPlayback());
$('btnTest').onclick = startTest;
$('btnAudio').onclick = () => $('audioIn').click();
$('audioIn').onchange = async () => {
  const f = $('audioIn').files[0]; $('audioIn').value = ''; if (!f) return;
  try { stopPlayback(); const buf = await Au.overrideMusic(doc.stageId, await f.arrayBuffer()); setWave(buf); toast(`已载入 ${f.name}（${fmtT(buf.duration)}）。正式使用请放到 assets/music/${doc.stageId}.ogg 并运行 npm run manifest`, 6000); }
  catch (e){ toast(`无法解码这个音频文件：${e.message || e}`, 5000); }
};
$('btnAutoOffset').onclick = () => {
  const t = firstOnset(); if (t == null) return toast('没有波形：请先载入音频，或把乐曲文件放进 assets/music/');
  const ms = Math.round(t * 1000); edit(() => { doc.timing.offsetMs = ms; }); toast(`Offset 设为 ${ms} ms（第一个声音的位置）。请用回放 + 节拍器确认`);
};
$('selSnap').onchange = () => { div = Number($('selSnap').value); renderProps(); draw(); cv.focus(); };
$('selXSnap').onchange = () => { xSnap = Number($('selXSnap').value); cv.focus(); };
$('zoom').oninput = () => { const mid = bOf(H / 2); ppb = Number($('zoom').value); scroll = mid - (H / 2 - G.padBottom) / ppb; clampScroll(); draw(); };
$('inBpm').onchange = () => { const v = Number($('inBpm').value); if (v >= 30 && v <= 400) edit(() => { doc.timing.bpm = v; }); else { toast('BPM 必须在 30–400 之间'); renderPanels(); } };
$('inOffset').onchange = () => { const v = Math.round(Number($('inOffset').value)); if (Math.abs(v) <= 10000) edit(() => { doc.timing.offsetMs = v; }); else { toast('Offset 必须在 ±10000 ms 之间'); renderPanels(); } };
$('btnAddTempo').onclick = () => { const b = Math.max(.25, snapB(playhead)); if (b >= doc.beats) return toast('播放头已在乐曲结尾'); if (doc.timing.tempo.some(p => p.beat === b)) return toast('这一拍已经有 BPM 变化'); edit(() => { doc.timing.tempo.push({ beat:b, bpm:tm.bpmAt(b) }); doc.timing.tempo.sort((a, x) => a.beat - x.beat); }); };
$('btnAddSection').onclick = () => { const b = Math.floor(playhead); if (b >= doc.beats) return; if (doc.sections.some(s => s.beat === b)) return toast('这一拍已经有乐段'); edit(() => { doc.sections.push({ beat:b, energy:.5 }); doc.sections.sort((a, x) => a.beat - x.beat); }); };
const switchTo = (i, d) => { if (dirty() && !confirm('当前谱面有未保存的修改，要放弃吗？')){ $('selStage').value = doc.stageIndex; $('selDiff').value = doc.difficulty; return; } loadStage(i, d); };
$('selStage').onchange = () => switchTo(Number($('selStage').value), $('selDiff').value);
$('selDiff').onchange = () => switchTo(Number($('selStage').value), $('selDiff').value);
window.addEventListener('beforeunload', e => { if (dirty()){ e.preventDefault(); e.returnValue = ''; } });
window.addEventListener('resize', resize);
if (window.ResizeObserver) new ResizeObserver(() => resize()).observe(cv.parentElement);   // 工具栏换行等布局变化

let toastTimer = 0;
function toast(msg, ms = 2600){ const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms); }

// ---------- 启动 ----------
D.stages.forEach((s, i) => { const o = document.createElement('option'); o.value = i; o.textContent = `${String(i + 1).padStart(2, '0')} ${s.title}`; $('selStage').append(o); });
const q = new URLSearchParams(location.search), qi = Math.max(0, D.stages.findIndex(s => s.id === q.get('stage'))), qd = R.DIFFICULTY_IDS.includes(q.get('diff')) ? q.get('diff') : 'normal';
setTool('select'); resize();
loadStage(qi, qd).then(() => { resize(); cv.focus(); });
window.__editor = { get doc(){ return doc; }, get issues(){ return issues; }, get sel(){ return sel; }, get playhead(){ return playhead; }, setPlayhead(b){ playhead = b; draw(); }, scrollTo(b){ scroll = b - 2; clampScroll(); draw(); }, yOf:(b) => yOf(b), laneX:(l) => laneL() + l * G.laneW + G.laneW / 2, skyX:(x) => xOfSky(x), get playing(){ return !!pb; }, get testing(){ return !$('test').hidden; } };
})();
