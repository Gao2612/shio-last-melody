/*
 * 《汐声》StoryEngine · V0.5
 * 逐条执行 data.js 的剧情事件。文本 / 演技 / 镜头 / 音响是独立的事件通道，本引擎只负责时序，
 * 具体怎么画由传入的 fx（舞台接口）决定：fx.scene / sprite / cam / fade / shake / cg / amb / bgm / voice / talk。
 * 「已读快进」只跳过读过的文本，遇到未读文本或选项自动停止；演奏事件（play）永远不会被跳过。
 *
 * V0.5 追加（语法见 docs/STORY_SCRIPT.md）：
 *   {t:'label', id}                         跳转目标
 *   {t:'jump', to}                          无条件跳转
 *   {t:'set', flag, value?, add?}           剧情变量（例如好感度）
 *   {t:'if', flag, op?, value, goto}        条件跳转；op ∈ >= > <= < == !=（默认 >=）
 *   {t:'choice', options:[{ text, goto?, set?:{flag:增量} }]}   选项
 *   say / narr 的 voice 字段                 语音文件 id（assets/voice/{id}.*）
 * V0.8.4 追加（正式剧本，由 tools/story/convert.cjs 从 story-drafts/ 生成到 src/script.js）：
 *   任何事件的 route:'m' | 'f'              只在对应路线显示（剧情变量 route：周目开始时选择，m = 恋人线，f = 闺蜜线）
 *   {t:'day', n, place}                      顶栏的日子与地点（章内跨越多天）
 *   {t:'npc', id, on}                        配角的人影（id:null = 全部收起）；say 的 npc 字段 = 说话的配角
 *   {t:'rec', on}                            录音段落：只放声音，不显示汐的立绘；其间的台词带 rec:true
 *   {t:'interlude', id}                      插曲：暂停剧情去演奏，结束后恢复画面并继续
 *   {t:'end'}                                结局剧情结束（之后显示结局画面）
 * 已读记录：say / narr / choice 的 id 字段是稳定编号（convert.cjs 生成），已读按它记录；没有 id 的旧式脚本按「曲目 id:事件序号」。
 * 剧情变量只影响剧情演出与对白，【不会】传给 rules.js：周目、加速与结局判定只由 RunState 决定（有测试）。
 */
