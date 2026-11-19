#!/usr/bin/env node
/*
 * 谱面构建：content/charts/*.chart.json → assets/charts.js（游戏读取的官方谱面）。
 *
 *   node tools/build-charts.cjs          检查并构建。有 error 级问题时拒绝写入，退出码 1
 *   node tools/build-charts.cjs --seed   为还没有谱面文件的曲目 / 难度，用占位生成器写出初始文件（placeholder:true）
 *   node tools/build-charts.cjs --check  只检查，不写入
 *
 * 检查：文件结构（rules.parseChartFile）、谱师规范（rules.lintChart，含「音弧期间右手轨道无音符」）、
 *       stageId 存在、beats 与曲目一致、同一首歌的各难度共用同一个 timing / sections。
 * 浏览器里的 file:// 不能读取 JSON，所以游戏读取的是生成的 assets/charts.js。
 */
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..');
const CHART_DIR = path.join(ROOT, 'content/charts'), OUT = path.join(ROOT, 'assets/charts.js');

function loadGame(){
  global.window = globalThis;
  delete globalThis.ShioCharts;
  const R = require(path.join(ROOT, 'src/rules.js'));
  // data.js 每次重新执行（它在加载时读取 ShioCharts）
  const dataFile = path.join(ROOT, 'src/data.js'); delete require.cache[dataFile]; require(dataFile);
  return { R, D:globalThis.ShioData };
}
const fileName = (stageId, diff) => `${stageId}.${diff}.chart.json`;
const sameJSON = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function seed(){
  const { R, D } = loadGame(); let n = 0;
  fs.mkdirSync(CHART_DIR, { recursive:true });
  D.stages.forEach((s, i) => R.DIFFICULTY_IDS.forEach(diff => {
    const p = path.join(CHART_DIR, fileName(s.id, diff)); if (fs.existsSync(p)) return;
    const file = { format:R.CHART_FORMAT, schemaVersion:R.CHART_SCHEMA, stageId:s.id, difficulty:diff, beats:s.beats, placeholder:true,
      timing:{ bpm:s.bpm, tempo:s.tempo || [], offsetMs:s.offsetMs || 0 }, sections:s.sections || [], notes:D.generatedChart(i, diff) };
    const parsed = R.parseChartFile(file);
    fs.writeFileSync(p, serialize(parsed)); n++;
  }));
  return n;
}

/** 稳定、便于 diff 的 JSON：每个音符一行 */
function serialize(file){
  const head = { ...file }; delete head.notes;
  const lines = JSON.stringify(head, null, 2).replace(/\n}$/, '');
  return `${lines},\n  "notes": [\n${file.notes.map(n => '    ' + JSON.stringify(n)).join(',\n')}\n  ]\n}\n`;
}

/** 检查全部谱面。返回 { files, problems:[{file, level, message}], byStage } */
function check(){
  const { R, D } = loadGame(), problems = [], files = [], byStage = {};
  const list = fs.existsSync(CHART_DIR) ? fs.readdirSync(CHART_DIR).filter(f => f.endsWith('.chart.json')).sort() : [];
  for (const name of list){
    let f;
    try { f = R.parseChartFile(fs.readFileSync(path.join(CHART_DIR, name), 'utf8')); }
    catch (e){ problems.push({ file:name, level:'error', message:e.message }); continue; }
    const stage = D.stages.find(s => s.id === f.stageId);
    if (!stage){ problems.push({ file:name, level:'error', message:`没有这首曲目：${f.stageId}` }); continue; }
    if (name !== fileName(f.stageId, f.difficulty)) problems.push({ file:name, level:'error', message:`文件名应为 ${fileName(f.stageId, f.difficulty)}` });
    if (f.beats !== stage.beats) problems.push({ file:name, level:'error', message:`beats=${f.beats} 与曲目的 ${stage.beats} 拍不一致` });
    for (const x of R.lintChart(f.notes, { beats:f.beats })) problems.push({ file:name, level:x.level, message:x.message });
    const g = byStage[f.stageId] ||= { timing:f.timing, sections:f.sections, from:name, charts:{} };
    if (!sameJSON(g.timing, f.timing)) problems.push({ file:name, level:'error', message:`timing 与 ${g.from} 不一致（同一首歌的各难度必须共用 BPM / Offset）` });
    if (!sameJSON(g.sections, f.sections)) problems.push({ file:name, level:'warn', message:`sections 与 ${g.from} 不一致，游戏使用 ${g.from} 的乐段` });
    g.charts[f.difficulty] = f; files.push(name);
  }
  return { files, problems, byStage };
}

function write(byStage){
  const timing = {}, charts = {};
  for (const [id, g] of Object.entries(byStage)){
    timing[id] = { ...g.timing, sections:g.sections };
    for (const [diff, f] of Object.entries(g.charts)) charts[`${id}/${diff}`] = { notes:f.notes, chartHash:f.chartHash, placeholder:!!f.placeholder };
  }
  const body = `// 由 tools/build-charts.cjs 从 content/charts/ 生成。不要手动编辑。\nwindow.ShioCharts = ${JSON.stringify({ timing, charts })};\n`;
  fs.writeFileSync(OUT, body);
  return Object.keys(charts).length;
}

/** 供桌面版编辑器调用：检查 + 构建（有 error 时不写入） */
function build({ checkOnly = false } = {}){
  const r = check(), errors = r.problems.filter(p => p.level === 'error');
  const written = !checkOnly && !errors.length ? write(r.byStage) : 0;
  return { ok:!errors.length, written, files:r.files.length, problems:r.problems };
}

module.exports = { build, check, seed, serialize, CHART_DIR, OUT };

if (require.main === module){
  const args = process.argv.slice(2);
  if (args.includes('--seed')) console.log(`seed: 写出 ${seed()} 个占位谱面`);
  const r = build({ checkOnly:args.includes('--check') });
  for (const p of r.problems) console.log(`${p.level === 'error' ? 'ERROR' : 'warn '}  ${p.file}  ${p.message}`);
  console.log(r.ok ? `charts: ${r.files} 个文件${r.written ? `，已写入 assets/charts.js（${r.written} 个谱面）` : ''}` : `charts: 有 ${r.problems.filter(p => p.level === 'error').length} 个错误，没有写入 assets/charts.js`);
  process.exit(r.ok ? 0 : 1);
}
