#!/usr/bin/env node
/*
 * 《汐声》联网排行榜 · 参考服务端（Node 22，无第三方依赖）。
 *
 *   PORT=8787 STEAM_WEB_API_KEY=… STEAM_APP_ID=… node server/leaderboard/server.cjs
 *
 * 身份：客户端用 Steam 的 GetAuthTicketForWebApi('shio-leaderboard') 取得票据，放在 X-Steam-Ticket 头里；
 *       服务端调用 Steam Web API ISteamUserAuth/AuthenticateUserTicket 换出 steamid（每个账号每个榜只保留最好成绩）。
 *       开发时可以设 ALLOW_UNVERIFIED=1，用 X-Dev-User 头代替（绝不要在正式环境打开）。
 * 存储：DATA_FILE（默认 server/leaderboard/data.json），原子写入。玩家规模变大后应换成数据库（接口不变）。
 * 接口：
 *   POST /v1/submit   提交成绩（见 validate.cjs）→ { ok, rank, best }
 *   GET  /v1/board?board=total|stage:<id>&category=all|full|accel&metric=time|score&limit=50 → { rows, me }
 *        （可选带 X-Steam-Ticket：自己的行 me:true，me = 自己的最好名次；票据校验结果缓存 10 分钟）
 *   GET  /v1/health
 * 这是参考实现：部署、HTTPS、备份、监控与隐私政策需要另行准备（docs/RANKING.md）。
 */
'use strict';
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { validate, officialFrom } = require('./validate.cjs');

const ROOT = path.join(__dirname, '..', '..');
const PORT = Number(process.env.PORT) || 8787;
const DATA = process.env.DATA_FILE || path.join(__dirname, 'data.json');
const KEY = process.env.STEAM_WEB_API_KEY || '', APP = process.env.STEAM_APP_ID || '';
const DEV = process.env.ALLOW_UNVERIFIED === '1';
const IDENTITY = 'shio-leaderboard';

function loadOfficial(){
  global.window = globalThis;
  require(path.join(ROOT, 'assets/charts.js')); require(path.join(ROOT, 'src/data.js'));
  const { TimingMap } = require(path.join(ROOT, 'src/timing.js'));
  return officialFrom(globalThis.ShioCharts, globalThis.ShioData.stages, TimingMap);
}
const official = loadOfficial();
let db = { boards:{} };
try { db = JSON.parse(fs.readFileSync(DATA, 'utf8')); } catch {}
function persist(){ const tmp = `${DATA}.tmp`; fs.writeFileSync(tmp, JSON.stringify(db)); fs.renameSync(tmp, DATA); }

// 票据 → { user, exp }：浏览排行榜时同一张票据 10 分钟内不必再向 Steam 校验
const ticketCache = new Map(), TICKET_TTL = 10 * 60000;
const cachedTicket = (req) => { const t = req.headers['x-steam-ticket'], c = t && ticketCache.get(t); return c && c.exp > Date.now() ? c.user : null; };
async function identify(req){
  const ticket = req.headers['x-steam-ticket'];
  if (ticket && KEY && APP){
    const hit = cachedTicket(req); if (hit) return hit;
    const u = `https://api.steampowered.com/ISteamUserAuth/AuthenticateUserTicket/v1/?key=${encodeURIComponent(KEY)}&appid=${encodeURIComponent(APP)}&ticket=${encodeURIComponent(ticket)}&identity=${IDENTITY}`;
    const r = await fetch(u).then(x => x.json()).catch(() => null);
    const p = r && r.response && r.response.params;
    if (p && p.result === 'OK' && !p.vacbanned && !p.publisherbanned){
      const user = `steam:${p.steamid}`;
      if (ticketCache.size > 5000) ticketCache.clear();
      ticketCache.set(ticket, { user, exp:Date.now() + TICKET_TTL });
      return user;
    }
    return null;
  }
  if (DEV && typeof req.headers['x-dev-user'] === 'string') return `dev:${req.headers['x-dev-user'].slice(0, 32)}`;
  return null;
}

