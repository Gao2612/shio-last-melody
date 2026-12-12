// V0.3：音弧左右跟随判定、音弧辅助、手柄映射（Gamepad API 用假手柄模拟）。
const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

function sandbox(extra = {}){
  const noop = () => {};
  const listeners = {};
  const w = { devicePixelRatio:1, addEventListener:(k, f) => { (listeners[k] ||= []).push(f); }, navigator:{ getGamepads:() => extra.pads || [] }, dispatchEvent:(e) => { (extra.events ||= []).push(e); return true; } };
  const ctx = { window:w, document:{ addEventListener:noop, activeElement:null, body:{ querySelectorAll:() => [] }, querySelector:() => null }, requestAnimationFrame:() => 0, cancelAnimationFrame:noop,
    performance:{ now:() => extra.now || 0 }, KeyboardEvent:class { constructor(type, o){ this.type = type; Object.assign(this, o); this.defaultPrevented = false; } } };
  w.document = ctx.document;
  vm.createContext(ctx);
  for (const f of ['timing.js', 'input.js', 'engine.js'])
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../src/', f), 'utf8').replace("typeof window !== 'undefined' ? window : globalThis", 'window'), ctx);
  return { w, ctx, listeners };
}
function engineWith(settings, w){
  const noop = () => {};
  const c2d = new Proxy({ setTransform:noop, createLinearGradient(){ return { addColorStop:noop }; } }, { get:(t, k) => k in t ? t[k] : noop, set:() => true });
  const canvas = { width:0, height:0, getBoundingClientRect:() => ({ width:1600, height:900, left:0, top:0 }), getContext:() => c2d, addEventListener:noop };
  const eng = new w.RhythmEngine(canvas);
  eng.configure(settings);
  eng.stage = { bpm:120, beats:16 }; eng.tm = w.ShioTiming.TimingMap.of(eng.stage); eng.active = true;
  eng.chart = [{ type:'arc', beat:2, endBeat:4, fromX:-.7, toX:.7, status:'pending', acc:0, time:1, endTime:2 }];
  eng.counts = { pure:0, far:0, good:0, lost:0 }; eng.score = 0; eng.hitCount = 0; eng.miss = 0; eng.combo = 0; eng.maxCombo = 0; eng.fx = [];
  return eng;
}
// 以 60 FPS 跑过整条音弧；follow(t) 返回光标位置（null = 不移动光标）
function runArc(eng, { hold = true, follow }){
  if (hold) eng.keyHeld.add('a');
  const dt = 1 / 60;
  for (let t = .9; t <= 2.1; t += dt){
    if (follow){ const x = follow(t); if (x != null) eng.cursorX = x; }
    else eng.updateCursor(t, dt);
    eng.update(t, dt);
  }
  return eng.chart[0];
}

test('音弧：按住并跟随缎带 → 命中（PURE 计入）', () => {
  const { w } = sandbox(), eng = engineWith({}, w);
  const n = runArc(eng, { follow:(t) => w.ShioTiming.arcXAt(eng.chart[0], t) });
  assert.equal(n.status, 'hit'); assert.equal(eng.counts.pure, 1);
});

test('音弧：只按住、不左右移动 → 不再算命中（V0.2 的「按住 A 就行」已修正）', () => {
  const { w } = sandbox(), eng = engineWith({}, w);
  eng.cursorX = 0;   // 停在中间不动：只有缎带经过中间的一小段时间在容差内
  const n = runArc(eng, { follow:() => null });
  assert.notEqual(eng.counts.pure, 1);
  assert.ok(n.status === 'miss' || (n.status === 'hit' && eng.counts.good === 1));
});

test('音弧：跟随但没有按住 → LOST', () => {
  const { w } = sandbox(), eng = engineWith({}, w);
  const n = runArc(eng, { hold:false, follow:(t) => w.ShioTiming.arcXAt(eng.chart[0], t) });
  assert.equal(n.status, 'miss');
});

