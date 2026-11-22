/*
 * 剧情文本的稳定编号：已读记录与「已读快进」用它来认出读过的台词（规则与取舍见 docs/STORY_SCRIPT.md「已读与快进」）。
 *
 *   编号 = 场景名 + '#' + SHA-1(说话人 + 换行 + 文本) 的前 8 位十六进制，例如 1-3#5d0c2a9e
 *   选项的「文本」是各项文字按顺序连起来；旁白的说话人记作 narr。
 *   同一场景里完全相同的句子（或极少见的哈希碰撞）按出现顺序加 .2 .3 …：1-3#5d0c2a9e.2
 *
 * 编号只取决于这一句本身和它所在的场景：在别处插入、删除、调换台词都不会改变它；
 * 改动这一句的文字或说话人、把它移到别的场景，它就成了新的一句（变回未读）。
 * 路线标记（〔男〕〔女〕）、表情、录音标记不参与编号。
 */
'use strict';
const crypto = require('node:crypto');

const TEXT_EVENTS = new Set(['say', 'narr', 'choice']);
const ID_RE = /^[a-z0-9-]+#[0-9a-f]{8}(?:\.\d+)?$/;

function source(e){
  if (e.t === 'choice') return `choice\n${e.options.map(o => o.text).join('\n')}`;
  return `${e.t === 'narr' ? 'narr' : e.who}\n${e.text}`;
}
const hash = (s) => crypto.createHash('sha1').update(s, 'utf8').digest('hex').slice(0, 8);

/** 给一个场景的事件（按出现顺序）里的 say / narr / choice 写上 id；返回同一个数组 */
function assignIds(scene, events){
  const seen = new Map();
  for (const e of events){
    if (!TEXT_EVENTS.has(e.t)) continue;
    const h = hash(source(e)), n = (seen.get(h) || 0) + 1;
    seen.set(h, n);
    e.id = `${scene}#${h}${n > 1 ? `.${n}` : ''}`;
  }
  return events;
}

module.exports = { assignIds, TEXT_EVENTS, ID_RE };
