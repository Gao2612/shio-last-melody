// 帧时间相对基准：标题、演奏（普通 / 低演出）、剧情各采 6 秒 requestAnimationFrame 间隔，输出平均、p50 / p95 / p99、超过 33 ms 的帧数。
// 用法：xvfb-run -a -s "-screen 0 2000x1300x24" node tools/perf/frames.cjs 1920 1080
// 注意：云端机器没有 GPU（软件渲染），数字只用来比较改动前后，不代表玩家电脑或 Steam Deck 上的表现。
const { _electron } = require('playwright'); const path = require('path'), fs = require('fs'), os = require('os');
const REPO = '/home/user/shio-last-melody'; const { prepare } = require(REPO + '/tools/ui-preview/prepare.cjs'); const ROOT = prepare();
const sleep = ms => new Promise(r => setTimeout(r, ms)); const [W, H] = [Number(process.argv[2]), Number(process.argv[3])];
const measure = p => p.evaluate(() => new Promise(res => { const d = []; let last = performance.now(); const end = last + 6000;
  (function f(t){ d.push(t - last); last = t; if (t < end) requestAnimationFrame(f); else { d.shift(); d.sort((a, b) => a - b); const q = k => d[Math.floor(d.length * k)];
    res({ frames:d.length, avg:+(d.reduce((a, b) => a + b, 0) / d.length).toFixed(2), p50:+q(.5).toFixed(2), p95:+q(.95).toFixed(2), p99:+q(.99).toFixed(2), over33:d.filter(x => x > 33.4).length }); } })(last); }));
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'shio-p-'));
  const app = await _electron.launch({ executablePath:path.join(REPO, 'node_modules/electron/dist/electron'), args:[ROOT, '--no-sandbox'], env:{ ...process.env, HOME:home }, cwd:ROOT });
  const p = await app.firstWindow(); await app.evaluate(({ BrowserWindow }, [a, b]) => { const w = BrowserWindow.getAllWindows()[0]; w.setMinimumSize(800, 600); w.setContentSize(a, b); }, [W, H]);
  await p.waitForFunction(() => window.__shio && window.__shio.screen === 'title', null, { timeout:20000 }); await sleep(1500);
  const out = {};
  out.title = await measure(p);
  for (const low of [false, true]){
    await p.evaluate(low => { window.__dev.settings.reduceEffects = low; window.__dev.applySettings(); window.__dev.storyFlags.route = 'm'; window.__dev.unlock(4);
      const r = window.__dev.run; r.completed = false; r.results = [0, 1, 2].map(i => ({ stageIndex:i, mode:'FULL', score:9e5, durationMs:1 })); r.currentStage = 3;
      const e = window.__shio.engine, c = e.configure.bind(e); e.configure = s => c({ ...s, autoplay:true }); window.__dev.openSelect('story', 3); }, low);
    await sleep(1200); await p.evaluate(() => document.getElementById('selPlay').click()); await sleep(5000);
    out[low ? 'play_low' : 'play'] = await measure(p);
    await p.keyboard.press('Escape'); await sleep(500); await p.evaluate(() => { window.__dev.closeModal(); window.__dev.renderTitle(); }); await sleep(800);
  }
  await p.evaluate(() => { window.__dev.settings.reduceEffects = false; window.__dev.applySettings(); window.__dev.startStory(0); }); await sleep(3500);
  out.story = await measure(p);
  console.log(JSON.stringify({ W, H, gpu:await app.evaluate(({ app }) => app.getGPUFeatureStatus().gpu_compositing), ...out }));
  await app.close();
})();
