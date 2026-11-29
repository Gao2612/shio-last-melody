// V0.5 StoryEngine：选项、标签跳转、条件、剧情变量、语音、回放；剧情变量不进入周目与结局。
const assert = require('node:assert/strict');
const test = require('node:test');
global.window = globalThis;
require('../src/story.js');
const R = require('../src/rules.js');

function harness(story, { flags = {}, picks = [], read = new Set() } = {}){
  const cls = () => { const s = new Set(); return { add:(...a) => a.forEach(x => s.add(x)), remove:(...a) => a.forEach(x => s.delete(x)), toggle:(x, on) => { (on ?? !s.has(x)) ? s.add(x) : s.delete(x); }, contains:x => s.has(x) }; };
  const el = () => ({ textContent:'', classList:cls() });
  const out = { lines:[], wasRead:[], toasts:[], voices:[], played:null, replayEnd:false, choices:[], saved:0 };
  const fx = new Proxy({ voice:(id) => out.voices.push(id) }, { get:(t, k) => t[k] || (() => {}) });
  const eng = new globalThis.StoryEngine({
    els:{ root:el(), dialog:el(), name:el(), text:el(), card:el(), btnAuto:el(), btnSkip:el() },
    fx, settings:() => ({ textSpeed:0, autoDelay:1, reduceEffects:true }), playerName:() => '我', read, saveRead:() => {}, toast:(m) => out.toasts.push(m),
    onPlay:(i) => { out.played = i; }, onReplayEnd:() => { out.replayEnd = true; },
    flags:() => flags, saveFlags:() => { out.saved++; },
    choice:(opts, done) => { out.choices.push(opts); done(picks.shift() ?? 0); }
  });
  const stage = { id:'t', story };
  return { eng, out, flags, read, run(opts){ eng.start(stage, 0, opts); clearTimeout(eng.timers.card); eng.o.els.card.classList.remove('show'); if (opts && opts.skip) eng.setSkip(true); eng.step(); let guard = 0; while (eng.active && eng.line){ if (++guard > 100) throw new Error('loop'); out.lines.push(eng.line.ev.text); out.wasRead.push(eng.line.wasRead); eng.advance(); } clearTimeout(eng.timers.auto); return out; } };
}
const say = (text, extra) => ({ t:'say', who:'汐', text, ...extra });

test('选项：选择决定分支，set 累加剧情变量，并写入文本记录', () => {
  const h = harness([
    say('今天的云有点像棉花糖。'),
    { t:'choice', options:[{ text:'嗯，真的很像。', set:{ affection:2 }, goto:'yes' }, { text:'你说了三遍了。', set:{ affection:-1 }, goto:'no' }] },
    { t:'label', id:'yes' }, say('对吧！'), { t:'jump', to:'end' },
    { t:'label', id:'no' }, say('那你要陪我再看一遍。'),
    { t:'label', id:'end' }, { t:'play' }
  ], { picks:[1] });
  const out = h.run();
  assert.deepEqual(out.lines, ['今天的云有点像棉花糖。', '那你要陪我再看一遍。']);
  assert.deepEqual(out.choices, [['嗯，真的很像。', '你说了三遍了。']]);
  assert.equal(h.flags.affection, -1); assert.ok(out.saved > 0);
  assert.equal(out.played, 0);
  assert.ok(h.eng.log.some(l => l.choice && l.text === '▸ 你说了三遍了。'));
});

test('条件跳转与带条件的选项', () => {
  const story = [
    { t:'if', flag:'affection', value:3, goto:'close' }, say('（普通的对白）'), { t:'jump', to:'q' },
    { t:'label', id:'close' }, say('（好感度高时的对白）'),
    { t:'label', id:'q' }, { t:'choice', options:[{ text:'A' }, { text:'只在好感度 ≥ 3 时出现', if:{ flag:'affection', value:3 } }] }, { t:'play' }
  ];
  const lo = harness(story, { flags:{ affection:1 } }).run(), hi = harness(story, { flags:{ affection:3 } }).run();
  assert.deepEqual(lo.lines, ['（普通的对白）']); assert.deepEqual(lo.choices[0], ['A']);
  assert.deepEqual(hi.lines, ['（好感度高时的对白）']); assert.equal(hi.choices[0].length, 2);
});

