/*
 * 《汐声》AssetManager · V0.2
 * - 背景场景：程序绘制的 SVG（远景 / 中景 / 近景三层，可做视差），全部是【临时素材】。
 * - 曲目封面：程序绘制的 SVG（临时）。
 * - 汐的立绘：默认使用 character.js 的 Rig（临时）。
 * - 正式素材：放入 assets/ 并登记到 assets/manifest.js 后自动取代临时素材。
 *   只请求清单里登记过的文件，因此不会产生 404。命名规则见 docs/ASSET_GUIDE.md。
 */
(function(root){
'use strict';
const manifest = new Set(Array.isArray(root.SHIO_ASSET_MANIFEST) ? root.SHIO_ASSET_MANIFEST : []);
const has = (p) => manifest.has(p);
const firstExisting = (list) => list.find(has) || null;

let sid = 0;
function rng(seed){ let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const grad = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map((c, i) => `<stop offset="${(i / (stops.length - 1)).toFixed(3)}" stop-color="${c}"/>`).join('')}</linearGradient>`;

function skyline(seed, base, minH, maxH, fill, lit, density = 1){
  const r = rng(seed); let x = -20, out = '';
  while (x < 1620){
    const w = 46 + r() * 90, h = minH + r() * (maxH - minH), y = base - h;
    out += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${(h + 4).toFixed(0)}" fill="${fill}"/>`;
    if (r() < .3) out += `<rect x="${(x + w * .4).toFixed(0)}" y="${(y - 18 - r() * 26).toFixed(0)}" width="4" height="46" fill="${fill}"/>`;
    if (lit){ for (let wy = y + 10; wy < base - 12; wy += 15) for (let wx = x + 7; wx < x + w - 9; wx += 13) if (r() < .34 * density) out += `<rect x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="6" height="8" fill="${lit}" opacity="${(.45 + r() * .5).toFixed(2)}"/>`; }
    x += w + r() * 10;
  }
  return out;
}
function sea(id, top, colors, glint, sunX){
  const r = rng(top * 7 + 3); let lines = '';
  for (let i = 0; i < 70; i++){ const y = top + 6 + Math.pow(r(), 1.6) * (900 - top), w = 30 + r() * 150 * ((y - top) / 340 + .3); lines += `<rect x="${(r() * 1600).toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="1.6" fill="#fff" opacity="${(.08 + r() * .2).toFixed(2)}"/>`; }
  let col = '';
  if (glint && sunX != null) for (let i = 0; i < 26; i++){ const y = top + 4 + i * i * .5 + i * 3, w = 30 + i * 9 + r() * 40; col += `<rect x="${(sunX - w / 2 + (r() - .5) * 26).toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${(2 + i * .16).toFixed(1)}" rx="1" fill="${glint}" opacity="${(.75 - i * .022).toFixed(2)}"/>`; }
  return `<rect x="0" y="${top}" width="1600" height="${900 - top}" fill="url(#${id})"/><rect x="0" y="${top}" width="1600" height="2" fill="#fff" opacity=".5"/>${lines}${col}`;
}
function clouds(seed, color, n = 5, yMax = 300){
  const r = rng(seed); let o = '';
  for (let i = 0; i < n; i++){ const x = r() * 1600, y = 60 + r() * yMax, s = .7 + r() * 1.3; o += `<g transform="translate(${x.toFixed(0)},${y.toFixed(0)}) scale(${s.toFixed(2)})" opacity="${(.5 + r() * .4).toFixed(2)}"><ellipse rx="120" ry="16" fill="${color}"/><ellipse cx="-36" cy="-12" rx="60" ry="18" fill="${color}"/><ellipse cx="42" cy="-9" rx="50" ry="14" fill="${color}"/></g>`; }
  return o;
}
function railing(y, color, post = 130){
  let o = `<rect x="0" y="${y}" width="1600" height="7" fill="${color}"/><rect x="0" y="${y + 34}" width="1600" height="4" fill="${color}" opacity=".8"/>`;
  for (let x = 30; x < 1600; x += post) o += `<rect x="${x}" y="${y}" width="7" height="${900 - y}" fill="${color}"/>`;
  return o;
}
const PAL = {
  morning: { sky:['#86bce2', '#c6e2f3', '#f3ead9', '#fbdcc9'], sun:[1130, 500, 64, '#fff8e6'], far:'#a9c4dc', mid:'#7e9ebd', sea:['#a6cde3', '#4e86ae'], glint:'#fff6e0', cloud:'#ffffff', ground:'#c9d3dc', rail:'#5b6f88' },
  dusk:    { sky:['#4e73a6', '#a495bf', '#ef9f8d', '#f8d39c'], sun:[1010, 528, 58, '#fff0c9'], far:'#8a80a6', mid:'#55527c', sea:['#d59c9f', '#435889'], glint:'#ffe3b0', cloud:'#f7c9b8', lit:'#ffe2a8', ground:'#6b6a86', rail:'#2f3350' },
  night:   { sky:['#080f28', '#17224e', '#3e3970'], sun:[1240, 190, 30, '#f4f0dc'], far:'#18214a', mid:'#0f1734', sea:['#252d5a', '#0a1026'], glint:'#cdd6f4', cloud:'#2a3566', lit:'#ffd98a', stars:true, ground:'#141a34', rail:'#070b1c' },
  rain:    { sky:['#687a90', '#93a2b3', '#bcc5cd'], far:'#8494a7', mid:'#63748a', sea:['#8b9cac', '#51647a'], cloud:'#aab6c3', lit:'#ffe9bd', rainy:true, ground:'#7c8997', rail:'#3d4b5d' },
  spring:  { sky:['#7fc4ec', '#cfeafa', '#fdf0f0'], sun:[420, 210, 56, '#fffdf2'], far:'#b7d1e4', mid:'#8db0cc', sea:['#a9daec', '#5a9ec7'], glint:'#ffffff', cloud:'#ffffff', ground:'#e2dcd6', rail:'#7f93a8' }
};
function city(p, near = '', extra = ''){
  const id = `s${++sid}`, H = 560;
  let stars = '';
  if (p.stars){ const r = rng(11); for (let i = 0; i < 120; i++) stars += `<circle class="tw" style="--d:${(r() * 4).toFixed(1)}s" cx="${(r() * 1600).toFixed(0)}" cy="${(r() * 480).toFixed(0)}" r="${(.6 + r() * 1.5).toFixed(1)}" fill="#fff" opacity="${(.3 + r() * .7).toFixed(2)}"/>`; }
  let rain = '';
  if (p.rainy){ const r = rng(5); for (let i = 0; i < 90; i++) rain += `<line class="rn" style="--d:${(r() * 1.2).toFixed(2)}s" x1="${(r() * 1700).toFixed(0)}" y1="-40" x2="${(r() * 1700 - 60).toFixed(0)}" y2="60" stroke="#e4edf5" stroke-width="1.3" opacity="${(.25 + r() * .4).toFixed(2)}"/>`; }
  return `<svg class="scene-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs>${grad(id + 'k', p.sky)}${grad(id + 'w', p.sea)}<radialGradient id="${id}g"><stop offset="0" stop-color="${p.sun ? p.sun[3] : '#fff'}" stop-opacity=".95"/><stop offset=".25" stop-color="${p.sun ? p.sun[3] : '#fff'}" stop-opacity=".45"/><stop offset="1" stop-color="${p.sun ? p.sun[3] : '#fff'}" stop-opacity="0"/></radialGradient></defs>
<g class="px far"><rect x="-40" y="-40" width="1680" height="${H + 60}" fill="url(#${id}k)"/>${stars}
  ${p.sun ? `<circle cx="${p.sun[0]}" cy="${p.sun[1]}" r="${p.sun[2] * 4.2}" fill="url(#${id}g)"/><circle cx="${p.sun[0]}" cy="${p.sun[1]}" r="${p.sun[2]}" fill="${p.sun[3]}"/>` : ''}
  ${clouds(21, p.cloud, 6)}<g opacity=".7">${skyline(3, H, 40, 150, p.far, null)}</g></g>
<g class="px mid">${skyline(8, H, 60, 250, p.mid, p.lit, p.stars ? 1.5 : 1)}${sea(id + 'w', H, p.sea, p.glint, p.sun ? p.sun[0] : null)}${extra}</g>
<g class="px near">${near}</g>${rain ? `<g class="rain">${rain}</g>` : ''}
</svg>`;
}
const promenade = (p) => `<rect x="-40" y="806" width="1680" height="100" fill="${p.ground}"/><rect x="-40" y="806" width="1680" height="5" fill="#fff" opacity=".25"/>${railing(748, p.rail)}`;
const lamp = (x, color, glow) => `<rect x="${x}" y="330" width="9" height="480" fill="${color}"/><path d="M${x + 4} 334 q0 -40 64 -40" stroke="${color}" stroke-width="8" fill="none"/><ellipse cx="${x + 74}" cy="298" rx="22" ry="9" fill="${color}"/>${glow ? `<circle cx="${x + 74}" cy="310" r="70" fill="${glow}" opacity=".22"/><ellipse cx="${x + 74}" cy="306" rx="15" ry="6" fill="${glow}"/>` : ''}`;

