/*
 * 《汐声》日志（主进程）。
 * <用户数据目录>/logs/shio-YYYY-MM-DD.log，保留最近 7 天。渲染进程的错误经 IPC 写入同一个文件。
 * 崩溃转储（minidump）由 Electron 的 crashReporter 保存在 <用户数据目录>/Crashpad，不上传到任何服务器。
 * 玩家反馈问题时，请对方把 logs 文件夹打包发来即可（设置里有「打开日志文件夹」）。日志不包含存档内容。
 */
'use strict';
const path = require('node:path'), fs = require('node:fs');
let dir = null, file = null, day = '';

function open(userData){
  dir = path.join(userData, 'logs');
  try { fs.mkdirSync(dir, { recursive:true }); } catch {}
  try { const list = fs.readdirSync(dir).filter(f => /^shio-\d{4}-\d{2}-\d{2}\.log$/.test(f)).sort(); for (const f of list.slice(0, Math.max(0, list.length - 6))) fs.unlinkSync(path.join(dir, f)); } catch {}
}
function write(scope, ...parts){
  if (!dir) return;
  const now = new Date(), d = now.toISOString().slice(0, 10);
  if (d !== day){ day = d; file = path.join(dir, `shio-${d}.log`); }
  const text = parts.map(p => p instanceof Error ? (p.stack || p.message) : typeof p === 'string' ? p : JSON.stringify(p)).join(' ').slice(0, 8000);
  try { fs.appendFileSync(file, `${now.toISOString()} [${String(scope).slice(0, 24)}] ${text}\n`); } catch {}
}
module.exports = { open, write, get dir(){ return dir; } };
