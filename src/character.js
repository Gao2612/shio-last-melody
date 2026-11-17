/*
 * 《汐声》汐的立绘 Rig（分层 SVG + 关键帧动画）· V0.2
 *
 * 这是程序绘制的【临时立绘】，不是正式插画，也不是 Live2D。
 * 作用：在正式素材到位前，提供可切换的表情 / 姿势 / 服装，以及眨眼、呼吸、发丝摆动、视线、口型。
 * 正式立绘按 docs/ASSET_GUIDE.md 放入 assets/ 并登记到 assets/manifest.js 后，会自动取代本 Rig。
 *
 * 图层（由后到前）：后发 → 手臂(背后) → 身体/服装 → 手臂 → 颈 → 脸 → 五官 → 前发 → 鬓发 → 耳机 → 手
 */
(function(root){
'use strict';
const SKIN = '#fdeee7', SKIN_SH = '#f1cfc5', LINE = '#3b4660', MOUTH = '#c96a78';
const OUTFITS = {
  casual:   { top:'#f6f2ec', trim:'#d6ccbf', inner:'#cfe2f1', accent:'#7fa9cc', sleeve:'#f6f2ec', kind:'jacket' },
  spring:   { top:'#f8dfe3', trim:'#e9bcc6', inner:'#ffffff', accent:'#9fc6a6', sleeve:'#f8dfe3', kind:'jacket' },
  hospital: { top:'#e6edf3', trim:'#c2cfdb', inner:'#d7e6f0', accent:'#9db3c6', sleeve:'#e6edf3', kind:'jacket', plain:true },
  stage:    { top:'#27324a', trim:'#e8b3c4', inner:'#1b2439', accent:'#e8b3c4', sleeve:'#27324a', kind:'jacket', choker:true },
  summer:   { top:'#ffffff', trim:'#bfdcec', inner:'#ffffff', accent:'#8cc4e0', sleeve:null, kind:'dress' }
};
// brow:[难过角度(正=眉头上扬), 垂直偏移]；eye: open / half / wide / smile(笑眼) / closed(闭眼)
const EXPR = {
  neutral:    { eye:'open',   brow:[0, 0],    mouth:'soft' },
  smile:      { eye:'open',   brow:[-2, -2],  mouth:'smile', blush:.35 },
  laugh:      { eye:'smile',  brow:[-3, -4],  mouth:'laugh', blush:.55 },
  shy:        { eye:'half',   brow:[7, 0],    mouth:'wavy',  blush:1, look:[4, 3] },
  pout:       { eye:'half',   brow:[-10, 2],  mouth:'pout',  blush:.6, look:[-4, 0] },
  surprised:  { eye:'wide',   brow:[0, -9],   mouth:'o' },
  thinking:   { eye:'open',   brow:[4, -2],   mouth:'flat',  look:[5, -4] },
  listening:  { eye:'closed', brow:[0, 0],    mouth:'smile', blush:.25 },
  sadsmile:   { eye:'half',   brow:[11, -1],  mouth:'smile' },
  sad:        { eye:'half',   brow:[13, 0],   mouth:'sad',   look:[0, 4] },
  teary:      { eye:'open',   brow:[13, -1],  mouth:'sad',   tear:1, blush:.4 },
  crying:     { eye:'closed', brow:[15, 0],   mouth:'cry',   tear:2, blush:.6 },
  tired:      { eye:'half',   brow:[6, 1],    mouth:'flat',  shade:1, look:[0, 3] },
  determined: { eye:'open',   brow:[-9, 3],   mouth:'firm' }
};
const POSES = ['stand', 'headphones', 'lean', 'hold'];
let uid = 0;
const mirror = (s) => `<g transform="translate(600,0) scale(-1,1)">${s}</g>`;

function eye(cx, flip, e, look, id){
  const lk = look || [0, 0];
  let body;
  if (e === 'smile') body = `<path d="M-22 7 Q0 -17 22 7" class="sh-lid"/>`;
  else if (e === 'closed') body = `<path d="M-22 -3 Q0 13 22 -3" class="sh-lid"/><path d="M-22 -3 l-6 -4 M-15 3 l-5 5" class="sh-lash"/>`;
  else {
    const o = e === 'half' ? .64 : e === 'wide' ? 1.14 : 1;
    body = `<g class="sh-blink"><g transform="translate(0,${((1 - o) * 7).toFixed(1)}) scale(1,${o})">
      <ellipse rx="21" ry="19" fill="#fff"/>
      <g clip-path="url(#${id})"><g class="sh-iris" style="--lx:${lk[0] * flip}px;--ly:${lk[1]}px;--f:${flip}">
        <ellipse rx="15" ry="19" fill="url(#${id}i)"/><ellipse cy="1" rx="7" ry="10" fill="#2c3d5e"/>
        <path d="M-13 6 Q0 20 13 6" stroke="#cfeaf8" stroke-width="3" fill="none" opacity=".8"/>
        <ellipse cx="${-5 * flip}" cy="-8" rx="5" ry="6.5" fill="#fff"/><circle cx="${6 * flip}" cy="8" r="2.4" fill="#fff" opacity=".85"/>
      </g><rect x="-22" y="-20" width="44" height="10" fill="${LINE}" opacity=".16"/></g>
    </g></g>
    <g class="sh-lidwrap" transform="translate(0,${((1 - o) * 13).toFixed(1)})"><path d="M-25 -6 Q-9 -26 13 -18 Q22 -14 26 -3" class="sh-lid"/><path d="M25 -5 l7 -6" class="sh-lash"/></g>
    <path d="M-15 18 Q0 22 14 18" stroke="${LINE}" stroke-width="1.6" fill="none" opacity=".35"/>`;
  }
  return `<g transform="translate(${cx},264) scale(${flip < 0 ? -1.17 : 1.17},1.17)">${body}</g>`;
}

function mouth(m){
  const s = (d) => `<path d="${d}" stroke="${MOUTH}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
  switch (m){
    case 'smile': return s('M-13 -2 Q0 10 13 -2');
    case 'laugh': return `<path d="M-16 -4 Q0 23 16 -4 Z" fill="${MOUTH}"/><path d="M-9 8 Q0 15 9 8 Q0 4 -9 8Z" fill="#f4a9ae"/>`;
    case 'wavy':  return s('M-12 1 q4 -5 8 0 t8 0 t8 0');
    case 'pout':  return s('M-8 3 Q0 -5 8 3');
    case 'o':     return `<ellipse rx="5.5" ry="7.5" fill="${MOUTH}"/>`;
    case 'flat':  return s('M-9 1 H9');
    case 'sad':   return s('M-11 4 Q0 -5 11 4');
    case 'cry':   return `<path d="M-12 -2 Q0 13 12 -2 Q0 4 -12 -2Z" fill="${MOUTH}"/>`;
    case 'firm':  return s('M-10 0 Q0 -2 10 0');
    default:      return s('M-8 0 Q0 4 8 0');
  }
}

function arms(pose, o){
  const c = o.sleeve || SKIN, sh = o.sleeve ? o.trim : SKIN_SH;
  const seg = (d, w) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
  const cuff = (x, y) => o.sleeve ? `<circle cx="${x}" cy="${y}" r="21" fill="${sh}"/>` : '';
  let back = '', front = '', hands = '';
  if (pose === 'headphones'){
    const a = seg('M196 462 Q158 478 136 492', 42) + seg('M136 492 Q134 380 178 292', 34) + cuff(176, 296);
    front = a + mirror(a);
    const h = `<ellipse cx="186" cy="262" rx="17" ry="23" fill="${SKIN}" transform="rotate(14 186 262)"/><path d="M176 250 q10 -8 18 0 M174 262 q12 -8 22 0" stroke="${SKIN_SH}" stroke-width="2" fill="none"/>`;
    hands = h + mirror(h);
  } else if (pose === 'lean'){
    const a = seg('M194 462 Q168 548 200 650', 46);
    back = a + mirror(a);
  } else if (pose === 'hold'){
    const a = seg('M194 462 Q166 548 192 628', 46) + seg('M192 628 Q232 648 276 606', 40) + cuff(272, 610);
    front = a + mirror(a);
    hands = `<rect x="268" y="556" width="64" height="92" rx="11" fill="#3f4a5e"/><rect x="278" y="566" width="44" height="26" rx="5" fill="#8fc3e6" opacity=".85"/><circle cx="300" cy="620" r="9" fill="#2b3446"/><circle cx="322" cy="640" r="3" fill="#e9667a"/>
      <ellipse cx="274" cy="606" rx="17" ry="21" fill="${SKIN}"/><ellipse cx="326" cy="606" rx="17" ry="21" fill="${SKIN}"/>`;
  } else {
    const a = seg('M194 462 Q162 566 170 690', 46) + seg('M170 690 Q174 780 188 860', 40) + cuff(187, 852) + `<ellipse cx="190" cy="884" rx="16" ry="22" fill="${SKIN}"/>`;
    front = a + mirror(a);
  }
  return { back, front, hands };
}

function torso(o){
  if (o.kind === 'dress'){
    return `<path d="M206 424 C232 400 270 394 300 394 C330 394 368 400 394 424 C416 440 430 470 436 520 L164 520 C170 470 184 440 206 424Z" fill="${SKIN}"/>
      <path d="M206 424 C232 404 268 398 300 398" stroke="${SKIN_SH}" stroke-width="2" fill="none" opacity=".6"/>
      <path d="M214 462 Q300 492 386 462 L404 650 L436 1000 L164 1000 L196 650Z" fill="${o.top}"/>
      <path d="M214 462 Q300 492 386 462" stroke="${o.trim}" stroke-width="7" fill="none"/>
      <path d="M236 468 L258 404 M364 468 L342 404" stroke="${o.top}" stroke-width="11" stroke-linecap="round"/>
      <path d="M204 640 Q300 668 396 640" stroke="${o.accent}" stroke-width="9" fill="none"/>
      <path d="M250 700 L240 1000 M350 700 L360 1000 M300 690 L300 1000" stroke="${o.trim}" stroke-width="3" opacity=".7"/>`;
  }
  const panel = `<path d="M206 422 C178 442 158 522 148 664 L148 1000 L266 1000 L272 524 C270 472 264 432 252 400 C234 404 218 412 206 422Z" fill="${o.top}"/>
    <path d="M252 400 C264 432 270 472 272 524 L266 1000" stroke="${o.trim}" stroke-width="5" fill="none"/>`;
  return `<path d="M236 404 Q300 386 364 404 L372 1000 L228 1000Z" fill="${o.inner}"/>
    <path d="M262 398 L300 452 L338 398" stroke="${o.plain ? o.trim : '#fff'}" stroke-width="12" fill="none" stroke-linejoin="round"/>
    ${o.plain ? '' : `<path d="M284 452 l16 12 l16 -12 l-6 26 h-20z" fill="${o.accent}"/>`}
    <path d="M300 480 V1000" stroke="${o.trim}" stroke-width="2.5" opacity=".6"/>
    ${panel}${mirror(panel)}
    <path d="M160 640 Q150 800 152 1000 M440 640 Q450 800 448 1000" stroke="${o.trim}" stroke-width="3" fill="none" opacity=".5"/>`;
}

function svg(spec, crop){
  const o = OUTFITS[spec.outfit] || OUTFITS.casual, e = EXPR[spec.expr] || EXPR.neutral, pose = POSES.includes(spec.pose) ? spec.pose : 'stand';
  const id = `sh${++uid}`, a = arms(pose, o), [ba, by] = e.brow;
  const brow = (cx, sign) => `<path d="M-20 0 Q0 -6 20 0" transform="translate(${cx},${213 + by}) rotate(${sign * ba})" stroke="#a9b6c9" stroke-width="3.6" fill="none" stroke-linecap="round"/>`;
  const lock = `<path d="M204 196 C184 300 190 420 178 566 C192 584 210 566 218 546 C226 432 222 320 230 218Z" fill="url(#${id}h)"/><path d="M206 240 C194 340 200 440 192 548" stroke="#b7c5d9" stroke-width="2" fill="none" opacity=".7"/>`;
  const cup = `<rect x="168" y="212" width="42" height="88" rx="19" fill="#46546b"/><rect x="174" y="226" width="17" height="60" rx="8.5" fill="#8fc3e6"/><rect x="178" y="232" width="5" height="26" rx="2.5" fill="#d9eefa"/><rect x="196" y="226" width="12" height="60" rx="6" fill="#5c6b84"/>`;
  const tear = e.tear ? (() => { const t = e.tear === 2
      ? `<path d="M236 280 q-7 34 -3 66" stroke="#bfe6f7" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/>`
      : `<path d="M238 284 q-7 13 0 19 q7 -6 0 -19z" fill="#bfe6f7"/><circle cx="236" cy="296" r="1.6" fill="#fff"/>`; return t + mirror(t); })() : '';
  const vb = crop === 'bust' ? '120 60 360 360' : '0 0 600 1000';
  return `<svg class="shio-rig${pose === 'lean' ? ' pose-lean' : ''}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="汐（临时立绘）">
<defs>
  <linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8fafd"/><stop offset=".55" stop-color="#e4ebf4"/><stop offset="1" stop-color="#c3d0e3"/></linearGradient>
  <linearGradient id="${id}i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f76ab"/><stop offset=".55" stop-color="#7fb0d8"/><stop offset="1" stop-color="#c2e6f6"/></linearGradient>
  <clipPath id="${id}"><ellipse rx="21" ry="19"/></clipPath>
  <clipPath id="${id}f"><path d="M213 215 C210 292 240 347 300 364 C360 347 390 292 387 215 C387 150 346 118 300 118 C254 118 213 150 213 215Z"/></clipPath>
  <filter id="${id}b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
</defs>
<g class="sh-all">
  <g class="sh-back"><path d="M188 240 C148 362 136 562 166 792 C200 838 252 818 264 802 L336 802 C348 818 400 838 434 792 C464 562 452 362 412 240 C410 118 190 118 188 240Z" fill="url(#${id}h)"/>
    <path d="M196 420 C182 560 186 690 204 800 M404 420 C418 560 414 690 396 800 M236 520 C230 640 236 730 246 806 M364 520 C370 640 364 730 354 806" stroke="#b7c5d9" stroke-width="2.4" fill="none" opacity=".65"/></g>
  <g class="sh-body">${a.back}${torso(o)}${a.front}
    <path d="M277 338 L277 404 Q300 422 323 404 L323 338Z" fill="${SKIN}"/><path d="M277 350 Q300 378 323 350 L323 338 L277 338Z" fill="${SKIN_SH}"/>
    ${o.choker ? `<path d="M277 384 Q300 396 323 384" stroke="${o.accent}" stroke-width="7" fill="none"/>` : ''}
  </g>
  <g class="sh-head">
    <path d="M213 215 C210 292 240 347 300 364 C360 347 390 292 387 215 C387 150 346 118 300 118 C254 118 213 150 213 215Z" fill="${SKIN}"/>
    <g clip-path="url(#${id}f)"><ellipse cx="300" cy="186" rx="96" ry="40" fill="${SKIN_SH}" opacity=".55"/>${e.shade ? `<rect x="200" y="100" width="200" height="280" fill="#dbe4ee" opacity=".16"/>` : ''}</g>
    ${e.blush ? `<g filter="url(#${id}b)" opacity="${(e.blush * .62).toFixed(2)}"><ellipse cx="238" cy="300" rx="22" ry="10" fill="#f48fa2"/><ellipse cx="362" cy="300" rx="22" ry="10" fill="#f48fa2"/></g>` : ''}
    ${e.shade ? `<g filter="url(#${id}b)" opacity=".5"><ellipse cx="258" cy="286" rx="18" ry="5" fill="#9aa8c0"/><ellipse cx="342" cy="286" rx="18" ry="5" fill="#9aa8c0"/></g>` : ''}
    ${brow(258, -1)}${brow(342, 1)}
    ${eye(258, 1, e.eye, e.look, id)}${eye(342, -1, e.eye, e.look, id)}
    <path d="M298 300 q3 5 -1 8" stroke="${SKIN_SH}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <g transform="translate(300,327)"><g class="sh-mouth">${mouth(e.mouth)}</g><ellipse class="sh-talk" rx="6" ry="5" fill="${MOUTH}"/></g>
    ${tear}
    <path d="M196 232 C186 128 250 90 300 90 C350 90 414 128 404 232 C398 200 388 178 374 162 C372 196 364 222 352 238 C348 208 340 182 326 166 C322 198 312 226 298 242 C294 208 284 182 266 166 C264 198 254 224 240 240 C236 212 230 186 228 162 C212 178 200 204 196 232Z" fill="url(#${id}h)"/>
    <path d="M352 238 C348 208 340 182 326 166 M298 242 C294 208 284 182 266 166 M240 240 C236 212 230 186 228 162" stroke="#b7c5d9" stroke-width="2" fill="none" opacity=".8"/>
    <path d="M226 148 Q300 114 374 148" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" opacity=".75"/>
    <path d="M300 92 q-16 -28 10 -38" stroke="#eef2f8" stroke-width="6" fill="none" stroke-linecap="round"/>
    <g class="sh-lock l">${lock}</g><g class="sh-lock r">${mirror(lock)}</g>
    <path d="M190 240 C178 66 422 66 410 240" stroke="#46546b" stroke-width="17" fill="none" stroke-linecap="round"/>
    <path d="M204 170 C226 84 374 84 396 170" stroke="#7385a1" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>
    ${cup}${mirror(cup)}
  </g>
  <g class="sh-hands">${a.hands}</g>
</g></svg>`;
}

const timers = new WeakMap();
function render(container, spec, opts = {}){
  stop(container);
  container.innerHTML = svg(spec, opts.crop);
  const el = container.firstElementChild;
  if (opts.animate === false) return el;
  const t = { blink:0, gaze:0 };
  const blink = () => { el.classList.add('blink'); setTimeout(() => el.classList.remove('blink'), 130); t.blink = setTimeout(blink, 2400 + Math.random() * 3800); };
  const gaze = () => { el.style.setProperty('--gx', `${(Math.random() * 6 - 3).toFixed(1)}px`); el.style.setProperty('--gy', `${(Math.random() * 3 - 1.5).toFixed(1)}px`); t.gaze = setTimeout(gaze, 2600 + Math.random() * 3000); };
  t.blink = setTimeout(blink, 1200 + Math.random() * 2000); t.gaze = setTimeout(gaze, 2000);
  timers.set(container, t);
  return el;
}
function stop(container){ const t = timers.get(container); if (t){ clearTimeout(t.blink); clearTimeout(t.gaze); timers.delete(container); } }
function setTalking(container, on){ container.firstElementChild?.classList.toggle('talking', !!on); }

root.ShioCharacter = { OUTFITS, EXPR, POSES, EXPRESSIONS:Object.keys(EXPR), svg, render, stop, setTalking };
})(typeof window !== 'undefined' ? window : globalThis);
