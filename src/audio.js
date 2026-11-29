/*
 * 《汐声》AudioSystem · V0.5
 *
 * 上下文：game（演奏用，暂停时整体 suspend，作为判定的主时钟）与 ui（界面音效 / 试听 / BGM / 环境音 / 语音）。
 * 音量总线：每个上下文都有 master → { music, bgm, sfx, voice } 五级；设置页的五个滑杆直接对应。环境音走 bgm 总线。
 *
 * 正式音频（ENGINE-003）：只加载素材清单（assets/manifest.js）里登记过的文件，所以缺素材时不会出现 404。
 *   assets/music/{stageId}.ogg|m4a|mp3|wav   乐曲。第 0 拍在文件中的时刻 = 谱面的 offsetMs
 *   assets/bgm/{id}.*                          BGM（循环），id 见 BGM_IDS
 *   assets/sfx/{name}.*                        音效：ui_ok ui_back ui_page ui_warn ui_rank ui_move hit_tap hit_sky hit_hold amb_sea amb_rain
 *   assets/voice/{id}.*                        语音（剧情事件的 voice 字段）
 * 没有文件时一律回退到即时合成的【临时音频】。
 *
 * 排程：合成乐曲用 setInterval 只做「提前排程」，每个音符都以 AudioContext.currentTime 为准写入；
 *       文件乐曲用 AudioBufferSourceNode.start(when, offset)，与判定共用同一张 TimingMap。
 */
