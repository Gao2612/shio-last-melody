/*
 * 《汐声》桌面版主进程（Electron）。
 *
 * 为什么用 Electron：游戏的音画同步以 WebAudio 的 AudioContext 时钟为准。Electron 自带固定版本的 Chromium，
 * 所以 Windows / macOS / Linux 上的音频时钟、输出延迟与输入行为一致；用系统 WebView（如 Tauri）在 macOS / Linux 上是 WebKit，行为各不相同。
 *
 * - 游戏窗口：index.html。默认 1600×900，最小 1280×720；F11 / Alt+Enter 切换全屏，状态会记住。
 * - 存档：<用户数据目录>/save/shio-save.json，原子写入（先写临时文件再改名），上一版保留为 shio-save.bak.json。
 *   用户数据目录：Windows %APPDATA%\ShioLastMelody，macOS ~/Library/Application Support/ShioLastMelody，Linux ~/.config/ShioLastMelody
 * - 安全：不加载任何网络资源（http / https 请求一律拒绝）、禁止页面跳转与新窗口、渲染进程沙箱化、不开放 Node。
 * - 开发版（未打包）另有：谱面编辑器窗口（npm run editor 或游戏设置里的按钮），可直接读写 content/charts/ 并重新构建谱面。
 */
'use strict';
const { app, BrowserWindow, ipcMain, session, Menu, dialog } = require('electron');
const path = require('node:path'), fs = require('node:fs');

const ROOT = path.join(__dirname, '..');
const DEV = !app.isPackaged;
const VERSION = require(path.join(ROOT, 'package.json')).version;

app.setName('ShioLastMelody');
app.setPath('userData', path.join(app.getPath('appData'), 'ShioLastMelody'));
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');   // 标题 BGM 不需要先点击
app.commandLine.appendSwitch('disable-background-timer-throttling');
if (!app.requestSingleInstanceLock()){ app.quit(); process.exit(0); }

// ---------------------------------------------------------------- 存档文件
const SAVE_DIR = path.join(app.getPath('userData'), 'save');
const SAVE = path.join(SAVE_DIR, 'shio-save.json'), BAK = path.join(SAVE_DIR, 'shio-save.bak.json'), WIN = path.join(app.getPath('userData'), 'window.json');
function readJSON(p){ try { const v = JSON.parse(fs.readFileSync(p, 'utf8')); return v && typeof v === 'object' ? v : null; } catch { return null; } }
function writeAtomic(p, text){ fs.mkdirSync(path.dirname(p), { recursive:true }); const tmp = `${p}.tmp`; fs.writeFileSync(tmp, text); fs.renameSync(tmp, p); }
let store = readJSON(SAVE);
if (!store){ store = readJSON(BAK) || {}; if (fs.existsSync(SAVE)) console.warn('存档损坏，已从备份恢复'); }
let lastBackup = 0;
function persist(){
  try {
    if (fs.existsSync(SAVE) && Date.now() - lastBackup > 60000){ fs.copyFileSync(SAVE, BAK); lastBackup = Date.now(); }   // 最多每分钟备份一次
    writeAtomic(SAVE, JSON.stringify(store));
  } catch (e){ console.error('存档写入失败', e); }
}
ipcMain.on('store:getAll', e => { e.returnValue = store; });
ipcMain.on('store:set', (e, k, v) => { if (typeof k === 'string' && typeof v === 'string'){ store[k] = v; persist(); } });
ipcMain.on('store:del', (e, k) => { if (typeof k === 'string'){ delete store[k]; persist(); } });

