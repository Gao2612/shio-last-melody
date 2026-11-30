// 实机截图：驱动打包后的桌面版（先打测试包：npx electron-builder --linux dir -c.extraMetadata.shioTestBuild=true；
// 发行版关闭了调试入口，Playwright 连不上），干净的用户目录，简体中文，演奏用自动演奏完成。
// 用法（Linux，需要 Xvfb 与全局 playwright）：xvfb-run -a -s "-screen 0 1920x1200x24" node tools/real-screenshots.cjs 1920 1080 happy | 1366 768 bad
const { _electron } = require('playwright'); const path = require('path'), fs = require('fs'), os = require('os');
const [W, H, ROUTE] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]];
const ROOT = path.join(__dirname, '..'), EXE = path.join(ROOT, 'release/linux-unpacked/ShioLastMelody');
const OUT = path.resolve(ROOT, process.env.SHOT_DIR || 'docs/screenshots/v0.6/real'); fs.mkdirSync(OUT, { recursive:true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'shio-real-'));
  // 正式剧本约 2,000 句：文字速度设为「立即显示」，再按 Enter 推进（存档文件与游戏写入的格式相同）
  const saveDir = path.join(home, '.config', 'ShioLastMelody', 'save'); fs.mkdirSync(saveDir, { recursive:true });
  fs.writeFileSync(path.join(saveDir, 'shio-save.json'), JSON.stringify({ 'shio.settings.v1':JSON.stringify({ textSpeed:0 }) }));
  const app = await _electron.launch({ executablePath:EXE, args:['--no-sandbox', '--lang=zh-CN'], env:{ ...process.env, HOME:home, XDG_CONFIG_HOME:path.join(home, '.config'), LANG:'zh_CN.UTF-8' } });
  const w = await app.firstWindow(), errors = [];
  w.on('pageerror', e => errors.push(String(e))); w.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await app.evaluate(({ BrowserWindow }, [a, b]) => { const bw = BrowserWindow.getAllWindows()[0]; bw.setMinimumSize(800, 600); bw.setContentSize(a, b); bw.center(); }, [W, H]);
  await w.waitForFunction(() => window.__shio && window.__shio.screen === 'title', null, { timeout:20000 }); await sleep(1500);
  const vp = await w.evaluate(() => [innerWidth, innerHeight]);
  const tag = `${W}x${H}`, shot = async (n) => { await w.screenshot({ path:path.join(OUT, `${n}_${tag}.jpg`), quality:88 }); };
  // 演奏用自动演奏完成（只改引擎设置；周目不会被标记成自定义谱面）
  await w.evaluate(() => { const e = window.__shio.engine, c = e.configure.bind(e); e.configure = s => c({ ...s, autoplay:true }); });
  const scr = () => w.evaluate(() => window.__shio.screen);
  const menu = (t) => w.evaluate(t => [...document.querySelectorAll('#titleMenu button')].find(b => b.querySelector('b').textContent === t).click(), t);
  await shot('01_title');
  // 新周目：先选主人公的性别（HAPPY 路线走恋人线，BAD 路线走闺蜜线，两次实机截图各覆盖一条）
  await menu('New Game'); await sleep(900); await shot('01b_route_choice');
  await w.evaluate(r => [...document.querySelectorAll('#modalActions .btn')][r === 'bad' ? 1 : 0].click(), ROUTE);
  await sleep(2600); await shot('02_chapter_card'); await sleep(1200);
  let line = 0, done = {}, accelAt = ROUTE === 'bad' ? 1 : -1, last = -1; const t0 = Date.now();
  while (Date.now() - t0 < 1500000){
    const s = await scr(), cur = await w.evaluate(() => window.__shio.run.currentStage);
    if (s === 'ending'){ await sleep(9500); await shot(`14_ending_${ROUTE}`); await w.keyboard.press('Enter'); await sleep(1800); await shot(`14b_ending_end_${ROUTE}`); break; }   // 片尾滚动中按 Enter 跳到最后，按钮才出现
    if (s === 'story'){
      line++;
      // 选项：插曲第一次选「一起弹」（截图），之后选「下次吧」；其他选项选第一个
      const ch = await w.evaluate(() => { const b = document.getElementById('choices'); return b.hidden ? null : [...b.querySelectorAll('button')].map(x => x.textContent); });
      if (ch && ch.length){
        const no = ch.findIndex(x => /下次吧/.test(x)), pick = no >= 0 && done.interlude ? no : 0;
        if (no >= 0) done.interlude = 1;
        await w.evaluate(k => document.querySelectorAll('#choices button')[k].click(), pick); await sleep(500); continue;
      }
      if (!done[`cg${cur}`] && await w.evaluate(() => document.getElementById('cg').classList.contains('on'))){ done[`cg${cur}`] = 1; await sleep(1400); await shot(`03d_cg_${cur}`); }
      if (cur === 0 && line === 4 && !done.story){ done.story = 1; await sleep(1500); await shot('03_story'); }
      if (cur === 2 && !done.rain){ done.rain = 1; await sleep(2500); if (await w.evaluate(() => document.getElementById('cg').classList.contains('on'))){ done.cg2 = 1; await sleep(600); await shot('03d_cg_2'); } await w.keyboard.press('Enter'); await sleep(1500); await shot('03b_story_rain'); }
      if (cur === 0 && line === 6 && !done.log){ done.log = 1; await w.keyboard.press('l'); await sleep(500); await shot('03c_story_log'); await w.keyboard.press('Escape'); await sleep(300); }
      await w.keyboard.press('Enter'); await sleep(45); continue;
    }
    if (s === 'select'){
      await sleep(900);
      if (cur !== last){ last = cur; if (cur === 0 || cur === 3) await shot(`04_select_${cur}`); }
      if (cur === accelAt && !done.accel){ done.accel = 1; await w.click('#selAccel'); await sleep(500); await shot('05_accel_confirm'); await w.click('.modal-actions .btn.danger'); await sleep(500); continue; }
      if (!(await w.isVisible('#selPlay'))){ await sleep(400); continue; }   // 加速后的过场：等它进入结算
      await w.click('#selPlay'); await sleep(600); continue;
    }
    if (s === 'play' && await w.isVisible('.interlude-modal')){ if (!done.ilres){ done.ilres = 1; await sleep(600); await shot('06b_interlude_result'); } await w.click('.interlude-modal ~ * .btn.primary, #modalActions .btn.primary'); await sleep(1500); continue; }
    if (s === 'play'){
      if ((cur === 3 || cur === 4) && !done[`play${cur}`]){ done[`play${cur}`] = 1; await sleep(cur === 3 ? 13000 : 9000); await shot(`06_play_${cur}`);
        if (cur === 3){ await w.keyboard.press('Escape'); await sleep(500); await shot('07_pause'); await w.keyboard.press('Escape'); await sleep(2400); } }
      await sleep(400); continue;
    }
    if (s === 'result'){ await sleep(2400); if (!done[`res${cur}`]){ done[`res${cur}`] = 1; if (cur === 1 || cur === 5 || (ROUTE === 'bad' && cur === 2)) await shot(`08_result_${cur}`); } await w.click('#resActions .btn.is-primary'); await sleep(600); continue; }
    await sleep(300);
  }
  await w.click('#endActions .btn.text'); await sleep(1500); await shot(`15_title_after_${ROUTE}`);
  for (const [m, n] of [['Chapter', '09_chapter'], ['Ranking', '10_ranking'], ['Archive', '11_archive'], ['Settings', '12_settings']]){
    await menu(m); await sleep(700); await shot(n);
    if (m === 'Settings') for (const tb of ['sound', 'keys', 'display']){ await w.click(`.set-tabs [data-tab="${tb}"]`); await sleep(250); await shot(`${n}_${tb}`); }
    await w.keyboard.press('Escape'); await sleep(500);
  }
  await menu('Free Play'); await sleep(900); for (let i = 0; i < 2; i++){ await w.keyboard.press('ArrowRight'); await sleep(400); } await shot('13_free_play');
  console.log(JSON.stringify({ tag, viewport:vp, route:ROUTE, ending:await w.evaluate(() => window.__shio.run.ending), fast:await w.evaluate(() => window.__shio.run.fastStages), errors }));
  await app.close();
})().catch(e => { console.error(e); process.exit(1); });
