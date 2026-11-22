// 安卓测试版（mobile/）的静态检查：防止以后改代码时不小心让 APK 漏文件、带上开发工具，或返回键失效。说明见 docs/ANDROID.md。
const test = require('node:test'), assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), read = p => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');   // Windows 检出时是 CRLF
const pkg = JSON.parse(read('package.json'));

test('游戏内版本号与 package.json 一致（APK 的 versionName 也取自 package.json）', () => {
  assert.match(read('src/app.js'), new RegExp(`const VERSION = '${pkg.version.replace(/\./g, '\\.')}'`));
  const gradle = read('mobile/android/app/build.gradle');
  assert.match(gradle, /rootProject\.file\('\.\.\/\.\.\/package\.json'\)/);
  assert.match(gradle, /versionName shioPkg\.version/);
});

test('Capacitor 配置：网页目录为 www，appId 与桌面版相同', () => {
  const cap = JSON.parse(read('mobile/capacitor.config.json'));
  assert.equal(cap.webDir, 'www');
  assert.equal(cap.appId, pkg.build.appId);
  assert.equal(cap.android.allowMixedContent, false);
});

test('www 只复制运行需要的文件：不含谱面编辑器、桌面版与 Steam 代码', () => {
  const prep = read('mobile/prepare-www.cjs');
  assert.match(prep, /\['index\.html', 'src', 'assets'\]/);
  assert.match(prep, /path\.join\(ROOT, 'src', 'editor'\)/);
  assert.doesNotMatch(prep, /'desktop'|'steam'/);
  for (const p of ['index.html', 'src', 'assets']) assert.ok(fs.existsSync(path.join(ROOT, p)), p);
  assert.match(read('mobile/.gitignore'), /^www\/$/m);
});

test('横屏、全屏、屏幕常亮；返回键交给游戏，标题画面退到后台', () => {
  assert.match(read('mobile/android/app/src/main/AndroidManifest.xml'), /android:screenOrientation="sensorLandscape"/);
  const act = read('mobile/android/app/src/main/java/com/shioproject/lastmelody/MainActivity.java');
  for (const s of ['FLAG_KEEP_SCREEN_ON', 'WindowInsetsCompat.Type.systemBars()', 'window.shioBack', 'moveTaskToBack(true)']) assert.ok(act.includes(s), s);
  const app = read('src/app.js');
  assert.match(app, /if \(ANDROID\) window\.shioBack = \(\) => \{/);
  assert.match(app, /\$\('btnEditor'\)\.hidden = \(!!DESK && !DESK\.openEditor\) \|\| ANDROID;/);
});

test('CI 构建 APK 并附到 Release', () => {
  const wf = read('.github/workflows/desktop.yml');
  assert.match(wf, /\n  android:\n/);
  assert.match(wf, /\.\/gradlew assembleDebug/);
  assert.match(wf, /needs: \[build, android\]/);
  assert.match(wf, /dist\/\*\.apk/);
});