// ---------------------------------------------------------------- 窗口
const winState = readJSON(WIN) || {};
let game = null, editor = null;
const webPreferences = (extra) => ({
  preload:path.join(__dirname, 'preload.cjs'), contextIsolation:true, sandbox:true, nodeIntegration:false,
  backgroundThrottling:false, spellcheck:false, additionalArguments:[`--shio-version=${VERSION}`, `--shio-dev=${DEV ? 1 : 0}`, ...extra]
});
function createGame(){
  const b = winState.bounds || {};
  game = new BrowserWindow({ width:b.width || 1600, height:b.height || 900, x:b.x, y:b.y, minWidth:1280, minHeight:720, useContentSize:true,
    fullscreen:!!winState.fullscreen, backgroundColor:'#0b0f1a', title:'汐声 SHIO · Last Melody', show:false, autoHideMenuBar:true,
    webPreferences:webPreferences(['--shio-window=game']) });
  game.removeMenu();
  game.loadFile(path.join(ROOT, 'index.html'));
  game.once('ready-to-show', () => game.show());
  game.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11' || (input.alt && input.key === 'Enter')){ e.preventDefault(); setFullscreen(!game.isFullScreen()); }
    if (DEV && input.key === 'F12') game.webContents.toggleDevTools();
  });
  const remember = () => { if (!game || game.isDestroyed()) return; winState.fullscreen = game.isFullScreen(); if (!winState.fullscreen && !game.isMaximized()) winState.bounds = game.getBounds(); try { writeAtomic(WIN, JSON.stringify(winState)); } catch {} };
  game.on('resize', remember); game.on('move', remember); game.on('enter-full-screen', remember); game.on('leave-full-screen', remember);
  game.on('closed', () => { game = null; if (editor && !editor.isDestroyed()) editor.close(); });
}
function setFullscreen(on){ if (game && !game.isDestroyed()) game.setFullScreen(!!on); }
function createEditor(){
  if (!DEV) return;
  if (editor && !editor.isDestroyed()){ editor.focus(); return; }
  editor = new BrowserWindow({ width:1680, height:1000, minWidth:1280, minHeight:720, backgroundColor:'#0b0f18', title:'汐声 · 谱面编辑器', autoHideMenuBar:true, webPreferences:webPreferences(['--shio-window=editor']) });
  editor.removeMenu();
  editor.loadFile(path.join(ROOT, 'editor.html'));
  editor.webContents.on('before-input-event', (e, input) => { if (input.type === 'keyDown' && input.key === 'F12') editor.webContents.toggleDevTools(); });
  editor.on('closed', () => { editor = null; });
}

ipcMain.handle('app:quit', () => app.quit());
ipcMain.handle('win:setFullscreen', (e, on) => setFullscreen(on));
ipcMain.handle('win:isFullscreen', () => !!game && game.isFullScreen());
ipcMain.handle('editor:open', () => createEditor());

// ---------------------------------------------------------------- 谱面文件（仅开发版）
if (DEV){
  const charts = require(path.join(ROOT, 'tools/build-charts.cjs'));
  const NAME = /^[a-z0-9-]+\.(easy|normal|hard)\.chart\.json$/;
  ipcMain.handle('charts:read', (e, name) => {
    if (!NAME.test(name)) throw new Error('非法的谱面文件名');
    const p = path.join(charts.CHART_DIR, name); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
  });
  ipcMain.handle('charts:saveMany', (e, files) => {
    if (!Array.isArray(files) || !files.length || files.length > 3) throw new Error('参数错误');
    for (const f of files){ if (!NAME.test(f.name) || typeof f.text !== 'string' || f.text.length > 2e6) throw new Error('非法的谱面文件'); JSON.parse(f.text); }
    for (const f of files) writeAtomic(path.join(charts.CHART_DIR, f.name), f.text);
    const r = charts.build();
    if (r.ok && game && !game.isDestroyed()) game.webContents.send('charts:updated');
    return { ok:r.ok, problems:r.problems.slice(0, 50) };
  });
}

// ---------------------------------------------------------------- 安全
app.on('web-contents-created', (e, contents) => {
  contents.on('will-navigate', (ev, url) => { if (!url.startsWith('file://')) ev.preventDefault(); });
  contents.setWindowOpenHandler(() => ({ action:'deny' }));
  contents.on('will-attach-webview', ev => ev.preventDefault());
});

app.whenReady().then(() => {
  session.defaultSession.webRequest.onBeforeRequest({ urls:['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] }, (d, cb) => cb({ cancel:!(DEV && d.url.startsWith('devtools')) }));
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(false));
  if (process.platform === 'darwin') Menu.setApplicationMenu(Menu.buildFromTemplate([{ role:'appMenu' }, { role:'editMenu' }, { role:'windowMenu' }]));
  else Menu.setApplicationMenu(null);
  if (process.argv.includes('--editor')){
    if (!DEV){ dialog.showErrorBox('汐声', '谱面编辑器只在开发版中提供。'); app.quit(); return; }
    createEditor();
  } else createGame();
});
app.on('second-instance', () => { const w = game || editor; if (w){ if (w.isMinimized()) w.restore(); w.focus(); } });
app.on('window-all-closed', () => app.quit());