(function(root){
'use strict';
/** 语音文件 id（assets/voice/{id}.ogg）：台词写了 voice 就用它；否则汐的台词（手机消息除外）与录音里的环境声，用台词的稳定编号，「#」换成「_」，例如 1-4#3fa2c1d0 → 1-4_3fa2c1d0。
 *  文件不存在时不发声，所以配音可以一句一句陆续放进去（docs/audio/AUDIO_SPEC.md） */
function voiceId(ev){
  if (ev.voice) return ev.voice;
  if (!ev.id || ev.msg) return null;
  const ambience = ev.t === 'narr' && ev.rec && /^（/.test(ev.text || '');   // [录音内环境音]：汐录下的城市声音
  return (ev.who === '汐' || ambience) ? ev.id.replace('#', '_') : null;
}
class StoryEngine {
  constructor(o){
    this.o = o; this.log = []; this.auto = false; this.skip = false; this.hidden = false;
    this.stage = null; this.index = 0; this.i = 0; this.line = null; this.typing = false; this.timers = { type:0, auto:0, wait:0, card:0 }; this.active = false;
    this.choosing = false; this.replay = false; this.labels = {};
  }
  get flags(){ return this.replay ? (this.replayFlags ||= {}) : this.o.flags(); }
  /** 当前路线（没有选过时按恋人线显示，只会在旧存档或测试里出现） */
  get route(){ return this.flags.route === 'f' ? 'f' : 'm'; }
  jumpTo(label){ const k = this.labels[label]; if (k == null) throw new Error(`剧情脚本跳转到不存在的标签「${label}」（${this.stage.id}）`); this.i = k; }
  test(ev){
    const v = Number(this.flags[ev.flag] || 0), w = Number(ev.value || 0);
    switch (ev.op || '>='){ case '>': return v > w; case '<=': return v <= w; case '<': return v < w; case '==': return v === w; case '!=': return v !== w; default: return v >= w; }
  }
  setFlag(flag, { value, add } = {}){ const f = this.flags; f[flag] = value != null ? value : Number(f[flag] || 0) + Number(add || 0); if (!this.replay) this.o.saveFlags?.(); }
  clearTimers(){ clearInterval(this.timers.type); clearTimeout(this.timers.auto); clearTimeout(this.timers.wait); clearTimeout(this.timers.card); this.typing = false; }
  stop(){ this.clearTimers(); this.active = false; this.o.fx.talk(false); this.setAuto(false); this.setSkip(false); this.setHidden(false); }
  setAuto(on){ this.auto = !!on; this.o.els.btnAuto.classList.toggle('on', this.auto); clearTimeout(this.timers.auto); if (this.auto && !this.typing && this.line) this.schedule(); }
  setSkip(on){ this.skip = !!on; this.o.els.btnSkip.classList.toggle('on', this.skip); if (this.skip && !this.typing && this.line) this.schedule(); }
  setHidden(on){ this.hidden = !!on; this.o.els.root.classList.toggle('ui-hidden', this.hidden); }

  /** opts.replay：档案中的剧情回放（不写已读、不改剧情变量，遇到 play 时结束） */
  start(stage, index, opts = {}){
    const e = this.o.els; this.stop();
    Object.assign(this, { stage, index, i:0, line:null, active:true, choosing:false, replay:!!opts.replay, replayFlags:opts.replay ? { ...this.o.flags() } : null, labels:{}, rec:false,
      state:{ bg:stage.scene || null, bgm:null, amb:null, cg:null, spec:null, npcs:new Set() } });
    stage.story.forEach((ev, k) => { if (ev.t === 'label') this.labels[ev.id] = k; });
    e.text.textContent = ''; e.name.textContent = ''; e.dialog.classList.remove('done', 'narr'); e.dialog.classList.add('idle');
    this.o.fx.sprite(null); this.o.fx.cg(null); this.o.fx.cam({ zoom:1, x:0, y:0, ms:0 }); this.o.fx.fade('clear', 0);
    e.card.classList.add('show');
    this.timers.card = setTimeout(() => { e.card.classList.remove('show'); this.timers.card = setTimeout(() => this.step(), 380); }, this.o.settings().reduceEffects ? 900 : 2000);
  }
  step(){
    if (!this.active) return;
    const s = this.stage, fx = this.o.fx, fast = this.skip;
    const st = this.state;
    while (this.i < s.story.length){
      const idx = this.i++, ev = s.story[idx];
      if (ev.route && ev.route !== this.route) continue;   // 另一条路线的内容
      switch (ev.t){
        case 'bg': fx.scene(ev.id); st.bg = ev.id; this.o.onBg?.(ev.id); break;
        case 'cam': fx.cam({ ...ev, ms:fast ? 0 : ev.ms }); break;
        case 'fade': fx.fade(ev.to, fast ? 0 : ev.ms); break;
        case 'shake': if (!fast) fx.shake(); break;
        case 'cg': fx.cg(ev.id); st.cg = ev.id; break;
        case 'cgoff': if (st.cg){ fx.cg(null); st.cg = null; } break;
        case 'amb': fx.amb(ev.id); st.amb = ev.id; break;
        case 'bgm': fx.bgm?.(ev.id); st.bgm = ev.id; break;
        case 'char': st.spec = { ...(st.spec || {}), ...Object.fromEntries(['expr', 'pose', 'outfit'].filter(k => ev[k]).map(k => [k, ev[k]])) }; if (!this.rec) fx.sprite({ ...st.spec }, ev.at); break;
        case 'hide': st.spec = null; fx.sprite(null); break;
        case 'npc': if (ev.id == null){ st.npcs.clear(); fx.npc?.(null); } else if (ev.on === false){ st.npcs.delete(ev.id); fx.npc?.(ev.id, false); } else { const look = (ev.outfit || ev.pose || ev.expr) ? { outfit:ev.outfit, pose:ev.pose, expr:ev.expr } : null; if (!st.npcs.has(ev.id)){ st.npcs.add(ev.id); fx.npc?.(ev.id, true, look); } else if (look) fx.npcLook?.(ev.id, look); } break;   // 配角已在场时只换服装 / 姿势 / 表情
        case 'day': { const hold = this.o.onDay?.(ev.n, ev.place, fast); if (hold > 0 && !fast){ this.timers.wait = setTimeout(() => this.step(), hold); return; } break; }   // 换日字幕：界面返回需要停留的毫秒数
        case 'rec': this.rec = !!ev.on; fx.rec?.(this.rec); if (!this.rec && st.spec) fx.sprite({ ...st.spec }); break;
        case 'interlude':
          if (this.replay || !this.o.onInterlude) break;   // 回放时不演奏插曲，直接读后面的对白
          this.line = null; this.active = false; fx.talk(false); fx.voice?.(null);
          this.o.onInterlude(ev.id, () => { this.active = true; this.restore(); this.step(); });
          return;
        case 'end': this.line = null; this.active = false; fx.talk(false); this.o.onEnd?.(this.stage, this.index); return;
        case 'wait': if (!fast){ this.timers.wait = setTimeout(() => this.step(), ev.ms || 400); return; } break;
        case 'label': break;
        case 'jump': this.jumpTo(ev.to); break;
        case 'set': this.setFlag(ev.flag, ev); break;
        case 'if': if (this.test(ev)) this.jumpTo(ev.goto); break;
        case 'choice': this.choose(ev, this.readKey(ev, idx)); return;
        case 'say': case 'narr': this.show(ev, this.readKey(ev, idx)); return;
        case 'play': this.line = null; this.active = false; fx.talk(false); fx.voice?.(null); if (this.replay) this.o.onReplayEnd?.(this.index); else this.o.onPlay(this.index); return;
      }
    }
  }
  /** 已读记录的键：稳定编号（与台词在剧本里的位置无关）；没有编号的脚本（试玩剧本、测试）退回「曲目 id:事件序号」 */
  readKey(ev, idx){ return ev.id || `${this.stage.id}:${idx}`; }
  /** 插曲演奏之后恢复剧情画面：背景、音乐、环境音、CG、立绘、人影、录音状态 */
  restore(){
    const fx = this.o.fx, st = this.state;
    if (st.bg) fx.scene(st.bg, true);
    fx.bgm?.(st.bgm || null); fx.amb(st.amb || null); fx.cg(st.cg || null);
    fx.npc?.(null); for (const id of st.npcs) fx.npc?.(id, true);
    fx.rec?.(this.rec); if (st.spec && !this.rec) fx.sprite({ ...st.spec }); else fx.sprite(null);
  }
  /** 选项：停止自动 / 快进，等玩家选择。选择结果写入文本记录 */
  choose(ev, key){
    this.clearTimers(); this.line = null; this.choosing = true;
    if (this.skip){ this.setSkip(false); this.o.toast('遇到选项，已停止快进'); }
    this.o.fx.talk(false);
    const opts = (ev.options || []).filter(o => !o.if || this.test(o.if));
    this.o.choice(opts.map(o => o.text), (k) => {
      if (!this.active || !this.choosing) return;
      const o = opts[k]; this.choosing = false;
      this.log.push({ who:null, text:`▸ ${o.text}`, choice:true }); if (this.log.length > 300) this.log.shift();
      if (!this.replay) this.o.read.add(`${key}:${k}`), this.o.saveRead();
      for (const [f, d] of Object.entries(o.set || {})) this.setFlag(f, { add:d });
      if (o.goto) this.jumpTo(o.goto);
      this.step();
    });
  }
  textOf(ev){ const tx = root.ShioI18n ? root.ShioI18n.t(ev.text) : ev.text; return ev.t === 'narr' ? tx : (root.ShioI18n && !root.ShioI18n.lang.startsWith('zh') && root.ShioI18n.lang !== 'ja' ? `“${tx}”` : `「${tx}」`); }
  show(ev, key){
    const e = this.o.els, narr = ev.t === 'narr', who = ev.who === '@player' ? this.o.playerName() : ev.who, wasRead = this.o.read.has(key);
    this.line = { ev, key, wasRead, shio:ev.who === '汐' && !ev.rec && !ev.msg };
    if (!this.replay){ this.o.read.add(key); this.o.saveRead(); }
    const vid = voiceId(ev); this.o.fx.voice?.(vid);
    this.log.push({ who:narr ? null : who, text:root.ShioI18n ? root.ShioI18n.t(ev.text) : ev.text, voice:vid }); if (this.log.length > 300) this.log.shift();
    e.dialog.classList.remove('done', 'idle'); e.dialog.classList.toggle('narr', narr); e.dialog.classList.toggle('rec', !!ev.rec); e.dialog.classList.toggle('msg', !!ev.msg);
    this.o.fx.npcSpeaking?.(ev.npc || null);
    if (ev.npc || (ev.who === '汐' && !ev.rec && !ev.msg)) this.o.fx.speaker?.(ev.npc || 'shio');   // 多人同屏时标出说话的人；旁白与主人公的台词不改变
    const prevName = e.name.textContent;
    e.name.textContent = narr ? '' : who; e.name.classList.toggle('player', ev.who === '@player');
    if (e.name.textContent && e.name.textContent !== prevName){ e.name.classList.remove('swap'); void e.name.offsetWidth; e.name.classList.add('swap'); }   // 换人说话时名字滑入
    this.clearTimers();
    if (this.skip && !wasRead){ this.setSkip(false); this.o.toast('遇到未读文本，已停止快进'); }
    const text = this.textOf(ev), cps = this.skip ? 0 : Number(this.o.settings().textSpeed);
    if (!cps){ e.text.textContent = text; this.done(); return; }
    let n = 0; this.typing = true; e.text.textContent = ''; this.o.fx.talk(this.line.shio);
    this.timers.type = setInterval(() => { n++; e.text.textContent = text.slice(0, n); if (n >= text.length) this.done(); }, 1000 / cps);
  }
  done(){ clearInterval(this.timers.type); this.typing = false; this.o.fx.talk(false); this.o.els.dialog.classList.add('done'); this.schedule(); }
  schedule(){
    clearTimeout(this.timers.auto);
    if (this.skip && this.line?.wasRead) this.timers.auto = setTimeout(() => this.advance(), 90);
    else if (this.auto) this.timers.auto = setTimeout(() => this.advance(), this.o.settings().autoDelay * 1000 + this.o.els.text.textContent.length * 35);
  }
  /** 点击 / Enter：正在打字 → 显示全文；已显示 → 下一句 */
  advance(){
    if (!this.active || this.choosing || this.o.els.card.classList.contains('show')) return;
    if (this.hidden){ this.setHidden(false); return; }
    if (this.typing){ this.o.els.text.textContent = this.textOf(this.line.ev); this.done(); return; }
    this.step();
  }
}
root.StoryEngine = StoryEngine; StoryEngine.voiceId = voiceId;
})(typeof window !== 'undefined' ? window : globalThis);
