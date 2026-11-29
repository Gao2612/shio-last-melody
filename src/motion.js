/*
 * 《汐声》立绘动态化（Sprite Motion）· V0.7
 *
 * 对【整张】的正式立绘 PNG 做网格变形，让角色「活」起来：呼吸、头部轻微摆动、头发与衣摆飘动、视线跟随鼠标、说话时点头。
 * 这不是 Live2D：没有分层素材，所以不能做口型，也不能大幅度转身。有眨眼帧（_blink-half / _blink-closed）时会眨眼。真正的 Live2D 需要分层 PSD + Cubism Editor（docs/LIVE2D.md）。
 *
 * - 渲染：WebGL，一张 32×56 的网格，顶点位置每帧在 CPU 计算（deform()，纯函数，可测试），纹理坐标固定。
 * - 人物定位：从图片的透明通道自动求出人物的头顶、脚底、脖子与中心线，所以每张立绘不用手调。
 * - 只有立绘可见时才运行；低演出模式、没有 WebGL、或立绘是分层素材（base + face）时显示静态图。
 */
(function(root){
'use strict';
const TAU = Math.PI * 2;
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** 动作参数（单位：图片宽 / 高的比例；周期：秒）。可在控制台调整 ShioMotion.params 实时预览。 */
const params = {
  breath:{ amp:.0024, period:3.8, widen:.005 },
  head:{ tilt:.8, period:7.3, neck:.17, gazeX:.0045, gazeY:.002 },
  sway:{ amp:.0042, period:4.9, lag:3.2, from:.2 },
  body:{ amp:.0016, period:9.5 },
  talk:{ amp:.0016, rate:9 }
};

/**
 * 变形：输入图片归一化坐标 (u, v)（v 向下），返回位移后的坐标。
 * f = { top, bottom, cx, neckX, neckY }（人物外形，由透明通道求出）；s = { t, gx, gy, talk }
 */
function deform(u, v, f, s, P = params){
  const h = Math.max(.01, f.bottom - f.top), r = (v - f.top) / h;           // 0 = 头顶，1 = 脚底
  const plant = 1 - sstep(.86, .99, r);                                       // 脚站在地上，不动
  let x = u, y = v;
  // 呼吸：上半身随吸气上提，胸口微微变宽
  const b = Math.sin(s.t * TAU / P.breath.period);
  const upper = 1 - sstep(.26, .6, r);
  y -= P.breath.amp * b * upper;
  x += (u - f.cx) * P.breath.widen * Math.max(0, b) * Math.exp(-Math.pow((r - .3) / .1, 2));
  // 头：绕脖子微微倾斜 + 视线跟随 + 说话时点头
  const head = (1 - sstep(P.head.neck - .05, P.head.neck + .04, r)) * (1 - sstep(.13, .26, Math.abs(u - f.neckX)));   // 脖子以上、头部附近
  if (head > 0){
    const ang = (P.head.tilt * Math.sin(s.t * TAU / P.head.period) + .7 * (s.gx || 0)) * Math.PI / 180 * head;
    const ar = f.ar || 1.8, dx = x - f.neckX, dy = (y - f.neckY) * ar;        // 换算成同一单位再旋转（图片高 / 宽 ≈ 1.8）
    const ca = Math.cos(ang), sa = Math.sin(ang);
    x = f.neckX + dx * ca - dy * sa;
    y = f.neckY + (dx * sa + dy * ca) / ar;
    x += P.head.gazeX * (s.gx || 0) * head;
    y += P.head.gazeY * (s.gy || 0) * head + (s.talk ? P.talk.amp * Math.abs(Math.sin(s.t * P.talk.rate)) * head : 0);
  }
  // 头发与衣摆：离中心线越远、位置越低，摆动越大，且有相位延迟（像被风吹）
  const side = sstep(.05, .2, Math.abs(u - f.cx));
  const low = sstep(P.sway.from, .75, r);
  x += P.sway.amp * Math.sin(s.t * TAU / P.sway.period - r * P.sway.lag) * side * low * plant;
  // 整体：以脚为支点的极轻微摇摆
  x += P.body.amp * Math.sin(s.t * TAU / P.body.period) * (1 - r) * plant;
  return [x, y];
}

/**
 * 眨眼：有眨眼帧（同名加 _blink-half / _blink-closed，尺寸必须与原图相同）时，按时间表切换纹理。
 * 返回 0 = 睁眼，1 = 半闭，2 = 闭眼。间隔 2.4–6 秒（每个间隔用确定性的伪随机），约 1/5 的机会连眨两次。
 */
const BLINK = { min:2.4, max:6, half:.055, closed:.075 };
function blinkFrame(t, seed = 0){
  const hash = (n) => { const x = Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453; return x - Math.floor(x); };
  // 找到 t 所在的间隔：间隔长度由序号决定，可以直接逐个累加（一局游戏的时长内次数很少）
  let start = 0, k = 0;
  while (true){ const len = BLINK.min + (BLINK.max - BLINK.min) * hash(k); if (start + len > t) break; start += len; k++; if (k > 100000) return 0; }
  const one = BLINK.half * 2 + BLINK.closed, double = hash(k + .5) < .2;
  let d = t - start;
  if (double && d >= one && d < one * 2 + .08) d = d - one - .08;   // 第二次眨眼，中间停 80 ms
  if (d < 0 || d >= one) return 0;
  return d < BLINK.half || d >= BLINK.half + BLINK.closed ? 1 : 2;
}

/** 从透明通道求人物外形（在缩小的画布上采样） */
function analyze(img){
  const W = 150, H = Math.round(150 * img.naturalHeight / img.naturalWidth);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently:true }); g.drawImage(img, 0, 0, W, H);
  const a = g.getImageData(0, 0, W, H).data, row = (y) => { let l = -1, rr = -1; for (let x = 0; x < W; x++) if (a[(y * W + x) * 4 + 3] > 40){ if (l < 0) l = x; rr = x; } return [l, rr]; };
  let top = 0, bottom = H - 1; while (top < H && row(top)[0] < 0) top++; while (bottom > top && row(bottom)[0] < 0) bottom--;
  let minX = W, maxX = 0; for (let y = top; y <= bottom; y += 4){ const [l, rr] = row(y); if (l >= 0){ minX = Math.min(minX, l); maxX = Math.max(maxX, rr); } }
  const ny = Math.round(top + params.head.neck * (bottom - top)), [nl, nr] = row(Math.min(H - 1, ny));
  const neckX = nl >= 0 ? (nl + nr) / 2 / W : .5;
  return { top:top / H, bottom:bottom / H, cx:(minX + maxX) / 2 / W, neckX, neckY:ny / H, ar:img.naturalHeight / img.naturalWidth };
}