(function(root){
'use strict';
const AC = root.AudioContext || root.webkitAudioContext;
const BUSES = ['music', 'bgm', 'sfx', 'voice'];
let ui = null, game = null, noiseBuf = new WeakMap();
const vol = { master:.8, music:1, bgm:.7, sfx:.8, voice:1 };
const buses = new WeakMap();   // ctx → { master, music, bgm, sfx, voice }
const semi = (n) => 220 * Math.pow(2, n / 12);
const clamp01 = (v, d) => { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : d; };

function getCtx(which){
  if (!AC) return null;
  try {
    if (which === 'game'){ if (!game){ game = new AC({ latencyHint:'interactive' }); wire(game); } return game; }
    if (!ui){ ui = new AC(); wire(ui); }
    if (ui.state === 'suspended') ui.resume().catch(() => {});
    return ui;
  } catch { return null; }
}
function wire(ctx){
  const m = ctx.createGain(); m.gain.value = vol.master; m.connect(ctx.destination);
  const b = { master:m };
  for (const k of BUSES){ const g = ctx.createGain(); g.gain.value = vol[k]; g.connect(m); b[k] = g; }
  buses.set(ctx, b);
}
const bus = (ctx, k) => (buses.get(ctx) || {})[k] || ctx.destination;
const audible = (k) => vol.master > 0 && vol[k] > 0;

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
function fadeOut(gainNode, ctx, fade){
  const now = ctx.currentTime;
  try { gainNode.gain.cancelScheduledValues(now); gainNode.gain.setValueAtTime(Math.max(gainNode.gain.value, .0001), now); gainNode.gain.exponentialRampToValueAtTime(.0001, now + fade); } catch {}
  setTimeout(() => { try { gainNode.disconnect(); } catch {} }, fade * 1000 + 400);
}

// ---------------------------------------------------------------- 正式音频文件
const EXT = ['ogg', 'm4a', 'mp3', 'wav'];
const manifest = () => new Set(Array.isArray(root.SHIO_ASSET_MANIFEST) ? root.SHIO_ASSET_MANIFEST : []);
function fileFor(dir, id){ if (!id) return null; const m = manifest(); for (const e of EXT){ const p = `assets/${dir}/${id}.${e}`; if (m.has(p)) return p; } return null; }
const loading = new Map(), ready = new Map();   // path → Promise / AudioBuffer|null
function load(path){
  if (!path) return Promise.resolve(null);
  if (!loading.has(path)) loading.set(path, (async () => {
    try {
      const ctx = getCtx('ui') || getCtx('game'); if (!ctx || typeof fetch !== 'function') throw new Error('no audio');
      const r = await fetch(path); if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const buf = await ctx.decodeAudioData(await r.arrayBuffer());
      ready.set(path, buf); return buf;
    } catch (e){ ready.set(path, null); console.warn(`[audio] 无法载入 ${path}，改用合成音频：${e.message || e}`); return null; }
  })());
  return loading.get(path);
}
const overrides = new Map();   // 编辑器载入的本地乐曲：stageId → AudioBuffer
const buffer = (dir, id) => { if (dir === 'music' && overrides.has(id)) return overrides.get(id); const p = fileFor(dir, id); return p ? ready.get(p) || null : null; };

/** 合成乐曲：start(when, fromBeat)，when = 第 fromBeat 拍响起的音频时刻 */
class SynthSong {
  constructor(ctx, stage, opts = {}){
    this.ctx = ctx; this.stage = stage; this.loop = opts.loop || null; this.timer = 0; this.kind = 'synth';
    this.tm = root.ShioTiming ? root.ShioTiming.TimingMap.of(stage) : null;
    this.beatSec = 60 / stage.bpm;
    this.out = ctx.createGain(); this.out.gain.value = 0; this.out.connect(bus(ctx, 'music'));
    this.level = opts.level ?? 1;
  }
  start(t0, fromBeat = 0, fadeIn = .02){
    this.t0 = t0; this.next = fromBeat; this.offset = fromBeat;
    this.out.gain.cancelScheduledValues(0); this.out.gain.setValueAtTime(.0001, this.ctx.currentTime); this.out.gain.exponentialRampToValueAtTime(Math.max(this.level, .0002), Math.max(t0, this.ctx.currentTime) + fadeIn);
    this.pump(); this.timer = setInterval(() => this.pump(), 25);
  }
  timeOf(k){ return this.tm ? this.t0 + this.tm.timeOf(k) - this.tm.timeOf(this.offset) : this.t0 + (k - this.offset) * this.beatSec; }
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
    const s = this.stage, d = this.out, ctx = this.ctx, bs = this.tm ? this.tm.spbAt(b) : this.beatSec, key = s.key || 0, lvl = s.difficulty || 1;
    const bar = Math.floor(b / 4) % 4, inBar = b % 4, root = [0, -4, 3, -2][bar] + key, third = bar === 0 ? 3 : 4;
    if (inBar === 0) [0, third, 7, 12].forEach((n, i) => tone(ctx, d, t, semi(root + n), bs * 4.1, .028 - i * .003, 'triangle', .35));
    if (inBar % 2 === 0) tone(ctx, d, t, semi(root - 24), bs * 1.6, .11, 'triangle', .01);
    const m = (s.melody || [0])[b % (s.melody || [0]).length] + key + 12;
    tone(ctx, d, t, semi(m), bs * .95, b % 4 === 0 ? .09 : .06, 'sine', .012);
    tone(ctx, d, t + bs * .5, semi(m + (b % 2 ? 7 : 12)), bs * .4, .018, 'sine', .01);
    if (lvl >= 2){ if (inBar % 2 === 0) tone(ctx, d, t, 130, .16, .2, 'sine', .004, 42); hiss(ctx, d, t + bs * .5, .05, .03); }
    if (lvl >= 3){ hiss(ctx, d, t, .04, .018); if (inBar % 2 === 1){ hiss(ctx, d, t, .12, .07, 1800); tone(ctx, d, t, 190, .1, .05, 'triangle', .003, 120); } }
    if (lvl >= 4) hiss(ctx, d, t + bs * .25, .03, .012);
  }
  stop(fade = .25){ clearInterval(this.timer); fadeOut(this.out, this.ctx, fade); }
}

/** 文件乐曲：同样的 start(when, fromBeat) 接口。文件中的时刻 = TimingMap.timeOf(拍)（含 offsetMs） */
class FileSong {
  constructor(ctx, stage, buf, opts = {}){
    this.ctx = ctx; this.stage = stage; this.buf = buf; this.kind = 'file'; this.loop = opts.loop || null;
    this.tm = root.ShioTiming.TimingMap.of(stage);
    this.out = ctx.createGain(); this.out.gain.value = 0; this.out.connect(bus(ctx, 'music')); this.level = opts.level ?? 1;
  }
  start(when, fromBeat = 0, fadeIn = .02){
    const ctx = this.ctx, src = this.src = ctx.createBufferSource(); src.buffer = this.buf; src.connect(this.out);
    let pos = this.tm.timeOf(fromBeat), at = Math.max(when, ctx.currentTime);
    if (pos < 0){ at += -pos; pos = 0; }   // 第 fromBeat 拍在文件开头之前（负 Offset）
    if (this.loop){ src.loop = true; src.loopStart = Math.max(0, this.tm.timeOf(this.loop[0])); src.loopEnd = Math.min(this.buf.duration, this.tm.timeOf(this.loop[1])); }
    this.out.gain.setValueAtTime(.0001, ctx.currentTime); this.out.gain.exponentialRampToValueAtTime(Math.max(this.level, .0002), at + fadeIn);
    src.start(at, Math.min(pos, Math.max(0, this.buf.duration - .01)));
  }
  stop(fade = .25){ fadeOut(this.out, this.ctx, fade); const s = this.src; setTimeout(() => { try { s && s.stop(); } catch {} }, fade * 1000 + 300); }
}

// ---------------------------------------------------------------- BGM
/** 合成 BGM：慢速分解和弦 + 长音铺底（临时音乐，ASSET_TODO E2）。有 assets/bgm/{id}.* 时改为播放文件。 */
const BGM = {
  morning:{ bpm:76, key:0,  prog:[[0,4,7],[-3,0,4],[5,9,12],[7,11,14]], lead:[12,16,19,16], wave:'triangle', lvl:.9 },
  daily:  { bpm:84, key:2,  prog:[[0,4,7],[5,9,12],[-3,0,4],[7,11,14]], lead:[16,14,12,19], wave:'triangle', lvl:.9 },
  rain:   { bpm:66, key:-2, prog:[[0,3,7],[-4,0,3],[-7,-3,0],[-5,-2,2]], lead:[12,15,10,12], wave:'sine', lvl:.8 },
  dusk:   { bpm:72, key:5,  prog:[[0,4,7],[-3,0,4],[-7,-3,0],[-5,-1,2]], lead:[16,12,14,11], wave:'sine', lvl:.85 },
  night:  { bpm:60, key:3,  prog:[[0,3,7],[-4,0,3],[-2,2,5],[-5,-1,2]], lead:[15,12,14,11], wave:'sine', lvl:.75 },
  spring: { bpm:88, key:7,  prog:[[0,4,7],[7,11,14],[-3,0,4],[5,9,12]], lead:[19,16,21,19], wave:'triangle', lvl:1 },
  silence:{ bpm:48, key:0,  prog:[[0,3,7],[-4,0,3]], lead:[12,null,15,null], wave:'sine', lvl:.5, sparse:true }
};
class Bgm {
  constructor(ctx, id){
    this.ctx = ctx; this.id = id; this.p = BGM[id]; this.k = 0; this.timer = 0; this.started = false;
    this.out = ctx.createGain(); this.out.gain.value = .0001; this.out.connect(bus(ctx, 'bgm'));
  }
  start(){
    if (this.started) return; this.started = true;
    const ctx = this.ctx, now = ctx.currentTime, buf = buffer('bgm', this.id);
    this.out.gain.setValueAtTime(.0001, now); this.out.gain.exponentialRampToValueAtTime(buf ? 1 : .55 * this.p.lvl, now + 2.5);
    if (buf){ const s = this.src = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(this.out); s.start(now + .05); return; }
    this.t = now + .15; this.pump(); this.timer = setInterval(() => this.pump(), 60);
  }
  pump(){
    const ctx = this.ctx; if (ctx.state !== 'running') return;
    const p = this.p, bs = 60 / p.bpm;
    while (this.t < ctx.currentTime + .4){
      const bar = Math.floor(this.k / 4) % p.prog.length, inBar = this.k % 4, ch = p.prog[bar], t = this.t, d = this.out;
      if (inBar === 0){ ch.forEach((n, i) => tone(ctx, d, t, semi(n + p.key - 12), bs * 4.4, .022 - i * .004, 'sine', .9)); if (!p.sparse) tone(ctx, d, t, semi(ch[0] + p.key - 24), bs * 3.8, .05, 'triangle', .05); }
      if (!p.sparse || inBar === 0){ const n = ch[(inBar + (bar & 1)) % 3] + p.key; tone(ctx, d, t, semi(n), bs * 1.6, .03, p.wave, .02); tone(ctx, d, t + bs * .5, semi(n + 12), bs * .9, .012, 'sine', .02); }
      const m = p.lead[(this.k >> 1) % p.lead.length];
      if (inBar === 2 && m != null && (bar % 2 === 1 || p.sparse)) tone(ctx, d, t, semi(m + p.key), bs * 2.2, .028, 'sine', .04);
      this.t += bs; this.k++;
    }
  }
  stop(fade = 1.2){ clearInterval(this.timer); fadeOut(this.out, this.ctx, fade); const s = this.src; if (s) setTimeout(() => { try { s.stop(); } catch {} }, fade * 1000 + 300); }
}

/** 播放一个已载入的音效文件；没有文件返回 false（调用方回退到合成） */
function playFile(ctx, dir, id, busName, t, gain = 1){
  const buf = buffer(dir, id); if (!buf) return false;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; g.gain.value = gain; s.connect(g); g.connect(bus(ctx, busName)); s.start(t ?? ctx.currentTime);
  return true;
}
function hitSound(ctx, t, kind){
  const d = bus(ctx, 'sfx'), name = kind === 'sky' ? 'hit_sky' : kind === 'arc' || kind === 'hold' ? 'hit_hold' : 'hit_tap';
  if (playFile(ctx, 'sfx', name, 'sfx', t)) return;
  if (kind === 'sky') tone(ctx, d, t, 1760, .07, .05, 'triangle', .002);
  else if (kind === 'arc' || kind === 'hold') tone(ctx, d, t, 990, .16, .04, 'sine', .004, 1480);
  else { tone(ctx, d, t, 1180, .05, .06, 'triangle', .002); hiss(ctx, d, t, .025, .03, 5000); }
}

let preview = null, amb = null, ambId = null, bgm = null, bgmId = null, voice = null, room = null;
const SFX_FILES = ['ui_ok', 'ui_back', 'ui_page', 'ui_warn', 'ui_rank', 'ui_move', 'hit_tap', 'hit_sky', 'hit_hold', 'amb_sea', 'amb_rain'];
const api = {
  BUSES:['master', ...BUSES], BGM_IDS:Object.keys(BGM), SFX_FILES,
  get volume(){ return vol.master; },
  get volumes(){ return { ...vol }; },
  /** 兼容 V0.4：只设总音量 */
  setVolume(v){ api.setVolumes({ master:v }); },
  /** { master, music, bgm, sfx, voice }，各 0..1 */
  setVolumes(v = {}){
    for (const k of api.BUSES) if (k in v) vol[k] = clamp01(v[k], vol[k]);
    for (const ctx of [ui, game]){ const b = ctx && buses.get(ctx); if (!b) continue; for (const k of api.BUSES) b[k].gain.setTargetAtTime(vol[k], ctx.currentTime, .05); }
  },
  get bgmId(){ return bgmId; },
  /** 这一首用的是正式音频文件还是合成音频 */
  musicSource(stageId){ return overrides.has(stageId) ? 'local' : fileFor('music', stageId) ? 'file' : 'synth'; },
  /** 预载：乐曲 / BGM / 全部音效。游戏在进入选曲、标题时调用；失败时自动回退合成，不抛异常 */
  prepare(stage){ const id = stage && stage.id; return overrides.has(id) ? Promise.resolve(overrides.get(id)) : load(fileFor('music', id)); },
  prepareBgm(id){ return load(fileFor('bgm', id)); },
  prepareSfx(){ return Promise.all(SFX_FILES.map(n => load(fileFor('sfx', n)))); },
  /** 编辑器：取得乐曲的 AudioBuffer（没有文件时 null） */
  async musicBuffer(stage){ return api.prepare(stage); },
  /** 编辑器：用本地文件（ArrayBuffer）临时替换某首歌的乐曲，回放与试玩都会使用它；null 取消 */
  async overrideMusic(stageId, arrayBuffer){
    if (!arrayBuffer){ overrides.delete(stageId); return null; }
    const ctx = getCtx('ui') || getCtx('game'); const buf = await ctx.decodeAudioData(arrayBuffer); overrides.set(stageId, buf); return buf;
  },
  bgm(id){
    if (id && !BGM[id]) id = null;
    if (id === bgmId) return; bgmId = id;
    if (bgm){ bgm.stop(); bgm = null; }
    const ctx = getCtx('ui'); if (!id || !ctx) return;
    const b = new Bgm(ctx, id); bgm = b;
    const go = () => { if (bgm === b) b.start(); };
    api.prepareBgm(id).then(() => { if (ctx.state === 'running') go(); else ctx.resume().then(go).catch(() => {}); });
  },
  gameCtx(){ return getCtx('game'); },
  /** 用户的第一次点击 / 按键时调用，解锁浏览器的自动播放限制 */
  unlock(){ const c = getCtx('ui'); api.prepareSfx(); if (c && bgm && !bgm.started) c.resume().then(() => { if (bgm && !bgm.started) bgm.start(); }).catch(() => {}); },
  /** 演奏用乐曲：已预载的正式文件优先，否则合成 */
  createSong(stage){
    const ctx = getCtx('game'); if (!ctx) return null;
    const buf = buffer('music', stage.id);
    return buf ? new FileSong(ctx, stage, buf) : new SynthSong(ctx, stage);
  },
  sfx(kind){
    const ctx = getCtx('ui'); if (!ctx || ctx.state !== 'running' || !audible('sfx')) return;
    if (playFile(ctx, 'sfx', `ui_${kind}`, 'sfx')) return;
    const t = ctx.currentTime, d = bus(ctx, 'sfx');
    if (kind === 'ok'){ tone(ctx, d, t, 660, .12, .05, 'sine', .005, 990); tone(ctx, d, t + .06, 1320, .14, .025); }
    else if (kind === 'back') tone(ctx, d, t, 520, .11, .04, 'sine', .005, 380);
    else if (kind === 'page'){ hiss(ctx, d, t, .09, .03, 2500); tone(ctx, d, t, 880, .08, .02); }
    else if (kind === 'warn'){ tone(ctx, d, t, 220, .3, .06, 'triangle'); tone(ctx, d, t + .02, 233, .3, .05, 'triangle'); }
    else if (kind === 'rank'){ [0, 4, 7, 12].forEach((n, i) => tone(ctx, d, t + i * .07, semi(n + 12), .5, .05, 'triangle')); }
    else tone(ctx, d, t, 1320, .035, .018);
  },
  /** 演奏中的打击音（走 game 上下文，立即发声） */
  hit(kind){ const ctx = game; if (!ctx || ctx.state !== 'running' || !audible('sfx')) return; hitSound(ctx, ctx.currentTime, kind); },
  /** 在指定音频时刻发出打击音（谱面编辑器的回放用） */
  hitAt(ctx, t, kind){ if (audible('sfx')) hitSound(ctx, t, kind); },
  click(ctx, t, accent){ tone(ctx, bus(ctx, 'sfx'), t, accent ? 1500 : 1000, .05, .2, 'square', .001); },
  /** 试听：切歌时旧的淡出、新的淡入，不会叠在一起 */
  preview(stage){
    if (preview){ preview.stop(.3); preview = null; }
    const ctx = getCtx('ui'); if (!stage || !ctx || !audible('music')) return;
    const token = {}; preview = token;
    api.prepare(stage).then(buf => {
      if (preview !== token) return;
      const loop = [8, Math.min(24, stage.beats - 4)];
      const s = buf ? new FileSong(ctx, stage, buf, { loop, level:.8 }) : new SynthSong(ctx, stage, { loop, level:.8 });
      preview = s;
      const go = () => { if (preview === s) s.start(ctx.currentTime + .12, 8, .6); };
      if (ctx.state === 'running') go(); else ctx.resume().then(go).catch(() => {});
    });
  },
  /** 档案「音乐」栏：整首循环播放 assets/music/{id}（插曲）；null 停止。没有文件时返回 false */
  room(id){
    if (room){ const r = room; room = null; fadeOut(r.g, r.ctx, .25); setTimeout(() => { try { r.s.stop(); } catch {} }, 400); }
    const ctx = getCtx('ui'), p = id ? fileFor('music', id) : null; if (!ctx || !p) return false;
    const token = {}; room = token;
    load(p).then(buf => {
      if (!buf || room !== token) return;
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.loop = true; g.gain.value = .0001; s.connect(g); g.connect(bus(ctx, 'music')); s.start();
      g.gain.exponentialRampToValueAtTime(1, ctx.currentTime + .6); room = { s, g, ctx };
    });
    return true;
  },
  /** 环境音：'sea' | 'rain' | null（有 assets/sfx/amb_{id}.* 时播放文件） */
  ambience(id){
    if (id === ambId) return; ambId = id;
    if (amb){ const a = amb; a.gain.gain.setTargetAtTime(.0001, a.ctx.currentTime, .3); setTimeout(() => { try { a.src.stop(); } catch {} }, 1500); amb = null; }
    const ctx = getCtx('ui'); if (!id || !ctx) return;
    const gain = ctx.createGain(); gain.gain.value = .0001; gain.connect(bus(ctx, 'bgm'));
    const buf = buffer('sfx', `amb_${id}`);
    if (buf){ const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(gain); src.start(); gain.gain.setTargetAtTime(.8, ctx.currentTime, .8); amb = { ctx, src, gain }; return; }
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    src.buffer = noise(ctx); src.loop = true; f.type = id === 'rain' ? 'bandpass' : 'lowpass'; f.frequency.value = id === 'rain' ? 5200 : 520; f.Q.value = id === 'rain' ? .4 : .7;
    gain.gain.setTargetAtTime(id === 'rain' ? .035 : .05, ctx.currentTime, .8);
    lfo.frequency.value = id === 'rain' ? .31 : .12; lg.gain.value = id === 'rain' ? .006 : .03; lfo.connect(lg); lg.connect(gain.gain);
    src.connect(f); f.connect(gain); src.start(); lfo.start();
    amb = { ctx, src, gain };
  },
  /** 语音：assets/voice/{id}.*。新的一句会打断上一句；id 为 null 时停止。返回是否有文件 */
  voice(id){
    if (voice){ const v = voice; voice = null; fadeOut(v.g, v.ctx, .08); setTimeout(() => { try { v.s.stop(); } catch {} }, 200); }
    const ctx = getCtx('ui'), p = fileFor('voice', id); if (!ctx || !p) return false;
    load(p).then(buf => {
      if (!buf) return;
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.connect(g); g.connect(bus(ctx, 'voice')); s.start();
      voice = { s, g, ctx }; s.onended = () => { if (voice && voice.s === s) voice = null; };
    });
    return true;
  },
  hasVoice(id){ return !!fileFor('voice', id); }
};
root.ShioAudio = api;
})(typeof window !== 'undefined' ? window : globalThis);