test('语音：每句台词播放自己的 voice，没有的句子停止上一句；演奏前停止', () => {
  const out = harness([say('一', { voice:'p01_001' }), say('二'), { t:'play' }]).run();
  assert.deepEqual(out.voices, ['p01_001', null, null]);
});

test('回放模式：不写已读、不改剧情变量，结束时回到档案而不是开始演奏', () => {
  const h = harness([say('台词'), { t:'set', flag:'affection', add:5 }, { t:'play' }], { flags:{ affection:1 } });
  const out = h.run({ replay:true });
  assert.equal(out.replayEnd, true); assert.equal(out.played, null);
  assert.equal(h.flags.affection, 1); assert.equal(h.read.size, 0); assert.equal(out.saved, 0);
});

test('跳转到不存在的标签会明确报错（脚本错误不会静默）', () => {
  assert.throws(() => harness([{ t:'jump', to:'nowhere' }, { t:'play' }]).run(), /nowhere/);
});

test('剧情变量与结局无关：任何好感度下，结局只由加速记录决定', () => {
  for (const fast of [false, true]){
    const run = R.createRun();
    for (let i = 0; i < R.REQUIRED_CHAPTERS; i++){
      if (fast && i === 1) R.confirmAcceleration(run, i);
      const fin = i === R.FINALE_INDEX, acc = fast && i === 1;
      R.completeStage(run, i, { clear:true, mode:acc ? 'ACCELERATED' : 'NORMAL', accelerated:acc, durationMs:1000, score:900000,
        ...(fin ? { finalePerformed:true, performance:{ totalNotes:10, judgedNotes:10, songMs:1000, playedMs:1000 } } : {}) });
    }
    assert.equal(run.ending, fast ? 'BAD' : 'HAPPY');
    assert.equal('affection' in run || 'flags' in run || 'storyFlags' in run, false, 'RunState 中没有剧情变量');
  }
});

// ---------- V0.8.4 正式剧本的事件 ----------
function harness2(story, flags = {}){
  const calls = [], h = harness(story, { flags });
  h.eng.o.fx = new Proxy({ voice:() => {} }, { get:(t, k) => t[k] || ((...a) => calls.push([k, ...a])) });
  return { ...h, calls };
}
test('路线：只显示当前路线的内容（m = 恋人线，f = 闺蜜线），共用内容两条线都有', () => {
  const story = [say('共用'), say('只在恋人线', { route:'m' }), say('只在闺蜜线', { route:'f' }), { t:'play' }];
  assert.deepEqual(harness(story, { flags:{ route:'m' } }).run().lines, ['共用', '只在恋人线']);
  assert.deepEqual(harness(story, { flags:{ route:'f' } }).run().lines, ['共用', '只在闺蜜线']);
});
test('插曲：暂停剧情交给游戏演奏，结束后恢复画面并接着读；回放时跳过演奏', () => {
  let resume = null;
  const story = [{ t:'bg', id:'street-day' }, { t:'char', outfit:'casual', pose:'stand', expr:'smile' }, { t:'npc', id:'chen', on:true }, { t:'interlude', id:'I-1' }, say('弹完了。'), { t:'play' }];
  const h = harness2(story, { route:'m' });
  h.eng.o.onInterlude = (id, done) => { resume = { id, done }; };
  h.eng.start({ id:'t', story }, 0); clearTimeout(h.eng.timers.card); h.eng.step();
  assert.equal(resume.id, 'I-1'); assert.equal(h.eng.active, false, '演奏期间剧情停住');
  h.calls.length = 0; resume.done();
  assert.ok(h.calls.some(c => c[0] === 'scene' && c[1] === 'street-day'), '恢复背景');
  assert.ok(h.calls.some(c => c[0] === 'sprite' && c[1] && c[1].expr === 'smile'), '恢复立绘');
  assert.ok(h.calls.some(c => c[0] === 'npc' && c[1] === 'chen' && c[2] === true), '恢复人影');
  assert.equal(h.eng.line.ev.text, '弹完了。');
  const r = harness(story, { flags:{ route:'m' } }); r.eng.o.onInterlude = () => { throw new Error('回放不应演奏插曲'); };
  assert.deepEqual(r.run({ replay:true }).lines, ['弹完了。']);
});
test('录音段落：其间不显示立绘，结束后恢复；结局剧情以 end 结束', () => {
  let ended = null;
  const story = [{ t:'char', outfit:'casual', pose:'stand', expr:'neutral' }, { t:'rec', on:true }, { t:'char', expr:'smile' }, say('喂，听得到吗？', { rec:true }), { t:'rec', on:false }, say('……'), { t:'end' }];
  const h = harness2(story); h.eng.o.onEnd = (st) => { ended = st; };
  const out = h.run();
  assert.deepEqual(out.lines, ['喂，听得到吗？', '……']);
  const recOn = h.calls.findIndex(c => c[0] === 'rec' && c[1] === true), recOff = h.calls.findIndex(c => c[0] === 'rec' && c[1] === false);
  assert.ok(!h.calls.slice(recOn, recOff).some(c => c[0] === 'sprite' && c[1]), '录音中不画立绘');
  assert.ok(h.calls.slice(recOff).some(c => c[0] === 'sprite' && c[1] && c[1].expr === 'smile'), '录音结束后恢复（带录音中最后的表情）');
  assert.ok(ended && ended.id === 't');
});

