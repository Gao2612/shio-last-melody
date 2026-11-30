/*
 * 《汐声》内容数据 · V0.2：曲目 / 章节元数据、剧情事件脚本、结局文本、谱面生成。
 * 对白原文来自 V0.1 原作者；V0.2 只新增了演出指示（镜头、表情、环境音），没有改动台词与主线设定。
 *
 * 剧情事件按「通道」分类，文本 / 演技 / 镜头 / 音响彼此独立：
 *   文本  {t:'say', who, text} · {t:'narr', text}
 *   演技  {t:'char', expr, pose?, outfit?, at?:'center'|'near'} · {t:'hide'}
 *   镜头  {t:'bg', id} · {t:'cam', zoom?, x?, y?, ms?} · {t:'fade', to:'black'|'clear', ms?} · {t:'shake'} · {t:'cg', id} · {t:'cgoff'}
 *   音响  {t:'amb', id:'sea'|'rain'|null} · {t:'bgm', id:<ShioAudio.BGM_IDS>|null}
 *
 * 曲目时间（V0.3）：tempo（BPM 变化）、offsetMs（谱面偏移）见 src/timing.js；
 * sections 是乐段的「演出强度」0..1，只改变演奏画面的光效，不影响判定与成绩。
 *   流程  {t:'wait', ms} · {t:'play'}
 */
