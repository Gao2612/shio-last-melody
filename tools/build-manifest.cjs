#!/usr/bin/env node
// 扫描 assets/ 下的图片与音频（ogg / m4a / mp3 / wav），重写 assets/manifest.js。用法：node tools/build-manifest.cjs
const fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..'), out = [];
(function walk(dir){ for (const f of fs.readdirSync(dir, { withFileTypes:true })){ const p = path.join(dir, f.name); if (f.isDirectory()) walk(p); else if (/\.(png|webp|jpe?g|ogg|m4a|mp3|wav)$/i.test(f.name)) out.push(path.relative(root, p).split(path.sep).join('/')); } })(path.join(root, 'assets'));
out.sort();
const file = path.join(root, 'assets/manifest.js'), src = fs.readFileSync(file, 'utf8');
fs.writeFileSync(file, src.replace(/window\.SHIO_ASSET_MANIFEST = \[[\s\S]*?\];/, `window.SHIO_ASSET_MANIFEST = [${out.map(p => `\n  '${p}'`).join(',')}${out.length ? '\n' : ''}];`));
console.log(`manifest: ${out.length} file(s)`);