const GX = 32, GY = 56, FPS = 30;
// 视线：鼠标在窗口中的位置（-1…1）。用事件记录，避免每帧读取样式
const gaze = { x:0, y:0, tx:0, ty:0 };
if (root.addEventListener) root.addEventListener('pointermove', e => { gaze.tx = Math.max(-1, Math.min(1, e.clientX / (root.innerWidth || 1) * 2 - 1)); gaze.ty = Math.max(-1, Math.min(1, e.clientY / (root.innerHeight || 1) * 2 - 1)); }, { passive:true });
class Rig {
  constructor(container){
    this.container = container; this.canvas = document.createElement('canvas'); this.canvas.className = 'motion';
    const gl = this.gl = this.canvas.getContext('webgl', { premultipliedAlpha:true, alpha:true, antialias:false, powerPreference:'low-power' });   // 边缘都在透明区域，不需要抗锯齿
    if (!gl) throw new Error('no webgl');
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const p = this.prog = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 pos;attribute vec2 uv;varying vec2 v;void main(){v=uv;gl_Position=vec4(pos,0.,1.);}'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;uniform sampler2D tex;void main(){gl_FragColor=texture2D(tex,v);}'));
    gl.linkProgram(p); gl.useProgram(p);
    // 网格：纹理坐标固定，位置每帧更新
    const uv = new Float32Array(GX * GY * 2), idx = [];
    for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++){ uv[(j * GX + i) * 2] = i / (GX - 1); uv[(j * GX + i) * 2 + 1] = j / (GY - 1); }
    for (let j = 0; j < GY - 1; j++) for (let i = 0; i < GX - 1; i++){ const k = j * GX + i; idx.push(k, k + 1, k + GX, k + 1, k + GX + 1, k + GX); }
    this.uv = uv; this.pos = new Float32Array(GX * GY * 2); this.count = idx.length;
    this.bPos = gl.createBuffer(); this.bUv = gl.createBuffer(); const bIdx = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bUv); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
    const aUv = gl.getAttribLocation(p, 'uv'); gl.enableVertexAttribArray(aUv); gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    this.aPos = gl.getAttribLocation(p, 'pos');
    const mkTex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
    this.tex = mkTex(); this.blinkTex = [null, mkTex(), mkTex()]; this.hasBlink = false;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.talk = false; this.t0 = performance.now(); this.raf = 0; this.form = null;
    this.ro = root.ResizeObserver ? new ResizeObserver(() => this.resize()) : null; this.ro?.observe(container);
  }
  /** 换图：上传纹理、分析外形；完成后才隐藏原来的 <img>（不会闪） */
  setImage(img){
    // 上传失败（例如浏览器开发版以 file:// 打开时图片被视为跨域）→ 退回静态图，不报错
    const go = () => { try { upload(); } catch (e){ this.form = null; this.canvas.remove(); img.style.visibility = ''; console.warn('[motion] 无法使用动态立绘，显示静态图：', e.message || e); } };
    const upload = () => {
      if (this.img !== img) return;
      const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      this.aspect = img.naturalWidth / img.naturalHeight; this.form = analyze(img);
      img.after(this.canvas); img.style.visibility = 'hidden';
      this.resize(); this.start(); this.loadBlink(img);
    };
    this.img = img;
    if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once:true });
  }
  /** 眨眼帧：只有素材清单里登记过、且尺寸与原图一致时才使用 */
  loadBlink(img){
    this.hasBlink = false; this.blinkSeed = Math.random() * 1000;
    const base = img.getAttribute('src'), list = new Set(root.SHIO_ASSET_MANIFEST || []);
    const names = ['_blink-half', '_blink-closed'].map(x => base.replace(/\.(png|webp)$/, `${x}.$1`));
    if (!names.every(n => list.has(n))) return;
    let ok = 0;
    names.forEach((n, i) => {
      const im = new Image();
      im.onload = () => {
        if (this.img !== img) return;
        if (im.naturalWidth !== img.naturalWidth || im.naturalHeight !== img.naturalHeight){ console.warn(`[motion] 眨眼帧尺寸与立绘不同，忽略：${n}`); return; }
        try { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.blinkTex[i + 1]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); } catch { return; }
        if (++ok === 2) this.hasBlink = true;
      };
      im.src = n;
    });
  }
  resize(){
    const r = this.container.getBoundingClientRect(), dpr = Math.min(root.devicePixelRatio || 1, 2);
    if (!r.width || !r.height) return;
    this.canvas.width = Math.round(r.width * dpr); this.canvas.height = Math.round(r.height * dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    // 与 <img> 的 object-fit:contain + object-position:bottom 相同的摆放
    const cw = r.width, ch = r.height, s = Math.min(cw / this.aspect, ch);
    this.rect = { w:s * this.aspect / cw, h:s / ch };
  }
  start(){ if (!this.raf) this.raf = requestAnimationFrame(() => this.frame()); }
  stop(){ cancelAnimationFrame(this.raf); this.raf = 0; }
  frame(){
    this.raf = 0;
    if (!this.form || !this.container.isConnected || !this.canvas.isConnected) return;
    const now = performance.now();
    const blinking = this.hasBlink && blinkFrame((now - this.t0) / 1000, this.blinkSeed) !== (this.lastBlink || 0);
    if (!document.hidden && (blinking || now - (this.last || 0) >= 1000 / FPS - 2) && this.visible()){ this.last = now; this.draw(); }   // 动作很慢，30 帧足够平滑，并减轻 GPU 负担
    this.raf = requestAnimationFrame(() => this.frame());
  }
  visible(){ if (!this.container.classList.contains('on')) return false; if (++this.vk % 30 === 0 || this.vis == null) this.vis = parseFloat(getComputedStyle(this.container).opacity) > .01; return this.vis; }
  draw(){
    const gl = this.gl, f = this.form, R = this.rect;
    gaze.x += (gaze.tx - gaze.x) * .12; gaze.y += (gaze.ty - gaze.y) * .12;   // 视线平滑地跟随
    const s = { t:(performance.now() - this.t0) / 1000, gx:gaze.x, gy:gaze.y, talk:this.talk };
    const x0 = -R.w, y0 = -1 + 2 * R.h;   // 图片在裁剪空间中的左上角（底部对齐、水平居中）
    for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++){
      const k = (j * GX + i) * 2, [u, v] = deform(this.uv[k], this.uv[k + 1], f, s);
      this.pos[k] = x0 + u * 2 * R.w; this.pos[k + 1] = y0 - v * 2 * R.h;
    }
    const bf = this.hasBlink ? blinkFrame(s.t, this.blinkSeed) : 0;
    this.lastBlink = bf; gl.bindTexture(gl.TEXTURE_2D, bf ? this.blinkTex[bf] : this.tex);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bPos); gl.bufferData(gl.ARRAY_BUFFER, this.pos, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(this.aPos); gl.vertexAttribPointer(this.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
  }
}
Rig.prototype.vk = 0;

const rigs = new WeakMap();
const api = {
  params, deform, blinkFrame, BLINK, enabled:true,
  /** renderSprite 之后调用：容器里只有一张整图时启用动态化 */
  attach(container){
    const imgs = container.querySelectorAll('img');
    if (!api.enabled || imgs.length !== 1){ api.detach(container); return false; }
    let rig = rigs.get(container);
    try { if (!rig){ rig = new Rig(container); rigs.set(container, rig); } } catch { return false; }
    rig.setImage(imgs[0]); return true;
  },
  detach(container){ const rig = rigs.get(container); if (rig){ rig.stop(); rig.canvas.remove(); rig.img = null; } },
  setTalking(container, on){ const rig = rigs.get(container); if (rig) rig.talk = !!on; },
  active(container){ const rig = rigs.get(container); return !!(rig && rig.raf && rig.canvas.isConnected); }
};
root.ShioMotion = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