(function(root){
  'use strict';
  const stages = [
    { id:'prologue', chapter:'序章', chapterEn:'Prologue', title:'你听见了我的歌', artist:'汐', day:1, bpm:112, beats:28, difficulty:1, key:0, color:'#ef9f8d', scene:'station-dusk',
      theme:['#101a3d', '#6a4a8c', '#ff9a7a', '#7fe3ff'],
      sections:[{ beat:0, energy:.2 }, { beat:8, energy:.4 }, { beat:16, energy:.65 }, { beat:24, energy:.3 }],
      blurb:'一段不知名的旋律，让两个人在海边车站相遇。', place:'海滨车站 · 傍晚 17:42', melody:[0,2,4,7,4,2,0,-3],
      story:[
        {t:'amb', id:'sea'}, {t:'bgm', id:'dusk'}, {t:'bg', id:'station-dusk'}, {t:'cam', zoom:1.14, y:5, ms:0}, {t:'cam', zoom:1, y:0, ms:7000},
        {t:'narr', text:'海滨车站，傍晚五点四十二分。下一班电车还没有来。'},
        {t:'narr', text:'海风里，夹着一段很轻、很轻的旋律。'},
        {t:'char', expr:'listening', pose:'headphones', outfit:'casual'}, {t:'cg', id:'prologue_meet'},
        {t:'say', who:'汐', text:'你也听到了吗？'}, {t:'cgoff'},
        {t:'char', expr:'smile', pose:'stand'},
        {t:'say', who:'@player', text:'是你在哼的歌？很好听。'},
        {t:'char', expr:'shy', pose:'stand', at:'near'}, {t:'cam', zoom:1.06, ms:1600},
        {t:'say', who:'汐', text:'……那，要不要把它听到最后？'},
        {t:'play'}
      ]},
    { id:'daily', chapter:'第一章', chapterEn:'Chapter 1', title:'平凡的每一天', artist:'汐', day:29, bpm:118, beats:32, difficulty:2, key:2, color:'#e7b48f', scene:'record-shop',
      theme:['#0d2244', '#2f6aa0', '#7ab8ff', '#fff0b8'],
      sections:[{ beat:0, energy:.3 }, { beat:8, energy:.5 }, { beat:20, energy:.75 }, { beat:28, energy:.4 }],
      blurb:'唱片店、便利店，以及比想象中更长的散步。', place:'唱片店「潮间带」· 午后', melody:[0,4,7,9,7,4,2,0],
      story:[
        {t:'amb', id:null}, {t:'bgm', id:'daily'}, {t:'bg', id:'record-shop'}, {t:'cam', zoom:1.08, x:-3, ms:0}, {t:'cam', zoom:1, x:0, ms:6000},
        {t:'narr', text:'唱片店、便利店，以及比想象中更长的散步。'},
        {t:'char', expr:'smile', pose:'hold', outfit:'casual'},
        {t:'say', who:'汐', text:'今天的云有点像棉花糖。'},
        {t:'say', who:'@player', text:'你今天已经说了三遍了。'},
        {t:'char', expr:'pout', pose:'lean', at:'near'}, {t:'shake'},
        {t:'say', who:'汐', text:'那你要陪我再看一遍。'},
        {t:'play'}
      ]},
    { id:'rain', chapter:'第二章', chapterEn:'Chapter 2', title:'耳机里的雨声', artist:'汐', day:61, bpm:126, beats:36, difficulty:3, key:-2, color:'#8493a8', scene:'hospital-rain',
      theme:['#0c1226', '#33406b', '#8a7dff', '#8fd6ff'],
      sections:[{ beat:0, energy:.15 }, { beat:12, energy:.35 }, { beat:24, energy:.6 }, { beat:32, energy:.25 }],
      blurb:'医院走廊里的雨声，掩盖了一段没能说出口的话。', place:'汐川市立医院 · 雨', melody:[0,2,3,7,5,3,2,-2],
      story:[
        {t:'amb', id:'rain'}, {t:'bgm', id:'rain'}, {t:'bg', id:'hospital-rain'}, {t:'cam', zoom:1.1, x:4, ms:0}, {t:'cam', zoom:1, x:0, ms:8000},
        {t:'cg', id:'rain_corridor'},
        {t:'narr', text:'医院走廊很安静。只有窗外的雨，一直没有停。'}, {t:'cgoff'},
        {t:'char', expr:'tired', pose:'stand', outfit:'casual'},
        {t:'say', who:'@player', text:'你为什么总说自己只是累了？'},
        {t:'char', expr:'sadsmile', pose:'headphones'},
        {t:'say', who:'汐', text:'……因为我想把今天，过得像普通的一天。'},
        {t:'char', expr:'sad', pose:'stand', at:'near'}, {t:'cam', zoom:1.05, ms:2000},
        {t:'say', who:'汐', text:'不要现在就用告别的眼神看我，好吗？'},
        {t:'play'}
      ]},
    { id:'summer', chapter:'第三章', chapterEn:'Chapter 3', title:'不该结束的夏天', artist:'汐', day:95, bpm:134, beats:40, difficulty:4, key:5, color:'#a97ad6', scene:'summer-night',
      theme:['#0a0d2a', '#3a1d6e', '#a04dff', '#35e0ff'],
      sections:[{ beat:0, energy:.4 }, { beat:8, energy:.6 }, { beat:24, energy:.95 }, { beat:36, energy:.5 }],
      blurb:'海风掠过夏天的最后一晚。烟花留下短暂的余光。', place:'海边步道 · 夏夜', melody:[0,5,7,12,10,7,5,2],
      story:[
        {t:'amb', id:'sea'}, {t:'bgm', id:'night'}, {t:'bg', id:'summer-night'}, {t:'cam', zoom:1.12, y:6, ms:0}, {t:'cam', zoom:1, y:0, ms:7000},
        {t:'narr', text:'夏天的最后一晚。海面上，烟花一朵接一朵地亮起来。'},
        {t:'char', expr:'laugh', pose:'lean', outfit:'summer'}, {t:'cg', id:'summer_fireworks'},
        {t:'say', who:'汐', text:'烟花是不是很狡猾？'},
        {t:'say', who:'@player', text:'怎么说？'}, {t:'cgoff'},
        {t:'char', expr:'sadsmile', pose:'stand', at:'near'},
        {t:'say', who:'汐', text:'明明只亮一瞬间，却让人记那么久。'},
        {t:'play'}
      ]},
    { id:'finale', chapter:'终章', chapterEn:'Finale', title:'请听完最后一首歌', artist:'汐', day:120, bpm:142, beats:44, difficulty:4, key:3, color:'#eedfcb', scene:'stage-finale',
      theme:['#070812', '#2a1c4a', '#ff8fc8', '#bfeaff'],
      // 最后一个乐句放慢（142 → 118）：BPM 变化的第一个实际用例，也是终曲「请听完」的演出
      tempo:[{ beat:0, bpm:142 }, { beat:36, bpm:118 }], offsetMs:0,
      sections:[{ beat:0, energy:.25 }, { beat:12, energy:.55 }, { beat:24, energy:1 }, { beat:36, energy:.4 }],
      blurb:'无论曾走得多快，最后一首歌都需要你亲自演奏。', place:'Live House「余响」· 终演', melody:[0,2,5,9,7,5,4,0],
      story:[
        {t:'amb', id:null}, {t:'bgm', id:null}, {t:'fade', to:'black', ms:0}, {t:'bg', id:'stage-finale'}, {t:'fade', to:'clear', ms:1800},
        {t:'narr', text:'第一百二十天。灯光暗下来，台下很安静。'},
        {t:'char', expr:'smile', pose:'stand', outfit:'stage'},
        {t:'say', who:'汐', text:'这是我们最后一首歌。'},
        {t:'char', expr:'determined', pose:'stand'},
        {t:'say', who:'汐', text:'可以答应我一件事吗？'},
        {t:'char', expr:'teary', pose:'stand', at:'near'}, {t:'cam', zoom:1.08, ms:2400}, {t:'cg', id:'finale_stage'},
        {t:'say', who:'汐', text:'这次……不要松开我的手。'},
        {t:'play'}
      ]}
  ];

  // 正式剧本（V0.8.4）：src/script.js 由 tools/story/convert.cjs 从 story-drafts/ 生成。
  // 没有加载这个文件时（谱面编辑器、排行榜服务端）沿用上面的试玩剧本。
  const SCRIPT = root.ShioScript && root.ShioScript.stages ? root.ShioScript : null;
  if (SCRIPT) for (const s of stages){
    if (SCRIPT.stages[s.id]) s.story = SCRIPT.stages[s.id];
    if (SCRIPT.blurbs && SCRIPT.blurbs[s.id]) s.blurb = SCRIPT.blurbs[s.id];
  }

  // 插曲（V0.8.4）：剧情中可以选择「一起弹」的小曲。不是关卡、不能加速、不影响结局与周目。
  // 正式乐曲（assets/music/{id}.ogg）与谱面到位前，用合成音与生成谱面占位（占位比正式版短）。
  const interludes = {
    'I-1':{ id:'interlude-1', title:'便利店的门铃', stage:'daily', bpm:128, beats:40, bars:[1, 3, 21, 39], key:4, tier:1, melody:[0,4,7,12,7,4,9,7], scene:'street-day' },
    'I-2':{ id:'interlude-2', title:'潮间带的老唱片', stage:'daily', bpm:96, beats:36, bars:[1, 3, 17, 31], key:-3, tier:1, melody:[0,3,7,10,7,5,3,0], scene:'shio-room' },
    'I-3':{ id:'interlude-3', title:'一个人的半首歌', stage:'rain', bpm:84, beats:32, bars:[1, 3, 13, 23], key:0, tier:0, melody:[0,2,4,7,4,2,0,-3], scene:'station-piano' },
    'I-4':{ id:'interlude-4', title:'蝉与冰棍', stage:'summer', bpm:140, beats:44, bars:[1, 3, 21, 39], key:7, tier:2, melody:[0,7,9,12,9,7,4,2], scene:'train-dusk' },
    'I-5':{ id:'interlude-5', title:'夜海', stage:'summer', bpm:88, beats:36, bars:[1, 3, 15, 27], key:-5, tier:1, melody:[0,5,7,10,7,5,3,-2], scene:'summer-night' },
    'I-6':{ id:'interlude-6', title:'后台的练习', stage:'finale', bpm:112, beats:28, bars:[1, 3, 17, 31], key:0, tier:1, melody:[0,2,4,7,4,2,0,-3], scene:'backstage' }
  };
  for (const [no, d] of Object.entries(interludes)){
    const st = stages.find(x => x.id === d.stage);
    Object.assign(d, { no, interlude:true, chapter:st.chapter, chapterEn:st.chapterEn, color:st.color, theme:st.theme, artist:'汐', difficulty:Math.max(1, d.tier), day:st.day, place:st.place,
      sections:[{ beat:0, energy:.25 }, { beat:Math.floor(d.beats / 2), energy:.45 }, { beat:d.beats - 6, energy:.3 }] });
  }

  // 结局文本：来自开发说明书 3.4 节与 V0.1 原文
  const endings = {
    HAPPY: { title:'春天仍会到来', en:'The Last Melody', scene:'seaside-spring',
      lines:['最后一首歌结束后，汐被送往医院。', '此前完整的音乐干预，与一直没有中断的治疗，终于让她的病情迎来了转机。', '漫长的康复之后——数月后，你们再一次来到海边。',
        {who:'汐', text:'这次不用数还剩多少天了。'}, {who:'汐', text:'我们还有很多很多首歌，可以一起听。'}],
      tagline:'距离下一次相遇：明天' },
    BAD: { title:'无声的汐', en:'The Final Silence', scene:'empty-room',
      lines:['最后的灯光渐渐熄灭。', '汐的病情没有得到逆转。她在医院，走完了生命最后的旅程。', '几天后，你收到一段她留下的录音。',
        {who:'汐', text:'谢谢你陪我走到最后。'}, {who:'汐', text:'只是……真希望我们能再多听几首歌。'}],
      tagline:'她的耳机还在，歌声却已经停了。' }
  };

  // 结算时汐的一句话（只是演出；不读取、不改变任何结局相关状态）
  const reactions = {
    S:{ expr:'laugh', text:'一个音都没有落下……你真的在听呢。' }, A:{ expr:'smile', text:'嗯，这就是我想让你听见的样子。' },
    B:{ expr:'smile', text:'有几个地方慢了半拍。没关系，我也常常这样。' }, C:{ expr:'sadsmile', text:'磕磕绊绊的，但你把它听完了。' },
    fail:{ expr:'pout', text:'再来一次嘛。我可以等。' }, skip:{ expr:'sadsmile', text:'……这一首，下次再听吧。' }
  };

  // 正式剧本的结局是一段完整的剧情（SCRIPT.endings），结局画面只保留汐最后的两句话
  const endingStory = SCRIPT && SCRIPT.endings ? SCRIPT.endings : null;
  if (endingStory) for (const k of Object.keys(endings)) if (endingStory[k]) endings[k].lines = endings[k].lines.filter(l => typeof l !== 'string');

  /** 结算时汐的一句话：正式剧本按章节写了各自的台词（表情沿用上面的默认值） */
  // 同一条件有几条台词（〔变体〕）时随机换一条，不和上一次重复（先生 11-30：每一次打关卡都要不一样）
  const lastPick = new Map();
  function reaction(stageIndex, key, rnd = Math.random){
    const base = reactions[key] || reactions.B, per = SCRIPT && SCRIPT.reactions && stages[stageIndex] && SCRIPT.reactions[stages[stageIndex].id];
    const list = per && per[key] ? [].concat(per[key]) : [base.text], slot = `${stageIndex}:${key}`, prev = lastPick.get(slot);
    let n = Math.floor(rnd() * list.length); if (list.length > 1 && n === prev) n = (n + 1 + Math.floor(rnd() * (list.length - 1))) % list.length;
    lastPick.set(slot, n);
    const voice = stages[stageIndex] ? `res_${stages[stageIndex].id}_${key}${n ? `_${n + 1}` : ''}` : null;   // 结算语音：assets/voice/res_{曲目}_{S|A|B|C|fail|skip}[_2|_3].ogg（docs/audio/AUDIO_SPEC.md）
    return { expr:base.expr, text:list[n], voice };
  }

  const DIFFICULTIES = [ { id:'easy', label:'Easy', zh:'轻松', plus:0 }, { id:'normal', label:'Normal', zh:'标准', plus:2 }, { id:'hard', label:'Hard', zh:'挑战', plus:5 } ];

  // 官方谱面（EDITOR-001）：assets/charts.js 由 tools/build-charts.cjs 从 content/charts/ 生成。
  // 谱面文件里的 timing（BPM / BPM 变化 / Offset）与 sections 覆盖上面曲目表中的值。
  const OFFICIAL = root.ShioCharts && typeof root.ShioCharts === 'object' ? root.ShioCharts : null;
  if (OFFICIAL && OFFICIAL.timing) for (const s of stages){
    const t = OFFICIAL.timing[s.id]; if (!t) continue;
    s.bpm = t.bpm; s.tempo = t.tempo || []; s.offsetMs = t.offsetMs || 0; if (Array.isArray(t.sections) && t.sections.length) s.sections = t.sections;
  }

  /** 谱面：有官方谱面文件就用文件，否则用占位生成器。难度只改变音符密度，与「加速」无关。 */
  function chartFor(index, diff = 'normal'){
    const o = OFFICIAL && OFFICIAL.charts && OFFICIAL.charts[`${stages[index].id}/${diff}`];
    return o ? o.notes.map(n => ({ ...n })) : generatedChart(index, diff);
  }
  /** 'official'（谱师制作）/ 'placeholder'（文件存在但仍是占位）/ 'generated'（没有文件，现场生成） */
  function chartSource(index, diff = 'normal'){
    const o = OFFICIAL && OFFICIAL.charts && OFFICIAL.charts[`${stages[index].id}/${diff}`];
    return o ? (o.placeholder ? 'placeholder' : 'official') : 'generated';
  }

  /** 官方谱面文件的指纹（音符 + 时间轴）；没有谱面文件时为 null（联网榜只接受官方谱面） */
  function officialHash(index, diff = 'normal'){ const o = OFFICIAL && OFFICIAL.charts && OFFICIAL.charts[`${stages[index].id}/${diff}`]; return o ? o.chartHash : null; }

  /** 占位谱面生成器（V0.1–V0.3）。content/charts/ 的初始文件由它生成（tools/build-charts.cjs --seed）。 */
  function generatedChart(index, diff = 'normal'){ return generatedChartFor(stages[index], index, diff); }
  /** 插曲的占位谱面：用同一个生成器，复杂度按插曲的 tier（0–2） */
  function interludeChart(no, diff = 'normal', stage){ const d = stage || interludes[no]; return d ? generatedChartFor(d, d.tier, diff) : []; }
  /** 插曲有正式乐曲时，按曲子的实际长度重新算拍数（数据里的拍数是占位合成音乐的长度），段落按比例拉长；谱面也按这个长度生成 */
  function interludeForDuration(no, seconds){
    const d = interludes[no]; if (!d || !(seconds > 0)) return d;
    const beats = Math.floor(seconds / (60 / d.bpm)); if (beats <= d.beats) return d;
    // 段落：正式乐曲的「引入 / 主题 / 强化 / 尾声」起始小节（docs/audio/DELIVERY.md），4/4 拍；没有时按比例拉长占位段落
    const sections = d.bars ? d.bars.map((bar, i) => ({ beat:(bar - 1) * 4, energy:[.2, .4, .7, .3][i] ?? .3 }))
      : (d.sections || []).map(x => ({ ...x, beat:Math.round(x.beat * beats / d.beats) }));
    return { ...d, beats, sections };
  }
  function generatedChartFor(s, index, diff = 'normal'){
    const notes = [], hard = diff === 'hard', easy = diff === 'easy', busy = {};
    // 音弧期间（键盘：左手按住 A、右手用 ← → 跟随）只在左手的 D / F 轨道放音符
    let arcUntil = -1;
    const lane = (want, beat) => {
      const pool = beat <= arcUntil ? [0, 1] : [0, 1, 2, 3], w = ((want % pool.length) + pool.length) % pool.length;
      for (let k = 0; k < pool.length; k++){ const l = pool[(w + k) % pool.length]; if (!(busy[l] > beat - .01)) return l; }
      return pool[w];
    };
    const arcFrom = easy ? 2 : 1;
    for (let beat = 2; beat < s.beats - 2; beat++){
      const m = beat % 8;
      if (m === 5 && index >= arcFrom){ const flip = beat % 16 === 5, end = Math.min(beat + 2, s.beats - 1); notes.push({ type:'arc', beat, endBeat:end, fromX:flip ? -.7 : .7, toX:flip ? .7 : -.7 }); arcUntil = end + .5; if (!hard) continue; }
      if (m === 6 && index >= arcFrom && !hard) continue;
      if (m === 0){ notes.push({ type:'sky', beat, x:[-.6, 0, .6][(beat / 8) % 3] }); continue; }
      if (m === 1 && !easy && index >= 1){ const l = lane((beat >> 3) + index, beat), len = hard ? 2.5 : 1.5; notes.push({ type:'hold', beat, endBeat:beat + len, lane:l }); busy[l] = beat + len; continue; }
      if (easy && (m === 3 || m === 7)) continue;
      const l0 = lane(beat + index, beat);
      notes.push({ type:'tap', beat, lane:l0 });
      if (!easy && index > 1 && m === 3 && beat > arcUntil){ busy[l0] = beat; const l1 = lane(l0 + 2, beat); if (l1 !== l0) notes.push({ type:'tap', beat, lane:l1 }); }
      if (hard && (m === 2 || m === 4 || m === 7)) notes.push({ type:'tap', beat:beat + .5, lane:lane(beat + index + 1, beat + .5) });
    }
    return notes.sort((a, b) => a.beat - b.beat);
  }
  const level = (index, diff) => stages[index].difficulty * 2 + (DIFFICULTIES.find(d => d.id === diff) || DIFFICULTIES[1]).plus;

  root.ShioData = { stages, endings, endingStory, reactions, reaction, interludes, interludeChart, interludeForDuration, scenes:SCRIPT ? SCRIPT.scenes : {}, DIFFICULTIES, chartFor, chartSource, officialHash, generatedChart, level };
})(typeof window !== 'undefined' ? window : globalThis);
