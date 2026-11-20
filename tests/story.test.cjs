// V0.5 StoryEngine：选项、标签跳转、条件、剧情变量、语音、回放；剧情变量不进入周目与结局。
const assert = require('node:assert/strict');
const test = require('node:test');
global.window = globalThis;
require('../src/story.js');
const R = require('../src/rules.js');

function harness(story, { flags = {}, picks = [] } = {}){
  const cls = () => { const s = new Set(); return { add:(...a) => a.forEach(x => s.add(x)), remove:(...a) => a.forEach(x => s.delete(x)), toggle:(x, on) => { (on ?? !s.has(x)) ? s.add(x) : s.delete(x); }, contains:x => s.has(x) }; };
  const el = () => ({ textContent:'', classList:cls() });
  const out = { lines:[], voices:[], played:null, replayEnd:false, choices:[], saved:0 };
  const fx = new Proxy({ voice:(id) => out.voices.push(id) }, { get:(t, k) => t[k] || (() => {}) });
  const read = new Set();
  const eng = new globalThis.StoryEngine({
    els:{ root:el(), dialog:el(), name:el(), text:el(), card:el(), btnAuto:el(), btnSkip:el() },
    fx, settings:() => ({ textSpeed:0, autoDelay:1, reduceEffects:true }), playerName:() => '我', read, saveRead:() => {}, toast:() => {},
    onPlay:(i) => { out.played = i; }, onReplayEnd:() => { out.replayEnd = true; },
    flags:() => flags, saveFlags:() => { out.saved++; },
    choice:(opts, done) => { out.choices.push(opts); done(picks.shift() ?? 0); }
  });
  const stage = { id:'t', story };
  return { eng, out, flags, read, run(opts){ eng.start(stage, 0, opts); clearTimeout(eng.timers.card); eng.o.els.card.classList.remove('show'); eng.step(); let guard = 0; while (eng.active && eng.line){ if (++guard > 100) throw new Error('loop'); out.lines.push(eng.line.ev.text); eng.advance(); } return out; } };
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
