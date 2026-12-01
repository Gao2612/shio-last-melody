/*
 * 《汐声》RhythmEngine · V0.3（ENGINE-001 / ENGINE-002）
 *
 * 时间：判定与画面都以 AudioContext.currentTime 为主时钟（game 上下文）。暂停 = suspend，时钟随之停止。
 *       没有可用的音频设备时退回 performance.now()（无音乐，仅保证可玩与可测试）。
 *       画面时间 = 音频时刻 − 起始时刻 − 输出延迟；输入再减去玩家的「判定偏移」设置。
 * 空间：真正的透视投影。世界坐标 x=轨道（-2..2），y=高度（地面 0 / 天空 1），z=时间上的距离。
 * 拍⇄秒：全部经由 ShioTiming.TimingMap（谱面 Offset、BPM 变化）。
 * 音符：tap（地面）/ hold（地面长按）/ sky（天空）/ arc（天空曲线，按住并左右跟随）。
 * 音弧：天空线上有一个「音弧光标」。按住（A / 天空区域触摸 / 推摇杆）并让光标停在缎带上才计入。
 *       光标：键盘 ← →（按 A 时吸附到缎带当前位置）、鼠标 / 触摸拖动、手柄摇杆（绝对位置）。
 *       「音弧辅助」设置：光标自动跟随，只需按住。属于无障碍设置，不算加速。
 * 演出强度：stage.sections 按乐段决定光带、霓虹与拱门的强度（低演出模式下固定为低）。
 * 判定：PURE ±75ms / FAR ±145ms / GOOD ±240ms / LOST（沿用 V0.1 标签）。
 * 特效：reduceEffects（低演出模式）会关闭发光、粒子、星空与路灯，只保留判定必需的图形。
 */
