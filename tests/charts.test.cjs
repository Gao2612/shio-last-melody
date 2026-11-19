// EDITOR-001：谱面文件格式、谱师规范检查、构建产物一致性；桌面版存档后端。
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const R = require('../src/rules.js');
const ROOT = path.join(__dirname, '..');

const file = (notes, extra = {}) => ({ format:'shio-chart', schemaVersion:3, stageId:'summer', difficulty:'hard', beats:40, timing:{ bpm:134, tempo:[], offsetMs:0 }, sections:[], notes, ...extra });
const codes = (notes) => R.lintChart(R.validateChart(notes, 40), { beats:40 }).map(x => x.code);
const ARC = { type:'arc', beat:5, endBeat:7, fromX:-.7, toX:.7 };

test('音弧期间右手轨道（J / K）有音符 → ARC_RIGHT_HAND 错误；左手轨道允许', () => {
  assert.ok(codes([ARC, { type:'tap', beat:6, lane:2 }]).includes('ARC_RIGHT_HAND'));
  assert.ok(codes([ARC, { type:'tap', beat:5, lane:3 }]).includes('ARC_RIGHT_HAND'));
  assert.ok(codes([ARC, { type:'tap', beat:7.5, lane:2 }]).includes('ARC_RIGHT_HAND'), '音弧结束后半拍内右手还要回到 J / K');
  assert.ok(codes([ARC, { type:'hold', beat:3, endBeat:5.5, lane:3 }]).includes('ARC_RIGHT_HAND'), '跨进音弧的长按');
  assert.deepEqual(codes([ARC, { type:'tap', beat:6, lane:0 }, { type:'tap', beat:6.5, lane:1 }]), []);
  assert.deepEqual(codes([ARC, { type:'tap', beat:8, lane:2 }, { type:'tap', beat:4, lane:3 }]), []);
});

test('其他规范：重叠、长按内音符、音弧重叠、过密、结尾余量', () => {
  assert.ok(codes([{ type:'tap', beat:2, lane:1 }, { type:'tap', beat:2, lane:1 }]).includes('OVERLAP'));
  assert.ok(codes([{ type:'hold', beat:2, endBeat:4, lane:1 }, { type:'tap', beat:3, lane:1 }]).includes('IN_HOLD'));
  assert.ok(codes([ARC, { type:'arc', beat:6, endBeat:8, fromX:0, toX:.5 }]).includes('ARC_OVERLAP'));
  assert.ok(codes([{ type:'tap', beat:2, lane:1 }, { type:'tap', beat:2.0625, lane:1 }]).includes('DENSE'));
  assert.ok(codes([{ type:'tap', beat:39.75, lane:1 }]).includes('NEAR_END'));
  const lv = R.lintChart([{ type:'tap', beat:2, lane:1 }, { type:'tap', beat:2.0625, lane:1 }], { beats:40 });
  assert.equal(lv[0].level, 'warn');
});

test('谱面文件：结构校验、时间轴校验、指纹包含时间轴', () => {
  const f = R.parseChartFile(file([{ type:'tap', beat:1, lane:0 }]));
  assert.equal(f.chartHash.length, 8);
  const g = R.parseChartFile(file([{ type:'tap', beat:1, lane:0 }], { timing:{ bpm:134, tempo:[], offsetMs:20 } }));
  assert.notEqual(f.chartHash, g.chartHash, 'Offset 不同 → 指纹不同');
  assert.throws(() => R.parseChartFile({ ...file([]), format:'x' }), /shio-chart/);
  assert.throws(() => R.parseChartFile(file([{ type:'tap', beat:1, lane:0 }], { schemaVersion:2 })), /版本/);
  assert.throws(() => R.parseChartFile(file([{ type:'tap', beat:1, lane:0 }], { difficulty:'expert' })), /difficulty/);
  assert.throws(() => R.parseChartFile(file([{ type:'tap', beat:1, lane:0 }], { timing:{ bpm:10 } })), /BPM/);
  assert.throws(() => R.parseChartFile(file([{ type:'tap', beat:1, lane:0 }], { timing:{ bpm:120, tempo:[{ beat:50, bpm:100 }] } })), /BPM 变化/);
  assert.throws(() => R.parseChartFile(file([{ type:'tap', beat:1, lane:0 }], { timing:{ bpm:120, tempo:[{ beat:4, bpm:100 }, { beat:4, bpm:90 }] } })), /重复/);
  assert.throws(() => R.parseChartFile(file([{ type:'tap', beat:1, lane:0 }], { sections:[{ beat:2, energy:2 }] })), /强度/);
  assert.throws(() => R.parseChartFile(file([{ type:'tap', beat:99, lane:0 }])), /拍号/);
});

test('content/charts：每首歌 × 每个难度都有文件，且全部通过构建检查（无 error）', () => {
  const B = require('../tools/build-charts.cjs');
  const r = B.check();
  assert.equal(r.files.length, 15);
  assert.deepEqual(r.problems.filter(p => p.level === 'error'), []);
});

test('assets/charts.js 与 content/charts 一致，游戏通过 data.js 读取官方谱面与时间轴', () => {
  const ctx = { window:{} }; ctx.window.window = ctx.window; vm.createContext(ctx);
  for (const f of ['src/rules.js', 'assets/charts.js', 'src/data.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/typeof window !== 'undefined' \? window : globalThis/g, 'window'), ctx);
  const D = ctx.window.ShioData, C = ctx.window.ShioCharts;
  for (const name of fs.readdirSync(path.join(ROOT, 'content/charts'))){
    const f = R.parseChartFile(fs.readFileSync(path.join(ROOT, 'content/charts', name), 'utf8'));
    const i = D.stages.findIndex(s => s.id === f.stageId);
    assert.deepEqual(JSON.parse(JSON.stringify(D.chartFor(i, f.difficulty))), f.notes, `${name}：charts.js 过期，请运行 node tools/build-charts.cjs`);
    assert.equal(C.charts[`${f.stageId}/${f.difficulty}`].chartHash, f.chartHash, name);
    assert.equal(D.stages[i].bpm, f.timing.bpm); assert.equal(D.stages[i].offsetMs, f.timing.offsetMs);
  }
  assert.equal(D.chartSource(0, 'normal') === 'official' || D.chartSource(0, 'normal') === 'placeholder', true);
});

test('桌面版存档：使用主进程的文件存储，并把旧的 localStorage 存档迁移过去', () => {
  const files = {}, ls = { 'shio.settings.v1':JSON.stringify({ playerName:'测试' }) };
  const w = { shioDesktop:{ store:{ getAll:() => ({ ...files }), set:(k, v) => { files[k] = v; }, del:(k) => { delete files[k]; } } },
    localStorage:{ getItem:k => ls[k] ?? null, setItem:() => { throw new Error('不应写入 localStorage'); }, removeItem:() => {} } };
  w.window = w; const ctx = { window:w }; vm.createContext(ctx);
  for (const f of ['src/rules.js', 'src/save.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/typeof window !== 'undefined' \? window : globalThis/g, 'window'), ctx);
  const S = w.ShioSave;
  assert.equal(S.backend, 'file');
  assert.equal(JSON.parse(files['shio.settings.v1']).playerName, '测试', '迁移');
  const st = S.load(); assert.equal(st.settings.playerName, '测试');
  assert.ok(S.saveRun(st.run, st.fastLog, st.rank));
  assert.equal(JSON.parse(files['shio.run.v2']).runId, st.run.runId);
  S.wipe(); assert.equal(files['shio.run.v2'], undefined);
});
