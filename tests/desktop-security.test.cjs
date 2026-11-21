// 桌面版安全设置的静态检查：防止以后改代码时不小心把加固拿掉。实际效果见 docs/SECURITY.md 的验证方法。
const test = require('node:test'), assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..');
const main = fs.readFileSync(path.join(ROOT, 'desktop/main.cjs'), 'utf8');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

test('页面没有 Node，开启隔离与沙盒，发行版不能打开开发者工具', () => {
  for (const s of ['contextIsolation:true', 'sandbox:true', 'nodeIntegration:false', 'devTools:DEV', 'webSecurity:true']) assert.ok(main.includes(s), s);
});

test('HTML 带内容安全策略：只运行自带脚本，不允许 eval 与外部资源', () => {
  const m = main.match(/const CSP = \[([\s\S]*?)\]\.join/); assert.ok(m, '找不到 CSP');
  const csp = m[1];
  assert.match(csp, /default-src 'none'/); assert.match(csp, /script-src 'self'"/); assert.match(csp, /object-src 'none'/);
  assert.doesNotMatch(csp, /unsafe-eval|https?:|\*/);
  assert.match(main, /headers\.set\('Content-Security-Policy', CSP\)/);
});

test('外网请求、权限请求、新窗口与跳转都被拒绝', () => {
  assert.match(main, /onBeforeRequest\(\{ urls:\['http:\/\/\*\/\*', 'https:\/\/\*\/\*'/);
  assert.match(main, /setPermissionRequestHandler\(\(wc, perm, cb\) => cb\(false\)\)/);
  assert.match(main, /setWindowOpenHandler\(\(\) => \(\{ action:'deny' \}\)\)/);
  assert.match(main, /will-navigate/);
});

test('发行版拒绝调试参数；打包时关闭 Node 入口（fuses）', () => {
  assert.match(main, /'remote-debugging-port'/); assert.match(main, /'inspect'/);
  assert.equal(pkg.build.afterPack, 'build/after-pack.cjs');
  const hook = fs.readFileSync(path.join(ROOT, pkg.build.afterPack), 'utf8');
  for (const f of ['RunAsNode]:false', 'EnableNodeOptionsEnvironmentVariable]:false', 'EnableNodeCliInspectArguments]:false']) assert.ok(hook.includes(f), f);
  assert.ok(!pkg.build.extraMetadata?.shioTestBuild, '发行配置不能带测试包标记');
  assert.ok(!pkg.build.files.some(f => /^(build|tools|tests)\b/.test(f)), '构建脚本与工具不进安装包');
});
