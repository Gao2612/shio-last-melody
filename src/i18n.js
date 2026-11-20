/*
 * 《汐声》多语言 · V0.5
 *
 * 源语言是简体中文，键就是中文原文（gettext 方式）：翻译表 src/lang/{lang}.js 把原文映射到译文。
 * - t(原文, 变量)：代码中显式翻译。原文里的 {name} 是占位符。
 * - 自动翻译：非中文语言下，用 MutationObserver 监视 #stage，插入的文本节点与 title / aria-label / placeholder 属性
 *   若与某条原文完全一致就替换；带数字的文本用「模式键」匹配（例如「第 {n} 天」匹配「第 95 天」）。
 *   所以界面代码大多可以继续直接写中文，只有逐字显示的台词、被 HTML 标签切开的句子和 Canvas 文字需要显式 t()。
 * - 切换语言 = 保存设置并重新载入页面（进度已自动保存），避免已渲染内容出现新旧语言混杂。
 * - 缺少的译文回退到中文原文，并记录在 ShioI18n.missing（开发用；tools/i18n-check.cjs 会列出）。
 *
 * 语言的决定顺序：设置中选择的语言 → Steam 客户端的游戏语言 → 系统语言 → 简体中文。
 */
(function(root){
'use strict';
const LANGS = { 'zh-CN':'简体中文', 'zh-TW':'繁體中文', 'ja':'日本語', 'en':'English' };
const STEAM = { schinese:'zh-CN', tchinese:'zh-TW', japanese:'ja', english:'en' };
const NUM = new Set(['n', 'a', 'b', 'p', 'ms', 'v', 'time']);
const CJK = /[㐀-鿿　-〿＀-￯]/;
const packs = root.ShioLang = root.ShioLang || {};
let lang = 'zh-CN', dict = null, patterns = [];
const missing = new Set(), outputs = new Set();

function pick(saved){
  const cands = [saved, STEAM[root.shioDesktop && root.shioDesktop.steamLanguage], ...((root.navigator && root.navigator.languages) || [])];
  for (const c of cands){
    if (!c) continue;
    if (LANGS[c]) return c;
    const l = String(c).toLowerCase();
    if (l.startsWith('zh')) return /tw|hk|mo|hant/.test(l) ? 'zh-TW' : 'zh-CN';
    if (l.startsWith('ja')) return 'ja';
    if (l.startsWith('en')) return 'en';
  }
  return 'zh-CN';
}
function compile(d){
  const out = [];
  for (const [src, dst] of Object.entries(d)){
    if (!/\{\w+\}/.test(src)) continue;
    // 数字类占位符（n a b p ms v time）只匹配数字 / 时刻，避免「第{n}天」吞掉「第一章……天」
    const names = [], re = new RegExp('^' + src.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\w+)\}/g, (m, k) => { names.push(k); return NUM.has(k) ? '([0-9+\\-][0-9.,:+\\-%/ ]*?)' : '(.+?)'; }) + '$');
    out.push({ re, names, dst });
  }
  return out;
}
function fill(s, vars){ return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : s; }
/** 显式翻译 */
function t(src, vars){
  if (src == null) return '';
  src = String(src);
  if (!dict) return fill(src, vars);
  const hit = dict[src];
  if (hit != null){ const out = fill(hit, vars); for (const piece of out.split(/<[^>]+>/)) if (piece.trim()) outputs.add(piece.trim()); return out; }   // 登记译文（含被标签切开的片段），自动翻译时不再当作原文
  if (CJK.test(src)) missing.add(src);
  return fill(src, vars);
}
/** 查找一段文本：完全一致 → 模式键（捕获的值递归翻译） */
function lookup(s, depth = 0){
  const hit = dict[s]; if (hit != null) return hit;
  if (!CJK.test(s)) return s;
  for (const p of patterns){
    const m = s.match(p.re); if (!m) continue;
    const v = {}; p.names.forEach((k, i) => { const x = m[i + 1]; v[k] = depth < 2 && CJK.test(x) ? (lookup(x, depth + 1) ?? x) : x; });
    return fill(p.dst, v);
  }
  return null;
}
/** 由全角空格或逗号连接的短语：每一段都有译文时才逐段翻译 */
const JOIN = [['\u3000', '  '], ['，', ', '], ['、', ', ']];
function bySeparator(s){
  for (const [sep, glue] of JOIN){
    if (!s.includes(sep)) continue;
    const parts = s.split(sep).map(x => x.trim()).filter(Boolean); if (parts.length < 2) continue;
    const out = parts.map(x => lookup(x)); if (out.every(x => x != null)) return out.join(lang === 'ja' || lang === 'zh-TW' ? sep : glue);
  }
  return null;
}
/** 自动翻译一段完整文本（找不到返回 null） */
function auto(text){
  if (!dict || !text || !CJK.test(text)) return null;
  const s = text.trim(); if (!s) return null;
  if (outputs.has(s)) return null;   // 是自己刚写入的译文（日文、繁体也含汉字），不再处理
  let out = lookup(s);
  if (out == null) out = bySeparator(s);
  if (out == null){ missing.add(s); return null; }
  outputs.add(out.trim()); if (outputs.size > 5000) outputs.clear();
  return text.replace(s, out);
}
const ATTRS = ['title', 'aria-label', 'placeholder', 'alt'];
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA']);
function translateNode(node){
  if (!dict) return;
  if (node.nodeType === 3){ if (node.parentElement && node.parentElement.closest('[data-no-i18n]')) return; const r = auto(node.nodeValue); if (r != null && r !== node.nodeValue) node.nodeValue = r; return; }
  if (node.nodeType !== 1 || SKIP.has(node.tagName) || node.closest('[data-no-i18n]')) return;
  for (const a of ATTRS){ const v = node.getAttribute(a); if (v){ const r = auto(v); if (r != null && r !== v) node.setAttribute(a, r); } }
  for (const ch of node.childNodes) translateNode(ch);
}
function observe(el){
  if (!dict || !el || !root.MutationObserver) return;
  translateNode(el);
  new MutationObserver(list => {
    for (const m of list){
      if (m.type === 'childList') m.addedNodes.forEach(translateNode);
      else if (m.type === 'characterData') translateNode(m.target);
      else if (m.type === 'attributes') translateNode(m.target);
    }
  }).observe(el, { subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:ATTRS });
}
function use(l){
  lang = LANGS[l] ? l : 'zh-CN';
  dict = lang === 'zh-CN' ? null : (packs[lang] || {});
  patterns = dict ? compile(dict) : [];
  if (root.document){ root.document.documentElement.lang = lang; }
  return lang;
}

const api = { LANGS, t, auto, use, pick, observe, translateNode, get lang(){ return lang; }, get missing(){ return [...missing]; }, get active(){ return !!dict; } };
root.ShioI18n = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