test('音弧：键盘 —— 按 A 吸附，再用 → 方向键跟随即可命中', () => {
  const { w } = sandbox(), eng = engineWith({}, w);
  eng.now = () => 1;   // 在音弧开始时按下 A
  eng.grabArc(); near(eng.cursorX, -.7);
  // 玩家：光标落后于缎带就按住 →，追上就松开（键盘没有绝对位置，只能这样追）
  eng.keyHeld.add('a'); const dt = 1 / 60;
  for (let t = .9; t <= 2.1; t += dt){
    const target = w.ShioTiming.arcXAt(eng.chart[0], t);
    if (eng.cursorX < target - .05) eng.keyHeld.add('arrowright'); else eng.keyHeld.delete('arrowright');
    eng.updateCursor(t, dt); eng.update(t, dt);
  }
  const n = eng.chart[0];
  assert.equal(n.status, 'hit');
});

test('音弧辅助：光标自动跟随，只需按住 —— 是辅助设置，不涉及周目 / 加速状态', () => {
  const { w } = sandbox(), eng = engineWith({ arcAssist:true }, w);
  eng.cursorX = 1.2;
  const n = runArc(eng, {});
  assert.equal(n.status, 'hit'); assert.equal(eng.counts.pure, 1);
  assert.equal(eng.accelerated, undefined);   // 引擎不会因此产生加速标记；加速只由 rules.confirmAcceleration 写入
});

test('手柄：演奏中按键边沿触发判定，摇杆给出音弧光标', () => {
  const pad = { connected:true, buttons:Array.from({ length:17 }, () => ({ pressed:false, value:0 })), axes:[0, 0, 0, 0] };
  const env = { pads:[pad] }, { w } = sandbox(env), I = w.ShioInput, presses = [];
  I.isPlaying = () => true; I.onPress = (k, l) => presses.push([k, l]);
  pad.buttons[14].pressed = true; I.poll();                   // 十字键← → 轨道 0
  I.poll();                                                    // 按住不重复触发
  pad.buttons[14].pressed = false; pad.buttons[7].pressed = true; I.poll();   // RT → 轨道 3
  pad.buttons[2].pressed = true; I.poll();                     // X → 天空
  assert.deepEqual(presses, [['ground', 0], ['ground', 3], ['sky', undefined]]);
  assert.equal(I.held.lanes[3], true); assert.equal(I.held.sky, true);
  pad.axes[0] = -.8; I.poll(); assert.equal(I.held.arc, true); assert.ok(Math.abs(I.held.stickX + .8) < 1e-9);
  pad.buttons[9].pressed = true; I.poll();
  assert.ok(env.events.some(e => e.type === 'keydown' && e.key === 'Escape'), 'Start = 暂停');
});

test('手柄：界面中转换为方向键 / Enter / Escape，按住方向自动连发', () => {
  const pad = { connected:true, buttons:Array.from({ length:17 }, () => ({ pressed:false, value:0 })), axes:[0, 0, 0, 0] };
  const env = { pads:[pad], now:0 }, { w } = sandbox(env), I = w.ShioInput;
  I.isPlaying = () => false;
  const keys = () => env.events.filter(e => e.type === 'keydown').map(e => e.key);
  pad.buttons[13].pressed = true; I.poll(); assert.deepEqual(keys(), ['ArrowDown']);
  env.now = 200; I.poll(); assert.deepEqual(keys(), ['ArrowDown']);
  env.now = 400; I.poll(); assert.deepEqual(keys(), ['ArrowDown', 'ArrowDown']);
  pad.buttons[13].pressed = false; pad.buttons[0].pressed = true; I.poll();
  pad.buttons[0].pressed = false; pad.buttons[1].pressed = true; I.poll();
  assert.deepEqual(keys().slice(-2), ['Enter', 'Escape']);
});

