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
const { app, BrowserWindow, ipcMain, session, Menu, dialog, protocol, net, crashReporter, shell } = require('electron');
const path = require('node:path'), fs = require('node:fs'), { pathToFileURL } = require('node:url');

const ROOT = path.join(__dirname, '..');
const DEV = !app.isPackaged;
const PKG = require(path.join(ROOT, 'package.json')), VERSION = PKG.version;
// 发行版不接受调试参数（远程调试端口能直接操作游戏页面）。主进程的 --inspect 另由打包时的 fuses 关闭（build/after-pack.cjs）。
// 例外：自动化测试包（打包时加 -c.extraMetadata.shioTestBuild=true），只在本地 / 测试中使用。
const DEBUG_SWITCHES = ['remote-debugging-port', 'remote-debugging-pipe', 'remote-allow-origins', 'inspect', 'inspect-brk', 'inspect-port', 'js-flags'];
if (!DEV && !PKG.shioTestBuild && process.argv.slice(1).some(a => DEBUG_SWITCHES.some(s => a === `--${s}` || a.startsWith(`--${s}=`)))){ app.quit(); process.exit(0); }

app.setName('ShioLastMelody');
app.setPath('userData', path.join(app.getPath('appData'), 'ShioLastMelody'));
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');   // 标题 BGM 不需要先点击
const log = require('./log.cjs'); log.open(app.getPath('userData'));
crashReporter.start({ uploadToServer:false });   // 只在本地保存崩溃转储
log.write('app', `启动 ${VERSION} ${process.platform}-${process.arch} electron ${process.versions.electron}${DEV ? '（开发版）' : ''}`);
process.on('uncaughtException', e => { log.write('main', '未捕获的异常', e); });
process.on('unhandledRejection', e => { log.write('main', '未处理的 Promise 拒绝', e); });

// ---------------------------------------------------------------- Steam（必须在 ready 之前）
const steam = require('./steam.cjs');
const ACH = require(path.join(ROOT, 'src/achievements.js'));
if (steam.init({ app, root:ROOT, isPackaged:!DEV, log:log.write, ids:ACH.IDS }) === 'restart'){ app.quit(); process.exit(0); }
app.commandLine.appendSwitch('disable-background-timer-throttling');
if (!app.requestSingleInstanceLock()){ app.quit(); process.exit(0); }

// ---------------------------------------------------------------- app:// 协议
// 游戏从 app://shio/ 加载，而不是 file://：这样可以用 fetch 读取音频文件（file:// 下浏览器禁止），
// 同时只开放游戏目录里的文件（拒绝路径穿越与 desktop/ 目录）。
protocol.registerSchemesAsPrivileged([{ scheme:'app', privileges:{ standard:true, secure:true, supportFetchAPI:true, stream:true, codeCache:true } }]);
const APP_URL = 'app://shio/';
// 内容安全策略：只运行游戏自带的脚本，不加载任何外部资源（外网请求另在下方整体拦截）。
// style 允许内联：界面用 style 属性设置进度条宽度等数值。
const CSP = ["default-src 'none'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "media-src 'self' blob:",
  "font-src 'self' data:", "connect-src 'self'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'", "object-src 'none'"].join('; ');
async function serveApp(req){
  const u = new URL(req.url);
  if (u.host !== 'shio') return new Response('Not found', { status:404 });
  const rel = decodeURIComponent(u.pathname).replace(/^\/+/, '');
  const p = path.normalize(path.join(ROOT, rel || 'index.html'));
  if (!p.startsWith(ROOT + path.sep) || /^(desktop|node_modules|tools|tests)([\\/]|$)/.test(path.relative(ROOT, p))) return new Response('Forbidden', { status:403 });
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) return new Response('Not found', { status:404 });   // asar 内也适用
  const res = await net.fetch(pathToFileURL(p).toString());
  if (!p.endsWith('.html')) return res;
  const headers = new Headers(res.headers); headers.set('Content-Security-Policy', CSP);
  return new Response(res.body, { status:res.status, headers });
}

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
if (winState.fullscreen == null && steam.info.deck) winState.fullscreen = true;   // Steam Deck 默认全屏
let game = null, editor = null;
const webPreferences = (extra) => ({
  preload:path.join(__dirname, 'preload.cjs'), contextIsolation:true, sandbox:true, nodeIntegration:false, devTools:DEV, webSecurity:true,
  backgroundThrottling:false, spellcheck:false, additionalArguments:[`--shio-version=${VERSION}`, `--shio-dev=${DEV ? 1 : 0}`, `--shio-steam-lang=${steam.info.language || ''}`, ...extra]
});
function createGame(){
  const b = winState.bounds || {};
  game = new BrowserWindow({ width:b.width || 1600, height:b.height || 900, x:b.x, y:b.y, minWidth:1280, minHeight:720, useContentSize:true,
    fullscreen:!!winState.fullscreen, backgroundColor:'#0b0f1a', title:'汐声 SHIO · Last Melody', show:false, autoHideMenuBar:true,
    webPreferences:webPreferences(['--shio-window=game']) });
  game.removeMenu();
  game.loadURL(`${APP_URL}index.html`);
  game.once('ready-to-show', () => game.show());
  game.webContents.on('unresponsive', () => log.write('app', '游戏窗口无响应'));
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
  editor.loadURL(`${APP_URL}editor.html`);
  editor.webContents.on('before-input-event', (e, input) => { if (input.type === 'keyDown' && input.key === 'F12') editor.webContents.toggleDevTools(); });
  editor.on('closed', () => { editor = null; });
}

