// 逐帧录制 tools/pv/*.html：每帧调用页面的 render(t) 再截图，最后用 FFmpeg 合成 H.264 MP4 并配上音乐。
// 用法：node tools/pv/record.cjs <页面.html> <输出.mp4> <音乐文件> <音乐起点秒> [秒数=15] [fps=30]
// 页面里的 play.png（演奏画面）请先放在页面旁边（脚本会从预览截图复制一张，见 README）。
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs'), os = require('os'), http = require('http'), { execFileSync } = require('child_process');
const [page_, out, music, from = '0', dur = '15', fps = '30'] = process.argv.slice(2);
(async () => {
  const frames = fs.mkdtempSync(path.join(os.tmpdir(), 'pv-')), N = Math.round(Number(dur) * Number(fps));
  // 用本地 HTTP 打开（file:// 下 WebGL 不能读取图片，人物动画用的网格变形需要）
  const REPO = path.join(__dirname, '..', '..'), TYPES = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.webp':'image/webp', '.jpg':'image/jpeg', '.woff2':'font/woff2', '.svg':'image/svg+xml' };
  const server = http.createServer((q, r) => { const f = path.join(REPO, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(REPO) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type':TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({ args:['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await browser.newPage({ viewport:{ width:1920, height:1080 }, deviceScaleFactor:1 });
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') process.stderr.write(`[page] ${m.text()}\n`); }); p.on('pageerror', e => process.stderr.write(`[page] ${e}\n`));
  await p.goto(`http://127.0.0.1:${server.address().port}/${path.relative(REPO, path.resolve(page_)).split(path.sep).join('/')}`);
  await p.waitForFunction(() => window.ready !== false, null, { timeout:30000 }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
  for (let i = 0; i < N; i++){
    await p.evaluate(t => window.render(t), i / Number(fps));
    await p.screenshot({ path:path.join(frames, `f${String(i).padStart(4, '0')}.png`) });
    if (i % 60 === 0) process.stderr.write(`frame ${i}/${N}\n`);
  }
  await browser.close(); server.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', fps, '-i', path.join(frames, 'f%04d.png'), '-ss', from, '-t', dur, '-i', music,
    '-af', `afade=t=in:st=0:d=0.4,afade=t=out:st=${Number(dur) - 1.2}:d=1.2`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium',
    '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio:'inherit' });
  fs.rmSync(frames, { recursive:true, force:true });
  console.log('wrote', out);
})().catch(e => { console.error(e); process.exit(1); });
