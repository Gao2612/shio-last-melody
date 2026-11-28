// 《汐声》音乐试听：只读打包进来的 tracks/，不联网
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path'), fs = require('fs');
const TRACKS = path.join(__dirname, 'tracks');
ipcMain.handle('list', () => JSON.parse(fs.readFileSync(path.join(TRACKS, 'tracks.json'), 'utf8')));
ipcMain.handle('read', (_e, name) => {
  const f = path.join(TRACKS, path.basename(String(name)));
  const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
});
app.whenReady().then(() => {
  const w = new BrowserWindow({ width:980, height:720, minWidth:760, minHeight:560, backgroundColor:'#0d1220', autoHideMenuBar:true, title:'汐声 音乐试听',
    webPreferences:{ preload:path.join(__dirname, 'preload.js'), contextIsolation:true, sandbox:true, nodeIntegration:false } });
  w.loadFile(path.join(__dirname, 'index.html'));
});
app.on('window-all-closed', () => app.quit());
