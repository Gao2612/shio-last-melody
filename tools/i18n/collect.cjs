// 用 Playwright 以指定语言走遍全部画面，列出没有译文的中文文本。用法：node tools/i18n/collect.cjs en > missing.json（需要全局安装 playwright）
const { chromium } = require('playwright');
const ROOT = require('path').join(__dirname, '..', '..'), LANG = process.argv[2] || 'en';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args:['--autoplay-policy=no-user-gesture-required'] });
  const all = new Set(); const errors = [];
  const ctx = await b.newContext({ viewport:{ width:1600, height:900 } });
  await ctx.addInitScript(l => { try { const s = JSON.parse(localStorage.getItem('shio.settings.v1') || '{}'); if (!s.lang){ s.lang = l; localStorage.setItem('shio.settings.v1', JSON.stringify(s)); } } catch {} }, LANG);
  const p = await ctx.newPage(); p.on('pageerror', e => errors.push(String(e))); p.on('dialog', d => d.accept());
  const grab = async () => { for (const m of await p.evaluate(() => window.ShioI18n.missing)) all.add(m); };
  const scr = () => p.evaluate(() => window.__shio.screen);
  const clickMenu = (txt) => p.evaluate(t => [...document.querySelectorAll('#titleMenu button')].find(b => b.querySelector('b').textContent === t).click(), txt);
  await p.goto(`file://${ROOT}/index.html?autoplay=1`); await sleep(800); await grab();
  for (const page of ['Chapter', 'Ranking', 'Archive', 'Settings']){
    await clickMenu(page); await sleep(400); await grab();
    if (page === 'Settings') for (const tb of ['sound', 'keys', 'display', 'game']){ await p.click(`.set-tabs [data-tab="${tb}"]`); await sleep(150); await grab(); }
    if (page === 'Ranking') for (const b2 of await p.$$('.page.active button')){ try { await b2.click({ timeout:500 }); await sleep(100); await grab(); } catch {} }
    if (page === 'Chapter'){ for (let i = 0; i < 5; i++){ await p.keyboard.press('ArrowRight'); await sleep(100); await grab(); } }
    await p.keyboard.press('Escape'); await sleep(300);
  }
  // 设置里的弹窗
  await clickMenu('Settings'); await sleep(300);
  await p.click('#btnWipe'); await sleep(200); await grab(); await p.keyboard.press('Escape'); await sleep(200);
  await p.click('#btnCalibrate'); await sleep(300); await grab(); await p.click('.modal-actions .btn'); await sleep(200);
  await p.keyboard.press('Escape'); await sleep(300);
  // 主线：两条路线
  for (const accelAt of [null, 1]){
    await clickMenu('New Game'); await sleep(500);
    if (await p.evaluate(() => !document.getElementById('modalLayer').hidden)){ await grab(); await p.click('.modal-actions .btn.primary'); await sleep(500); }
    let last = -1, menuShown = false, logShown = false; const t0 = Date.now();
    while (Date.now() - t0 < 240000){
      const s = await scr(); await grab();
      if (s === 'ending'){ await sleep(9000); await grab(); break; }
      if (s === 'story'){
        if (!menuShown){ menuShown = true; await p.keyboard.press('Escape'); await sleep(300); await grab(); await p.keyboard.press('Escape'); await sleep(200); }
        if (!logShown){ logShown = true; await p.keyboard.press('l'); await sleep(300); await grab(); await p.keyboard.press('Escape'); await sleep(200); }
        await p.keyboard.press('Enter'); await sleep(120); continue;
      }
      if (s === 'select'){
        const cur = await p.evaluate(() => window.__shio.run.currentStage);
        if (cur === accelAt && cur !== last){ last = cur; await p.click('#selAccel'); await sleep(300); await grab(); await p.click('.modal-actions .btn.danger'); await sleep(400); continue; }
        if (cur !== last){ last = cur; for (const k of ['ArrowUp', 'ArrowDown', 'ArrowDown']){ await p.keyboard.press(k); await sleep(80); await grab(); } }
        await p.click('#selPlay'); await sleep(600); continue;
      }
      if (s === 'play'){
        if (Math.random() < .15){ await p.keyboard.press('Escape'); await sleep(300); await grab(); await p.keyboard.press('Escape'); await sleep(2200); }
        await sleep(400); continue;
      }
      if (s === 'result'){ await sleep(1500); await grab(); await p.click('#resActions .btn.primary'); await sleep(500); continue; }
      await sleep(200);
    }
    await p.click('#endActions .btn.text'); await sleep(600); await grab();
    for (const page of ['Archive', 'Ranking', 'Chapter']){ await clickMenu(page); await sleep(400); await grab(); await p.keyboard.press('Escape'); await sleep(300); }
  }
  // 自由演奏
  await clickMenu('Free Play'); await sleep(500); await grab(); for (let i = 0; i < 5; i++){ await p.keyboard.press('ArrowRight'); await sleep(120); await grab(); }
  console.log(JSON.stringify({ missing:[...all].sort(), errors }, null, 1));
  await b.close();
})();