test('手柄：界面中 LB / RB = PgUp / PgDn（设置、档案切换分类）；演奏中 LB / RB 仍是轨道，不派发翻页键', () => {
  const pad = { connected:true, buttons:Array.from({ length:17 }, () => ({ pressed:false, value:0 })), axes:[0, 0, 0, 0] };
  const env = { pads:[pad], now:0 }, { w } = sandbox(env), I = w.ShioInput; let playing = false, presses = [];
  I.isPlaying = () => playing; I.onPress = (k, l) => presses.push([k, l]);
  const keys = () => env.events.filter(e => e.type === 'keydown').map(e => e.key);
  pad.buttons[4].pressed = true; I.poll(); I.poll(); pad.buttons[4].pressed = false; I.poll();   // LB 按住不连发
  pad.buttons[5].pressed = true; I.poll(); pad.buttons[5].pressed = false; I.poll();
  assert.deepEqual(keys(), ['PageUp', 'PageDown']);
  playing = true; pad.buttons[4].pressed = true; I.poll();
  assert.deepEqual(keys(), ['PageUp', 'PageDown']); assert.deepEqual(presses, [['ground', 1]]);
});

function near(a, b){ assert.ok(Math.abs(a - b) < 1e-6, `${a} ≉ ${b}`); }

test('V0.5 改键：自定义按键用于判定、长按与音弧；非法配置回退到默认', () => {
  const { w, listeners } = sandbox(), eng = engineWith({ keys:{ lanes:['q', 'w', 'o', 'p'], sky:'b', arc:'s', arcLeft:'z', arcRight:'x' } }, w);
  const presses = []; eng.press = (k, l) => presses.push([k, l]); eng.grabArc = () => presses.push(['grab']);
  const down = (key) => listeners.keydown.forEach(f => f({ key, preventDefault(){} }));
  for (const k of ['Q', 'p', 'b', 's', 'd']) down(k);
  assert.equal(JSON.stringify(presses), JSON.stringify([['ground', 0], ['ground', 3], ['sky', null], ['grab']]));   // 'd' 不再是轨道键
  assert.equal(eng.laneHeld(0), true); assert.equal(eng.arcHeld, true); assert.equal(eng.skyHeld, true);
  eng.keyHeld.add('x'); const before = eng.cursorX; eng.chart = []; eng.updateCursor(1, .1); assert.ok(eng.cursorX > before, '自定义的音弧 → 键');
  const N = w.RhythmEngine.normKeys;
  assert.equal(JSON.stringify(N({ lanes:['a'] }).lanes), JSON.stringify(['d', 'f', 'j', 'k']));
  assert.equal(N(null).sky, ' ');
  assert.equal(w.RhythmEngine.keyName(' '), '空格'); assert.equal(w.RhythmEngine.keyName('arrowleft'), '←');
});

test('鼠标 / 触摸点地面：轨道边界与绘制同一个 16:9 单位，16:9 与超宽屏都落在正确的轨道', () => {
  const { w } = sandbox();
  const eng = engineWith({}, w);
  // 16:9（1600×900）：与以前一样，四条轨道占画面宽度 20%–80%
  eng.width = 1600; eng.height = 900; eng.unitW = 1600;
  assert.deepEqual([330, 500, 700, 900, 1100, 1270].map(px => eng.laneAt(px)), [0, 0, 1, 2, 3, 3]);
  // 21:9（2100×900）：unitW = 1600，轨道仍是 1600 × 0.6 = 960 px 宽、居中（570–1530）
  eng.width = 2100; eng.height = 900; eng.unitW = 1600;
  assert.deepEqual([580, 800, 1000, 1100, 1300, 1520].map(px => eng.laneAt(px)), [0, 0, 1, 2, 3, 3]);
  // 以前按整幅宽度算：x = 760 px 是 (760/2100 − .2) / .6 × 4 ≈ 1.08 → 第 2 条，但画出来的第 1 条轨道是 570–810 px
  assert.equal(eng.laneAt(760), 0, '点在画出来的第 1 条轨道上');
  assert.equal(eng.laneAt(1050), 2, '画面正中是第 3 条轨道的左缘');
});
