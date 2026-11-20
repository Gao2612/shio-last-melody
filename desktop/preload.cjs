/*
 * 《汐声》桌面版 preload：只向页面暴露下面这些函数（contextIsolation + sandbox，页面里没有 Node）。
 *   shioDesktop.store   —— 存档（同步读取全部、异步写入；主进程写成文件）
 *   shioDesktop.quit / setFullscreen / isFullscreen / log / openLogFolder
 *   shioDesktop.steam   —— Steam（成就、Rich Presence、屏幕键盘）；没有 Steam 时 info().available = false
 *   shioDesktop.openEditor / charts —— 仅开发版
 */
'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const arg = (k) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : ''; };
const dev = arg('shio-dev') === '1';

const api = {
  isDesktop:true, isDev:dev, version:arg('shio-version'), steamLanguage:arg('shio-steam-lang'), platform:process.platform, window:arg('shio-window'),
  quit:() => ipcRenderer.invoke('app:quit'),
  setFullscreen:(on) => ipcRenderer.invoke('win:setFullscreen', !!on),
  isFullscreen:() => ipcRenderer.invoke('win:isFullscreen'),
  store:{
    getAll:() => ipcRenderer.sendSync('store:getAll'),
    set:(k, v) => ipcRenderer.send('store:set', String(k), String(v)),
    del:(k) => ipcRenderer.send('store:del', String(k))
  },
  onChartsUpdated:(fn) => { ipcRenderer.on('charts:updated', () => fn()); },
  log:(scope, text) => ipcRenderer.send('log:write', String(scope), String(text)),
  openLogFolder:() => ipcRenderer.invoke('log:open'),
  board:{
    info:() => ipcRenderer.invoke('board:info'),
    submit:(entry) => ipcRenderer.invoke('board:submit', entry),
    fetch:(q) => ipcRenderer.invoke('board:fetch', q)
  },
  steam:{
    info:() => ipcRenderer.invoke('steam:info'),
    unlock:(ids) => ipcRenderer.invoke('steam:unlock', ids),
    presence:(key, value) => ipcRenderer.invoke('steam:presence', key, value),
    textInput:(description, existing, max) => ipcRenderer.invoke('steam:textInput', description, existing, max)
  }
};
if (dev){
  api.openEditor = () => ipcRenderer.invoke('editor:open');
  api.charts = { available:true, read:(name) => ipcRenderer.invoke('charts:read', name), saveMany:(files) => ipcRenderer.invoke('charts:saveMany', files) };
}
contextBridge.exposeInMainWorld('shioDesktop', api);
