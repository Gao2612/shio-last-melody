// V0.3 · ENGINE-002：TimingMap（BPM 变化、谱面 Offset）、音弧位置、乐段强度。
const assert = require('node:assert/strict');
const test = require('node:test');
const { TimingMap, arcXAt, onArc, energyAt, ARC_TOLERANCE } = require('../src/timing.js');
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≉ ${b}`);

test('固定 BPM：拍 ⇄ 秒 互逆', () => {
  const tm = new TimingMap({ bpm:120 });
  near(tm.timeOf(0), 0); near(tm.timeOf(8), 4); near(tm.beatOf(4), 8); near(tm.timeOf(-2), -1);
  assert.equal(tm.hasChanges, false);
  for (const b of [0, .5, 3.25, 17, 40]) near(tm.beatOf(tm.timeOf(b)), b);
});

test('BPM 变化：变化点之后按新 BPM 计时，且连续', () => {
  const tm = new TimingMap({ bpm:120, tempo:[{ beat:8, bpm:60 }] });
  near(tm.timeOf(8), 4);            // 前 8 拍 @120 = 4 秒
  near(tm.timeOf(10), 6);           // 之后每拍 1 秒
  near(tm.beatOf(5), 9);
  near(tm.spbAt(7.9), .5); near(tm.spbAt(8), 1);
  assert.ok(tm.hasChanges);
  for (const b of [0, 7.99, 8, 8.01, 12, 30]) near(tm.beatOf(tm.timeOf(b)), b);
  // 单调
  let prev = -Infinity; for (let b = 0; b < 20; b += .25){ const t = tm.timeOf(b); assert.ok(t > prev); prev = t; }
});

test('tempo 中 beat 0 的条目覆盖起始 BPM；乱序与非法条目被忽略', () => {
  const tm = new TimingMap({ bpm:100, tempo:[{ beat:4, bpm:200 }, { beat:0, bpm:60 }, { beat:-1, bpm:90 }, { beat:2, bpm:0 }, null] });
  near(tm.timeOf(4), 4); near(tm.timeOf(6), 4.6);
});

test('谱面 Offset：所有拍整体平移，不改变拍间距', () => {
  const a = new TimingMap({ bpm:120 }), b = new TimingMap({ bpm:120, offsetMs:250 });
  for (const x of [0, 3, 9.5]){ near(b.timeOf(x) - a.timeOf(x), .25); near(b.beatOf(b.timeOf(x)), x); }
});

test('终章的 BPM 变化让乐曲变长，与拍数换算一致', () => {
  const tm = TimingMap.of({ bpm:142, beats:44, tempo:[{ beat:0, bpm:142 }, { beat:36, bpm:118 }] });
  near(tm.timeOf(44), 36 * 60 / 142 + 8 * 60 / 118);
});

test('音弧位置：起点、终点、平滑插值，超出时间范围时夹在两端', () => {
  const n = { time:1, endTime:2, fromX:-.7, toX:.7 };
  near(arcXAt(n, 1), -.7); near(arcXAt(n, 2), .7); near(arcXAt(n, 1.5), 0);
  near(arcXAt(n, 0), -.7); near(arcXAt(n, 9), .7);
  assert.ok(arcXAt(n, 1.25) < -.35 + .1);   // smoothstep：前段慢
  assert.ok(onArc(n, 1.5, ARC_TOLERANCE - .01)); assert.ok(!onArc(n, 1.5, ARC_TOLERANCE + .01));
});

test('乐段强度：段内保持，进入下一段前平滑过渡', () => {
  const s = [{ beat:0, energy:.2 }, { beat:8, energy:.8 }];
  near(energyAt(s, 0), .2); near(energyAt(s, 5.9), .2); near(energyAt(s, 7), .5); near(energyAt(s, 8), .8); near(energyAt(s, 40), .8);
  near(energyAt(null, 3), .5);
});
