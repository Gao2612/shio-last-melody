// 每个素材文件都要在 assets/LICENSES.md 里有来源（精确路径，或 `*`、`{a,b}` 通配的一行）。
// 角色立绘的 WebP 是同名 PNG 的派生（tools/sprites/to_webp.py），跟着 PNG 的登记走。
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..');
const MEDIA = /\.(png|jpe?g|webp|ogg|mp3|wav|svg|woff2?|ttf|otf|mp4|webm)$/i;
const walk = d => fs.readdirSync(path.join(ROOT, d), { withFileTypes:true }).flatMap(e => e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]);
function patterns(){
  const md = fs.readFileSync(path.join(ROOT, 'assets/LICENSES.md'), 'utf8'), out = [];
  for (const line of md.split('\n')){
    const m = line.match(/^\|\s*([^|]+?)\s*\|/); if (!m || !m[1].includes('assets/')) continue;
    for (const raw of m[1].replace(/^（例）/, '').split(/[、，]\s*|,\s*(?![^{]*\})/)){
      const p = raw.trim().replace(/`/g, ''); if (!p.startsWith('assets/')) continue;
      const re = p.replace(/[.+^$()|[\]\\]/g, '\\$&').replace(/\{([^}]+)\}/g, (_, a) => `(${a.split(',').join('|')})`).replace(/\*/g, '[^/]*');
      out.push(new RegExp(`^${re}$`));
    }
  }
  return out;
}
test('assets/ 里的每个素材文件都在 LICENSES.md 登记了来源', () => {
  const pats = patterns(), files = walk('assets').filter(f => MEDIA.test(f));
  const covered = f => pats.some(r => r.test(f)) || (f.startsWith('assets/characters/') && f.endsWith('.webp') && pats.some(r => r.test(f.replace(/\.webp$/, '.png'))));
  const miss = files.filter(f => !covered(f));
  assert.deepStrictEqual(miss, [], `没有登记来源的素材：\n${miss.slice(0, 30).join('\n')}`);
});

// 汐的站姿立绘必须和 shio_casual_stand_neutral 同一画布（换服装、换表情时人物不跳动）；新交付的立绘尺寸不对会在这里报出来
test('汐的每张站姿立绘 PNG 都和 casual_stand_neutral 同一画布尺寸', () => {
  const size = f => { const b = fs.readFileSync(path.join(ROOT, f)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  const dir = 'assets/characters/shio', ref = size(`${dir}/shio_casual_stand_neutral.png`);
  const off = fs.readdirSync(path.join(ROOT, dir)).filter(f => /^shio_[a-z0-9]+_stand_[a-z]+\.png$/.test(f)).map(f => [f, size(`${dir}/${f}`)]).filter(([, s]) => s[0] !== ref[0] || s[1] !== ref[1]);
  assert.deepStrictEqual(off.map(([f, s]) => `${f} ${s.join('×')}`), [], `应为 ${ref.join('×')}`);
});

// 手写插曲的段落起始小节（docs/music/claude/README.md 每首的「bars:[…]」）必须和 src/data.js 一致——换进游戏时谱面按这些小节分段
test('手写插曲的段落起始小节与 src/data.js 的 bars 一致', () => {
  require('../src/rules.js'); require('../src/data.js');
  const D = globalThis.ShioData || globalThis.window?.ShioData, md = fs.readFileSync(path.join(ROOT, 'docs/music/claude/README.md'), 'utf8');
  let n = 0;
  for (const line of md.split('\n')){
    const m = line.match(/^- `interlude-(\d)_hand\.ogg`.*?bars:\[([\d,\s]+)\]/); if (!m) continue;
    const d = D.interludes[`I-${m[1]}`]; assert.ok(d, `I-${m[1]} 不在 data.js`); n++;
    assert.deepStrictEqual(m[2].split(',').map(Number), d.bars, `I-${m[1]} 的段落起始小节和 data.js 不一致`);
  }
  assert.ok(n >= 6, `README 里只找到 ${n} 首手写插曲的段落说明`);
});

// 2026-12-10：music-skill 版（*_ms.ogg）只换渲染、不改结构——时长必须和手写原稿一致（插曲的谱面长度、BGM 的循环点都按原稿算），
// 换进 assets/ 时不用再改 data.js。时长从 Ogg Vorbis 的最后一页读（granule ÷ 采样率），不依赖其他库。
const oggSeconds = rel => {
  const b = fs.readFileSync(path.join(ROOT, rel)), id = b.indexOf('\x01vorbis'), last = b.lastIndexOf('OggS');
  assert.ok(id >= 0 && last >= 0, `${rel} 不是 Ogg Vorbis`);
  return Number(b.readBigInt64LE(last + 6)) / b.readUInt32LE(id + 12);
};
test('music-skill 版与手写原稿一一对应、时长一致', () => {
  const dir = 'docs/music/claude', files = fs.readdirSync(path.join(ROOT, dir));
  const src = files.filter(f => /_hand\.ogg$/.test(f) || f === 'bgm_daily_v2.ogg');
  assert.ok(src.length >= 13, `只找到 ${src.length} 首手写曲`);
  for (const f of src){
    const ms = f.replace(/\.ogg$/, '_ms.ogg');
    assert.ok(files.includes(ms), `${f} 缺少 music-skill 版 ${ms}`);
    const a = oggSeconds(`${dir}/${f}`), b = oggSeconds(`${dir}/${ms}`);
    assert.ok(Math.abs(a - b) < 0.05, `${ms} 时长 ${b.toFixed(3)} s，原稿 ${a.toFixed(3)} s`);
  }
});

// 2026-12-10：舞台不能被焦点滚动（1366×768 下结算之后进剧情，画面曾整体上移 123px、顶栏出屏）
test('舞台是 overflow:clip，切换画面时滚动位置清零', () => {
  const css = fs.readFileSync(path.join(ROOT, 'src/styles.css'), 'utf8'), js = fs.readFileSync(path.join(ROOT, 'src/app.js'), 'utf8');
  assert.match(css, /\.stage\{overflow:clip\}/);
  assert.match(js, /function show\(name\)\{[\s\S]{0,600}stageEl\.scrollTop = 0/);
});
