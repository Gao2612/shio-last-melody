// 局内 UI 预览截图：在预览副本（带 window.__dev，见 prepare.cjs）里直接构造各个画面的状态并截图。
// 用法（Linux 需要 Xvfb）：xvfb-run -a -s "-screen 0 1920x1200x24" node tools/ui-preview/shots.cjs 1920 1080 res,story,sel,play [zh-CN|en|ja]
// 画面组：res 结算（完成 / 失败 / 跳过 / 全 Pure + 成就）、story 剧情（对白 / 文本记录 / 选项 / 菜单 / 提示条）、story2 正式剧本的新画面（配角人影 / 路线选择 / 录音段落）、il 插曲（演奏 / 暂停 / 结果）、end 结局画面（两条线 / Bad End / 剧情到结局页的过渡）、card 章节卡、
//         sel 选曲、play 演奏与暂停、pages 设置 / 章节 / 排行榜 / 档案 / 新周目确认弹层 / 结局、btn 按钮各状态特写、audit 动画中间帧与手柄模式。all = 全部。
// 输出到 OUT（默认 <预览副本>/shots）；ROUTE=f 时剧情走闺蜜线（默认恋人线）。注意：结算的分数、选项文字等是构造的测试数据，不是游戏内容。
const { _electron } = require('playwright'); const path = require('path'), fs = require('fs'), os = require('os');
const { prepare, REPO } = require('./prepare.cjs');
const ROOT = prepare(), SP = ROOT;
const [W, H] = [Number(process.argv[2] || 1920), Number(process.argv[3] || 1080)], ONLY = (process.argv[4] || 'all').split(','), LANG = process.argv[5] || 'zh-CN';
const OUT = process.env.OUT || path.join(ROOT, 'shots'); fs.mkdirSync(OUT, { recursive:true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const want = k => ONLY.includes('all') || ONLY.includes(k);
(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'shio-ui-'));
  const app = await _electron.launch({ executablePath:path.join(REPO, 'node_modules/electron/dist/electron'), args:[ROOT, '--no-sandbox', `--lang=${LANG}`], env:{ ...process.env, HOME:home, XDG_CONFIG_HOME:path.join(home, '.config') }, cwd:ROOT });
  const p = await app.firstWindow(), errors = [];
  p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await app.evaluate(({ BrowserWindow }, [a, b]) => { const w = BrowserWindow.getAllWindows()[0]; w.setMinimumSize(800, 600); w.setContentSize(a, b); }, [W, H]);
  await p.waitForFunction(() => window.__shio && window.__shio.screen === 'title', null, { timeout:20000 }); await sleep(1200);
  if (LANG !== 'zh-CN') await p.evaluate(l => { const s = document.getElementById('optLang'); }, LANG);
  const tag = `${W}x${H}${LANG === 'zh-CN' ? '' : '_' + LANG}`, miss = new Set(), shot = async n => { await p.screenshot({ path:`${OUT}/${n}_${tag}.png` }); for (const m of await p.evaluate(() => [...(window.ShioI18n.missing || [])])) miss.add(m); };
  await p.evaluate(() => { const e = window.__shio.engine, c = e.configure.bind(e); e.configure = s => c({ ...s, autoplay:true }); });
  await p.evaluate(r => { window.__dev.storyFlags.route = r; }, process.env.ROUTE === 'f' ? 'f' : 'm');   // 直接进剧情：跳过周目开始时的性别选择（ROUTE=f 截闺蜜线）
  const R0 = { score:987654, accuracy:.968, fullCombo:true, clear:true, counts:{ pure:412, far:18, good:3, lost:0 }, total:433, maxCombo:433, durationMs:128000, timing:{ meanMs:-6, early:12, late:9, clock:'audio' } };
  const setResults = (n, accelAt = -1) => p.evaluate(([n, a]) => { const r = window.__dev.run; r.completed = false; r.ending = null; r.results = []; for (let i = 0; i < n; i++) r.results.push({ stageIndex:i, mode:i === a ? 'ACCELERATED' : 'FULL', score:900000, durationMs:120000 }); r.currentStage = n; }, [n, accelAt]);
  if (want('res')){
    await setResults(2);
    await p.evaluate(() => window.__dev.setPrevBest(975308));
    await p.evaluate(R0 => window.__dev.showResult({ stageIndex:1, entry:{ mode:'FULL', durationMs:131000, retryCount:1 }, result:R0, newBest:'new' }), R0); await sleep(3200); await shot('r1_clear');
    await p.evaluate(R0 => window.__dev.showResult({ fail:true, stageIndex:2, result:{ ...R0, score:412000, accuracy:.413, fullCombo:false, clear:false, counts:{ pure:120, far:60, good:40, lost:213 }, maxCombo:58 } }), R0); await sleep(3200); await shot('r2_fail');
    await setResults(3, 2);
    await p.evaluate(() => window.__dev.showResult({ stageIndex:2, entry:{ mode:'ACCELERATED', durationMs:0, retryCount:0 }, result:{ score:0, accuracy:0 } })); await sleep(3200); await shot('r3_skip');
    await setResults(4);
    await p.evaluate(R0 => window.__dev.showResult({ stageIndex:3, entry:{ mode:'FULL', durationMs:162000, retryCount:0 }, result:{ ...R0, score:1000000, accuracy:1, counts:{ pure:433, far:0, good:0, lost:0 } }, newBest:'first' }), R0);
    await sleep(1200); await p.evaluate(() => window.__dev.popAchievements([{ id:'x', name:'全部完美' }])); await sleep(1400); await shot('r4_ap_achv');
  }
  if (want('story')){
    const adv = async n => { for (let i = 0; i < n; i++){ await p.keyboard.press('Enter'); await sleep(500); } };
    await p.evaluate(() => { const r = window.__dev.run; r.results = []; r.currentStage = 0; window.__dev.startStory(0); }); await sleep(3800);
    await adv(2); await sleep(1500); await shot('s1_story');
    { const b = await p.evaluate(() => { const r = document.getElementById('btnSkipRead').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await p.mouse.move(b[0], b[1]); await sleep(400); await shot('s1b_hud_hover'); await p.mouse.move(5, 5); }
    await p.keyboard.press('l'); await sleep(600); await shot('s2_log'); await p.keyboard.press('Escape'); await sleep(400);
    await p.evaluate(() => window.__dev.showChoices(['我会去听你的演出。', '先别想那么多，把今天过完。', '……'], () => {})); await sleep(900); await shot('s3_choices');
    await p.keyboard.press('ArrowDown'); await sleep(200); await shot('s3b_choices_focus'); await p.keyboard.press('2'); await sleep(300);
    await p.evaluate(() => document.getElementById('btnStoryMenu').click()); await sleep(600); await shot('s4_menu'); await p.keyboard.press('Escape'); await sleep(400);
    await p.evaluate(() => window.__dev.toast('已读快进：只会跳过读过的文本')); await sleep(400); await shot('s5_toast');
    await p.evaluate(() => window.__dev.startStory(2)); await sleep(3800); await adv(2); await sleep(1500); await shot('s6_story_rain');
    await p.evaluate(() => document.getElementById('btnAuto').click()); await sleep(700); await shot('s6b_story_auto'); await p.evaluate(() => document.getElementById('btnAuto').click()); await sleep(300);
    await p.evaluate(() => window.__dev.startStory(4)); await sleep(3800); await adv(3); await sleep(1500); await shot('s7_story_final');
  }
  if (want('story2')){
    // 正式剧本带来的画面：配角人影说话、周目开始的路线选择、录音段落（Bad End 结局剧情）
    const until = async n => { for (let k = 0; k < 90; k++){ if (await p.evaluate(() => window.__dev.story.i) > n) break; await p.keyboard.press('Enter'); await sleep(280); } await sleep(1900); };
    await p.evaluate(() => { const r = window.__dev.run; r.results = []; r.currentStage = 1; window.__dev.startStory(1); }); await sleep(2600);
    await until(10); await shot('s8_npc');
    // 多人同屏：再加一个人影，分别让配角和汐说话
    await p.evaluate(() => { const f = window.__dev.fx; f.npc('xu', true); }); await sleep(700);
    await p.evaluate(() => { const f = window.__dev.fx; f.npcSpeaking('xu'); f.speaker('xu'); }); await sleep(900); await shot('s8b_npc_speaks');
    await p.evaluate(() => { const f = window.__dev.fx; f.npcSpeaking(null); f.speaker('shio'); }); await sleep(900); await shot('s8c_shio_speaks');
    // 换日字幕（P8）：从这一章里第一次黑场转场开始走，黑场里出现「第 N 天 / 地点」
    await p.evaluate(() => { const st = window.__dev.story, a = st.stage.story; st.i = a.findIndex((e, k) => k > 20 && e.t === 'fade' && e.to === 'black'); st.step(); }); await sleep(1500); await shot('s12_daycap');
    await sleep(2200); await shot('s12b_after_daycap');
    await p.evaluate(() => { delete window.__dev.storyFlags.route; const r = window.__dev.run; r.results = []; r.currentStage = 0; window.__dev.startStory(0); }); await sleep(1200); await shot('s9_route');
    await p.evaluate(r => { window.__dev.storyFlags.route = r; window.__dev.closeModal(); }, process.env.ROUTE === 'f' ? 'f' : 'm'); await sleep(400);
    await p.evaluate(() => window.__dev.startEndingStory('BAD')); await sleep(2600);
    await until(38); await shot('s10_rec');
  }
  if (want('il')){
    // 剧情中途的插曲：演奏画面、暂停（「回到剧情」）、结果弹层
    await p.evaluate(() => { window.__dev.unlock(4); window.__dev.startPlay({ mode:'interlude', no:'I-1', index:1, diff:'normal' }); }); await sleep(7000); await shot('p6_interlude');
    await p.keyboard.press('Escape'); await sleep(700); await shot('p7_interlude_pause');
    await p.evaluate(() => { window.__dev.closeModal(); window.__dev.showInterludeResult({ score:942310, accuracy:.95, clear:true, fullCombo:false, counts:{ pure:80, far:6, good:1, lost:1 }, total:88, maxCombo:61 }); }); await sleep(1200); await shot('p8_interlude_result');
    await p.evaluate(() => { window.__dev.closeModal(); window.__dev.showInterludeResult({ score:881200, accuracy:.9, clear:true, fullCombo:false, counts:{ pure:70, far:12, good:4, lost:2 }, total:88, maxCombo:40 }); }); await sleep(1200); await shot('p8b_interlude_result_best');
    await p.evaluate(() => window.__dev.closeModal()); await sleep(300);
  }
  if (want('end')){
    // 结局画面（片尾滚动）：CG 单独停留、滚动中、按 Enter 跳到最后；两条路线的 Happy End、Bad End；结局剧情最后一句 → 结局画面
    const done = k => p.evaluate(k => { const r = window.__dev.run; r.completed = true; r.ending = k; r.fastStages = k === 'BAD' ? [2] : []; r.results = [0, 1, 2, 3, 4].map(i => ({ stageIndex:i, mode:k === 'BAD' && i === 2 ? 'ACCELERATED' : 'FULL', score:900000, durationMs:60000 })); }, k);
    const page = async (n, ending, route) => {
      await done(ending); await p.evaluate(r => { window.__dev.storyFlags.route = r; window.__dev.showEnding({ page:true }); }, route);
      await sleep(1500); await shot(`${n}a_cg`); await sleep(8000); await shot(`${n}b_roll`);
      await p.keyboard.press('Enter'); await sleep(1600); await shot(`${n}c_end`);
    };
    await page('e1_happy_m', 'HAPPY', 'm'); await page('e2_happy_f', 'HAPPY', 'f'); await page('e3_bad', 'BAD', 'm');
    await done('HAPPY'); await p.evaluate(() => { window.__dev.storyFlags.route = 'm'; window.__dev.startEndingStory('HAPPY'); }); await sleep(2600);
    await p.evaluate(() => { const st = window.__dev.story; st.i = st.stage.story.length - 2; st.step(); }); await sleep(1800); await shot('e4_story_last');
    for (let k = 0; k < 4 && await p.evaluate(() => window.__shio.screen) === 'story'; k++){ await p.keyboard.press('Enter'); await sleep(350); }
    await sleep(400); await shot('e5_to_page'); await sleep(14000); await shot('e5b_rolling');
    await p.evaluate(r => { window.__dev.storyFlags.route = r; }, process.env.ROUTE === 'f' ? 'f' : 'm');
  }
  if (want('btn')){
    // 按钮的各种状态：常态 / 悬停 / 键盘焦点 / 按下
    const crop = async (n, sel, padX = 60, padY = 40) => { const b = await p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }, sel); await p.screenshot({ path:`${OUT}/b_${n}_${tag}.png`, clip:{ x:Math.max(0, b[0] - padX), y:Math.max(0, b[1] - padY), width:b[2] + padX * 2, height:b[3] + padY * 2 } }); for (const m of await p.evaluate(() => [...(window.ShioI18n.missing || [])])) miss.add(m); };
    await setResults(2);
    await p.evaluate(R0 => window.__dev.showResult({ stageIndex:1, entry:{ mode:'FULL', durationMs:131000, retryCount:1 }, result:R0, newBest:'new' }), R0); await sleep(3200);
    await p.mouse.move(5, 5); await p.evaluate(() => document.activeElement.blur()); await sleep(300); await crop('res_idle', '#resActions', 40, 30);
    const pb = await p.evaluate(() => { const r = document.querySelector('#resActions .btn.is-primary').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await p.mouse.move(pb[0], pb[1]); await sleep(260); await crop('res_hover_sweep', '#resActions', 40, 30); await sleep(500); await crop('res_hover_primary', '#resActions', 40, 30);
    const tb = await p.evaluate(() => { const r = document.querySelector('#resActions .btn.is-secondary').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await p.mouse.move(tb[0], tb[1]); await sleep(400); await crop('res_hover_text', '#resActions', 40, 30);
    await p.mouse.move(5, 5); await p.keyboard.press('Tab'); await sleep(300); await crop('res_focus', '#resActions', 40, 30);
    await p.mouse.move(pb[0] - 30, pb[1] + 6); await p.mouse.down(); await sleep(70); await crop('res_press', '#resActions', 40, 30); await sleep(150); await crop('res_ripple', '#resActions', 40, 30); await p.mouse.up();
    await p.evaluate(() => { window.__dev.unlock(4); const r = window.__dev.run; r.completed = false; r.ending = null; r.results = [{ stageIndex:0, mode:'FULL', score:900000, durationMs:1 }]; r.currentStage = 1; window.__dev.openSelect('story', 1); }); await sleep(1500);
    await p.mouse.move(5, 5); await p.evaluate(() => document.activeElement.blur()); await sleep(300); await crop('sel_idle', '.sel-actions', 40, 30);
    const sp = await p.evaluate(() => { const r = document.getElementById('selPlay').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await p.mouse.move(sp[0], sp[1]); await sleep(400); await crop('sel_hover', '.sel-actions', 40, 30);
    await p.evaluate(() => document.getElementById('selAccel').click()); await sleep(700); await crop('modal_accel', '.modal', 30, 30);
    {   // 规则：加速只用玫红——加速确认弹层的本章色必须是 --c-rose（12-11 发现被弹层统一色盖掉过）
      const tint = await p.evaluate(() => { const m = document.querySelector('.modal'), probe = c => { const d = document.createElement('i'); d.style.color = c; m.append(d); const v = getComputedStyle(d).color; d.remove(); return v; }; return [probe('var(--tint)'), probe('var(--c-rose)')]; });
      if (tint[0] !== tint[1]) errors.push(`加速确认弹层不是玫红：${JSON.stringify(tint)}`);
    }
    await p.keyboard.press('Escape'); await sleep(400);
    await p.evaluate(() => document.getElementById('selPlay').click()); await sleep(3500); await p.keyboard.press('Escape'); await sleep(800); await crop('pause', '.pause-modal .modal-actions', 40, 30);
    const gb = await p.evaluate(() => { const r = document.querySelector('.pause-modal .modal-actions .btn').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await p.mouse.move(gb[0], gb[1]); await sleep(600); await crop('pause_hover_ghost', '.pause-modal .modal-actions', 40, 30);
    await p.keyboard.press('ArrowRight'); await sleep(400); await crop('pause_key', '.pause-modal .modal-actions', 40, 30);
  }
  if (want('pages')){
    await p.evaluate(() => { window.__dev.closeModal(); window.__dev.unlock(4); window.__dev.renderTitle(); }); await sleep(1200);   // 先关掉 btn 组留下的暂停弹层（预览直接跳回标题，不经过游戏里的流程）
    const menu = t => p.evaluate(t => [...document.querySelectorAll('#titleMenu button')].find(b => b.querySelector('b').textContent === t).click(), t);
    await menu('Settings'); await sleep(900); await shot('g1_settings');
    for (const t of ['sound', 'display']){ await p.evaluate(t => document.querySelector(`.set-tabs [data-tab="${t}"]`).click(), t); await sleep(500); await shot(`g1_settings_${t}`); }
    {   // PgDn / PgUp（手柄 LB / RB）在内容区里也能切换分类：焦点放到滑条上再按
      await p.evaluate(() => { document.querySelector('.set-tabs [data-tab="game"]').click(); document.querySelector('.set-panel.on input[type=range]')?.focus(); });
      await p.keyboard.press('PageDown'); await sleep(300); const a = await p.evaluate(() => document.querySelector('.set-tabs .on')?.dataset.tab);
      await p.keyboard.press('PageUp'); await sleep(300); const b = await p.evaluate(() => document.querySelector('.set-tabs .on')?.dataset.tab);
      if (a === 'game' || b !== 'game') errors.push(`设置页 PgDn / PgUp 没有切换分类：${a} ${b}`);
    }
    await p.evaluate(() => document.querySelector('.set-tabs [data-tab="game"]').click()); await p.keyboard.press('Escape'); await sleep(600);
    await menu('Chapter'); await sleep(900); await shot('g2_chapter'); await p.keyboard.press('Escape'); await sleep(600);
    await menu('Ranking'); await sleep(900); await shot('g4_ranking'); await p.keyboard.press('Escape'); await sleep(600);
    await menu('Archive'); await sleep(900); await shot('g5_archive');
    for (const t of ['cg', 'achv', 'music']){ await p.evaluate(t => document.querySelector(`.side-nav [data-arc="${t}"]`).click(), t); await sleep(500); await shot(`g5_archive_${t}`); }
    { await p.keyboard.press('PageDown'); await sleep(300); const a = await p.evaluate(() => document.querySelector('#archiveBody .side-nav .on')?.dataset.arc); if (a === 'music') errors.push('档案页 PgDn 没有切换分类'); await p.keyboard.press('PageUp'); await sleep(300); }
    await p.evaluate(() => document.querySelector('.side-nav [data-arc="cg"]').click()); await sleep(300);
    if (await p.evaluate(() => { const c = document.querySelector('[data-cg]'); if (c) c.click(); return !!c; })){ await sleep(700); await shot('g5b_cg_viewer'); await p.keyboard.press('Escape'); await sleep(400); }
    await p.evaluate(() => document.querySelector('.side-nav [data-arc="replay"]').click()); await p.keyboard.press('Escape'); await sleep(600);
    await p.evaluate(() => { const r = window.__dev.run; r.currentStage = 2; r.results = [0, 1].map(i => ({ stageIndex:i, mode:'FULL', score:900000, durationMs:60000 })); window.__dev.renderTitle(); }); await sleep(900);
    await menu('New Game'); await sleep(700); await shot('g6_modal_newrun'); await p.keyboard.press('Escape'); await sleep(600);
    await p.evaluate(() => { const r = window.__dev.run; r.completed = true; r.ending = 'HAPPY'; r.results = [0,1,2,3,4].map(i => ({ stageIndex:i, mode:'FULL', score:900000, durationMs:60000 })); window.__dev.showEnding(); }); await sleep(13000); await shot('g3_ending');
    await p.evaluate(() => window.__dev.popAchievements([{ id:'y', name:'春天仍会到来' }])); await sleep(1400); await shot('g3b_ending_achv');
  }
  if (want('card')){ for (let i = 0; i < 5; i++){ await p.evaluate(i => window.__dev.startStory(i), i); await sleep(1600); await shot(`s0_card${i}`); }
    await p.evaluate(() => { window.__dev.story.stop(); window.__dev.renderTitle(); }); await sleep(800); }   // 放在最后：章节卡会开始剧情，留下的状态会影响后面的画面组
  if (want('gif')){
    // 按钮交互动图的帧：结算画面的按钮组
    const fdir = `${OUT}/gif`; fs.mkdirSync(fdir, { recursive:true }); let fi = 0;
    await setResults(2);
    await p.evaluate(R0 => window.__dev.showResult({ stageIndex:1, entry:{ mode:'FULL', durationMs:131000, retryCount:1 }, result:R0, newBest:'new' }), R0); await sleep(3000);
    await p.mouse.move(900, 700); await p.evaluate(() => { document.activeElement.blur(); document.querySelectorAll('#resActions .btn').forEach(b => { b.onclick = null; }); }); await sleep(400);
    const box = await p.evaluate(() => { const r = document.getElementById('resActions').getBoundingClientRect(); return { x:Math.round(r.x - 50), y:Math.round(r.y - 45), width:520, height:Math.round(r.height + 90) }; });
    let mx = 900, my = 700, held = false;
    const mv = async (x, y, steps = 1) => { mx = x; my = y; await p.mouse.move(x, y, { steps }); };
    // 截图会让窗口丢掉悬停状态：每帧之后把鼠标轻轻挪 1px 恢复（按住时不挪）
    const grab = async (n = 1, gap = 0) => { for (let k = 0; k < n; k++){ await p.screenshot({ path:`${fdir}/f${String(fi++).padStart(3, '0')}.png`, clip:box }); if (!held) await p.mouse.move(mx + (fi % 2), my); if (gap) await sleep(gap); } };
    const c = sel => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel);
    const [tx, ty] = await c('#resActions .btn.is-secondary'), [px, py] = await c('#resActions .btn.is-primary');
    await grab(6, 60);
    await mv(tx, ty, 4); await grab(10, 30);
    await mv(px - 30, py + 4, 6); await grab(16, 20);
    held = true; await p.mouse.down(); await grab(2, 0); await p.mouse.up(); held = false; await grab(14, 10);
    await mv(900, 700, 3); await grab(6, 40);
    await p.keyboard.press('Tab'); await grab(6, 40); await p.keyboard.press('Shift+Tab'); await grab(8, 40);
    console.log('frames', fi);
  }
  if (want('audit')){
    const crop = async (n, sel, padX = 40, padY = 30) => { const b = await p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }, sel); await p.screenshot({ path:`${OUT}/a_${n}_${tag}.png`, clip:{ x:Math.max(0, b[0] - padX), y:Math.max(0, b[1] - padY), width:Math.min(W - Math.max(0, b[0] - padX), b[2] + padX * 2), height:Math.min(H - Math.max(0, b[1] - padY), b[3] + padY * 2) } }); for (const m of await p.evaluate(() => [...(window.ShioI18n.missing || [])])) miss.add(m); };
    // 结算：失败的原因与建议；进度节点中加速的一章是菱形
    await p.evaluate(() => { const r = window.__dev.run; r.results = [{ stageIndex:0, mode:'FULL', score:1, durationMs:1 }, { stageIndex:1, mode:'ACCELERATED', score:0, durationMs:1 }]; r.currentStage = 2; });
    await p.evaluate(R0 => window.__dev.showResult({ fail:true, stageIndex:2, result:{ ...R0, score:412000, accuracy:.413, fullCombo:false, clear:false, counts:{ pure:120, far:60, good:40, lost:213 }, maxCombo:58, timing:{ meanMs:42, early:20, late:160, clock:'audio' } } }), R0);
    await sleep(1250); await shot('a1_result_mid'); await sleep(2200); await shot('a2_result_fail_tip');
    // 选曲：锁住的「演奏」点了会摇头；切歌时信息滑入
    await p.evaluate(() => { window.__dev.unlock(2); window.__dev.openSelect('story', 2); }); await sleep(1500);
    await p.keyboard.press('ArrowRight'); await sleep(90); await shot('a3_select_swap_mid'); await sleep(600);
    await p.evaluate(() => document.getElementById('selPlay').click()); await sleep(110); await crop('a4_deny_mid', '.sel-actions'); await sleep(600);
    await p.keyboard.press('ArrowLeft'); await sleep(700);
    // 手柄模式：提示换成手柄按键
    await p.evaluate(() => window.ShioInput.onActivity()); await sleep(200); await crop('a5_pad_hints', '.sel-hints', 20, 16);
    // 演奏画面的手柄提示与暂停里的音量
    await p.evaluate(() => document.getElementById('selPlay').click()); await sleep(3500); await shot('a6_play_pad');
    await p.keyboard.press('Escape'); await sleep(700); await shot('a7_pause_volume');
    await p.evaluate(() => window.__dev.closeModal()); await sleep(70); await shot('a8_modal_closing'); await sleep(2600);
    // 剧情：文字大小 130%、选项选中
    await p.evaluate(() => { window.__dev.settings.textScale = 1.3; window.__dev.applySettings(); window.__dev.startStory(0); }); await sleep(3800);
    for (let i = 0; i < 3; i++){ await p.keyboard.press('Enter'); await sleep(450); } await sleep(1200); await shot('a9_story_text130');
    await p.evaluate(() => window.__dev.showChoices(['我会去听你的演出。', '先别想那么多，把今天过完。', '……'], () => {})); await sleep(800);
    await p.keyboard.press('2'); await sleep(140); await shot('a10_choice_picked');
  }
  if (want('sel')){
    await p.evaluate(() => { window.__dev.unlock(4); const r = window.__dev.run; r.results = [{ stageIndex:0, mode:'FULL', score:900000, durationMs:1 }, { stageIndex:1, mode:'FULL', score:900000, durationMs:1 }, { stageIndex:2, mode:'ACCELERATED', score:0, durationMs:1 }]; r.currentStage = 3; window.__dev.openSelect('story', 3); }); await sleep(1800); await shot('p1_select');
    await p.keyboard.press('ArrowLeft'); await sleep(1200); await shot('p1b_select_done');
    await p.keyboard.press('ArrowRight'); await sleep(800);
  }
  if (want('play')){
    await p.evaluate(() => window.__dev.openSelect('story', 3)); await sleep(900);   // 固定选中第三章（方向键动画中途按下时可能停在还没走到的终章）
    await p.evaluate(() => { document.getElementById('selPlay').click(); }); await sleep(9000); await shot('p2_play');
    await p.keyboard.press('Escape'); await sleep(600); await shot('p3_pause');
    // 暂停里的判定偏移：按两次「+」应变成 +10 ms，并且直接写进引擎设置
    for (let k = 0; k < 2; k++){ await p.evaluate(() => document.querySelectorAll('.pz-step')[1].click()); await sleep(150); }
    await shot('p3b_pause_offset');
    const off = await p.evaluate(() => [window.__shio.engine.settings.offsetMs, document.getElementById('pzOffset').textContent]);
    if (off[0] !== 10 || off[1] !== '+10 ms') errors.push(`暂停里的判定偏移没有生效：${JSON.stringify(off)}`);
    // 2026-12-11：失去焦点自动暂停——点「继续」后的 3 秒倒数里窗口失焦，要回到暂停菜单，引擎保持暂停
    await p.evaluate(() => document.querySelector('#modalActions .primary').click()); await sleep(700);
    await p.evaluate(() => window.dispatchEvent(new Event('blur'))); await sleep(400);
    const ap = await p.evaluate(() => [!document.getElementById('modalLayer').hidden, !!window.__shio.engine.pauseSince, document.getElementById('phCount').textContent]);
    if (!ap[0] || !ap[1] || ap[2]) errors.push(`倒数中失焦没有回到暂停菜单：${JSON.stringify(ap)}`);
    await shot('p3c_blur_pause');
  }
  const missing = [...miss];
  console.log(JSON.stringify({ tag, lang:await p.evaluate(() => window.ShioI18n.lang), errors, missing }, null, 1));
  await app.close();
})().catch(e => { console.error(e); process.exit(1); });