test('换日字幕：界面要求停留时剧情等一会儿再继续；已读快进时不停', () => {
  const story = [{ t:'day', n:9, place:'商店街' }, say('到了。'), { t:'play' }];
  const days = [], h = harness(story);
  h.eng.o.onDay = (n, place, fast) => { days.push([n, place, fast]); return fast ? 0 : 1900; };
  h.eng.start({ id:'t', story }, 0); clearTimeout(h.eng.timers.card); h.eng.step();
  assert.deepEqual(days, [[9, '商店街', false]]);
  assert.equal(h.eng.line, null, '字幕停留期间还没有显示下一句');
  assert.ok(h.eng.timers.wait, '停留用计时器'); clearTimeout(h.eng.timers.wait); h.eng.step();
  assert.equal(h.eng.line.ev.text, '到了。');
  const fast = harness(story); const seen = [];
  fast.eng.o.onDay = (n, place, f) => { seen.push(f); return f ? 0 : 1900; };
  assert.deepEqual(fast.run({ skip:true }).lines, ['到了。'], '快进时直接往下读');
  assert.deepEqual(seen, [true]);
});

test('手机消息：〔消息〕台词不标出说话人、不改立绘；对白框标为 msg', () => {
  const story = [{ t:'char', outfit:'casual', pose:'stand', expr:'neutral' }, say('想。但今天可能只能聊一会儿。', { msg:true }), say('到了。'), { t:'play' }];
  const h = harness2(story); const out = h.run();
  assert.deepEqual(out.lines, ['想。但今天可能只能聊一会儿。', '到了。']);
  const msgAt = h.calls.findIndex(c => c[0] === 'speaker');
  assert.equal(h.calls.filter(c => c[0] === 'speaker').length, 1, '只有当面说的那句标出说话人');
  assert.ok(msgAt >= 0);
});

test('配角立绘：第一次出场带上服装 / 表情，之后只换表情（npcLook）', () => {
  const story = [{ t:'npc', id:'xu', on:true, outfit:'home', pose:'hold' }, say('她提前留的。', { who:'许静禾', npc:'xu' }), { t:'npc', id:'xu', on:true, outfit:'home', pose:'hold', expr:'teary' }, say('说想交给你。', { who:'许静禾', npc:'xu' }), { t:'npc', id:'xu', on:true }, say('嗯。', { who:'许静禾', npc:'xu' }), { t:'play' }];
  const h = harness2(story); h.run();
  const npc = h.calls.filter(c => c[0] === 'npc' || c[0] === 'npcLook');
  assert.deepEqual(npc[0], ['npc', 'xu', true, { outfit:'home', pose:'hold', expr:undefined }]);
  assert.deepEqual(npc[1], ['npcLook', 'xu', { outfit:'home', pose:'hold', expr:'teary' }]);
  assert.equal(npc.length, 2, '没写服装和表情的出场不再调用');
});

