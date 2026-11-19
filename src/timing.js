/*
 * 《汐声》TimingMap · V0.3（ENGINE-002）
 * 拍 ⇄ 秒 的唯一换算处。引擎（判定 / 画面）、乐曲排程、谱面长度全部经由这里。
 *
 *   stage.bpm        起始 BPM
 *   stage.tempo      可选，BPM 变化：[{ beat, bpm }, …]（按拍号升序；beat 0 处的条目会覆盖 stage.bpm）
 *   stage.offsetMs   可选，谱面偏移：第 0 拍在乐曲音频中的时刻（毫秒）。合成乐曲首拍即 0；接入真实音频时填首拍位置。
 *
 * 「判定偏移」（玩家设置）与「输出延迟」不在这里：它们属于设备，不属于谱面。
 * 浏览器中挂载为 window.ShioTiming；Node 中 module.exports。
 */
(function(root){
'use strict';

class TimingMap{
  constructor({ bpm = 120, tempo = null, offsetMs = 0 } = {}){
    const list = (Array.isArray(tempo) ? tempo : [])
      .filter(p => p && Number.isFinite(p.beat) && p.beat >= 0 && Number.isFinite(p.bpm) && p.bpm > 0)
      .map(p => ({ beat:p.beat, bpm:p.bpm })).sort((a, b) => a.beat - b.beat);
    if (!list.length || list[0].beat > 0) list.unshift({ beat:0, bpm:Number(bpm) > 0 ? Number(bpm) : 120 });
    // 同一拍上的重复条目只保留最后一个
    const seg = []; for (const p of list){ if (seg.length && seg.at(-1).beat === p.beat) seg[seg.length - 1] = p; else seg.push(p); }
    let t = 0;
    for (let i = 0; i < seg.length; i++){ seg[i].time = t; seg[i].spb = 60 / seg[i].bpm; if (i + 1 < seg.length) t += (seg[i + 1].beat - seg[i].beat) * seg[i].spb; }
    this.segments = seg; this.offset = (Number(offsetMs) || 0) / 1000;
  }
  static of(stage){ return new TimingMap({ bpm:stage.bpm, tempo:stage.tempo, offsetMs:stage.offsetMs }); }
  seg(beat){ const s = this.segments; let i = s.length - 1; while (i > 0 && s[i].beat > beat) i--; return s[i]; }
  segAtTime(time){ const s = this.segments, t = time - this.offset; let i = s.length - 1; while (i > 0 && s[i].time > t) i--; return s[i]; }
  /** 拍 → 秒（以乐曲音频起点为 0；负拍按起始 BPM 外推） */
  timeOf(beat){ const g = this.seg(beat); return this.offset + g.time + (beat - g.beat) * g.spb; }
  /** 秒 → 拍 */
  beatOf(time){ const g = this.segAtTime(time); return g.beat + (time - this.offset - g.time) / g.spb; }
  /** 该拍所在处一拍的长度（秒） */
  spbAt(beat){ return this.seg(beat).spb; }
  bpmAt(beat){ return this.seg(beat).bpm; }
  get hasChanges(){ return this.segments.length > 1; }
}

/** 音弧在某一时刻的横向位置（-1..1，平滑插值）。画面与判定共用，保证「看到的」就是「判定的」。 */
function arcXAt(note, time){
  const s = note.time, e = note.endTime, k = e > s ? Math.max(0, Math.min(1, (time - s) / (e - s))) : 0, ez = k * k * (3 - 2 * k);
  const a = note.fromX ?? -.5, b = note.toX ?? .5; return a + (b - a) * ez;
}
/** 音弧判定的容差（arc 坐标单位）。辅助模式下光标自动吸附，容差无意义。 */
const ARC_TOLERANCE = .34;
function onArc(note, time, cursorX, tol = ARC_TOLERANCE){ return Math.abs(arcXAt(note, time) - cursorX) <= tol; }

/** 按乐段的「演出强度」0..1（只用于画面；不影响判定与成绩）。sections: [{ beat, energy }] */
function energyAt(sections, beat){
  if (!Array.isArray(sections) || !sections.length) return .5;
  const s = [...sections].sort((a, b) => a.beat - b.beat);
  if (beat <= s[0].beat) return s[0].energy;
  for (let i = 0; i < s.length - 1; i++){
    if (beat >= s[i + 1].beat) continue;
    // 保持本段强度，在下一段开始前的最多 2 拍内线性过渡
    const w = Math.min(2, s[i + 1].beat - s[i].beat), from = s[i + 1].beat - w;
    if (beat <= from || w <= 0) return s[i].energy;
    return s[i].energy + (s[i + 1].energy - s[i].energy) * (beat - from) / w;
  }
  return s.at(-1).energy;
}

const api = { TimingMap, arcXAt, onArc, energyAt, ARC_TOLERANCE };
root.ShioTiming = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
