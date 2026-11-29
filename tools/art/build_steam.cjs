// Deterministic export/layout of AI key art and outline logos. No generated UI.
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp');
const ROOT = path.resolve(__dirname, '../..'), OUT = path.join(ROOT, 'docs/art/steam');
const source = path.join(OUT, 'source/key-visual.png');
const logo = path.join(ROOT, 'assets/logo/shio-logo-vector.svg');
const stacked = path.join(ROOT, 'assets/logo/shio-logo-stacked.svg');
const specs = [
  ['header_capsule', 920, 430, false], ['small_capsule', 462, 174, false],
  ['main_capsule', 1232, 706, false], ['vertical_capsule', 748, 896, true],
  ['library_capsule', 600, 900, true], ['library_header', 920, 430, false],
  ['library_hero', 3840, 1240, null],
];
(async () => {
  fs.mkdirSync(OUT, { recursive:true });
  const meta = await sharp(source).metadata();
  for (const [name, w, h, vertical] of specs){
    // Keep Shio's face at the right in wide crops, centred in vertical crops.
    let art = sharp(source);
    if (vertical){
      const cw = Math.round(meta.height * w / h), left = Math.min(meta.width-cw, Math.round(meta.width*.74-cw/2));
      art = art.extract({ left:Math.max(0,left), top:0, width:cw, height:meta.height });
    } else if (name === 'library_hero'){
      art = art.extract({ left:0, top:0, width:meta.width, height:Math.round(meta.width*h/w) });
    }
    let canvas = await art.resize(w, h, { fit:'cover', position:'attention' }).png().toBuffer();
    if (vertical !== null){
      const shade = Buffer.from(`<svg width="${w}" height="${h}"><defs><linearGradient id="s" x2="${vertical?'0':'1'}" y2="${vertical?'1':'0'}"><stop stop-color="#13243e" stop-opacity="${vertical?0:.57}"/><stop offset="1" stop-color="#13243e" stop-opacity="${vertical?.85:0}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#s)"/></svg>`);
      const lw = Math.round(w*(vertical?.94:.58));
      const lb = await sharp(vertical?stacked:logo).resize({ width:lw }).png().toBuffer();
      const lm = await sharp(lb).metadata();
      canvas = await sharp(canvas).composite([{ input:shade }, { input:lb, left:Math.round(w*(vertical?.03:.025)), top:vertical?h-lm.height-Math.round(h*.025):Math.round((h-lm.height)/2) }]).png().toBuffer();
    }
    fs.writeFileSync(path.join(OUT, `${name}.png`), canvas);
  }
  await sharp(logo).resize({ width:1280 }).png().toFile(path.join(OUT, 'library_logo.png'));
  await sharp(logo).resize({ width:2400 }).png().toFile(path.join(ROOT, 'assets/logo/shio-logo-vector.png'));
  console.log('Exported 4 store capsules, 4 library images and transparent logo PNG.');
})();