test('配角立绘的退路：缺的组合换成同一个人最接近的一张；一张都没有时用人影', () => {
  const ctx = { window:{}, document:undefined }; ctx.window = ctx;
  const vm = require('vm'), fs = require('fs'), path = require('path');
  const files = ['assets/characters/xu/xu_casual_stand_neutral.png', 'assets/characters/xu/xu_casual_stand_sad.png', 'assets/characters/xu/xu_home_hold_sad.png'];
  vm.createContext(ctx); vm.runInContext(`window.SHIO_ASSET_MANIFEST = ${JSON.stringify(files)};`, ctx);
  for (const f of ['src/character.js', 'src/assets.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ctx);
  const A = ctx.ShioAssets;
  assert.equal(A.npcImage('xu', { outfit:'home', pose:'hold', expr:'sad' }), files[2]);
  assert.equal(A.npcImage('xu', { outfit:'home', pose:'hold', expr:'teary' }), files[2], '没有这个表情时留在同一套衣服、同一个姿势，不换回别的衣服');
  assert.equal(A.npcImage('xu', { expr:'sad' }), files[1], '默认服装 casual');
  assert.equal(A.npcImage('xu', { expr:'gentle' }), files[0]);
  assert.equal(A.npcImage('chen', { expr:'smile' }), null);
  assert.match(A.npcMarkup('chen'), /<svg/);
});

test('立绘显示同名 WebP（发行包不带角色 PNG）；没有 WebP 时用 PNG', () => {
  const ctx = { window:{}, document:undefined }; ctx.window = ctx;
  const vm = require('vm'), fs = require('fs'), path = require('path');
  const files = ['assets/characters/xu/xu_casual_stand_neutral.png', 'assets/characters/xu/xu_casual_stand_neutral.webp', 'assets/characters/chen/chen_shop_stand_neutral.png',
    'assets/characters/shio/shio_casual_stand_neutral.png', 'assets/characters/shio/shio_casual_stand_neutral.webp'];
  vm.createContext(ctx); vm.runInContext(`window.SHIO_ASSET_MANIFEST = ${JSON.stringify(files)};`, ctx);
  for (const f of ['src/character.js', 'src/assets.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ctx);
  const A = ctx.ShioAssets;
  assert.equal(A.npcImage('xu'), files[0], '查找仍按 PNG 名字');
  assert.match(A.npcMarkup('xu'), /xu_casual_stand_neutral\.webp"/);
  assert.match(A.npcMarkup('chen'), /chen_shop_stand_neutral\.png"/);
  assert.equal(A.imgSrc(A.resolveSprite('casual', 'stand', 'neutral')), files[4]);
});

test('每张立绘 PNG 都有最新的 WebP（python3 tools/sprites/to_webp.py），发行包不带角色 PNG', () => {
  const { execFileSync } = require('child_process'), path = require('path');
  execFileSync('python3', [path.join(__dirname, '..', 'tools/sprites/to_webp.py'), '--check'], { stdio:'pipe' });
  const files = require('../package.json').build.files;
  assert.ok(files.includes('!assets/characters/**/*.png'), 'package.json build.files 要排除角色 PNG');
  const prep = require('fs').readFileSync(path.join(__dirname, '..', 'mobile/prepare-www.cjs'), 'utf8');
  assert.match(prep, /characters[\s\S]*\.png/, '安卓包也不复制角色 PNG');
});

test('语音文件按台词编号自动对应：汐的台词与录音里的环境声有，手机消息、旁白、配角没有', () => {
  const v = require('../src/story.js') && globalThis.StoryEngine.voiceId;
  assert.equal(v({ t:'say', who:'汐', id:'1-4#3fa2c1d0', text:'嗯。' }), '1-4_3fa2c1d0');
  assert.equal(v({ t:'say', who:'汐', id:'2-1#aaaaaaaa', text:'到了。', msg:true }), null);
  assert.equal(v({ t:'narr', id:'ending-bad#bbbbbbbb', text:'（站台海浪）', rec:true }), 'ending-bad_bbbbbbbb');
  assert.equal(v({ t:'narr', id:'ending-bad#cccccccc', text:'你按下按钮。', rec:true }), null);
  assert.equal(v({ t:'say', who:'陈砚舟', id:'1-1#dddddddd', text:'嗯。' }), null);
  assert.equal(v({ t:'say', who:'汐', id:'1-1#eeeeeeee', text:'嗯。', voice:'custom' }), 'custom');
});

// ---------- 已读记录：稳定编号（tools/story/ids.cjs → src/script.js 的 id） ----------
const { assignIds, ID_RE } = require('../tools/story/ids.cjs');

test('已读按稳定编号记录：前面插入台词后，读过的句子仍是已读，已读快进只停在新插入的那句', () => {
  const read = new Set(), A = say('一', { id:'1-1#aaaaaaaa' }), B = say('二', { id:'1-1#bbbbbbbb' }), C = say('三', { id:'1-1#cccccccc' });
  harness([A, B, C, { t:'play' }], { read }).run();
  assert.deepEqual([...read], ['1-1#aaaaaaaa', '1-1#bbbbbbbb', '1-1#cccccccc']);
  const out = harness([A, say('新插入的一句', { id:'1-1#dddddddd' }), { t:'char', expr:'smile' }, B, C, { t:'play' }], { read }).run({ skip:true });
  assert.deepEqual(out.lines, ['一', '新插入的一句', '二', '三']);
  assert.deepEqual(out.wasRead, [true, false, true, true]);
  assert.deepEqual(out.toasts, ['遇到未读文本，已停止快进']);
});

test('已读记录的键：选项是「编号:第几项」；没有编号的脚本退回「曲目 id:事件序号」', () => {
  const withIds = harness([say('一', { id:'1-2#11111111' }), { t:'choice', id:'1-2#22222222', options:[{ text:'A' }, { text:'B' }] }, { t:'play' }], { picks:[1] });
  withIds.run();
  assert.deepEqual([...withIds.read], ['1-2#11111111', '1-2#22222222:1']);
  const old = harness([{ t:'bg', id:'street-day' }, say('一'), { t:'choice', options:[{ text:'A' }] }, { t:'play' }]);
  old.run();
  assert.deepEqual([...old.read], ['t:1', 't:2:0']);
});

test('稳定编号：只取决于这一句和所在场景；别处插入 / 删除 / 调换不影响，改字才变', () => {
  const ev = () => [
    { t:'narr', text:'海风。' }, say('你也听到了吗？'), { t:'char', expr:'smile' }, { t:'say', who:'@player', text:'听到了。' },
    { t:'choice', options:[{ text:'嗯。', goto:'x' }, { text:'没有。', goto:'y' }] }, say('后面呢？', { route:'m' })
  ];
  const base = assignIds('0-1', ev()), id = (list, text) => list.find(e => e.text === text || (e.options && e.options[0].text === text)).id;
  for (const e of base) if (e.t !== 'char') assert.match(e.id, ID_RE);
  assert.equal(base.find(e => e.t === 'char').id, undefined, '只有台词 / 旁白 / 选项有编号');
  assert.equal(new Set(base.map(e => e.id)).size, base.length);
  // 前面插入、删除、调换顺序
  const inserted = ev(); inserted.splice(1, 0, say('新的一句。'), { t:'narr', text:'又一句旁白。' });
  const removed = ev(); removed.splice(0, 2);
  const swapped = ev(); [swapped[3], swapped[4]] = [swapped[4], swapped[3]];
  for (const list of [assignIds('0-1', inserted), assignIds('0-1', removed), assignIds('0-1', swapped)])
    for (const text of ['听到了。', '嗯。', '后面呢？']) assert.equal(id(list, text), id(base, text), text);
  // 路线、表情不参与；改字、换说话人、换场景就是新的一句
  const edited = ev(); edited[1].text = '你也听见了吗？'; edited[3].who = '汐'; edited[5].route = 'f';
  const e2 = assignIds('0-1', edited);
  assert.notEqual(id(e2, '你也听见了吗？'), id(base, '你也听到了吗？'));
  assert.notEqual(id(e2, '听到了。'), id(base, '听到了。'));
  assert.equal(id(e2, '后面呢？'), id(base, '后面呢？'));
  assert.equal(id(e2, '海风。'), id(base, '海风。'));
  assert.notEqual(id(assignIds('0-2', ev()), '海风。'), id(base, '海风。'));
});

test('稳定编号：同一场景里完全相同的句子按出现顺序加 .2 .3，第一句不带序号', () => {
  const list = assignIds('2-3', [say('……'), { t:'say', who:'@player', text:'……' }, say('……'), { t:'narr', text:'……' }, say('……')]);
  const h = list[0].id;
  assert.deepEqual(list.filter(e => e.who === '汐').map(e => e.id), [h, `${h}.2`, `${h}.3`]);
  assert.notEqual(list[1].id.split('.')[0], h, '说话人不同就不是同一句');
  assert.notEqual(list[3].id.split('.')[0], h, '旁白和台词不是同一句');
  // 在它们前面插入一句不同的台词，不影响这些编号
  assert.deepEqual(assignIds('2-3', [say('嗯。'), say('……'), say('……')]).slice(1).map(e => e.id), [h, `${h}.2`]);
});