/** 每个用户在每个榜、每个分类只保留最好成绩：最短用时与最高得分分别记录（用时榜与得分榜可以来自不同的演奏） */
function record(user, v){
  const b = db.boards[v.board] ||= {}, k = `${user}|${v.category}`, prev = b[k], r = v.row;
  const sc = [prev && prev.score, r.score].filter(Number.isInteger);
  b[k] = { ...(prev || {}), ...r, category:v.category, user, at:Date.now(), timeMs:prev ? Math.min(prev.timeMs, r.timeMs) : r.timeMs, score:sc.length ? Math.max(...sc) : null };
  persist();
  return b[k];
}
function sorted(board, category, metric){
  let list = Object.values(db.boards[board] || {});
  if (category === 'full' || category === 'accel') list = list.filter(r => r.category === category);
  if (metric === 'score') list = list.filter(r => Number.isInteger(r.score)).sort((a, b) => b.score - a.score || a.timeMs - b.timeMs);
  else list.sort((a, b) => a.timeMs - b.timeMs);
  return list;
}
/** 对外的一行：不含用户 id；带上请求者身份时，自己的行标记 me:true */
const shape = (r, i, user) => ({ rank:i + 1, name:r.name || '—', timeMs:r.timeMs, score:r.score ?? null, mode:r.mode, ending:r.ending ?? null, difficulty:r.difficulty ?? null, at:r.at, ...(user ? { me:r.user === user } : {}) });
function rows(board, category, metric, limit, user){ return sorted(board, category, metric).slice(0, limit).map((r, i) => shape(r, i, user)); }
/** 请求者自己在这个榜上的最好名次（不在榜上时为 null） */
function mine(board, category, metric, user){
  if (!user) return null;
  const list = sorted(board, category, metric), i = list.findIndex(r => r.user === user);
  return i < 0 ? null : shape(list[i], i, user);
}

const hits = new Map();
function limited(ip){ const now = Date.now(), h = (hits.get(ip) || []).filter(t => now - t < 60000); h.push(now); hits.set(ip, h); return h.length > 30; }
const send = (res, code, obj) => { res.writeHead(code, { 'content-type':'application/json; charset=utf-8', 'cache-control':'no-store' }); res.end(JSON.stringify(obj)); };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (req.method === 'GET' && url.pathname === '/v1/health') return send(res, 200, { ok:true, verified:!!(KEY && APP), dev:DEV });
    if (req.method === 'GET' && url.pathname === '/v1/board'){
      const board = url.searchParams.get('board') || 'total';
      if (!/^(total|stage:[a-z0-9-]+)$/.test(board)) return send(res, 400, { ok:false, code:'BAD_BOARD' });
      // 身份可选：带了票据就标出自己的行和名次。没有缓存的票据要问 Steam，所以和提交一样限流
      const wantsMe = !!(req.headers['x-steam-ticket'] || (DEV && req.headers['x-dev-user']));
      const user = !wantsMe ? null : cachedTicket(req) || (limited(req.socket.remoteAddress) ? null : await identify(req));
      const category = url.searchParams.get('category') || 'all', metric = url.searchParams.get('metric') || 'time';
      return send(res, 200, { ok:true, rows:rows(board, category, metric, Math.min(100, Number(url.searchParams.get('limit')) || 50), user), me:mine(board, category, metric, user) });
    }
    if (req.method === 'POST' && url.pathname === '/v1/submit'){
      if (limited(req.socket.remoteAddress)) return send(res, 429, { ok:false, code:'RATE_LIMIT' });
      const user = await identify(req); if (!user) return send(res, 401, { ok:false, code:'UNAUTHENTICATED', message:'需要有效的 Steam 票据' });
      let body = ''; for await (const c of req){ body += c; if (body.length > 8192) return send(res, 413, { ok:false, code:'TOO_LARGE' }); }
      let e; try { e = JSON.parse(body); } catch { return send(res, 400, { ok:false, code:'BAD_JSON' }); }
      const v = validate(e, official); if (!v.ok) return send(res, 422, v);
      const best = record(user, v), list = rows(v.board, v.category, 'time', 100000);
      return send(res, 200, { ok:true, best, rank:list.findIndex(r => r.timeMs === best.timeMs) + 1 });
    }
    send(res, 404, { ok:false, code:'NOT_FOUND' });
  } catch (err){ console.error(err); send(res, 500, { ok:false, code:'SERVER_ERROR' }); }
});
if (require.main === module) server.listen(PORT, () => console.log(`leaderboard on :${PORT}（${KEY && APP ? 'Steam 校验' : DEV ? '开发模式：不校验身份' : '未配置 Steam，所有提交都会被拒绝'}）`));
module.exports = { server, rows, mine, record, official };
