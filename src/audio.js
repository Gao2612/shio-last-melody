/*
 * 《汐声》AudioSystem · V0.2
 * - 两个 AudioContext：game（演奏用，暂停时整体 suspend，作为判定的主时钟）与 ui（界面音效 / 试听 / 环境音）。
 * - 乐曲、试听、音效、环境音全部由 WebAudio 即时合成，是【临时音频】，没有任何外部素材。
 * - 乐曲调度：用 setInterval 只做「提前排程」，每个音符都以 AudioContext.currentTime 为准写入；判定不依赖 setInterval。
 */
(function(root){
'use strict';
const AC = root.AudioContext || root.webkitAudioContext;
let ui = null, game = null, volume = .8, noiseBuf = new WeakMap();
const semi = (n) => 220 * Math.pow(2, n / 12);
function getCtx(which){
  if (!AC) return null;
  try {
    if (which === 'game'){ game = game || new AC({ latencyHint:'interactive' }); return game; }
    ui = ui || new AC(); if (ui.state === 'suspended') ui.resume().catch(() => {}); return ui;
  } catch { return null; }
}
function noise(ctx){
  let b = noiseBuf.get(ctx);
  if (!b){ b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noiseBuf.set(ctx, b); }
  return b;
}
function tone(ctx, dest, t, freq, dur, amp, type = 'sine', attack = .008, freqEnd){
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(amp, .0002), t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .03);
}
function hiss(ctx, dest, t, dur, amp, freq = 7000){
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise(ctx); f.type = 'highpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(amp, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random()); s.stop(t + dur + .02);
}

/** 一首歌的合成器：start(起始音频时刻, 起始拍) 之后按音频时钟排程。 */
class Song {
  constructor(ctx, stage, opts = {}){
    this.ctx = ctx; this.stage = stage; this.beatSec = 60 / stage.bpm; this.loop = opts.loop || null; this.timer = 0;
    this.out = ctx.createGain(); this.out.gain.value = 0; this.out.connect(ctx.destination);
    this.level = (opts.level ?? 1) * volume;
  }
  start(t0, fromBeat = 0, fadeIn = .02){
    this.t0 = t0; this.next = fromBeat; this.offset = fromBeat;
    this.out.gain.cancelScheduledValues(0); this.out.gain.setValueAtTime(.0001, this.ctx.currentTime); this.out.gain.exponentialRampToValueAtTime(Math.max(this.level, .0002), Math.max(t0, this.ctx.currentTime) + fadeIn);
    this.pump(); this.timer = setInterval(() => this.pump(), 25);
  }
  /** 第 n 个被排程的拍 → 音频时刻 */
  timeOf(k){ return this.t0 + (k - this.offset) * this.beatSec; }
  pump(){
    const ctx = this.ctx; if (ctx.state !== 'running') return;
    while (this.timeOf(this.next) < ctx.currentTime + .25){
      let beat = this.next;
      if (this.loop){ const [a, b] = this.loop; beat = a + ((beat - a) % (b - a) + (b - a)) % (b - a); }
      else if (beat >= this.stage.beats){ clearInterval(this.timer); return; }
      this.beat(beat, Math.max(this.timeOf(this.next), ctx.currentTime)); this.next++;
    }
  }
  beat(b, t){
    const s = this.stage, d = this.out, ctx = this.ctx, bs = this.beatSec, key = s.key || 0, lvl = s.difficulty || 1;
    const bar = Math.floor(b / 4) % 4, inBar = b % 4, root = [0, -4, 3, -2][bar] + key, third = bar === 0 ? 3 : 4;
    if (inBar === 0) [0, third, 7, 12].forEach((n, i) => tone(ctx, d, t, semi(root + n), bs * 4.1, .028 - i * .003, 'triangle', .35));
    if (inBar % 2 === 0) tone(ctx, d, t, semi(root - 24), bs * 1.6, .11, 'triangle', .01);
    const m = s.melody[b % s.melody.length] + key + 12;
    tone(ctx, d, t, semi(m), bs * .95, b % 4 === 0 ? .09 : .06, 'sine', .012);
    tone(ctx, d, t + bs * .5, semi(m + (b % 2 ? 7 : 12)), bs * .4, .018, 'sine', .01);
    if (lvl >= 2){ if (inBar % 2 === 0) tone(ctx, d, t, 130, .16, .2, 'sine', .004, 42); hiss(ctx, d, t + bs * .5, .05, .03); }
    if (lvl >= 3){ hiss(ctx, d, t, .04, .018); if (inBar % 2 === 1){ hiss(ctx, d, t, .12, .07, 1800); tone(ctx, d, t, 190, .1, .05, 'triangle', .003, 120); } }
    if (lvl >= 4) hiss(ctx, d, t + bs * .25, .03, .012);
  }
  stop(fade = .25){
    clearInterval(this.timer); const now = this.ctx.currentTime;
    try { this.out.gain.cancelScheduledValues(now); this.out.gain.setValueAtTime(Math.max(this.out.gain.value, .0001), now); this.out.gain.exponentialRampToValueAtTime(.0001, now + fade); } catch {}
    setTimeout(() => { try { this.out.disconnect(); } catch {} }, fade * 1000 + 400);
  }
}

let preview = null, amb = null, ambId = null;
const api = {
  get volume(){ return volume; },
  setVolume(v){ volume = Math.max(0, Math.min(1, Number(v) || 0)); if (amb) amb.gain.gain.setTargetAtTime(.05 * volume, amb.ctx.currentTime, .2); },
  gameCtx(){ return getCtx('game'); },
  /** 用户的第一次点击 / 按键时调用，解锁浏览器的自动播放限制 */
  unlock(){ getCtx('ui'); },
  createSong(stage){ const ctx = getCtx('game'); return ctx ? new Song(ctx, stage) : null; },
  sfx(kind){
    const ctx = getCtx('ui'); if (!ctx || ctx.state !== 'running' || volume <= 0) return;
    const t = ctx.currentTime, d = ctx.destination, v = volume;
    if (kind === 'ok'){ tone(ctx, d, t, 660, .12, .05 * v, 'sine', .005, 990); tone(ctx, d, t + .06, 1320, .14, .025 * v); }
    else if (kind === 'back') tone(ctx, d, t, 520, .11, .04 * v, 'sine', .005, 380);
    else if (kind === 'page'){ hiss(ctx, d, t, .09, .03 * v, 2500); tone(ctx, d, t, 880, .08, .02 * v); }
    else if (kind === 'warn'){ tone(ctx, d, t, 220, .3, .06 * v, 'triangle'); tone(ctx, d, t + .02, 233, .3, .05 * v, 'triangle'); }
    else if (kind === 'rank'){ [0, 4, 7, 12].forEach((n, i) => tone(ctx, d, t + i * .07, semi(n + 12), .5, .05 * v, 'triangle')); }
    else tone(ctx, d, t, 1320, .035, .018 * v);
  },
  /** 演奏中的打击音（走 game 上下文，立即发声） */
  hit(kind){
    const ctx = game; if (!ctx || ctx.state !== 'running' || volume <= 0) return;
    const t = ctx.currentTime, d = ctx.destination, v = volume;
    if (kind === 'sky') tone(ctx, d, t, 1760, .07, .05 * v, 'triangle', .002);
    else if (kind === 'arc' || kind === 'hold') tone(ctx, d, t, 990, .16, .04 * v, 'sine', .004, 1480);
    else { tone(ctx, d, t, 1180, .05, .06 * v, 'triangle', .002); hiss(ctx, d, t, .025, .03 * v, 5000); }
  },
  click(ctx, t, accent){ tone(ctx, ctx.destination, t, accent ? 1500 : 1000, .05, .2 * volume, 'square', .001); },
  /** 试听：切歌时旧的淡出、新的淡入，不会叠在一起 */
  preview(stage){
    if (preview){ preview.stop(.3); preview = null; }
    const ctx = getCtx('ui'); if (!stage || !ctx || volume <= 0) return;
    const s = new Song(ctx, stage, { loop:[8, Math.min(24, stage.beats - 4)], level:.8 });
    preview = s;
    const go = () => { if (preview === s) s.start(ctx.currentTime + .12, 8, .6); };
    if (ctx.state === 'running') go(); else ctx.resume().then(go).catch(() => {});
  },
  /** 环境音：'sea' | 'rain' | null */
  ambience(id){
    if (id === ambId) return; ambId = id;
    if (amb){ const a = amb; a.gain.gain.setTargetAtTime(.0001, a.ctx.currentTime, .3); setTimeout(() => { try { a.src.stop(); } catch {} }, 1500); amb = null; }
    const ctx = getCtx('ui'); if (!id || !ctx) return;
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), gain = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    src.buffer = noise(ctx); src.loop = true; f.type = id === 'rain' ? 'bandpass' : 'lowpass'; f.frequency.value = id === 'rain' ? 5200 : 520; f.Q.value = id === 'rain' ? .4 : .7;
    gain.gain.value = .0001; gain.gain.setTargetAtTime((id === 'rain' ? .035 : .05) * volume, ctx.currentTime, .8);
    lfo.frequency.value = id === 'rain' ? .31 : .12; lg.gain.value = id === 'rain' ? .006 : .03 * volume; lfo.connect(lg); lg.connect(gain.gain);
    src.connect(f); f.connect(gain); gain.connect(ctx.destination); src.start(); lfo.start();
    amb = { ctx, src, gain };
  }
};
root.ShioAudio = api;
})(typeof window !== 'undefined' ? window : globalThis);
