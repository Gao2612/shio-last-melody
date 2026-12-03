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
