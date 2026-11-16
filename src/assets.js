/*
 * 《汐声》素材层：背景场景、汐的立绘合成、CG。
 *
 * 规则：正式素材放进 assets/ 后自动替换占位；缺失时退回程序绘制的占位（并标注 PLACEHOLDER）。
 * 命名规范见 docs/ART_ASSETS.md：
 *   立绘（整张）  assets/characters/shio/shio_{outfit}_{pose}_{expr}.png
 *   立绘（分层）  assets/characters/shio/shio_{outfit}_{pose}_base.png
 *                 assets/characters/shio/shio_{pose}_face_{expr}.png
 *   背景          assets/bg/bg_{scene}.webp | .jpg
 *   CG            assets/cg/cg_{id}.webp | .jpg
 */
(function(root){
  'use strict';

  const OUTFITS = { casual:'#cfe0ee', summer:'#f6efe6', hospital:'#dfe8ef', stage:'#2f3d58', spring:'#f3e3e6' };
  const OUTFIT_TRIM = { casual:'#7ea6c4', summer:'#9cc7dd', hospital:'#a9b8c6', stage:'#d9a6b8', spring:'#9fc4a8' };
  const EXPRESSIONS = ['neutral','smile','laugh','shy','pout','surprised','thinking','listening','sadsmile','sad','teary','crying','tired','determined'];
  const POSES = ['stand','headphones','lean','hold'];

  // ---------- 背景场景（占位：CSS 绘制） ----------
  const SCENES = {
    'title':         { label:'海与天空', layers:['sky-dawn','sun','sea','haze'] },
    'station-dusk':  { label:'海滨车站 · 傍晚', layers:['sky-dusk','sun','city','sea','platform','haze'] },
    'record-shop':   { label:'唱片店 · 午后', layers:['shop'] },
    'hospital-rain': { label:'医院走廊 · 雨', layers:['hospital','window-rain','rain'] },
    'summer-night':  { label:'海边步道 · 夏夜', layers:['sky-night','fireworks','sea-night','rail'] },
    'stage-finale':  { label:'Live House · 终演', layers:['stage','spot'] },
    'seaside-spring':{ label:'海边 · 春天', layers:['sky-spring','sun-soft','sea','petals'] },
    'empty-room':    { label:'病房 · 黄昏', layers:['room-dim','window-dim','chair'] }
  };

  function buildSceneLayers(container, sceneId){
    const s = SCENES[sceneId] || SCENES.title;
    container.replaceChildren();
    container.dataset.scene = sceneId;
    for (const layer of s.layers){
      const d = document.createElement('div');
      d.className = `L L-${layer}`;
      if (layer === 'city'){ for (let i = 0; i < 9; i++){ const b = document.createElement('i'); b.style.setProperty('--h', `${18 + ((i * 37) % 26)}%`); b.style.setProperty('--w', `${5 + ((i * 13) % 5)}%`); d.append(b); } }
      if (layer === 'rain' || layer === 'petals'){ for (let i = 0; i < 46; i++){ const r = document.createElement('i'); r.style.setProperty('--x', `${(i * 61) % 100}%`); r.style.setProperty('--d', `${(i * 0.137) % 1.6}s`); r.style.setProperty('--s', `${0.7 + ((i * 7) % 6) / 10}`); d.append(r); } }
      if (layer === 'chair') d.append(document.createElement('i'));   // 椅子上留下的耳机
      if (layer === 'fireworks'){ for (let i = 0; i < 4; i++){ const f = document.createElement('i'); f.style.setProperty('--x', `${18 + i * 22}%`); f.style.setProperty('--y', `${14 + (i % 2) * 14}%`); f.style.setProperty('--d', `${i * 1.3}s`); f.style.setProperty('--c', ['#ffd1dc','#bfe3ff','#ffe6b0','#e3c9ff'][i]); d.append(f); } }
      container.append(d);
    }
    // 正式背景图存在则覆盖
    tryImage([`assets/bg/bg_${sceneId}.webp`, `assets/bg/bg_${sceneId}.jpg`], (src) => {
      if (container.dataset.scene !== sceneId) return;
      const img = document.createElement('div'); img.className = 'L L-image'; img.style.backgroundImage = `url("${src}")`;
      container.append(img);
    });
  }

  function tryImage(candidates, onFound, onMissing){
    let i = 0;
    const next = () => {
      if (i >= candidates.length){ onMissing && onMissing(); return; }
      const src = candidates[i++], img = new Image();
      img.onload = () => onFound(src, img);
      img.onerror = next;
      img.src = src;
    };
    next();
  }

  // ---------- 汐的占位立绘（SVG） ----------
  function eyes(expr){
    const L = 205, R = 295, Y = 252;
    const open = (x) => `<ellipse cx="${x}" cy="${Y}" rx="13" ry="17" fill="#3b4f6b"/><ellipse cx="${x}" cy="${Y + 3}" rx="8" ry="11" fill="#8fb6d6"/><circle cx="${x + 4}" cy="${Y - 6}" r="4" fill="#fff"/>`;
    const arc = (x, up) => `<path d="M${x - 15} ${Y + (up ? 4 : -2)} Q${x} ${Y + (up ? -10 : 10)} ${x + 15} ${Y + (up ? 4 : -2)}" stroke="#3b4f6b" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    const half = (x) => `<path d="M${x - 14} ${Y} h28" stroke="#3b4f6b" stroke-width="4" stroke-linecap="round"/><ellipse cx="${x}" cy="${Y + 6}" rx="9" ry="7" fill="#3b4f6b"/>`;
    switch (expr){
      case 'smile': case 'laugh': case 'shy': return arc(L, true) + arc(R, true);
      case 'listening': case 'crying': return arc(L, false) + arc(R, false);
      case 'tired': case 'sadsmile': case 'thinking': return half(L) + half(R);
      case 'surprised': return `<circle cx="${L}" cy="${Y}" r="15" fill="#3b4f6b"/><circle cx="${R}" cy="${Y}" r="15" fill="#3b4f6b"/><circle cx="${L + 4}" cy="${Y - 5}" r="4" fill="#fff"/><circle cx="${R + 4}" cy="${Y - 5}" r="4" fill="#fff"/>`;
      default: return open(L) + open(R);
    }
  }
  function brows(expr){
    const sad = ['sad','teary','crying','sadsmile','tired'].includes(expr);
    const firm = ['determined','pout'].includes(expr);
    const tilt = sad ? -6 : firm ? 6 : 0;   // 负值：眉头上扬（难过）；正值：眉头下压（坚定）
    return `<path d="M188 ${222 - tilt} L222 ${222 + tilt}" stroke="#9aa9bd" stroke-width="4" stroke-linecap="round"/><path d="M278 ${222 + tilt} L312 ${222 - tilt}" stroke="#9aa9bd" stroke-width="4" stroke-linecap="round"/>`;
  }
  function mouth(expr){
    switch (expr){
      case 'laugh': return `<path d="M232 300 Q250 324 268 300 Z" fill="#c9737f"/>`;
      case 'smile': case 'shy': case 'sadsmile': case 'listening': return `<path d="M236 302 Q250 314 264 302" stroke="#b7646f" stroke-width="4" fill="none" stroke-linecap="round"/>`;
      case 'surprised': return `<ellipse cx="250" cy="306" rx="8" ry="10" fill="#c9737f"/>`;
      case 'pout': return `<path d="M240 306 Q250 300 260 306" stroke="#b7646f" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="268" cy="296" r="3" fill="#b7646f"/>`;
      case 'sad': case 'teary': case 'crying': case 'tired': return `<path d="M238 310 Q250 302 262 310" stroke="#b7646f" stroke-width="4" fill="none" stroke-linecap="round"/>`;
      case 'determined': return `<path d="M238 306 h24" stroke="#b7646f" stroke-width="4" stroke-linecap="round"/>`;
      default: return `<path d="M240 304 Q250 309 260 304" stroke="#b7646f" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    }
  }
  function extras(expr){
    let s = '';
    if (['shy','pout','laugh'].includes(expr)) s += `<ellipse cx="195" cy="285" rx="20" ry="9" fill="#f2a7b4" opacity=".55"/><ellipse cx="305" cy="285" rx="20" ry="9" fill="#f2a7b4" opacity=".55"/>`;
    if (['teary','crying'].includes(expr)) s += `<path d="M196 270 q-4 18 0 30 q5-12 0-30" fill="#bfe3f6" opacity=".9"/><path d="M304 270 q-4 18 0 30 q5-12 0-30" fill="#bfe3f6" opacity=".9"/>`;
    if (expr === 'crying') s += `<path d="M300 290 q-6 40 2 70" stroke="#bfe3f6" stroke-width="5" fill="none" opacity=".8"/>`;
    if (expr === 'tired') s += `<ellipse cx="205" cy="272" rx="16" ry="4" fill="#b9c3d6" opacity=".5"/><ellipse cx="295" cy="272" rx="16" ry="4" fill="#b9c3d6" opacity=".5"/>`;
    if (expr === 'thinking') s += `<circle cx="340" cy="200" r="6" fill="#c9d6e4"/><circle cx="358" cy="178" r="9" fill="#c9d6e4"/>`;
    return s;
  }
  function arms(pose, fill, trim){
    switch (pose){
      case 'headphones': return `<path d="M120 470 Q80 360 140 255" stroke="${fill}" stroke-width="42" fill="none" stroke-linecap="round"/><path d="M380 470 Q420 360 360 255" stroke="${fill}" stroke-width="42" fill="none" stroke-linecap="round"/><circle cx="142" cy="255" r="22" fill="#f6e4dc"/><circle cx="358" cy="255" r="22" fill="#f6e4dc"/>`;
      case 'lean': return `<path d="M130 440 Q110 560 170 640" stroke="${fill}" stroke-width="42" fill="none" stroke-linecap="round"/><path d="M370 440 Q390 560 330 640" stroke="${fill}" stroke-width="42" fill="none" stroke-linecap="round"/>`;
      case 'hold': return `<path d="M130 440 Q120 560 220 560" stroke="${fill}" stroke-width="42" fill="none" stroke-linecap="round"/><path d="M370 440 Q380 560 280 560" stroke="${fill}" stroke-width="42" fill="none" stroke-linecap="round"/><rect x="214" y="520" width="72" height="54" rx="10" fill="${trim}"/><circle cx="250" cy="547" r="12" fill="#f4f8fb"/>`;
      default: return `<path d="M128 440 Q105 580 120 700" stroke="${fill}" stroke-width="42" fill="none" stroke-linecap="round"/><path d="M372 440 Q395 580 380 700" stroke="${fill}" stroke-width="42" fill="none" stroke-linecap="round"/>`;
    }
  }
  function placeholderSprite(outfit = 'casual', pose = 'stand', expr = 'neutral'){
    const fill = OUTFITS[outfit] || OUTFITS.casual, trim = OUTFIT_TRIM[outfit] || OUTFIT_TRIM.casual;
    const tilt = pose === 'lean' ? 'rotate(-4 250 600)' : '';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 900">
<defs><linearGradient id="h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f7fb"/><stop offset="1" stop-color="#c9d5e3"/></linearGradient>
<linearGradient id="o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${fill}"/><stop offset="1" stop-color="${trim}" stop-opacity=".55"/></linearGradient></defs>
<g transform="${tilt}">
<path d="M140 230 Q120 480 110 680 Q180 700 250 690 Q320 700 390 680 Q380 480 360 230 Z" fill="url(#h)"/>
<path d="M150 420 Q150 360 250 350 Q350 360 350 420 L380 900 L120 900 Z" fill="url(#o)"/>
<path d="M215 420 L250 470 L285 420" stroke="${trim}" stroke-width="6" fill="none"/>
${arms(pose, fill, trim)}
<rect x="226" y="320" width="48" height="50" fill="#f3dcd2"/>
<ellipse cx="250" cy="250" rx="98" ry="112" fill="#fbebe4"/>
<path d="M150 250 Q140 130 250 120 Q360 130 350 250 Q330 190 300 175 Q280 215 250 205 Q230 175 200 185 Q170 205 150 250 Z" fill="url(#h)"/>
${brows(expr)}${eyes(expr)}${mouth(expr)}${extras(expr)}
<path d="M140 240 Q140 105 250 100 Q360 105 360 240" stroke="#55677f" stroke-width="15" fill="none" stroke-linecap="round"/>
<rect x="118" y="215" width="38" height="70" rx="17" fill="#55677f"/><rect x="344" y="215" width="38" height="70" rx="17" fill="#55677f"/>
<rect x="126" y="230" width="22" height="40" rx="9" fill="#a8c9e2"/><rect x="352" y="230" width="22" height="40" rx="9" fill="#a8c9e2"/>
</g>
<text x="250" y="885" text-anchor="middle" font-family="sans-serif" font-size="15" letter-spacing="4" fill="#7f8ea3" opacity=".75">PLACEHOLDER · ${outfit}/${pose}/${expr}</text>
</svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  /** 在 container 中显示汐的立绘：整张 → 分层 → 占位。 */
  function renderSprite(container, { outfit = 'casual', pose = 'stand', expr = 'neutral' } = {}){
    const key = `${outfit}/${pose}/${expr}`;
    container.dataset.key = key;
    const show = (layers, placeholder) => {
      if (container.dataset.key !== key) return;
      container.replaceChildren(...layers.map(src => { const i = document.createElement('img'); i.src = src; i.alt = ''; i.draggable = false; return i; }));
      container.classList.toggle('is-placeholder', !!placeholder);
    };
    const dir = 'assets/characters/shio/';
    tryImage([`${dir}shio_${outfit}_${pose}_${expr}.png`], (src) => show([src]), () => {
      tryImage([`${dir}shio_${outfit}_${pose}_base.png`], (base) => {
        tryImage([`${dir}shio_${pose}_face_${expr}.png`], (face) => show([base, face]), () => show([base]));
      }, () => show([placeholderSprite(outfit, pose, expr)], true));
    });
  }

  root.ShioAssets = { SCENES, OUTFITS, EXPRESSIONS, POSES, buildSceneLayers, renderSprite, placeholderSprite, tryImage };
})(typeof window !== 'undefined' ? window : globalThis);