function interior(body, defs = ''){ return `<svg class="scene-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${defs}</defs>${body}</svg>`; }

const BUILDERS = {
  'title':        () => city(PAL.morning, promenade(PAL.morning) + lamp(1420, PAL.morning.rail)),
  'title-rain':   () => city(PAL.rain, promenade(PAL.rain) + lamp(1420, PAL.rain.rail, '#ffe9bd')),
  'title-dusk':   () => city(PAL.dusk, promenade(PAL.dusk) + lamp(1420, PAL.dusk.rail, '#ffe2a8')),
  'title-night':  () => city(PAL.night, promenade(PAL.night) + lamp(1420, PAL.night.rail, '#ffd98a')),
  'station-dusk': () => { const p = PAL.dusk; return city(p,
      `<path d="M-40 -40 H1640 V96 L-40 168Z" fill="#2b2d47"/><path d="M-40 168 L1640 96 V112 L-40 186Z" fill="#454768"/>
       <rect x="236" y="150" width="26" height="640" fill="#33365a"/><rect x="1350" y="104" width="26" height="690" fill="#33365a"/>
       <path d="M0 260 Q800 300 1600 250 M0 286 Q800 322 1600 274" stroke="#2b2d47" stroke-width="2.5" fill="none" opacity=".7"/>
       <g transform="translate(1040,170)"><rect x="-6" y="-50" width="4" height="50" fill="#33365a"/><rect x="186" y="-58" width="4" height="58" fill="#33365a"/><rect width="184" height="70" rx="6" fill="#f3f1ea"/><rect y="50" width="184" height="20" rx="0" fill="#5d86a8"/><text x="92" y="38" text-anchor="middle" font-family="'Noto Serif SC',serif" font-size="30" fill="#2b2d47" letter-spacing="8">汐川</text><text x="92" y="65" text-anchor="middle" font-family="'Noto Sans SC',sans-serif" font-size="11" fill="#fff" letter-spacing="3">SHIOKAWA</text></g>
       <rect x="-40" y="770" width="1680" height="140" fill="#5f6078"/><rect x="-40" y="770" width="1680" height="6" fill="#8c8da6"/>
       <rect x="-40" y="800" width="1680" height="16" fill="#e9c75a"/><g fill="#d1ad42">${Array.from({ length:54 }, (_, i) => `<rect x="${i * 30}" y="800" width="4" height="16"/>`).join('')}</g>
       <rect x="-40" y="838" width="1680" height="5" fill="#f3f1ea" opacity=".8"/>
       <g transform="translate(1180,690)"><rect width="230" height="14" rx="4" fill="#3a3c5c"/><rect y="-46" width="230" height="12" rx="4" fill="#3a3c5c"/><rect x="18" y="14" width="10" height="70" fill="#33365a"/><rect x="202" y="14" width="10" height="70" fill="#33365a"/><rect x="18" y="-46" width="8" height="60" fill="#33365a"/><rect x="204" y="-46" width="8" height="60" fill="#33365a"/></g>`); },
  'summer-night': () => { const p = PAL.night; const r = rng(77); let fw = '';
      [[330, 170, '#ffd1dc'], [760, 110, '#bfe3ff'], [1090, 210, '#ffe6b0'], [1380, 140, '#e3c9ff']].forEach(([x, y, c], k) => { let rays = ''; for (let i = 0; i < 26; i++){ const a = i / 26 * Math.PI * 2, l = 70 + r() * 60; rays += `<line x1="${(Math.cos(a) * 18).toFixed(0)}" y1="${(Math.sin(a) * 18).toFixed(0)}" x2="${(Math.cos(a) * l).toFixed(0)}" y2="${(Math.sin(a) * l).toFixed(0)}"/><circle cx="${(Math.cos(a) * (l + 8)).toFixed(0)}" cy="${(Math.sin(a) * (l + 8)).toFixed(0)}" r="2.6" fill="${c}"/>`; }
        fw += `<g class="fw" style="--d:${(k * 1.25).toFixed(2)}s" transform="translate(${x},${y})"><g stroke="${c}" stroke-width="2.4" stroke-linecap="round">${rays}</g><circle r="150" fill="${c}" opacity=".08"/></g>`; });
      let lanterns = ''; for (let i = 0; i < 12; i++) lanterns += `<g transform="translate(${60 + i * 136},${610 + (i % 2) * 14})"><rect x="-9" y="0" width="18" height="26" rx="7" fill="#ffb86b"/><circle cy="13" r="30" fill="#ffb86b" opacity=".16"/></g>`;
      return city(p, `<path d="M0 604 Q800 660 1600 604" stroke="#070b1c" stroke-width="2" fill="none"/>${lanterns}${promenade(p)}`, fw); },
  'seaside-spring': () => { const p = PAL.spring; const r = rng(31); let petals = '', blossoms = '';
      for (let i = 0; i < 46; i++) petals += `<ellipse class="pt" style="--d:${(r() * 9).toFixed(1)}s;--x:${(r() * 1600).toFixed(0)}px;--s:${(.6 + r()).toFixed(2)}" rx="7" ry="4" fill="#f9cbd6"/>`;
      for (let i = 0; i < 90; i++){ const x = r() * 620 - 40, y = r() * 250 - 30 - x * .12; blossoms += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(12 + r() * 20).toFixed(0)}" fill="${r() < .5 ? '#fbd6de' : '#f7bfcc'}" opacity="${(.6 + r() * .4).toFixed(2)}"/>`; }
      return city(p, `${promenade(p)}<path d="M-40 60 Q200 110 430 70 Q520 60 600 20" stroke="#6b4f4a" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M180 96 Q260 150 300 210" stroke="#6b4f4a" stroke-width="8" fill="none" stroke-linecap="round"/>${blossoms}<g class="petals">${petals}</g>`); },
  'record-shop': () => { const r = rng(42); let shelves = '', cols = ['#c98e6d', '#e7cfae', '#7c9fb9', '#efe5d6', '#b4687a', '#8fb2c8', '#d9b77c', '#5f7f9c', '#f3e6d4', '#a6b88f'];
      for (let row = 0; row < 3; row++){ const y = 150 + row * 190; shelves += `<rect x="60" y="${y + 150}" width="1000" height="14" fill="#8a6a50"/><rect x="60" y="${y - 6}" width="1000" height="6" fill="#a58468" opacity=".6"/>`;
        for (let x = 70; x < 1040;){ const w = 7 + r() * 9, h = 128 + r() * 18, lean = r() < .06 ? -6 : 0; shelves += `<rect x="${x.toFixed(0)}" y="${(y + 150 - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="${cols[Math.floor(r() * cols.length)]}" transform="rotate(${lean} ${x.toFixed(0)} ${y + 150})"/>`; x += w + 1.5; if (r() < .03){ shelves += `<rect x="${x.toFixed(0)}" y="${y + 16}" width="118" height="118" fill="${cols[Math.floor(r() * cols.length)]}"/><circle cx="${(x + 59).toFixed(0)}" cy="${y + 75}" r="36" fill="#2a2a34" opacity=".85"/><circle cx="${(x + 59).toFixed(0)}" cy="${y + 75}" r="10" fill="#f3e6d4"/>`; x += 124; } } }
      return interior(`<rect width="1600" height="900" fill="url(#rw)"/>
        <rect x="1130" y="110" width="400" height="470" fill="url(#rk)"/><rect x="1130" y="110" width="400" height="470" fill="none" stroke="#f6efe4" stroke-width="16"/><path d="M1330 110 V580 M1130 345 H1530" stroke="#f6efe4" stroke-width="10"/>
        <g opacity=".5">${skyline(19, 560, 30, 150, '#9fb6cb', null).replace(/<rect/g, '<rect clip-path="url(#rc)"')}</g>
        ${shelves}
        <path d="M1130 580 L640 900 H1400 L1530 580Z" fill="#fff3d6" opacity=".28"/>
        <rect y="760" width="1600" height="140" fill="#b89777"/><rect y="760" width="1600" height="8" fill="#d9bd9c"/><g stroke="#a58468" stroke-width="2" opacity=".6">${Array.from({ length:12 }, (_, i) => `<path d="M${i * 150 - 60} 900 L${i * 110 + 150} 768"/>`).join('')}</g>
        <g transform="translate(360,0)"><rect x="-2" y="0" width="4" height="70" fill="#5c4a3c"/><path d="M-46 110 Q0 50 46 110Z" fill="#e9c98d"/><circle cy="118" r="90" fill="#ffe9b8" opacity=".25"/></g>
        <g transform="translate(900,0)"><rect x="-2" y="0" width="4" height="50" fill="#5c4a3c"/><path d="M-46 90 Q0 30 46 90Z" fill="#e9c98d"/><circle cy="98" r="90" fill="#ffe9b8" opacity=".25"/></g>`,
        grad('rw', ['#f6ead9', '#efdcc4', '#e3c9a9']) + grad('rk', ['#a9d2ee', '#e3f1f8', '#fbe9d2']) + `<clipPath id="rc"><rect x="1138" y="118" width="384" height="454"/></clipPath>`); },
  'hospital-rain': () => { const r = rng(9); let win = '';
      for (let i = 0; i < 4; i++){ const x = 70 + i * 250 - i * i * 12, w = 190 - i * 26, y = 150 + i * 30, h = 420 - i * 56; let drops = '';
        for (let k = 0; k < 16; k++) drops += `<line class="rn" style="--d:${(r() * 1.2).toFixed(2)}s" x1="${(x + r() * w).toFixed(0)}" y1="${y - 30}" x2="${(x + r() * w - 14).toFixed(0)}" y2="${y + 40}" stroke="#e4edf5" stroke-width="1.3" opacity=".6"/>`;
        win += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#hk)"/><g clip-path="url(#hc${i})" class="rain">${drops}</g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#f4f7f9" stroke-width="${12 - i * 2}"/><path d="M${x + w / 2} ${y} V${y + h}" stroke="#f4f7f9" stroke-width="${6 - i}"/><path d="M${x} ${y + h + 10} L${x + w} ${y + h + 10} L${x + w + 120} 900 L${x - 160} 900Z" fill="#dbe7f1" opacity=".3"/>`; }
      return interior(`<rect width="1600" height="900" fill="#e9eef2"/>
        <path d="M0 0 H1600 V120 L1010 250 H930 L0 60Z" fill="#f7f9fa"/><path d="M930 250 H1010 V560 H930Z" fill="#cfdae3"/><rect x="950" y="300" width="40" height="260" fill="#b9c8d4"/>
        <path d="M1010 250 L1600 120 V780 L1010 560Z" fill="#dfe7ed"/><path d="M0 60 L930 250 V560 L0 780Z" fill="#e4ebf0"/>
        <path d="M0 780 L930 560 H1010 L1600 780 V900 H0Z" fill="#c7d2db"/><path d="M700 900 L955 560 H985 L1100 900Z" fill="#fff" opacity=".22"/>
        ${win}
        <path d="M1040 470 L1600 540" stroke="#a9b8c6" stroke-width="10" stroke-linecap="round"/><path d="M1040 262 L1600 150" stroke="#fff" stroke-width="5" opacity=".9"/>
        <g fill="#fff" opacity=".9"><path d="M300 78 L560 128 L520 138 L250 90Z"/><path d="M660 150 L800 178 L780 186 L630 158Z"/></g>
        <g transform="translate(1280,560)"><rect width="200" height="16" rx="4" fill="#8fa3b5"/><rect y="-70" width="200" height="60" rx="8" fill="#a9bccb"/><rect x="14" y="16" width="10" height="90" fill="#7b8fa1"/><rect x="176" y="16" width="10" height="90" fill="#7b8fa1"/></g>`,
        grad('hk', ['#4f6885', '#7f96b0', '#a9bccb']) + [0, 1, 2, 3].map(i => `<clipPath id="hc${i}"><rect x="${70 + i * 250 - i * i * 12}" y="${150 + i * 30}" width="${190 - i * 26}" height="${420 - i * 56}"/></clipPath>`).join('')); },
  'stage-finale': () => { let crowd = '', r = rng(64);
      for (let i = 0; i < 34; i++){ const x = i * 50 - 20 + r() * 20, y = 800 + r() * 40, up = r() < .4; crowd += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(24 + r() * 8).toFixed(0)}" fill="#07070d"/><rect x="${(x - 30).toFixed(0)}" y="${(y + 14).toFixed(0)}" width="60" height="120" rx="20" fill="#07070d"/>${up ? `<rect x="${(x + 22).toFixed(0)}" y="${(y - 70).toFixed(0)}" width="5" height="50" rx="2" fill="${r() < .5 ? '#bfe3ff' : '#f8c8da'}" class="tw" style="--d:${(r() * 3).toFixed(1)}s"/>` : ''}`; }
      const cone = (x, tx, c, o) => `<path d="M${x - 12} 60 L${x + 12} 60 L${tx + 170} 760 L${tx - 170} 760Z" fill="${c}" opacity="${o}"/>`;
      return interior(`<rect width="1600" height="900" fill="url(#gk)"/>
        <g class="px far"><rect x="0" y="40" width="1600" height="22" fill="#1d1a2b"/><g stroke="#2b2740" stroke-width="3">${Array.from({ length:40 }, (_, i) => `<path d="M${i * 41} 40 l20 22 l21 -22"/>`).join('')}</g>
        ${[200, 520, 800, 1080, 1400].map(x => `<rect x="${x - 16}" y="56" width="32" height="26" rx="6" fill="#2b2740"/><circle cx="${x}" cy="84" r="9" fill="#fff4f8"/>`).join('')}
        <g style="mix-blend-mode:screen">${cone(200, 520, '#bfa8ff', .16)}${cone(1400, 1080, '#8fd0ff', .16)}${cone(800, 800, '#ffe6f0', .3)}${cone(520, 300, '#ff9fc4', .1)}${cone(1080, 1300, '#ff9fc4', .1)}</g></g>
        <g class="px mid"><rect y="700" width="1600" height="200" fill="url(#gf)"/><rect y="700" width="1600" height="3" fill="#ffd3e6" opacity=".4"/><ellipse cx="800" cy="760" rx="300" ry="34" fill="#ffe6f0" opacity=".2"/>
        <g fill="#14121d"><rect x="150" y="560" width="150" height="150" rx="8"/><rect x="1300" y="560" width="150" height="150" rx="8"/><circle cx="225" cy="635" r="46" fill="#221f31"/><circle cx="1375" cy="635" r="46" fill="#221f31"/></g>
        <g transform="translate(1010,430)"><rect x="-2" y="0" width="5" height="290" fill="#3a3650"/><rect x="-40" y="286" width="84" height="6" rx="3" fill="#3a3650"/><rect x="-26" y="-14" width="34" height="14" rx="7" fill="#57526f" transform="rotate(-24)"/></g></g>
        <g class="px near">${crowd}</g>`,
        grad('gk', ['#0b0a14', '#1b1629', '#3b2c4e']) + grad('gf', ['#2c2440', '#120f1b'])); },
  'empty-room': () => interior(`<rect width="1600" height="900" fill="url(#ew)"/>
        <rect x="1010" y="110" width="420" height="440" fill="url(#ek)"/><g opacity=".6">${skyline(5, 550, 30, 140, '#6a5a78', '#ffd9a0').replace(/<rect/g, '<rect clip-path="url(#ec)"')}</g>
        <rect x="1010" y="110" width="420" height="440" fill="none" stroke="#8b8fa0" stroke-width="16"/><path d="M1220 110 V550" stroke="#8b8fa0" stroke-width="9"/>
        <path d="M960 80 Q990 330 950 600 L1010 600 L1016 80Z" fill="#9a9db0" opacity=".85"/><path d="M1480 80 Q1450 330 1490 600 L1430 600 L1424 80Z" fill="#9a9db0" opacity=".85"/>
        <rect y="640" width="1600" height="260" fill="url(#ef)"/><rect y="640" width="1600" height="4" fill="#a6a9bb" opacity=".5"/>
        <path d="M1010 640 L1430 640 L1300 900 L700 900Z" fill="#f2b58f" opacity=".2"/>
        <g transform="translate(560,470)" fill="none" stroke="#252a3a" stroke-linecap="round" stroke-linejoin="round"><path d="M10 0 V170 M190 0 V170 M10 0 Q100 -24 190 0 M10 56 H190" stroke-width="12"/><path d="M-6 170 H206 L226 194 H-26Z" fill="#2f3548" stroke-width="8"/><path d="M-14 198 V330 M214 198 V330 M30 198 V300 M170 198 V300" stroke-width="12"/></g>
        <g transform="translate(660,612)"><path d="M-52 20 C-58 -64 58 -64 52 20" stroke="#9fb3c8" stroke-width="10" fill="none" stroke-linecap="round"/><rect x="-66" y="6" width="26" height="42" rx="12" fill="#9fb3c8"/><rect x="40" y="6" width="26" height="42" rx="12" fill="#9fb3c8"/><rect x="-60" y="14" width="9" height="26" rx="4" fill="#cfe2f1"/></g>`,
        grad('ew', ['#565d70', '#6f7385', '#7d7f8f']) + grad('ek', ['#6f7fa6', '#d59a8e', '#f3bf8f']) + grad('ef', ['#4f5566', '#343846']) + `<clipPath id="ec"><rect x="1018" y="118" width="404" height="424"/></clipPath>`)
};
const SCENES = {
  'title':{ label:'海与城市 · 清晨', tone:'light' }, 'title-morning':{ label:'海与城市 · 清晨', tone:'light' }, 'title-rain':{ label:'海与城市 · 雨', tone:'light' }, 'title-dusk':{ label:'海与城市 · 傍晚', tone:'dark' }, 'title-night':{ label:'海与城市 · 夜', tone:'dark' },
  'station-dusk':{ label:'海滨车站 · 傍晚', tone:'dark' }, 'record-shop':{ label:'唱片店 · 午后', tone:'light' }, 'hospital-rain':{ label:'医院走廊 · 雨', tone:'light' },
  'summer-night':{ label:'海边步道 · 夏夜', tone:'dark' }, 'stage-finale':{ label:'Live House · 终演', tone:'dark' }, 'seaside-spring':{ label:'海边 · 春天', tone:'light' }, 'empty-room':{ label:'汐的房间 · 黄昏', tone:'dark' }
};
// 正式剧本新增的场景：正式背景到位前，用最接近的现有背景占位（docs/ASSET_TODO.md）
const SCENE_STANDIN = { 'train-dusk':'station-dusk', 'station-piano':'station-dusk', 'street-day':'record-shop', 'seaside-day':'seaside-spring',
  'shio-room':'record-shop', 'hospital-room':'hospital-rain', 'hospital-roof':'hospital-rain', 'backstage':'stage-finale' };
Object.assign(SCENES, { 'train-dusk':{ label:'电车车厢 · 黄昏', tone:'dark' }, 'station-piano':{ label:'车站的旧钢琴', tone:'dark' }, 'street-day':{ label:'商店街 · 白天', tone:'light' },
  'seaside-day':{ label:'海边 · 白天', tone:'light' }, 'shio-room':{ label:'汐的房间', tone:'light' }, 'hospital-room':{ label:'病房', tone:'light' },
  'hospital-roof':{ label:'医院天台', tone:'light' }, 'backstage':{ label:'Live House 后台', tone:'dark' } });
const sceneCache = {};
function sceneMarkup(id){
  if (SCENE_STANDIN[id] && !firstExisting([`assets/bg/bg_${id}.webp`, `assets/bg/bg_${id}.jpg`])) id = SCENE_STANDIN[id];
  const base = id.replace(/^title-.*/, 'title');
  const img = firstExisting([`assets/bg/bg_${id}.webp`, `assets/bg/bg_${id}.jpg`, `assets/bg/bg_${base}.webp`, `assets/bg/bg_${base}.jpg`]);
  if (img) return `<div class="scene-img" style="background-image:url('${img}')"></div>`;
  return sceneCache[id] || (sceneCache[id] = (BUILDERS[id] || BUILDERS.title)());
}

// ---------- 曲目封面（临时，程序绘制）：波纹 = 声音的余韵 ----------
const JACKET_ART = {
  prologue: ['#5b7fae', '#ef9f8d', '#f8d39c'], daily: ['#7fb7d9', '#f3e2c7', '#e7b48f'], rain: ['#4c5f7c', '#8493a8', '#b6a4c9'],
  summer: ['#101a40', '#40397a', '#c26aa0'], finale: ['#141126', '#4a2f5c', '#f0a8c0'], locked: ['#1a2230', '#27313f', '#35404f']
};
function jacketMarkup(stage, index, locked){
  if (!locked){ const img = firstExisting([`assets/jackets/jacket_${stage.id}.webp`, `assets/jackets/jacket_${stage.id}.jpg`]); if (img) return `<img class="jk-img" src="${img}" alt="">`; }
  const id = `j${++sid}`, c = JACKET_ART[locked ? 'locked' : stage.id] || JACKET_ART.prologue, r = rng(index * 97 + 5);
  let rings = ''; for (let i = 1; i <= 7; i++) rings += `<ellipse cx="200" cy="276" rx="${i * 34}" ry="${i * 9}" fill="none" stroke="#fff" stroke-width="${(2.4 - i * .25).toFixed(1)}" opacity="${(.7 - i * .08).toFixed(2)}"/>`;
  let motif = '';
  if (locked) motif = `<text x="200" y="230" text-anchor="middle" font-family="'Noto Serif SC',serif" font-size="96" fill="#fff" opacity=".25">？</text>`;
  else if (index === 0) motif = `<circle cx="200" cy="200" r="46" fill="#fff3d6"/><rect x="0" y="262" width="400" height="138" fill="#3f5788" opacity=".55"/>`;
  else if (index === 1) motif = `<circle cx="200" cy="190" r="92" fill="#22232e"/><circle cx="200" cy="190" r="70" fill="none" stroke="#fff" stroke-width="1" opacity=".3"/><circle cx="200" cy="190" r="52" fill="none" stroke="#fff" stroke-width="1" opacity=".3"/><circle cx="200" cy="190" r="28" fill="#e7b48f"/><circle cx="200" cy="190" r="5" fill="#22232e"/>`;
  else if (index === 2){ for (let i = 0; i < 40; i++){ const x = r() * 420, y = r() * 260; motif += `<line x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x - 12).toFixed(0)}" y2="${(y + 44).toFixed(0)}" stroke="#fff" stroke-width="1.6" opacity="${(.2 + r() * .5).toFixed(2)}"/>`; } motif += `<rect x="0" y="262" width="400" height="138" fill="#2d3b55" opacity=".5"/>`; }
  else if (index === 3){ for (let i = 0; i < 30; i++){ const a = i / 30 * Math.PI * 2, l = 60 + r() * 50; motif += `<line x1="${(200 + Math.cos(a) * 16).toFixed(0)}" y1="${(160 + Math.sin(a) * 16).toFixed(0)}" x2="${(200 + Math.cos(a) * l).toFixed(0)}" y2="${(160 + Math.sin(a) * l).toFixed(0)}" stroke="#ffe6b0" stroke-width="2.4" stroke-linecap="round"/>`; } motif += `<rect x="0" y="262" width="400" height="138" fill="#0c1230" opacity=".6"/>`; }
  else motif = `<path d="M186 0 L214 0 L330 300 L70 300Z" fill="#fff" opacity=".28"/><ellipse cx="200" cy="290" rx="130" ry="20" fill="#fff" opacity=".3"/>`;
  return `<svg class="jk-svg" viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${grad(id, c)}</defs><rect width="400" height="400" fill="url(#${id})"/>${motif}${locked ? '' : rings}
    ${locked ? '' : `<text x="26" y="62" font-family="Georgia,serif" font-style="italic" font-size="46" fill="#fff" opacity=".92">${String(index + 1).padStart(2, '0')}</text><text x="374" y="40" writing-mode="vertical-rl" font-family="'Noto Serif SC',serif" font-weight="600" font-size="23" fill="#fff" letter-spacing="5">${stage.title}</text><text x="26" y="376" font-family="Georgia,serif" font-style="italic" font-size="15" fill="#fff" opacity=".8">Shio</text>`}</svg>`;
}

// ---------- 汐 ----------
// 正式立绘不全时，用「最接近的正式立绘」代替，而不是混入 SVG Rig（同一画面出现两种画风）。
// 顺序：完全一致 → 同服装、其他姿势、同表情 → 同服装同姿势、相近表情 → 同服装其他姿势、相近表情 → 同服装任意一张。
// 只有某套服装一张正式立绘都没有时才使用 Rig。被代替的组合记录在 ShioAssets.spriteFallbacks（缺图清单）。
const EXPR_NEAR = { laugh:['smile'], smile:['neutral', 'laugh'], shy:['smile', 'neutral'], pout:['shy', 'neutral', 'smile'], surprised:['neutral', 'smile'],
  thinking:['neutral', 'listening'], listening:['smile', 'neutral'], sadsmile:['sad', 'smile', 'neutral'], sad:['sadsmile', 'tired', 'teary', 'neutral'],
  teary:['sad', 'sadsmile', 'crying'], crying:['teary', 'sad'], tired:['sad', 'sadsmile', 'neutral'], determined:['neutral', 'smile'], neutral:['smile', 'listening'] };
const POSE_NEAR = { stand:['headphones', 'lean', 'hold'], hold:['stand', 'lean', 'headphones'], lean:['stand', 'hold', 'headphones'], headphones:['stand', 'lean', 'hold'] };
const spriteFallbacks = new Map();
// 立绘按 .png 名字查找（仓库里的原图）；显示时用同名 .webp（tools/sprites/to_webp.py 生成，发行包只带 WebP）
const imgSrc = (p) => { const w = p.replace(/\.png$/, '.webp'); return w !== p && has(w) ? w : p; };
function spriteFile(outfit, pose, expr){
  const p = `assets/characters/shio/shio_${outfit}_${pose}_${expr}.png`;
  return has(p) ? p : null;
}
function resolveSprite(outfit, pose, expr){
  const poses = [pose, ...(POSE_NEAR[pose] || ['stand'])], near = EXPR_NEAR[expr] || ['neutral'];
  const exact = spriteFile(outfit, pose, expr); if (exact) return exact;
  for (const p of poses.slice(1)){ const f = spriteFile(outfit, p, expr); if (f) return f; }
  for (const p of poses) for (const e of near){ const f = spriteFile(outfit, p, e); if (f) return f; }
  // 最后：这套服装里情绪最中性的一张
  for (const e of ['neutral', 'smile', 'listening', 'shy', 'sadsmile', 'determined', 'laugh', 'sad', 'tired', 'teary'])
    for (const p of poses){ const f = spriteFile(outfit, p, e); if (f) return f; }
  const any = [...manifest].find(x => x.startsWith(`assets/characters/shio/shio_${outfit}_`) && /_[a-z]+\.png$/.test(x) && !x.includes('_base') && !x.includes('_face_'));
  if (any) return any;
  // 这套服装还没有任何正式立绘：用最接近的服装代替（病号服 + 开衫 → 日常服），不混入 SVG Rig
  return OUTFIT_STANDIN[outfit] ? resolveSprite(OUTFIT_STANDIN[outfit], pose, expr) : null;
}
const OUTFIT_STANDIN = { hospital:'casual' };
function spriteMarkup(spec){
  const dir = 'assets/characters/shio/', { outfit = 'casual', pose = 'stand', expr = 'neutral' } = spec;
  const base = `${dir}shio_${outfit}_${pose}_base.png`, face = `${dir}shio_${pose}_face_${expr}.png`;
  if (!spriteFile(outfit, pose, expr) && has(base)) return `<img src="${imgSrc(base)}" alt="" draggable="false">${has(face) ? `<img src="${imgSrc(face)}" alt="" draggable="false">` : ''}`;
  const file = resolveSprite(outfit, pose, expr);
  if (!file) return null;   // 这套服装没有任何正式立绘 → 使用 Rig
  const want = `${outfit}_${pose}_${expr}`; if (!file.endsWith(`_${want}.png`)) spriteFallbacks.set(want, file.replace(/^.*shio_|\.png$/g, ''));
  return `<img src="${imgSrc(file)}" alt="" draggable="false">`;
}
function renderSprite(container, spec, opts){
  const art = spriteMarkup(spec);
  container.classList.toggle('is-rig', !art);
  if (art){ root.ShioCharacter.stop(container); container.innerHTML = art; root.ShioMotion?.attach(container); }   // 整张立绘 → 动态化
  else { root.ShioMotion?.detach(container); root.ShioCharacter.render(container, spec, opts); }
}
const cgPath = (id) => firstExisting([`assets/cg/cg_${id}.webp`, `assets/cg/cg_${id}.jpg`]);

// ---------- 配角：黑色人影（占位，正式立绘到位前使用；只有轮廓，用名字和台词区分） ----------
// 店长陈砚舟：肩宽、短发、开衫；主治医生林知衡：修长、长外套；汐的母亲许静禾：齐肩短发、肩线柔和
const NPC_SHAPES = {
  chen:{ head:'M146 70 Q150 18 205 16 Q262 18 262 78 Q266 128 236 160 Q206 184 176 160 Q146 132 146 70 Z', body:'M70 300 Q86 236 160 214 L176 178 L234 178 L248 214 Q326 236 338 300 L350 560 Q356 740 340 900 L64 900 Q50 740 58 560 Z' },
  lin:{ head:'M142 88 Q140 22 206 20 Q272 22 270 90 Q274 146 260 174 L248 148 Q206 184 164 148 L152 174 Q138 146 142 88 Z', body:'M104 300 Q116 238 170 218 L186 184 L226 184 L242 218 Q296 238 308 300 L322 560 L350 900 L62 900 L90 560 Z' },   // 女医生：齐肩短发、白大褂（比男性轮廓窄）
  xu:{ head:'M136 92 Q132 22 206 18 Q280 22 276 94 Q280 170 252 196 L240 160 Q206 188 172 160 L160 196 Q132 170 136 92 Z', body:'M102 310 Q114 244 170 222 L184 184 L228 184 L242 222 Q298 244 310 310 L320 560 Q330 740 316 900 L96 900 Q82 740 92 560 Z' }
};
/** 配角的正式立绘（assets/characters/{id}/，1500×3000、与汐同一比例尺和地面线）：优先站立的平静表情，否则任意一张。没有时用人影 */
const CAST_DEFAULT_OUTFIT = { chen:'shop', lin:'coat', xu:'casual' };
/** 配角的正式立绘（assets/characters/{id}/{id}_{outfit}_{pose}_{expr}.png，1500×3000、与汐同一比例尺和地面线）。
 *  look = { outfit, pose, expr }，缺的组合依次退到：同服装站立同表情 → 同服装同姿势平静 → 同服装站立平静 → 同服装同姿势任意一张 → 同服装任意一张 → 其他服装同表情 → 任意平静 → 任意一张。一张都没有时用人影 */
function npcImage(id, look){
  const dir = `assets/characters/${id}/${id}_`, list = [...manifest].filter(x => x.startsWith(dir) && x.endsWith('.png')).sort();
  if (!list.length) return null;
  const o = (look && look.outfit) || CAST_DEFAULT_OUTFIT[id] || '', p = (look && look.pose) || 'stand', e = (look && look.expr) || 'neutral', f = s => `${dir}${s}.png`;
  return [f(`${o}_${p}_${e}`), f(`${o}_stand_${e}`), f(`${o}_${p}_neutral`), f(`${o}_stand_neutral`)].find(x => list.includes(x))
    || list.find(x => x.startsWith(`${dir}${o}_${p}_`)) || list.find(x => x.startsWith(`${dir}${o}_`))   // 服装比表情更重要：同一场里不换衣服
    || list.find(x => x.endsWith(`_${e}.png`)) || list.find(x => x.endsWith('_stand_neutral.png')) || list[0];
}
function npcMarkup(id, look){
  const img = npcImage(id, look); if (img) return `<img src="${imgSrc(img)}" alt="" draggable="false">`;
  const sh = NPC_SHAPES[id]; if (!sh) return '';
  return `<svg viewBox="0 0 410 900" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><defs><linearGradient id="npcg-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#121826"/><stop offset=".55" stop-color="#0b0f19"/><stop offset="1" stop-color="#07090f" stop-opacity=".2"/></linearGradient></defs>` +
    `<g fill="url(#npcg-${id})"><path d="${sh.body}"/><path d="${sh.head}"/></g></svg>`;
}

root.ShioAssets = { SCENES, has, sceneMarkup, jacketMarkup, renderSprite, cgPath, resolveSprite, npcMarkup, npcImage, imgSrc, get spriteFallbacks(){ return Object.fromEntries(spriteFallbacks); },
  logoPath:() => firstExisting(['assets/logo/shio-logo.png', 'assets/logo/shio-logo.webp']),
  get EXPRESSIONS(){ return root.ShioCharacter.EXPRESSIONS; }, get POSES(){ return root.ShioCharacter.POSES; }, get OUTFITS(){ return root.ShioCharacter.OUTFITS; } };
})(typeof window !== 'undefined' ? window : globalThis);