(function(root){
'use strict';
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const DEFAULTS = { approach:2.1, offsetMs:0, volume:.8, reduceEffects:false, autoplay:false, arcAssist:false };
const T = root.ShioTiming;
const ARC_KEY_SPEED = 3.2;        // 键盘移动音弧光标的速度（arc 单位 / 秒；缎带最快约 2.5）
const ARC_W = 1.5;                // arc 坐标 → 世界坐标
const WIN = { pure:.075, far:.145, good:.24 };
const ZF = 10, CAM_H = 1.55, SKY = 1.0, LEAD = 1.6;
const THEME = ['#0a0d2a', '#3a1d6e', '#a04dff', '#35e0ff'];
const NOTE_IVORY = '#f3ece2';
const LANE_COLORS = ['#f4a58c', '#f2cf86', '#94d9bd', '#b7a6f0'];   // 四轨音块颜色（P18 multi）   // 地面音符 / 长按 / 判定线光晕 / 按下的轨道（P17-N3）   // 天顶 / 地平线光 / 轨道边线 / 强调
/** 默认按键（可在设置中改键；值为 KeyboardEvent.key 的小写） */
const DEFAULT_KEYS = Object.freeze({ lanes:['d', 'f', 'j', 'k'], sky:' ', arc:'a', arcLeft:'arrowleft', arcRight:'arrowright' });
const KEY_NAMES = { ' ':'空格', arrowleft:'←', arrowright:'→', arrowup:'↑', arrowdown:'↓', shift:'Shift', control:'Ctrl', alt:'Alt', enter:'Enter', backspace:'Backspace', tab:'Tab' };
const PAD_LANES = ['◀', '▼', 'A', 'B'];   // 手柄的四条轨道：十字键← / 十字键↓ / A / B（见 input.js）
const keyName = (k) => { const n = KEY_NAMES[k]; if (n) return root.ShioI18n ? root.ShioI18n.t(n) : n; return k.length === 1 ? k.toUpperCase() : k.charAt(0).toUpperCase() + k.slice(1); };
function normKeys(k){
  const d = DEFAULT_KEYS, ok = (v) => typeof v === 'string' && v.length > 0 && v.length < 20;
  const lanes = Array.isArray(k?.lanes) && k.lanes.length === 4 && k.lanes.every(ok) ? k.lanes.map(x => x.toLowerCase()) : [...d.lanes];
  return { lanes, sky:ok(k?.sky) ? k.sky.toLowerCase() : d.sky, arc:ok(k?.arc) ? k.arc.toLowerCase() : d.arc, arcLeft:ok(k?.arcLeft) ? k.arcLeft.toLowerCase() : d.arcLeft, arcRight:ok(k?.arcRight) ? k.arcRight.toLowerCase() : d.arcRight };
}
function rgba(hex, a){ const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }

const mkCanvas = (w, h) => typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(w, h) : (root.document && root.document.createElement ? Object.assign(root.document.createElement('canvas'), { width:w, height:h }) : null);
/** 演奏远景的统一处理：铺满（地平线在图的 30% 高度）→ 地平线以下叠一层提亮的同一张图（先生 11-30：黑的地方太多）→ 整体压暗。
    draw(ctx, X, Y, s) 负责把源图画在 (X, Y)、缩放 s；循环帧只画自己那一块，所以提亮和压暗都只作用在已有像素上（source-atop），不会把空白处涂黑。 */
function paintPlayBg(g, W, H, hy, dpr, iw, ih, draw, clip){
  const s = Math.max(W / iw, H / ih), X = (W - iw * s) / 2, Y = hy - ih * s * .3;
  draw(g, X, Y, s);
  const [cx, cy, cw, ch] = clip || [0, 0, W, H];
  const lift = mkCanvas(Math.max(1, Math.round(cw * dpr)), Math.max(1, Math.round(ch * dpr))), lg = lift && lift.getContext && lift.getContext('2d');
  if (lg && lg.createLinearGradient){
    lg.setTransform(dpr, 0, 0, dpr, -cx * dpr, -cy * dpr); lg.filter = 'brightness(1.9) saturate(1.1)'; draw(lg, X, Y, s); lg.filter = 'none';
    lg.globalCompositeOperation = 'destination-in'; const m = lg.createLinearGradient(0, hy, 0, H); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.35, 'rgba(0,0,0,.75)'); m.addColorStop(1, 'rgba(0,0,0,1)');
    lg.fillStyle = m; lg.fillRect(cx, cy, cw, ch);
    g.save(); g.globalCompositeOperation = 'source-atop'; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(lift, 0, 0); g.restore();
  }
  const gr = g.createLinearGradient(0, 0, 0, H);
  [[0, 'rgba(6,6,14,.18)'], [hy / H * .8, 'rgba(6,6,14,.06)'], [hy / H, 'rgba(5,5,12,.16)'], [hy / H + .15, 'rgba(5,5,12,.36)'], [hy / H + .4, 'rgba(4,4,10,.52)'], [1, 'rgba(4,4,10,.66)']].forEach(([o, col]) => gr.addColorStop(Math.min(1, o), col));
  g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = gr; g.fillRect(cx, cy, cw, ch); g.restore();
}

class RhythmEngine{
  constructor(canvas){
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.active = false; this.keyHeld = new Set(); this.pointerLane = -1; this.pointerSky = false;
    this.pauseSince = 0; this.pauseDuration = 0; this.raf = 0; this.fx = []; this.theme = THEME;
    this.settings = { ...DEFAULTS }; this.keys = normKeys(null); this.elapsed = 0; this.approach = 2.1; this.beatSec = .5; this.energy = .5;
    this.cursorX = 0; this.cursorSrc = 'key'; this.pointerX = null;
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    this.stars = Array.from({ length:90 }, () => [r(), r() * .29, .6 + r() * 1.4, r() * 6.28]);
    this.city = []; for (let x = 0; x < 1;){ const w = .012 + r() * .03; this.city.push([x, w, .01 + r() * .05, r()]); x += w + .002; }
    this.onKeyDown = e => {
      if (!this.active || this.pauseSince) return;
      const key = e.key.toLowerCase();
      const K = this.keys, bound = [...K.lanes, K.sky, K.arc, K.arcLeft, K.arcRight];
      if (bound.includes(key)) e.preventDefault();
      if (this.keyHeld.has(key)) return;
      this.keyHeld.add(key);
      const lane = K.lanes.indexOf(key);
      if (lane >= 0) this.press('ground', lane); else if (key === K.sky) this.press('sky'); else if (key === K.arc) this.grabArc();
      else if (key === K.arcLeft || key === K.arcRight) this.cursorSrc = 'key';
    };
    this.onKeyUp = e => { this.keyHeld.delete(e.key.toLowerCase()); };
    this.onPointerDown = e => {
      if (!this.active || this.pauseSince) return;
      e.preventDefault();
      const r2 = canvas.getBoundingClientRect(), x = (e.clientX - r2.left) / r2.width, y = (e.clientY - r2.top) / r2.height;
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      if (y > .62){ this.pointerLane = this.laneAt(e.clientX - r2.left); this.press('ground', this.pointerLane); }
      else { this.pointerSky = true; this.pointerX = this.screenToArc(e.clientX - r2.left); this.cursorSrc = 'pointer'; this.press('sky'); }
    };
    this.onPointerMove = e => { if (!this.pointerSky) return; const r2 = canvas.getBoundingClientRect(); this.pointerX = this.screenToArc(e.clientX - r2.left); };
    this.onPointerUp = () => { this.pointerLane = -1; this.pointerSky = false; this.pointerX = null; };
    root.addEventListener('keydown', this.onKeyDown);
    root.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointermove', this.onPointerMove);
    if (root.ShioInput) root.ShioInput.onPress = (kind, lane) => { if (kind === 'sky') this.press('sky'); else this.press('ground', lane); };
    canvas.addEventListener('pointercancel', this.onPointerUp);
    document.addEventListener('visibilitychange', () => { if (this.active && document.hidden && !this.pauseSince){ this.pause(); this.onAutoPause?.(); } });
    root.addEventListener('resize', () => this.resize());
    this.resize();
  }
  configure(settings){ this.settings = { ...DEFAULTS, ...settings }; this.keys = normKeys(settings && settings.keys); }
  resize(){
    const r = this.canvas.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    this.width = r.width; this.height = r.height;
    this.unitW = Math.min(r.width, r.height * 16 / 9);   // 轨道宽度按 16:9 区域算：超宽屏不会把轨道拉宽，较高的屏幕按宽度缩小
    const dpr = Math.min(root.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(r.width * dpr); this.canvas.height = Math.round(r.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ---------- 时钟 ----------
  now(){
    if (this.actx) return this.actx.currentTime - this.t0 - this.latency;
    const p = this.pauseSince || performance.now();
    return (p - this.t0p - this.pauseDuration) / 1000;
  }
  get clockSource(){ return this.actx ? 'audio' : 'performance'; }

  /** opts.fromBeat：从第几拍开始（整数；谱面编辑器的「从播放头试玩」用）。正式演奏始终从 0 开始。 */
  async start(stage, chart, accelerated, onUpdate, onComplete, opts = {}){
    if (this.active) this.stop();
    this.stage = stage; this.accelerated = accelerated; this.onUpdate = onUpdate; this.onComplete = onComplete;
    // P17 = N3（先生 2026-11-30）：音符、长按、判定线光晕不再用霓虹青，统一象牙白；本章色移到轨道两条边线（主题第 3 项）
    const th0 = Array.isArray(stage.theme) && stage.theme.length === 4 ? stage.theme : THEME;
    this.theme = [th0[0], th0[1], /^#[0-9a-f]{6}$/i.test(stage.color || '') ? stage.color : th0[2], NOTE_IVORY];
    this.accent = /^#[0-9a-f]{6}$/i.test(stage.color || '') ? stage.color : th0[3];   // 本章色：音块、命中光、判定线光晕的点缀
    // 专用演奏远景（docs/art-briefs/PLAY_BACKGROUNDS.md）：有图就画图，图没到 / 读不出来时照旧用程序画的夜空与城市剪影
    this.bgImg = null; this._bg = null; this.bgLoop = null; this._loopFrames = null;
    if (opts.loop && opts.loop.src && typeof root.Image === 'function'){ const L = { ...opts.loop, img:new root.Image() }; L.img.onload = () => { if (this.stage === stage){ this.bgLoop = L; this._loopFrames = null; } }; L.img.src = opts.loop.src; }
    if (opts.bg && typeof root.Image === 'function'){ const im = new root.Image(); im.onload = () => { if (this.stage === stage){ this.bgImg = im; this._bg = null; } }; im.src = opts.bg; }
    const tm = this.tm = T.TimingMap.of(stage);
    this.beatSec = tm.spbAt(0); this.approach = clamp(this.settings.approach, 1.2, 3.2); this.endTime = tm.timeOf(stage.beats) + 1;
    this.chart = chart.map((n, i) => ({ ...n, id:i, status:'pending', started:false, acc:0, time:tm.timeOf(n.beat), endTime:tm.timeOf(n.endBeat ?? n.beat) }));
    { const at = new Map(); for (const n of this.chart) if (n.type === 'tap' || n.type === 'hold'){ const k = Math.round(n.beat * 96); at.set(k, (at.get(k) || 0) + 1); }
      for (const n of this.chart) if ((n.type === 'tap' || n.type === 'hold') && at.get(Math.round(n.beat * 96)) > 1) n.double = true; }   // 双押（同一拍两个以上地面音符）
    const fromBeat = Math.max(0, Math.floor(opts.fromBeat || 0)), fromTime = fromBeat ? tm.timeOf(fromBeat) : 0; this.fromTime = fromTime;
    this.cursorX = 0; this.cursorSrc = 'key'; this.pointerX = null; this.energy = this.targetEnergy(fromTime - LEAD);
    this.active = true; this.elapsed = fromTime - LEAD; this.lastTime = fromTime - LEAD; this.combo = 0; this.maxCombo = 0; this.score = 0; this.hitCount = 0; this.miss = 0;
    this.counts = { pure:0, far:0, good:0, lost:0 }; this.offsets = []; this.fx = [];
    this.judgeLabel = ''; this.lastJudgeAt = -9; this.pauseDuration = 0; this.pauseSince = 0;
    this.keyHeld.clear(); this.pointerLane = -1; this.pointerSky = false;
    this.actx = null; this.song = null; this.latency = 0;
    const A = root.ShioAudio, ctx = A && A.gameCtx ? A.gameCtx() : null;
    if (A && A.prepare){
      let buf = null; try { buf = await Promise.race([A.prepare(stage), new Promise(r => setTimeout(r, 5000))]); } catch {}   // 正式乐曲文件（最多等 5 秒，否则用合成）
      if (!this.active) return;
      if (buf && buf.duration > this.endTime) this.endTime = buf.duration;   // 有正式乐曲时放到曲子结束（数据里的拍数是合成占位音乐的长度，比正式曲子短）
    }
    if (ctx){
      try { await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 500))]); } catch {}
      if (ctx.state === 'running'){
        this.actx = ctx; this.latency = ctx.outputLatency || ctx.baseLatency || 0; this.t0 = ctx.currentTime + LEAD - fromTime;
        this.song = A.createSong(stage); this.song?.start(this.t0 + fromTime, fromBeat);
      }
    }
    if (!this.active) return;
    if (!this.actx) this.t0p = performance.now() + (LEAD - fromTime) * 1000;
    this.resize(); this.frame();
  }
  stop(){ this.active = false; cancelAnimationFrame(this.raf); this.keyHeld.clear(); this.pointerLane = -1; this.pointerSky = false; this.pointerX = null; this.pauseSince = 0; if (this.song){ this.song.stop(.2); this.song = null; } if (this.actx && this.actx.state === 'suspended') this.actx.resume().catch(() => {}); }
  get paused(){ return this.active && !!this.pauseSince; }
  pause(){
    if (!this.active || this.pauseSince) return;
    this.pauseSince = performance.now(); this.keyHeld.clear(); this.pointerLane = -1; this.pointerSky = false;
    this.actx?.suspend().catch(() => {});
  }
  resume(){
    if (!this.active || !this.pauseSince) return;
    this.pauseDuration += performance.now() - this.pauseSince; this.pauseSince = 0;
    this.actx?.resume().catch(() => {});
  }
  /** 中止演奏（不结算）；返回已演奏的有效时长（毫秒，暂停不计）。 */
  abort(){ const ms = Math.max(0, Math.round((this.elapsed + LEAD - (this.fromTime || 0)) * 1000)); this.stop(); return ms; }

  // ---------- 输入与判定 ----------
  get pad(){ return root.ShioInput?.held || null; }
  laneHeld(l){ return this.keyHeld.has(this.keys.lanes[l]) || this.pointerLane === l || !!this.pad?.lanes?.[l]; }
  get arcHeld(){ return this.keyHeld.has(this.keys.arc) || this.pointerSky || !!this.pad?.arc; }
  get skyHeld(){ return this.keyHeld.has(this.keys.sky) || !!this.pad?.sky; }
  /** 屏幕横坐标（判定线处）→ arc 坐标 */
  /** 地面点击落在哪条轨道：与绘制用同一个 16:9 宽度单位（判定线处四条轨道占中间 0.6 × unitW），超宽屏上也对得上 */
  laneAt(px){ const u = this.unitW || this.width, left = this.width / 2 - .3 * u; return clamp(Math.floor((px - left) / (.6 * u) * 4), 0, 3); }
  screenToArc(px){ return clamp((px - this.width / 2) / (this.unitW * .15 * ARC_W), -1.2, 1.2); }
  /** 正在判定或即将开始（0.3 秒内）的音弧 */
  currentArc(t){ let best = null; for (const n of this.chart || []){ if (n.type !== 'arc' || n.status !== 'pending') continue; if (t >= n.time - .3 && t <= n.endTime && (!best || n.time < best.time)) best = n; } return best; }
  /** 按下 A：光标吸附到缎带当前位置（键盘没有绝对位置，这是「抓住」音弧的动作） */
  grabArc(){ if (!this.active || this.pauseSince) return; const t = this.now(), n = this.currentArc(t); this.cursorSrc = 'key'; if (n) this.cursorX = T.arcXAt(n, t); }
  updateCursor(t, dt){
    const n = this.currentArc(t), pad = this.pad;
    if (this.settings.autoplay || this.settings.arcAssist){ if (n) this.cursorX = T.arcXAt(n, t); return; }
    if (this.pointerSky && this.pointerX != null){ this.cursorX = this.pointerX; return; }
    if (pad?.arc){ this.cursorX = pad.stickX; this.cursorSrc = 'pad'; return; }
    const dir = (this.keyHeld.has(this.keys.arcRight) ? 1 : 0) - (this.keyHeld.has(this.keys.arcLeft) ? 1 : 0);
    if (dir) this.cursorX = clamp(this.cursorX + dir * ARC_KEY_SPEED * dt, -1.2, 1.2);
  }
  /** 当前时刻对应的乐段强度 */
  targetEnergy(t){ return T.energyAt(this.stage?.sections, this.tm ? this.tm.beatOf(t) : t / this.beatSec); }
  press(kind, lane){
    if (!this.active || this.pauseSince) return;
    const t = this.now() - (this.settings.offsetMs || 0) / 1000;
    let best = null, bd = WIN.good;
    for (const n of this.chart){
      if (n.status !== 'pending' || n.started) continue;
      if (kind === 'ground' ? !((n.type === 'tap' || n.type === 'hold') && n.lane === lane) : n.type !== 'sky') continue;
      const d = Math.abs(n.time - t); if (d <= bd){ bd = d; best = n; }
    }
    if (!best) return;
    const val = bd <= WIN.pure ? 1 : bd <= WIN.far ? .78 : .5;
    this.offsets.push(t - best.time);
    if (best.type === 'hold'){ best.started = true; best.startVal = val; best.startAt = Math.max(t, best.time); best.acc = 0; this.flash(best, val); root.ShioAudio?.hit('hold'); }
    else this.hit(best, val);
  }
  flash(n, val){ this.fx.push({ type:n.type, lane:n.lane, x:n.x || 0, t:this.elapsed, pure:val === 1 }); if (this.fx.length > 32) this.fx.shift(); this.judgeLabel = val === 1 ? 'PURE' : val > .7 ? 'FAR' : 'GOOD'; this.lastJudgeAt = this.elapsed; }
  hit(n, val, silent){
    if (n.status !== 'pending') return;
    n.status = 'hit'; this.score += val; this.hitCount++; this.combo++; this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.counts[val === 1 ? 'pure' : val > .7 ? 'far' : 'good']++;
    this.flash(n, val); if (!silent) root.ShioAudio?.hit(n.type);
  }
  missed(n){ if (n.status !== 'pending') return; n.status = 'miss'; this.miss++; this.counts.lost++; this.combo = 0; this.judgeLabel = 'LOST'; this.lastJudgeAt = this.elapsed; }
  update(t, dt){
    const auto = this.settings.autoplay;
    for (const n of this.chart){
      if (n.status !== 'pending') continue;
      if (n.type === 'arc'){
        if (t >= n.time && t <= n.endTime){
          const held = auto || this.arcHeld, on = held && (auto || this.settings.arcAssist || T.onArc(n, t, this.cursorX));
          if (on){ n.acc += dt; if (!n.active) root.ShioAudio?.hit('arc'); }
          n.active = on; n.held = held;
        }
        if (t > n.endTime){ const ratio = n.acc / Math.max(.001, n.endTime - n.time); if (ratio >= .58) this.hit(n, 1, true); else if (ratio >= .3) this.hit(n, .5, true); else this.missed(n); }
        continue;
      }
      if (n.type === 'hold'){
        if (!n.started){
          if (auto && t >= n.time){ n.started = true; n.startVal = 1; n.startAt = n.time; n.auto = true; this.flash(n, 1); root.ShioAudio?.hit('hold'); }
          else if (t > n.time + WIN.good) this.missed(n);
          continue;
        }
        const held = n.auto || this.laneHeld(n.lane);
        if (held){ n.acc += dt; n.releasedAt = null; } else if (n.releasedAt == null) n.releasedAt = t;
        const early = !held && t - n.releasedAt > .12 && t < n.endTime - .12;
        if (t >= n.endTime || early){
          const ratio = n.acc / Math.max(.001, n.endTime - n.startAt);
          if (ratio >= .85) this.hit(n, n.startVal, true); else if (ratio >= .5) this.hit(n, .5, true); else this.missed(n);
        }
        continue;
      }
      if (auto && t >= n.time) this.hit(n, 1);
      else if (t > n.time + WIN.good) this.missed(n);
    }
  }
  frame(){
    if (!this.active) return;
    if (!this.pauseSince){
      const t = this.now(), dt = clamp(t - this.lastTime, 0, .1);
      this.lastTime = t; this.elapsed = t;
      this.updateCursor(t, dt); this.update(t, dt);
      const e = this.settings.reduceEffects ? .15 : this.targetEnergy(t); this.energy += (e - this.energy) * Math.min(1, dt * 3);
      this.draw();
      this.onUpdate?.({ score:Math.round(1000000 * this.score / Math.max(this.chart.length, 1)), combo:this.combo, judge:t - this.lastJudgeAt < .55 ? this.judgeLabel : '', progress:clamp(t / this.endTime, 0, 1), remain:Math.max(0, this.endTime - t), countdown:t < 0 ? -t : 0 });
      if (t >= this.endTime){ this.finish(); return; }
    }
    this.raf = requestAnimationFrame(() => this.frame());
  }

  // ---------- 投影 ----------
  P(x, y, z){ const s = 1 / Math.max(.4, 1 + z * .42); return [this.width / 2 + x * this.unitW * .15 * s, this.height * .3 + (CAM_H - y) * (this.height * .56 / CAM_H) * s, s]; }
  poly(pts, fill, stroke, lw){ const c = this.ctx; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); if (fill){ c.fillStyle = fill; c.fill(); } if (stroke){ c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); } }
  line(a, b, stroke, lw){ const c = this.ctx; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); }
  staticBg(W, H, th, hy){
    const dpr = Math.min(root.devicePixelRatio || 1, 2), im = this.bgImg, key = `${W}x${H}@${dpr}|${th.join(',')}|${im ? im.src : ''}`;
    if (this._bg && this._bg.key === key) return this._bg.cv;
    const cv = mkCanvas(Math.round(W * dpr), Math.round(H * dpr)), g = cv && cv.getContext && cv.getContext('2d'); if (!g || !g.createLinearGradient) return null;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const lin = (x0, y0, x1, y1, st) => { const gr = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, col]) => gr.addColorStop(o, col)); return gr; };
    if (im && im.naturalWidth) paintPlayBg(g, W, H, hy, dpr, im.naturalWidth, im.naturalHeight, (ctx, X, Y, s) => ctx.drawImage(im, X, Y, im.naturalWidth * s, im.naturalHeight * s));
    else {
      g.fillStyle = lin(0, 0, 0, hy, [[0, th[0]], [.72, th[1]], [1, rgba(th[2], .85)]]); g.fillRect(0, 0, W, hy);
      g.fillStyle = lin(0, hy, 0, H, [[0, rgba(th[1], .9)], [.16, '#090b1f'], [1, '#04050d']]); g.fillRect(0, hy, W, H - hy);
    }
    this._bg = { key, cv }; this._loopFrames = null; return cv;
  }
  /** 远景的循环区域（docs/art/play-background-loops 裁出的 10 帧）：按当前画面尺寸，把每一帧经过和静态背景完全相同的处理（铺满、提亮、压暗），缓存成小画布 */
  loopFrames(W, H, hy){
    const L = this.bgLoop, im = this.bgImg; if (!L || !L.img || !L.img.naturalWidth || !im || !im.naturalWidth) return null;
    const dpr = Math.min(root.devicePixelRatio || 1, 2), key = `${W}x${H}@${dpr}|${L.img.src}`;
    if (this._loopFrames && this._loopFrames.key === key) return this._loopFrames;
    const sw = L.size ? L.size[0] : im.naturalWidth, k0 = im.naturalWidth / sw;   // 原图坐标 → 实际远景图坐标
    const s = Math.max(W / im.naturalWidth, H / im.naturalHeight), X0 = (W - im.naturalWidth * s) / 2, Y0 = hy - im.naturalHeight * s * .3;
    const rx = Math.floor(X0 + L.x * k0 * s), ry = Math.floor(Y0 + L.y * k0 * s), rw = Math.ceil(L.w * k0 * s) + 2, rh = Math.ceil(L.h * k0 * s) + 2;
    const frames = [];
    for (let f = 0; f < L.frames; f++){
      const cv = mkCanvas(Math.max(1, Math.round(rw * dpr)), Math.max(1, Math.round(rh * dpr))), g = cv && cv.getContext && cv.getContext('2d'); if (!g) return null;
      g.setTransform(dpr, 0, 0, dpr, -rx * dpr, -ry * dpr);
      paintPlayBg(g, W, H, hy, dpr, im.naturalWidth, im.naturalHeight, (ctx, X, Y, sc) => ctx.drawImage(L.img, 0, f * L.h, L.w, L.h, X + L.x * k0 * sc, Y + L.y * k0 * sc, L.w * k0 * sc, L.h * k0 * sc), [rx, ry, rw, rh]);
      frames.push(cv);
    }
    return (this._loopFrames = { key, frames, rx, ry, rw, rh, ms:L.ms || 200 });
  }
  lin(x0, y0, x1, y1, stops){ const g = this.ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; }

  draw(){
    const c = this.ctx, W = this.width, H = this.height; if (!W || !H) return;
    const low = !!this.settings.reduceEffects, th = this.theme, t = this.elapsed, ap = this.approach, hy = H * .3;
    const tm = this.tm || (this.tm = T.TimingMap.of(this.stage || { bpm:60 / this.beatSec }));
    const E = low ? .15 : clamp(this.energy, 0, 1);   // 乐段强度：只影响装饰，不影响音符与判定线的亮度
    const tb = tm.beatOf(t), tbEnd = tm.beatOf(t + ap), pulse = low ? 0 : Math.max(0, 1 - (((tb % 1) + 1) % 1) * 2.4) * (.4 + E * .6);
    const zOf = (time) => (time - t) / ap * ZF, glow = (col, b) => { if (!low){ c.shadowColor = col; c.shadowBlur = b; } }, noGlow = () => { c.shadowBlur = 0; };
    const timeOf = (n) => n.time ?? tm.timeOf(n.beat), endOf = (n) => n.endTime ?? tm.timeOf(n.endBeat ?? n.beat);
    const ac = this.accent || th[3], NS = this.noteStyle || RhythmEngine.noteStyle || 'multi';
    // 音块颜色（先生 11-30：象牙白太单调）。chapter：本章色 → 象牙白渐变；type：单押象牙白、长按本章色、双押暖金；lane：外侧两轨本章色、内侧两轨象牙白
    // multi（先生 11-30 定：音块颜色要多种多样）：四条轨道各一种柔和的颜色（珊瑚 / 杏黄 / 薄荷 / 薰衣草，避开只给加速用的玫红和天空音符的粉），
    // 长按沿用本轨颜色，双押换成象牙白，提醒同时按
    const noteCol = (n) => NS === 'multi' ? (n.double ? NOTE_IVORY : LANE_COLORS[n.lane] || NOTE_IVORY) : NS === 'type' ? (n.double ? '#ffcf86' : n.type === 'hold' ? ac : NOTE_IVORY) : NS === 'lane' ? (n.lane === 0 || n.lane === 3 ? ac : NOTE_IVORY) : ac;

    // 背景：夜空 → 地平线的光 → 海面
    c.clearRect(0, 0, W, H);
    // 计划第 5 节：天空与海面的两层渐变每帧都一样，画进按尺寸 / 主题缓存的离屏画布，只在尺寸或章节变化时重画（没有离屏画布时照旧直接画）
    const bg = this.staticBg(W, H, th, hy);
    if (bg) c.drawImage(bg, 0, 0, W, H);
    // 远景循环：只叠会动的那一块，相邻两帧交叉淡入（低演出模式不播）
    if (bg && !low && this.bgLoop){
      const LF = this.loopFrames(W, H, hy);
      if (LF){ const n = LF.frames.length, ph = (performance.now() / LF.ms) % n, i0 = Math.floor(ph), i1 = (i0 + 1) % n, a = ph - i0;
        c.drawImage(LF.frames[i0], LF.rx, LF.ry, LF.rw, LF.rh); c.save(); c.globalAlpha = a; c.drawImage(LF.frames[i1], LF.rx, LF.ry, LF.rw, LF.rh); c.restore(); }
    }
    else {
      c.fillStyle = this.lin(0, 0, 0, hy, [[0, th[0]], [.72, th[1]], [1, rgba(th[2], .85)]]); c.fillRect(0, 0, W, hy);
      c.fillStyle = this.lin(0, hy, 0, H, [[0, rgba(th[1], .9)], [.16, '#090b1f'], [1, '#04050d']]); c.fillRect(0, hy, W, H - hy);
    }
    if (!low){
      if (!this.bgImg) for (const [sx, sy, r, ph] of this.stars){ c.fillStyle = `rgba(255,255,255,${(.35 + .45 * Math.sin(t * 1.7 + ph)).toFixed(2)})`; c.fillRect(sx * W, sy * H, r, r); }
      c.fillStyle = this.lin(0, hy - H * .1, 0, hy, [[0, rgba(th[3], 0)], [1, rgba(th[3], this.bgImg ? (E * .2 + pulse * .1) * .35 : .06 + E * .2 + pulse * .1)]]); c.fillRect(0, hy - H * .1, W, H * .1);
      // 高潮段的光带：只在强度 > 0.55 的乐段出现，随拍子缓慢起伏（参考 B 的霓虹只限强调场景）
      if (E > .55){
        const k = (E - .55) / .45;
        for (let i = 0; i < 3; i++){
          const base = hy * (.34 + i * .17), amp = H * .025 * (1 + i * .4), ph = t * (.35 + i * .12) + i * 2.1;
          c.beginPath(); for (let x = 0; x <= W; x += W / 48){ const y = base + Math.sin(x / W * 6.28 * (1 + i * .5) + ph) * amp; x ? c.lineTo(x, y) : c.moveTo(x, y); }
          c.strokeStyle = rgba(i === 1 ? th[3] : th[2], k * (.16 + pulse * .1)); c.lineWidth = H * (.012 + i * .006); c.stroke();
        }
      }
    }
    if (!this.bgImg){   // 方块城市剪影只是没有远景图时的占位
    c.fillStyle = 'rgba(6,8,24,.92)';
    for (const [x, w, h] of this.city) c.fillRect(x * W, hy - h * H, w * W + 1, h * H + 1);
    if (!low){ c.fillStyle = rgba(th[3], .5); for (const [x, w, h, k] of this.city) if (k > .45) c.fillRect((x + w * .3) * W, hy - h * H * (.3 + k * .5), 2, 2); }
    }

    // 路灯与拱门：只负责速度感，低演出模式不绘制
    if (!low){
      for (let b = Math.ceil(tb / 2) * 2; b <= tbEnd; b += 2){
        const z = zOf(tm.timeOf(b)); if (z < -.3 || z > ZF) continue;
        const a = (1 - z / ZF) * (.35 + E * .65) * clamp(z / 2.2, 0, 1);   // 靠近镜头时淡出，避免压住 HUD
        for (const sx of [-1, 1]){ const p0 = this.P(sx * 3.3, 0, z), p1 = this.P(sx * 3.3, 2.3, z); this.line(p0, p1, rgba(th[2], a * .7), 1 + p0[2] * 2.5); c.fillStyle = rgba(th[3], a); c.fillRect(p1[0] - 2 * p1[2] - 1, p1[1] - 2, 4 * p1[2] + 2, 3 * p1[2] + 2); }
        if (b % 4 === 0){ c.beginPath(); for (let i = 0; i <= 16; i++){ const an = Math.PI * i / 16, p = this.P(3.3 * Math.cos(an), 2.3 + 1.2 * Math.sin(an), z); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.strokeStyle = rgba(th[3], a * .55); c.lineWidth = 1 + (1 - z / ZF) * 2; c.stroke(); }
      }
    }

    // 轨道
    const f0 = this.P(-2, 0, ZF), f1 = this.P(2, 0, ZF), n0 = this.P(-2, 0, -.5), n1 = this.P(2, 0, -.5);
    this.poly([f0, f1, n1, n0], this.lin(0, f0[1], 0, n0[1], this.bgImg ? [[0, rgba(th[1], .18)], [.5, 'rgba(12,11,26,.56)'], [1, 'rgba(8,8,20,.74)']] : [[0, rgba(th[1], .25)], [.5, 'rgba(14,14,46,.82)'], [1, 'rgba(8,9,28,.94)']]));   // 有远景图时轨道半透明，让地面 / 水面透出来（先生 11-30：黑的地方太多）
    for (let b = Math.ceil(tb); b <= tbEnd; b++){ const z = zOf(tm.timeOf(b)); if (z < 0 || z > ZF) continue; this.line(this.P(-2, 0, z), this.P(2, 0, z), b % 4 === 0 ? rgba(th[3], .34) : 'rgba(255,255,255,.08)', b % 4 === 0 ? 1.6 : 1); }
    for (const x of [-1, 0, 1]) this.line(this.P(x, 0, ZF), this.P(x, 0, -.5), 'rgba(255,255,255,.13)', 1);
    for (let l = 0; l < 4; l++){ if (!this.laneHeld(l)) continue; const a = this.P(l - 2, 0, ZF * .7), b = this.P(l - 1, 0, ZF * .7), d = this.P(l - 1, 0, 0), e = this.P(l - 2, 0, 0); this.poly([a, b, d, e], this.lin(0, a[1], 0, d[1], [[0, rgba(th[3], 0)], [1, rgba(th[3], .32)]])); }
    c.save(); glow(th[2], 6 + E * 16 + pulse * 14);
    for (const x of [-2, 2]) this.line(this.P(x, 0, ZF), this.P(x, 0, -.5), th[2], 3);
    noGlow(); for (const x of [-2, 2]) this.line(this.P(x, 0, ZF), this.P(x, 0, -.5), 'rgba(255,255,255,.75)', 1);
    c.restore();
    for (const x of [-2, 2]) this.line(this.P(x, SKY, ZF), this.P(x, SKY, 0), rgba(th[2], .28), 1);

    // 音符（由远到近）
    const vis = [];
    for (const n of this.chart || []){ if (n.status !== 'pending') continue; if (zOf(timeOf(n)) > ZF || zOf(endOf(n)) < -.45) continue; vis.push(n); }
    vis.sort((a, b) => timeOf(b) - timeOf(a));
    for (const n of vis){
      const z = zOf(timeOf(n));
      if (n.type === 'tap'){
        const x = n.lane - 1.5, a = this.P(x - .44, 0, z + .55), b = this.P(x + .44, 0, z + .55), d = this.P(x + .44, 0, z), e = this.P(x - .44, 0, z);
        const nc = noteCol(n); c.save(); glow(nc, 12); this.poly([a, b, d, e], this.lin(0, a[1], 0, d[1], NS === 'chapter' || NS === 'multi' ? [[0, rgba(nc, .95)], [.7, rgba(nc, .85)], [1, '#fffaf2']] : [[0, rgba(nc, .8)], [1, nc === NOTE_IVORY ? '#fffaf2' : rgba(nc, .55)]])); c.restore();
        this.line(e, d, '#ffffff', 1.5 + e[2] * 2);
      } else if (n.type === 'hold'){
        const x = n.lane - 1.5, z0 = n.started ? Math.max(0, z) : z, z1 = Math.min(ZF, zOf(endOf(n)));
        if (z1 > z0){ const a = this.P(x - .36, 0, z1), b = this.P(x + .36, 0, z1), d = this.P(x + .36, 0, z0), e = this.P(x - .36, 0, z0), on = n.started && (n.auto || this.laneHeld(n.lane));
          const hc = noteCol(n); c.save(); if (on) glow(hc, 18); this.poly([a, b, d, e], this.lin(0, a[1], 0, d[1], [[0, rgba(hc, on ? .5 : .28)], [1, rgba(hc, on ? .85 : .5)]]), rgba('#ffffff', on ? .9 : .5), 1.2); c.restore();
          this.line(this.P(x, 0, z1), this.P(x, 0, z0), 'rgba(255,255,255,.6)', 1);
          const h0 = this.P(x - .44, 0, z0 + .5), h1 = this.P(x + .44, 0, z0 + .5), h2 = this.P(x + .44, 0, z0), h3 = this.P(x - .44, 0, z0); this.poly([h0, h1, h2, h3], '#fffaf2'); }
      } else if (n.type === 'sky'){
        const x = (n.x || 0) * 1.4, w = .7;
        this.poly([this.P(x - w, 0, z + .55), this.P(x + w, 0, z + .55), this.P(x + w, 0, z), this.P(x - w, 0, z)], 'rgba(0,0,0,.3)');
        this.line(this.P(x - w, 0, z), this.P(x - w, SKY, z), 'rgba(255,160,215,.22)', 1); this.line(this.P(x + w, 0, z), this.P(x + w, SKY, z), 'rgba(255,160,215,.22)', 1);
        const a = this.P(x - w, SKY, z + .55), b = this.P(x + w, SKY, z + .55), d = this.P(x + w, SKY, z), e = this.P(x - w, SKY, z);
        c.save(); glow('#ff7ac8', 14); this.poly([a, b, d, e], this.lin(0, a[1], 0, d[1], [[0, 'rgba(255,122,200,.8)'], [1, '#ffe6f4']])); c.restore();
        this.line(e, d, '#ffffff', 1.5 + e[2] * 2);
      } else if (n.type === 'arc'){
        const s = timeOf(n), en = endOf(n), L = [], Rr = [], G = [], span = { time:s, endTime:en, fromX:n.fromX, toX:n.toX };
        for (let i = 0; i <= 22; i++){ const tt = s + (en - s) * i / 22, zz = zOf(tt); if (zz < -.05 || zz > ZF) continue; const x = T.arcXAt(span, tt) * ARC_W; L.push(this.P(x - .26, SKY, zz)); Rr.push(this.P(x + .26, SKY, zz)); G.push(this.P(x, 0, zz)); }
        if (L.length > 1){
          c.beginPath(); G.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 5; c.stroke();
          const near = L[0], farp = L[L.length - 1];
          c.save(); glow(n.active ? '#ffffff' : th[2], n.active ? 22 : 12);
          this.poly([...L, ...Rr.reverse()], this.lin(0, farp[1], 0, near[1], [[0, rgba(th[2], .55)], [1, n.active ? 'rgba(255,220,245,.95)' : 'rgba(255,143,208,.8)']]), 'rgba(255,255,255,.7)', 1.2); c.restore();
        }
      }
    }

    // 判定线
    const j0 = this.P(-2, 0, 0), j1 = this.P(2, 0, 0), s0 = this.P(-2, SKY, 0), s1 = this.P(2, SKY, 0);
    c.save(); glow(ac, 16 + pulse * 10); this.line(j0, j1, '#fff8ee', 4); glow('#ff7ac8', 12); this.line(s0, s1, this.skyHeld || this.arcHeld ? '#ffffff' : 'rgba(255,170,220,.9)', 2.5); c.restore();
    this.line(j0, s0, rgba(th[2], .5), 1.5); this.line(j1, s1, rgba(th[2], .5), 1.5);   // 判定门：把地面线与天空线连成一个框
    for (let l = 0; l < 4; l++){ const a = this.P(l - 2 + .08, 0, .3), b = this.P(l - 1 - .08, 0, .3), d = this.P(l - 1 - .08, 0, -.3), e = this.P(l - 2 + .08, 0, -.3); this.poly([a, b, d, e], this.laneHeld(l) ? rgba(th[3], .5) : null, 'rgba(255,255,255,.4)', 1); }

    // 音弧光标：有音弧临近时显示在天空线上。白 = 在缎带上，红 = 按住但偏离，空心 = 未按住
    const arcNear = (this.chart || []).find(n => n.type === 'arc' && n.status === 'pending' && t >= timeOf(n) - ap * .6 && t <= endOf(n));
    if (arcNear){
      const p = this.P(clamp(this.cursorX, -1.2, 1.2) * ARC_W, SKY, 0), k = W / 1600, r = 15 * k + 4, on = !!arcNear.active, held = !!arcNear.held || this.arcHeld;
      c.save(); if (on) glow('#ffffff', 18);
      c.beginPath(); c.moveTo(p[0], p[1] - r); c.lineTo(p[0] + r, p[1]); c.lineTo(p[0], p[1] + r); c.lineTo(p[0] - r, p[1]); c.closePath();
      if (held){ c.fillStyle = on ? '#ffffff' : 'rgba(255,92,120,.9)'; c.fill(); }
      c.strokeStyle = on ? '#ffffff' : 'rgba(255,190,225,.95)'; c.lineWidth = 2; c.stroke();
      c.restore();
    }

    // 命中特效
    for (const f of this.fx){
      const a = (t - f.t) / .36; if (a < 0 || a > 1) continue;
      const sky = f.type === 'sky' || f.type === 'arc', p = this.P(sky ? f.x * 1.4 : f.lane - 1.5, sky ? SKY : 0, 0), col = sky ? '#ff9ad6' : ac, k = W / 1600;
      c.save(); c.globalAlpha = (1 - a) * (f.pure ? 1 : .6);
      c.strokeStyle = col; c.lineWidth = 3 * (1 - a) + 1; c.beginPath(); c.ellipse(p[0], p[1], (sky ? 70 : 62) * k * (.4 + a * 1.2), 18 * k * (.4 + a * 1.2), 0, 0, Math.PI * 2); c.stroke();
      if (!low){
        c.fillStyle = this.lin(0, p[1] - H * .2, 0, p[1], [[0, rgba(col, 0)], [1, rgba(col, .5)]]); c.fillRect(p[0] - 30 * k, p[1] - H * .2, 60 * k, H * .2);
        c.fillStyle = '#ffffff'; for (let i = 0; i < 9; i++){ const an = i * 2.4 + f.t * 9, d = (30 + (i % 3) * 26) * k * a; c.fillRect(p[0] + Math.cos(an) * d * 1.6, p[1] - Math.abs(Math.sin(an)) * d * 1.3 - a * 20 * k, 3 * k, 3 * k); }
      }
      c.restore();
    }

    // 按键提示
    c.fillStyle = 'rgba(255,255,255,.7)'; c.textAlign = 'center'; c.font = `600 ${Math.max(11, Math.round(H * .02))}px system-ui`;
    const pad = RhythmEngine.padHints;   // 用手柄时显示手柄按键（由 app.js 按输入设备设置）。按键标签画在判定线下方的按键区（z=-.2；原来 -.6 在画面外）
    for (let i = 0; i < 4; i++){ const p = this.P(i - 1.5, 0, -.2); c.fillText(pad ? PAD_LANES[i] : keyName(this.keys.lanes[i]), p[0], p[1] + H * .012); }
    // 天空 / 音弧的操作提示：只在每首的前 8 秒显示，之后 1.5 秒淡出（整首常驻是视觉噪声；暂停里有完整说明）
    const hintA = !this.active ? .75 : .75 * clamp(1 - ((this.elapsed || 0) - 8) / 1.5, 0, 1);
    c.font = `500 ${Math.max(10, Math.round(H * .015))}px system-ui`; c.fillStyle = `rgba(255,200,230,${hintA.toFixed(3)})`; c.textAlign = 'left';
    const K = this.keys, sk = keyName(K.sky), ak = keyName(K.arc), tr = root.ShioI18n ? root.ShioI18n.t : (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => v[k]);
    if (pad) c.fillText(tr('{sky} · 天空音符　　推摇杆 · 音弧', { sky:'X / Y' }), s1[0] + W * .012, s1[1] + 4); else
    c.fillText(this.settings.arcAssist ? tr('{sky} · 天空音符　　按住 {arc} · 音弧（辅助）', { sky:sk, arc:ak }) : tr('{sky} · 天空音符　　按住 {arc} + {l} {r} · 音弧', { sky:sk, arc:ak, l:keyName(K.arcLeft), r:keyName(K.arcRight) }), s1[0] + W * .012, s1[1] + 4);
  }

  finish(){
    if (!this.active) return;
    const total = Math.max(this.chart.length, 1), good = this.score / total, clear = this.accelerated || good >= .50;
    // CORE-001：整首歌播放完毕时生成演奏凭证（终曲结算必需）
    const performance_ = { totalNotes:this.chart.length, judgedNotes:this.hitCount + this.miss, songMs:Math.round(this.endTime * 1000), playedMs:Math.round(this.elapsed * 1000) };
    const finalePerformed = performance_.totalNotes > 0 && performance_.judgedNotes === performance_.totalNotes && performance_.playedMs >= performance_.songMs;
    const o = this.offsets, mean = o.length ? o.reduce((a, b) => a + b, 0) / o.length : 0;
    const result = { clear, accuracy:good, score:Math.round(1000000 * good), maxCombo:this.maxCombo, hits:this.hitCount, total:this.chart.length, miss:this.miss,
      fullCombo:this.miss === 0 && this.chart.length > 0, counts:{ ...this.counts },
      timing:{ meanMs:Math.round(mean * 1000), early:o.filter(x => x < -.02).length, late:o.filter(x => x > .02).length, clock:this.clockSource },
      durationMs:Math.max(0, Math.round((this.elapsed + LEAD - (this.fromTime || 0)) * 1000)), accelerated:this.accelerated,
      mode:this.accelerated ? 'ACCELERATED' : 'NORMAL', finalePerformed, performance:performance_ };
    this.stop(); this.onComplete?.(result);
  }
}
RhythmEngine.LEAD = LEAD; RhythmEngine.WINDOWS = WIN; RhythmEngine.DEFAULT_KEYS = DEFAULT_KEYS; RhythmEngine.keyName = keyName; RhythmEngine.normKeys = normKeys;
root.RhythmEngine = RhythmEngine;
})(window);
