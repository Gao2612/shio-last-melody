#!/usr/bin/env node
/*
 * 嵌入字体：从 @fontsource 包复制游戏用到的字重（woff2），生成 assets/fonts/fonts.css。
 *   Noto Serif SC 400 / 600（标题、台词）　Noto Sans SC 400 / 500（界面）
 * 授权：SIL Open Font License 1.1（可商用、可嵌入、可再发布），许可证全文复制到 assets/fonts/OFL-*.txt。
 * 字体按 unicode-range 拆成约 100 个小文件，只有画面上实际出现的字符所在的分片才会被载入。
 * 用法：node tools/build-fonts.cjs（npm run fonts）
 */
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'assets/fonts');
const SPECS = [['noto-serif-sc', 'Noto Serif SC', [400, 600]], ['noto-sans-sc', 'Noto Sans SC', [400, 500]]];
fs.rmSync(OUT, { recursive:true, force:true }); fs.mkdirSync(OUT, { recursive:true });
let css = '/* 由 tools/build-fonts.cjs 生成。SIL Open Font License 1.1，见同目录 OFL-*.txt */\n', files = 0, bytes = 0;
for (const [pkg, family, weights] of SPECS){
  const dir = path.join(ROOT, 'node_modules/@fontsource', pkg);
  if (!fs.existsSync(dir)){ console.error(`缺少 @fontsource/${pkg}，请先 npm install`); process.exit(1); }
  fs.copyFileSync(path.join(dir, 'LICENSE'), path.join(OUT, `OFL-${pkg}.txt`));
  for (const w of weights){
    const src = fs.readFileSync(path.join(dir, `${w}.css`), 'utf8');
    for (const block of src.split('@font-face').slice(1)){
      const m = block.match(/url\(\.\/files\/([^)]+\.woff2)\)/), r = block.match(/unicode-range:\s*([^;]+);/);
      if (!m) continue;
      fs.copyFileSync(path.join(dir, 'files', m[1]), path.join(OUT, m[1])); files++; bytes += fs.statSync(path.join(OUT, m[1])).size;
      css += `@font-face{font-family:'${family}';font-style:normal;font-display:swap;font-weight:${w};src:url(./${m[1]}) format('woff2');${r ? `unicode-range:${r[1].trim()};` : ''}}\n`;
    }
  }
}
fs.writeFileSync(path.join(OUT, 'fonts.css'), css);
console.log(`fonts: ${files} 个文件，${(bytes / 1048576).toFixed(1)} MB → assets/fonts/`);
