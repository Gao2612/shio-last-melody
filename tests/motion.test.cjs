// V0.7 立绘动态化：变形函数的边界与幅度。
const assert = require('node:assert/strict');
const test = require('node:test');
const M = require('../src/motion.js');
const f = { top:.02, bottom:.99, cx:.5, neckX:.5, neckY:.02 + .17 * .97, ar:1.8 };
const at = (u, v, s) => M.deform(u, v, f, { t:0, gx:0, gy:0, talk:false, ...s });
const disp = (u, v, s) => { const [x, y] = at(u, v, s); return Math.hypot((x - u), (y - v) * f.ar); };   // 以图片宽为单位

test('脚底不动：任何时刻、任何视线下，脚的位移都小于 0.05% 图宽', () => {
  for (let t = 0; t < 30; t += .37) for (const u of [.35, .5, .65]) assert.ok(disp(u, .985, { t, gx:1, gy:1 }) < .0005, `t=${t} u=${u}`);
});

test('幅度有上限：人物范围内（图宽 20%–80%）任一点位移不超过 1.6% 图宽（约 24 px / 1500 px），不会变形到失真', () => {
  let max = 0;
  for (let t = 0; t < 30; t += .23) for (let v = f.top + .01; v <= 1; v += .05) for (let u = .2; u <= .8; u += .05) max = Math.max(max, disp(u, v, { t, gx:1, gy:-1, talk:true }));
  assert.ok(max < .016, `max=${max}`);
  assert.ok(max > .003, `动作太小，看不出来：${max}`);
});

test('头部会动（呼吸 + 摆动），视线跟随鼠标方向', () => {
  const head = [.5, .08];
  const a = at(...head, { t:0 }), b = at(...head, { t:1.9 });
  assert.ok(Math.hypot(a[0] - b[0], (a[1] - b[1]) * f.ar) > .001, '头部随时间移动');
  assert.ok(at(...head, { gx:1 })[0] > at(...head, { gx:-1 })[0], '鼠标在右 → 头偏右');
});

test('随时间连续：相邻两帧（1/60 秒）的位移变化很小，没有跳动', () => {
  for (let t = 0; t < 10; t += .5){
    for (const [u, v] of [[.5, .08], [.25, .6], [.75, .7], [.5, .4]]){
      const p = at(u, v, { t }), q = at(u, v, { t:t + 1 / 60 });
      assert.ok(Math.hypot(p[0] - q[0], (p[1] - q[1]) * f.ar) < .0008, `t=${t} (${u},${v})`);
    }
  }
});

test('中心线上的下半身（腿）基本不随头发摆动', () => {
  let max = 0; for (let t = 0; t < 20; t += .3) max = Math.max(max, Math.abs(at(.5, .8, { t })[0] - .5));
  assert.ok(max < .0012, `max=${max}`);
});

test('眨眼时间表：间隔 2.4–6 秒，每次闭眼不超过 0.1 秒，顺序为 半闭 → 闭 → 半闭', () => {
  const dt = .005, frames = []; for (let t = 0; t < 120; t += dt) frames.push(M.blinkFrame(t, 7));
  const starts = []; let closedRun = 0, maxClosed = 0;
  for (let i = 1; i < frames.length; i++){
    if (frames[i] && !frames[i - 1]) starts.push(i * dt);
    closedRun = frames[i] === 2 ? closedRun + dt : 0; maxClosed = Math.max(maxClosed, closedRun);
    if (frames[i] === 2) assert.notEqual(frames[i - 1], 0, '闭眼之前必须先半闭');
  }
  assert.ok(maxClosed <= .1, `闭眼 ${maxClosed}s`);
  assert.ok(starts.length >= 120 / 6 && starts.length <= 120 / 2.4 * 1.25 + 2, `两分钟眨眼 ${starts.length} 次`);
  assert.ok(frames.filter(f => f).length / frames.length < .06, '大部分时间睁着眼');
});
