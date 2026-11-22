/*
 * 《汐声》Steam 接入（主进程）。使用 steamworks.js（MIT）。
 *
 * 配置：steam/steam.json
 *   appId        Steamworks 的 App ID。480 是 Valve 的测试用 App「Spacewar」，正式上架前换成自己的
 *   enabled      false 时完全不加载 Steam（例如做 itch.io 等非 Steam 版本）
 *   overlay      是否启用 Steam 界面（Shift+Tab）。启用时 Electron 需要 in-process-gpu 等开关
 *   requireSteam true 时，不是从 Steam 启动的发行版会通过 Steam 重新启动（restartAppIfNecessary）
 * 从 Steam 启动时，Steam 设置的 SteamAppId 环境变量优先。
 *
 * Steam 没有运行、或者不是 Steam 版本时：所有接口静默无效，游戏照常运行（成就仍在本地记录，下次连上 Steam 时同步）。
 * 注意：init 必须在 app ready 之前调用（Overlay 需要追加命令行开关）。
 */
'use strict';
const path = require('node:path'), fs = require('node:fs');

let client = null, info = { available:false, reason:'未初始化' }, achievementIds = [];

function readConfig(root){
  try { return JSON.parse(fs.readFileSync(path.join(root, 'steam/steam.json'), 'utf8')); } catch { return {}; }
}
/** 返回 'restart' 表示需要退出（Steam 会重新启动游戏） */
function init({ app, root, isPackaged, log, ids }){
  achievementIds = ids || [];
  const cfg = readConfig(root), appId = Number(process.env.SteamAppId || cfg.appId) || 0;
  if (cfg.enabled === false){ info = { available:false, reason:'steam.json 中已停用' }; return null; }
  if (!appId){ info = { available:false, reason:'没有 App ID' }; return null; }
  let sw;
  try { sw = require('steamworks.js'); } catch (e){ info = { available:false, reason:`无法加载 steamworks.js：${e.message}` }; log?.('steam', info.reason); return null; }
  try { if (isPackaged && cfg.requireSteam && sw.restartAppIfNecessary(appId)) return 'restart'; } catch {}
  try {
    client = sw.init(appId);
    info = { available:true, appId, deck:safe(() => client.utils.isSteamRunningOnSteamDeck(), false), language:safe(() => client.apps.currentGameLanguage(), ''), name:safe(() => client.localplayer.getName(), ''), overlay:cfg.overlay !== false };
    if (info.overlay) sw.electronEnableSteamOverlay();
    log?.('steam', `已连接 Steam（App ${appId}${info.deck ? '，Steam Deck' : ''}，语言 ${info.language}）`);
  } catch (e){ client = null; info = { available:false, reason:`Steam 未运行或初始化失败：${e.message || e}` }; log?.('steam', info.reason); }
  return null;
}
const safe = (fn, d) => { try { return fn(); } catch { return d; } };

function register(ipcMain){
  ipcMain.handle('steam:info', () => info);
  ipcMain.handle('steam:unlock', (e, ids) => {
    if (!client || !Array.isArray(ids)) return [];
    const done = [];
    for (const id of ids) if (achievementIds.includes(id) && safe(() => client.achievement.activate(id), false)) done.push(id);
    if (done.length) safe(() => client.stats.store(), false);
    return done;
  });
  ipcMain.handle('steam:presence', (e, key, value) => {
    if (!client || typeof key !== 'string' || key.length > 64) return false;
    return safe(() => { client.localplayer.setRichPresence(key, value == null ? null : String(value).slice(0, 255)); return true; }, false);
  });
  ipcMain.handle('steam:textInput', async (e, description, existing, max) => {
    if (!client) return null;
    try { return await client.utils.showGamepadTextInput(0, 0, String(description || '').slice(0, 64), Math.min(64, max || 12), String(existing || '')); } catch { return null; }
  });
}
/** Web API 票据（联网排行榜用来证明「这是一个真实的 Steam 账号」） */
async function webTicket(identity){
  if (!client) return null;
  try { const t = await client.auth.getAuthTicketForWebApi(identity); return Buffer.from(t.getBytes()).toString('hex'); } catch { return null; }
}
module.exports = { init, register, webTicket, get info(){ return info; } };
