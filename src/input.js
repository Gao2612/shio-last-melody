/*
 * 《汐声》GamepadInput · V0.3
 * 标准布局（Xbox / PlayStation / Switch Pro 经浏览器 Gamepad API 映射后的 "standard" 布局）。
 *
 *   界面：十字键 / 左摇杆 = 方向键　A(✕) = 确认　B(○) = 返回　Start = 返回 / 暂停　LB / RB = 切换分类（设置、档案）
 *         —— 转换成键盘事件派发给界面，所以所有画面自动支持手柄，不需要每个画面单独写。
 *   演奏：轨道 1–4 = 十字键← / 十字键↓ / A(✕) / B(○)，或 LT / LB / RB / RT
 *         天空音符 = X(□) / Y(△) / 十字键↑　音弧 = 推动任一摇杆（左右位置即音弧光标）　Start = 暂停
 *         —— 演奏中不派发键盘事件，由 RhythmEngine 直接读取 held / onPress（避免和键盘按键重复判定）。
 *
 * 轮询在 requestAnimationFrame 中进行，只在有手柄连接时运行。按下时刻的精度 ≈ 一帧（约 16 ms），
 * 比键盘事件粗；这是浏览器 Gamepad API 本身的限制，已写入 docs/devlog/V0.3.md。
 */
(function(root){
'use strict';
const B = { A:0, B:1, X:2, Y:3, LB:4, RB:5, LT:6, RT:7, BACK:8, START:9, L3:10, R3:11, UP:12, DOWN:13, LEFT:14, RIGHT:15 };
const LANES = [[B.LEFT, B.LT], [B.DOWN, B.LB], [B.A, B.RB], [B.B, B.RT]];
const SKY = [B.X, B.Y, B.UP];
const DEAD = .35, REPEAT_DELAY = 380, REPEAT_EVERY = 110;

const pressed = (pad, i) => { const b = pad.buttons[i]; return !!b && (b.pressed || b.value > .5); };

const api = {
  connected:false,
  /** 由 app 设置：当前是否处于「正在演奏」（非暂停、无弹层） */
  isPlaying:() => false,
  /** 由 RhythmEngine 设置：演奏中的按下事件 (kind:'ground'|'sky', lane?) */
  onPress:null,
  /** 演奏中实时状态 */
  held:{ lanes:[false, false, false, false], sky:false, arc:false, stickX:0 },
  _prev:new Set(), _raf:0, _repeat:{ key:null, at:0 },

  poll(){
    const pads = (root.navigator?.getGamepads?.() || []).filter(Boolean);
    const pad = pads.find(p => p.connected !== false);
    if (!pad){ this.held = { lanes:[false, false, false, false], sky:false, arc:false, stickX:0 }; this._prev.clear(); return; }
    const now = new Set(); pad.buttons.forEach((_, i) => { if (pressed(pad, i)) now.add(i); });
    const ax = pad.axes || [], lx = ax[0] || 0, ly = ax[1] || 0, rx = ax[2] || 0;
    const stick = Math.abs(lx) >= Math.abs(rx) ? lx : rx;
    const edge = (i) => now.has(i) && !this._prev.has(i);
    if ([...now].some(i => !this._prev.has(i)) || Math.abs(stick) > .5 || Math.abs(ly) > .5) this.onActivity?.();   // 手柄有操作：界面改显示手柄按键

    if (this.isPlaying()){
      this.held = { lanes:LANES.map(bs => bs.some(i => now.has(i))), sky:SKY.some(i => now.has(i)), arc:Math.abs(stick) > DEAD, stickX:Math.max(-1, Math.min(1, stick)) };
      LANES.forEach((bs, lane) => { if (bs.some(edge) && !bs.some(i => this._prev.has(i))) this.onPress?.('ground', lane); });
      if (SKY.some(edge) && !SKY.some(i => this._prev.has(i))) this.onPress?.('sky');
      if (edge(B.START)) this.key('Escape');
      this._repeat.key = null;
    } else {
      this.held = { lanes:[false, false, false, false], sky:false, arc:false, stickX:0 };
      if (edge(B.A)) this.key('Enter');
      if (edge(B.B) || edge(B.START)) this.key('Escape');
      if (edge(B.LB)) this.key('PageUp'); if (edge(B.RB)) this.key('PageDown');   // 设置、档案：切换分类
      // 方向：十字键或左摇杆，按住时自动连发
      const dir = now.has(B.UP) || ly < -.6 ? 'ArrowUp' : now.has(B.DOWN) || ly > .6 ? 'ArrowDown' : now.has(B.LEFT) || lx < -.6 ? 'ArrowLeft' : now.has(B.RIGHT) || lx > .6 ? 'ArrowRight' : null;
      const t = performance.now(), r = this._repeat;
      if (dir !== r.key){ r.key = dir; r.at = t + REPEAT_DELAY; if (dir) this.key(dir); }
      else if (dir && t >= r.at){ r.at = t + REPEAT_EVERY; this.key(dir); }
    }
    this._prev = now;
  },

  /** 把手柄操作转成键盘事件。确认键直接点击获得焦点的按钮（合成的键盘事件不会触发按钮的默认行为）。 */
  key(key){
    const doc = root.document, el = doc.activeElement && doc.activeElement !== doc.body ? doc.activeElement : null;
    if (key === 'Enter' && el && /^(BUTTON|A)$/.test(el.tagName) && !el.disabled){ el.click(); return; }
    if (key === 'Enter' && el && el.type === 'checkbox'){ el.click(); return; }
    if (el && el.type === 'range' && (key === 'ArrowLeft' || key === 'ArrowRight')){   // 合成事件不会移动滑杆，手动步进
      key === 'ArrowLeft' ? el.stepDown() : el.stepUp(); el.dispatchEvent(new Event('input', { bubbles:true })); return;
    }
    const ev = new KeyboardEvent('keydown', { key, bubbles:true, cancelable:true });
    (el || root).dispatchEvent(ev);
    root.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles:true }));
    if (ev.defaultPrevented || !key.startsWith('Arrow')) return;
    // 画面没有处理的方向键：在当前画面（或弹层）的可聚焦元素之间移动焦点
    const scope = doc.querySelector('.modal-layer:not([hidden]) .modal') || doc.querySelector('.screen.active') || doc.body;
    const items = [...scope.querySelectorAll('button:not(:disabled), input, select, [tabindex="0"]')].filter(x => x.offsetParent !== null);
    if (!items.length) return;
    const at = items.indexOf(el), step = key === 'ArrowDown' || key === 'ArrowRight' ? 1 : -1;
    items[at < 0 ? 0 : (at + step + items.length) % items.length].focus();
    root.ShioAudio?.sfx?.('move');
  },
  loop(){ this.poll(); this._raf = this.connected ? requestAnimationFrame(() => this.loop()) : 0; }
};

if (root.addEventListener){
  root.addEventListener('gamepadconnected', () => { api.connected = true; if (!api._raf) api.loop(); });
  root.addEventListener('gamepaddisconnected', () => { api.connected = (root.navigator?.getGamepads?.() || []).some(Boolean); });
}
api.BUTTONS = B; api.LANES = LANES; api.SKY = SKY;
root.ShioInput = api;
})(typeof window !== 'undefined' ? window : globalThis);
