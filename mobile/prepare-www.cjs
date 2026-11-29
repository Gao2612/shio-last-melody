// 安卓测试版：把游戏的网页部分复制到 mobile/www（Capacitor 的 webDir）。
// 只复制运行需要的文件：index.html、src（不含谱面编辑器）、assets。桌面版专用的 desktop/、steam/ 不进安卓包。
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(__dirname, 'www');
const SKIP = new Set([path.join(ROOT, 'src', 'editor')]);
// 立绘只带 WebP（tools/sprites/to_webp.py 生成）；PNG 原图留在仓库里，不进安装包
const CHARS = path.join(ROOT, 'assets', 'characters') + path.sep;
const skipFile = (p) => p.startsWith(CHARS) && p.endsWith('.png');

fs.rmSync(OUT, { recursive:true, force:true });
fs.mkdirSync(OUT, { recursive:true });
let files = 0, bytes = 0;
function copy(from, to){
  if (SKIP.has(from)) return;
  const st = fs.statSync(from);
  if (st.isDirectory()){ fs.mkdirSync(to, { recursive:true }); for (const n of fs.readdirSync(from)) if (!n.startsWith('.')) copy(path.join(from, n), path.join(to, n)); return; }
  if (skipFile(from)) return;
  fs.copyFileSync(from, to); files++; bytes += st.size;
}
for (const p of ['index.html', 'src', 'assets']) copy(path.join(ROOT, p), path.join(OUT, p));
console.log(`www：${files} 个文件，${(bytes / 1048576).toFixed(1)} MB`);
