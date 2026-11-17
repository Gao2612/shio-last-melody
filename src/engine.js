/*
 * 《汐声》节奏引擎（V0.1 引擎 + UI 重构所需的最小扩展）
 * 新增：暂停/继续、判定偏移、音符速度、音量、减少特效、开发用自动演奏。
 * 精确音频主时钟、真实音弧轨迹与 Hold 属于 ENGINE-001。
 */
(function(root){
'use strict';
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const DEFAULTS = { approach:2.1, offsetMs:0, volume:.8, reduceEffects:false, autoplay:false };

class RhythmEngine{
  constructor(canvas){
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.active = false; this.keyHeld = new Set(); this.pointerHeld = false;
    this.pauseSince = 0; this.pauseDuration = 0; this.raf = 0; this.fx = [];
    this.settings = { ...DEFAULTS };
    this.onKeyDown = e => {
      if (!this.active || this.pauseSince) return;
      const key = e.key.toLowerCase();
      if (['d','f','j','k','a',' '].includes(key)) e.preventDefault();
      if (this.keyHeld.has(key)) return;
      this.keyHeld.add(key);
      const lanes = { d:0, f:1, j:2, k:3 };
      if (key in lanes) this.press('tap', lanes[key]);
      else if (key === ' ') this.press('sky');
      else if (key === 'a') this.press('arc');
    };
    this.onKeyUp = e => { this.keyHeld.delete(e.key.toLowerCase()); };
    this.onPointerDown = e => {
      if (!this.active || this.pauseSince) return;
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      this.pointerHeld = true;
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      if (y > .65){ const lane = Math.round((x - .5) / .65 * 3 + 1.5); this.press('tap', clamp(lane, 0, 3)); }
      else { this.press('arc'); this.press('sky'); }
    };
    this.onPointerUp = () => { this.pointerHeld = false; };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointercancel', this.onPointerUp);
    document.addEventListener('visibilitychange', () => {
      if (this.active && document.hidden && !this.pauseSince){ this.pause(); this.onAutoPause?.(); }
    });
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }
  configure(settings){ this.settings = { ...DEFAULTS, ...settings }; }
  resize(){
    const r = this.canvas.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    this.width = r.width; this.height = r.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(r.width * dpr); this.canvas.height = Math.round(r.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  async start(stage, chart, accelerated, onUpdate, onComplete){
    if (this.active) this.stop();
    this.stage = stage; this.accelerated = accelerated; this.onUpdate = onUpdate; this.onComplete = onComplete;
    this.chart = chart.map((n, i) => ({ ...n, id:i, status:'pending', arcAccum:0, started:false }));
    this.active = true; this.elapsed = 0; this.combo = 0; this.maxCombo = 0; this.score = 0; this.hitCount = 0; this.miss = 0;
    this.counts = { pure:0, far:0, good:0, lost:0 };
    this.fx = []; this.judgeLabel = 'READY'; this.lastJudgeAt = 0; this.lastTime = 0; this.pauseDuration = 0; this.pauseSince = 0; this.playedBeat = -1;
    this.keyHeld.clear(); this.pointerHeld = false;
    this.beatSec = 60 / stage.bpm; this.approach = clamp(this.settings.approach, 1.2, 3.2); this.endTime = stage.beats * this.beatSec + 1;
    this.audioSupported = !!(window.AudioContext || window.webkitAudioContext);
    if (this.audioSupported){
      try { this.audio = this.audio || new (window.AudioContext || window.webkitAudioContext)(); await this.audio.resume(); }
      catch (err) { this.audioSupported = false; }
    }
    if (!this.active) return;
    this.startAt = performance.now(); this.resize(); this.frame();
  }
  stop(){ this.active = false; cancelAnimationFrame(this.raf); this.keyHeld.clear(); this.pointerHeld = false; this.pauseSince = 0; }
  get paused(){ return this.active && !!this.pauseSince; }
  pause(){
    if (!this.active || this.pauseSince) return;
    this.pauseSince = performance.now(); this.keyHeld.clear(); this.pointerHeld = false;
    this.audio?.suspend().catch(() => {});
  }
  resume(){
    if (!this.active || !this.pauseSince) return;
    this.pauseDuration += performance.now() - this.pauseSince; this.pauseSince = 0;
    this.audio?.resume().catch(() => {});
  }
  /** 中止演奏（不结算）；返回已演奏的有效时长（毫秒），计入本关失败时间。 */
  abort(){ const ms = Math.max(0, Math.round((this.elapsed || 0) * 1000)); this.stop(); return ms; }
  now(){ return (performance.now() - this.startAt - this.pauseDuration) / 1000; }
  press(type, lane){
    if (!this.active || this.pauseSince) return;
    const t = this.now() - (this.settings.offsetMs || 0) / 1000;   // 玩家设备延迟校准
    const candidates = this.chart.filter(n => n.status === 'pending' && n.type === type && (type !== 'tap' || n.lane === lane) && Math.abs(n.beat * this.beatSec - t) <= .24)
      .sort((a, b) => Math.abs(a.beat * this.beatSec - t) - Math.abs(b.beat * this.beatSec - t));
    const n = candidates[0]; if (!n) return;
    if (type === 'arc'){ n.started = true; n.arcAccum = 0; n.arcLast = t; this.judgeLabel = 'ARC'; this.lastJudgeAt = this.elapsed; return; }
    const diff = Math.abs(n.beat * this.beatSec - t), value = diff <= .075 ? 1 : diff <= .145 ? .78 : .5;
    this.hit(n, value, value === 1 ? 'PURE' : value > .7 ? 'FAR' : 'GOOD');
  }
  hit(n, val, word){
    if (n.status !== 'pending') return;
    n.status = 'hit'; this.score += val; this.hitCount++; this.combo++; this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.counts[val === 1 ? 'pure' : val > .7 ? 'far' : 'good']++;
    this.judgeLabel = word; this.lastJudgeAt = this.elapsed;
    this.fx.push({ type:n.type, lane:n.lane, t:this.elapsed, pure:val === 1 }); if (this.fx.length > 24) this.fx.shift();
  }
  missed(n){ if (n.status !== 'pending') return; n.status = 'miss'; this.miss++; this.counts.lost++; this.combo = 0; this.judgeLabel = 'LOST'; this.lastJudgeAt = this.elapsed; }
  sound(beat){
    if (!this.audioSupported || !this.audio || this.audio.state !== 'running') return;
    const vol = clamp(this.settings.volume, 0, 1); if (vol <= 0) return;
    const ctx = this.audio, idx = beat % this.stage.melody.length, offset = this.stage.melody[idx], freq = 220 * Math.pow(2, offset / 12);
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime((beat % 4 === 0 ? .078 : .042) * vol + .0001, ctx.currentTime + .013);
    gain.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + .26);
    osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + .28);
  }
  frame(){
    if (!this.active) return;
    if (!this.pauseSince){
      this.elapsed = this.now();
      const dt = Math.max(0, this.elapsed - this.lastTime); this.lastTime = this.elapsed;
      const currentBeat = Math.floor(this.elapsed / this.beatSec);
      if (currentBeat > this.playedBeat && currentBeat < this.stage.beats){ this.playedBeat = currentBeat; this.sound(currentBeat); }
      for (const n of this.chart){
        if (n.status !== 'pending') continue;
        const target = n.beat * this.beatSec;
        if (this.settings.autoplay && this.elapsed >= target){   // 开发用：自动演奏（周目会被标记为开发测试，不进榜）
          if (n.type === 'arc'){ n.started = true; n.arcAccum += dt; }
          else { this.hit(n, 1, 'AUTO'); continue; }
        }
        if (n.type === 'arc'){
          if (n.started){
            if (this.keyHeld.has('a') || this.pointerHeld) n.arcAccum += dt;
            if (this.elapsed >= n.endBeat * this.beatSec){
              const needed = (n.endBeat - n.beat) * this.beatSec * .58;
              if (n.arcAccum >= needed) this.hit(n, 1, 'ARC PURE'); else this.missed(n);
            }
          } else if (this.elapsed > target + .24) this.missed(n);
        } else if (this.elapsed > target + .24) this.missed(n);
      }
      this.draw();
      this.onUpdate?.({ score:Math.round(1000000 * this.score / Math.max(this.chart.length, 1)), combo:this.combo, judge:this.elapsed - this.lastJudgeAt < .55 ? this.judgeLabel : '', progress:clamp(this.elapsed / this.endTime, 0, 1) });
      if (this.elapsed >= this.endTime){ this.finish(); return; }
    }
    this.raf = requestAnimationFrame(() => this.frame());
  }
  project(t, lane, sky = false){
    const p = clamp(t / this.approach, 0, 1), ease = p * p * .63 + p * .37;
    const nearW = this.width * .62, farW = this.width * .15, w = nearW * (1 - ease) + farW * ease;
    const yNear = this.height * .84, yFar = this.height * .2;
    const y = (sky ? this.height * .5 : yNear) * (1 - ease) + (sky ? this.height * .12 : yFar) * ease;
    const x = this.width * .5 + (lane - 1.5) / 3 * w;
    return { x, y, w, p };
  }
  draw(){
    const ctx = this.ctx, w = this.width, h = this.height; if (!w || !h) return;
    const glow = !this.settings.reduceEffects;
    ctx.clearRect(0, 0, w, h);
    const far = this.project(this.approach, 1.5), near = this.project(0, 1.5), yFar = far.y, yNear = near.y;
    const grad = ctx.createLinearGradient(0, yFar, 0, yNear);
    grad.addColorStop(0, 'rgba(120,170,205,.06)'); grad.addColorStop(1, 'rgba(20,36,62,.72)');
    ctx.fillStyle = grad; ctx.beginPath();
    ctx.moveTo(w / 2 - far.w * .57, yFar); ctx.lineTo(w / 2 + far.w * .57, yFar); ctx.lineTo(w / 2 + near.w * .57, yNear); ctx.lineTo(w / 2 - near.w * .57, yNear);
    ctx.closePath(); ctx.fill();
    for (let j = 0; j <= 4; j++){
      const fx = w / 2 - far.w * .5 + far.w * j / 4, nx = w / 2 - near.w * .5 + near.w * j / 4;
      ctx.beginPath(); ctx.moveTo(fx, yFar); ctx.lineTo(nx, yNear);
      ctx.strokeStyle = j === 0 || j === 4 ? 'rgba(232,244,255,.55)' : 'rgba(220,241,255,.22)'; ctx.lineWidth = 1.2; ctx.stroke();
    }
    for (let b = Math.floor(this.elapsed / this.beatSec); b <= Math.ceil((this.elapsed + this.approach) / this.beatSec); b++){
      const d = b * this.beatSec - this.elapsed; if (d < 0 || d > this.approach) continue;
      const p = this.project(d, 1.5);
      ctx.beginPath(); ctx.moveTo(w / 2 - p.w * .52, p.y); ctx.lineTo(w / 2 + p.w * .52, p.y);
      ctx.strokeStyle = b % 4 === 0 ? 'rgba(241,244,255,.32)' : 'rgba(245,247,255,.09)'; ctx.lineWidth = b % 4 === 0 ? 2 : 1; ctx.stroke();
    }
    // 按住的轨道高亮
    const laneKeys = ['d', 'f', 'j', 'k'];
    for (let i = 0; i < 4; i++){
      if (!this.keyHeld.has(laneKeys[i])) continue;
      const fx0 = w / 2 - far.w * .5 + far.w * i / 4, fx1 = fx0 + far.w / 4, nx0 = w / 2 - near.w * .5 + near.w * i / 4, nx1 = nx0 + near.w / 4;
      const lg = ctx.createLinearGradient(0, yFar, 0, yNear); lg.addColorStop(0, 'rgba(169,214,238,0)'); lg.addColorStop(1, 'rgba(169,214,238,.32)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(fx0, yFar); ctx.lineTo(fx1, yFar); ctx.lineTo(nx1, yNear); ctx.lineTo(nx0, yNear); ctx.closePath(); ctx.fill();
    }
    // 判定线（地面 / 天空）
    ctx.save(); if (glow){ ctx.shadowColor = '#bfe6ff'; ctx.shadowBlur = 14; }
    ctx.strokeStyle = 'rgba(247,251,255,.95)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(w / 2 - near.w * .55, yNear); ctx.lineTo(w / 2 + near.w * .55, yNear); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,214,232,.75)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(w / 2 - near.w * .42, h * .5); ctx.lineTo(w / 2 + near.w * .42, h * .5); ctx.stroke();
    ctx.restore();
    ctx.save(); if (glow){ ctx.shadowColor = '#fff'; ctx.shadowBlur = 10; }
    for (const n of this.chart){
      if (n.status !== 'pending') continue;
      const dt = n.beat * this.beatSec - this.elapsed;
      if (n.type === 'arc'){ const remaining = n.endBeat * this.beatSec - this.elapsed; if (remaining < -.2 || dt > this.approach) continue; this.drawArc(n, glow); continue; }
      if (dt < -.25 || dt > this.approach) continue;
      const p = this.project(dt, n.type === 'sky' ? 1.5 : n.lane, n.type === 'sky'), scale = 1 - p.p * .6;
      if (n.type === 'tap'){ ctx.fillStyle = '#f9ffff'; ctx.strokeStyle = '#7cc7e6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(p.x - p.w / 8.6, p.y - 5 * scale, p.w / 4.3, 11 * scale, 3); ctx.fill(); ctx.stroke(); }
      else { ctx.fillStyle = '#fbdbea'; ctx.strokeStyle = '#e793b8'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(p.x - 26 * scale, p.y - 10 * scale, 52 * scale, 17 * scale, 8); ctx.fill(); ctx.stroke(); }
    }
    ctx.restore();
    // 命中特效：扩散的环 + 光柱
    for (const f of this.fx){
      const a = (this.elapsed - f.t) / .32; if (a < 0 || a > 1) continue;
      const sky = f.type !== 'tap', p = this.project(0, sky ? 1.5 : f.lane, sky), cy = sky ? h * .5 : yNear, col = sky ? '255,190,215' : '190,230,255';
      ctx.save(); ctx.globalAlpha = (1 - a) * (f.pure ? 1 : .6);
      ctx.strokeStyle = `rgb(${col})`; ctx.lineWidth = 3 * (1 - a) + 1;
      ctx.beginPath(); ctx.ellipse(p.x, cy, (sky ? 46 : near.w / 9) * (.5 + a * 1.3), 14 * (.5 + a * 1.3), 0, 0, Math.PI * 2); ctx.stroke();
      if (glow){ const bg = ctx.createLinearGradient(0, cy - h * .22, 0, cy); bg.addColorStop(0, `rgba(${col},0)`); bg.addColorStop(1, `rgba(${col},.5)`); ctx.fillStyle = bg; const bw = sky ? 40 : near.w / 9; ctx.fillRect(p.x - bw / 2, cy - h * .22, bw, h * .22); }
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(255,255,255,.78)'; ctx.textAlign = 'center'; ctx.font = '600 13px system-ui';
    const keys = ['D','F','J','K'];
    for (let i = 0; i < 4; i++){ const p = this.project(0, i); ctx.fillText(keys[i], p.x, h * .92); }
    ctx.font = '500 11px system-ui'; ctx.fillStyle = 'rgba(255,230,240,.7)';
    ctx.fillText('空格', w * .5, h * .545); ctx.fillText('按住 A', w * .5, h * .47);
  }
  drawArc(n, glow){
    const ctx = this.ctx, pts = [];
    for (let i = 0; i <= 24; i++){
      const beat = n.beat + (n.endBeat - n.beat) * i / 24, dt = beat * this.beatSec - this.elapsed;
      if (dt < -.10 || dt > this.approach) continue;
      const lateral = n.fromX + (n.toX - n.fromX) * i / 24, p = this.project(dt, 1.5, true);
      pts.push({ x:this.width / 2 + lateral * (p.w * .47), y:p.y - 20 });
    }
    if (pts.length < 2) return;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
    pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.strokeStyle = 'rgba(252,153,190,.38)'; ctx.lineWidth = 19; ctx.stroke();
    ctx.strokeStyle = n.started ? '#fdedff' : '#f8b0d0'; ctx.lineWidth = 6;
    if (glow){ ctx.shadowBlur = 12; ctx.shadowColor = '#ffa5d8'; }
    ctx.stroke(); ctx.restore();
  }
  finish(){
    if (!this.active) return;
    const good = this.score / Math.max(this.chart.length, 1), clear = this.accelerated || good >= .50;
    // CORE-001：整首歌播放完毕时生成演奏凭证（终曲结算必需）
    const performance = { totalNotes:this.chart.length, judgedNotes:this.hitCount + this.miss, songMs:Math.round(this.endTime * 1000), playedMs:Math.round(this.elapsed * 1000) };
    const finalePerformed = performance.totalNotes > 0 && performance.judgedNotes === performance.totalNotes && performance.playedMs >= performance.songMs;
    const result = { clear, accuracy:good, score:Math.round(1000000 * good), maxCombo:this.maxCombo, hits:this.hitCount, total:this.chart.length, miss:this.miss,
      counts:{ ...this.counts }, durationMs:Math.max(0, Math.round(this.elapsed * 1000)), accelerated:this.accelerated,
      mode:this.accelerated ? 'ACCELERATED' : 'NORMAL', finalePerformed, performance };
    this.stop(); this.onComplete?.(result);
  }
}
root.RhythmEngine = RhythmEngine;
})(window);