ipcMain.handle('app:quit', () => app.quit());
ipcMain.on('log:write', (e, scope, text) => log.write(`page:${String(scope).slice(0, 16)}`, String(text).slice(0, 8000)));
ipcMain.handle('log:open', () => shell.openPath(log.dir));
steam.register(ipcMain);

// ---------------------------------------------------------------- 联网排行榜（只在主进程里发请求，游戏页面本身仍然断网）
const BOARD = (() => { try { const u = JSON.parse(fs.readFileSync(path.join(ROOT, 'steam/steam.json'), 'utf8')).leaderboardUrl; return u && /^https:\/\//.test(u) || (DEV && /^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(u || '')) ? new URL(u) : null; } catch { return null; } })();
let onlineSession = null;
async function boardFetch(pathname, init){
  if (!BOARD) return { ok:false, code:'DISABLED' };
  onlineSession ||= session.fromPartition('shio-online', { cache:false });
  try {
    const r = await onlineSession.fetch(new URL(pathname, BOARD).toString(), { ...init, signal:AbortSignal.timeout(8000) });
    const j = await r.json().catch(() => ({ ok:false, code:'BAD_RESPONSE' }));
    if (!r.ok) log.write('board', `${pathname} → ${r.status} ${j.code || ''}`);
    return j;
  } catch (e){ log.write('board', `${pathname} 失败：${e.message}`); return { ok:false, code:'NETWORK' }; }
}
ipcMain.handle('board:info', () => ({ enabled:!!BOARD, steam:steam.info.available }));
ipcMain.handle('board:submit', async (e, entry) => {
  if (!BOARD) return { ok:false, code:'DISABLED' };
  const ticket = await steam.webTicket('shio-leaderboard');
  if (!ticket && !DEV) return { ok:false, code:'NO_STEAM' };
  const headers = { 'content-type':'application/json' }; if (ticket) headers['x-steam-ticket'] = ticket; else headers['x-dev-user'] = 'dev-local';
  return boardFetch('/v1/submit', { method:'POST', headers, body:JSON.stringify({ ...entry, name:steam.info.name || entry.name, version:VERSION }) });
});
// 浏览排行榜时也带上身份，服务端据此标出自己的行和名次；票据 9 分钟内复用（服务端缓存 10 分钟）
let boardTicket = null, boardTicketAt = 0;
async function boardIdentity(){
  if (boardTicket && Date.now() - boardTicketAt < 9 * 60000) return boardTicket;
  const t = await steam.webTicket('shio-leaderboard'); if (t){ boardTicket = t; boardTicketAt = Date.now(); }
  return t;
}
ipcMain.handle('board:fetch', async (e, q) => {
  const p = new URLSearchParams({ board:String(q.board || 'total'), category:String(q.category || 'all'), metric:String(q.metric || 'time'), limit:'50' });
  const ticket = BOARD ? await boardIdentity() : null, headers = {};
  if (ticket) headers['x-steam-ticket'] = ticket; else if (DEV) headers['x-dev-user'] = 'dev-local';
  return boardFetch(`/v1/board?${p}`, { method:'GET', headers });
});
app.on('render-process-gone', (e, wc, d) => log.write('crash', `渲染进程结束：${d.reason}（${d.exitCode}）`));
app.on('child-process-gone', (e, d) => log.write('crash', `子进程结束：${d.type} ${d.reason}`));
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
  contents.on('will-navigate', (ev, url) => { if (!url.startsWith(APP_URL)) ev.preventDefault(); });
  contents.setWindowOpenHandler(() => ({ action:'deny' }));
  contents.on('will-attach-webview', ev => ev.preventDefault());
});

app.whenReady().then(() => {
  protocol.handle('app', serveApp);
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
