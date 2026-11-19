/*
 * 《汐声》StoryEngine · V0.2
 * 逐条执行 data.js 的剧情事件。文本 / 演技 / 镜头 / 音响是独立的事件通道，本引擎只负责时序，
 * 具体怎么画由传入的 fx（舞台接口）决定：fx.scene / sprite / cam / fade / shake / cg / amb / bgm / talk。
 * 「已读快进」只跳过读过的文本，遇到未读文本自动停止；演奏事件（play）永远不会被跳过。
 */
(function(root){
'use strict';
class StoryEngine {
  constructor(o){
    this.o = o; this.log = []; this.auto = false; this.skip = false; this.hidden = false;
    this.stage = null; this.index = 0; this.i = 0; this.line = null; this.typing = false; this.timers = { type:0, auto:0, wait:0, card:0 }; this.active = false;
  }
  clearTimers(){ clearInterval(this.timers.type); clearTimeout(this.timers.auto); clearTimeout(this.timers.wait); clearTimeout(this.timers.card); this.typing = false; }
  stop(){ this.clearTimers(); this.active = false; this.o.fx.talk(false); this.setAuto(false); this.setSkip(false); this.setHidden(false); }
  setAuto(on){ this.auto = !!on; this.o.els.btnAuto.classList.toggle('on', this.auto); clearTimeout(this.timers.auto); if (this.auto && !this.typing && this.line) this.schedule(); }
  setSkip(on){ this.skip = !!on; this.o.els.btnSkip.classList.toggle('on', this.skip); if (this.skip && !this.typing && this.line) this.schedule(); }
  setHidden(on){ this.hidden = !!on; this.o.els.root.classList.toggle('ui-hidden', this.hidden); }

  start(stage, index){
    const e = this.o.els; this.stop();
    Object.assign(this, { stage, index, i:0, line:null, active:true });
    e.text.textContent = ''; e.name.textContent = ''; e.dialog.classList.remove('done', 'narr'); e.dialog.classList.add('idle');
    this.o.fx.sprite(null); this.o.fx.cg(null); this.o.fx.cam({ zoom:1, x:0, y:0, ms:0 }); this.o.fx.fade('clear', 0);
    e.card.classList.add('show');
    this.timers.card = setTimeout(() => { e.card.classList.remove('show'); this.timers.card = setTimeout(() => this.step(), 380); }, this.o.settings().reduceEffects ? 900 : 2000);
  }
  step(){
    if (!this.active) return;
    const s = this.stage, fx = this.o.fx, fast = this.skip;
    while (this.i < s.story.length){
      const idx = this.i++, ev = s.story[idx];
      switch (ev.t){
        case 'bg': fx.scene(ev.id); break;
        case 'cam': fx.cam({ ...ev, ms:fast ? 0 : ev.ms }); break;
        case 'fade': fx.fade(ev.to, fast ? 0 : ev.ms); break;
        case 'shake': if (!fast) fx.shake(); break;
        case 'cg': fx.cg(ev.id); break;
        case 'cgoff': fx.cg(null); break;
        case 'amb': fx.amb(ev.id); break;
        case 'bgm': fx.bgm?.(ev.id); break;
        case 'char': fx.sprite({ expr:ev.expr, pose:ev.pose, outfit:ev.outfit }, ev.at); break;
        case 'hide': fx.sprite(null); break;
        case 'wait': if (!fast){ this.timers.wait = setTimeout(() => this.step(), ev.ms || 400); return; } break;
        case 'say': case 'narr': this.show(ev, `${s.id}:${idx}`); return;
        case 'play': this.line = null; this.active = false; fx.talk(false); this.o.onPlay(this.index); return;
      }
    }
  }
  textOf(ev){ return ev.t === 'narr' ? ev.text : `「${ev.text}」`; }
  show(ev, key){
    const e = this.o.els, narr = ev.t === 'narr', who = ev.who === '@player' ? this.o.playerName() : ev.who, wasRead = this.o.read.has(key);
    this.line = { ev, key, wasRead, shio:ev.who === '汐' };
    this.o.read.add(key); this.o.saveRead();
    this.log.push({ who:narr ? null : who, text:ev.text }); if (this.log.length > 300) this.log.shift();
    e.dialog.classList.remove('done', 'idle'); e.dialog.classList.toggle('narr', narr);
    e.name.textContent = narr ? '' : who; e.name.classList.toggle('player', ev.who === '@player');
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
    if (!this.active || this.o.els.card.classList.contains('show')) return;
    if (this.hidden){ this.setHidden(false); return; }
    if (this.typing){ this.o.els.text.textContent = this.textOf(this.line.ev); this.done(); return; }
    this.step();
  }
}
root.StoryEngine = StoryEngine;
})(typeof window !== 'undefined' ? window : globalThis);
