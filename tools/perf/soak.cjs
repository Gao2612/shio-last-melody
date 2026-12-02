// 长时间运行（soak）检查：反复走一遍「演奏 → 剧情 → 档案 / 闪卡 → 插曲结果」，每一轮结束后强制回收内存，记录 JS 堆、DOM 节点数、
// <audio> / <canvas> 数量与整个应用（所有进程）的内存，看有没有随轮数一直上涨的泄漏。只读，不改存档（在临时 HOME 里运行）。
// 用法：xvfb-run -a -s "-screen 0 2000x1300x24" node tools/perf/soak.cjs [轮数=10] [每轮演奏秒数=20]
// 判断：后半段每轮平均增长 < 0.5 MB（JS 堆）且 DOM 节点不随轮数增长 → 通过。云端没有 GPU，数字只用来比较前后。
// 参考：game-qa skill 的 performance pass（先复现、测量，再下结论）与 Claude Code Game Studios 的 soak-test 思路。
const { _electron } = require('playwright'); const path = require('path'), fs = require('fs'), os = require('os');
const REPO = path.join(__dirname, '..', '..'); const { prepare } = require(path.join(REPO, 'tools/ui-preview/prepare.cjs')); const ROOT = prepare();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ROUNDS = Number(process.argv[2] || 10), PLAY_S = Number(process.argv[3] || 20);
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'shio-soak-'));
  const app = await _electron.launch({ executablePath:path.join(REPO, 'node_modules/electron/dist/electron'), args:[ROOT, '--no-sandbox', '--js-flags=--expose-gc'], env:{ ...process.env, HOME:home }, cwd:ROOT });
  const p = await app.firstWindow(), errors = []; p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  p.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${decodeURIComponent(r.url().replace(/^.*?\/(assets|src)\//, '$1/'))}`); });
  await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; w.setMinimumSize(800, 600); w.setContentSize(1920, 1080); });
  await p.waitForFunction(() => window.__shio && window.__shio.screen === 'title', null, { timeout:20000 }); await sleep(1500);
  await p.evaluate(() => { const d = window.__dev; d.storyFlags.route = 'm'; d.unlock(4); const e = window.__shio.engine, c = e.configure.bind(e); e.configure = s => c({ ...s, autoplay:true }); });
  const sample = async round => {
    await p.evaluate(() => { window.gc?.(); window.gc?.(); }); await sleep(600);
    const r = await p.evaluate(() => ({ heap:performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(2) : null, dom:document.getElementsByTagName('*').length,
      audio:document.getElementsByTagName('audio').length, canvas:document.getElementsByTagName('canvas').length }));
    const procMB = await app.evaluate(({ app }) => +(app.getAppMetrics().reduce((a, m) => a + m.memory.workingSetSize, 0) / 1024).toFixed(1));
    return { round, ...r, procMB };
  };
  const rows = [await sample(0)];
  for (let n = 1; n <= ROUNDS; n++){
    const st = (n - 1) % 5;
    // 演奏（自动演奏）
    await p.evaluate(st => { const r = window.__dev.run; r.completed = false; r.results = Array.from({ length:st }, (_, i) => ({ stageIndex:i, mode:'FULL', score:9e5, durationMs:1 })); r.currentStage = st; window.__dev.openSelect('story', st); }, st);
    await sleep(1000); await p.evaluate(() => document.getElementById('selPlay')?.click()); await sleep(PLAY_S * 1000);
    await p.keyboard.press('Escape'); await sleep(400); await p.evaluate(() => { window.__dev.closeModal(); window.__dev.renderTitle(); }); await sleep(600);
    // 剧情：读 15 句
    await p.evaluate(st => window.__dev.startStory(st), st); await sleep(2500);
    for (let i = 0; i < 15; i++){ await p.keyboard.press('Enter'); await sleep(220); }
    await p.evaluate(() => window.__dev.renderTitle()); await sleep(600);
    // 档案 → 卡册 → 打开闪卡、换 5 张、关闭
    await p.evaluate(() => [...document.querySelectorAll('#titleMenu button')].find(b => /档案|Archive/.test(b.querySelector('b')?.textContent || ''))?.click()); await sleep(900);
    await p.evaluate(() => document.querySelector('.side-nav [data-arc="cards"]')?.click()); await sleep(500);
    await p.evaluate(() => document.querySelector('[data-hc="0"]')?.click()); await sleep(700);
    for (let i = 0; i < 5; i++){ await p.keyboard.press('ArrowRight'); await sleep(350); }
    await p.keyboard.press('Escape'); await sleep(400); await p.evaluate(() => window.__dev.renderTitle()); await sleep(500);
    // 插曲结果弹层
    await p.evaluate(() => { window.__dev.startPlay({ mode:'interlude', no:'I-1', index:1, diff:'normal' }); }).catch(() => {}); await sleep(1500);
    await p.evaluate(() => { window.__dev.closeModal(); window.__dev.showInterludeResult({ score:900000, accuracy:.9, clear:true, fullCombo:false, counts:{ pure:80, far:6, good:1, lost:1 }, total:88, maxCombo:40 }); }); await sleep(800);
    await p.evaluate(() => { window.__dev.closeModal(); window.__dev.renderTitle(); }); await sleep(800);
    rows.push(await sample(n)); process.stderr.write(`round ${n}/${ROUNDS} ${JSON.stringify(rows.at(-1))}\n`);
  }
  const half = rows.slice(Math.floor(rows.length / 2)), slope = k => +((half.at(-1)[k] - half[0][k]) / Math.max(1, half.length - 1)).toFixed(3);
  const verdict = { heapPerRoundMB:slope('heap'), domPerRound:slope('dom'), audioPerRound:slope('audio'), canvasPerRound:slope('canvas'), procPerRoundMB:slope('procMB') };
  verdict.pass = verdict.heapPerRoundMB < .5 && verdict.domPerRound < 5 && verdict.audioPerRound <= 0 && verdict.canvasPerRound <= 0;
  console.log(JSON.stringify({ rounds:ROUNDS, playSeconds:PLAY_S, rows, verdict, errors:[...new Set(errors)].slice(0, 20) }, null, 1));
  await app.close();
})().catch(e => { console.error(e); process.exit(1); });
