// 卡册小剧场：每张卡恰好属于一话，解锁条件只读剧情进度
const test = require('node:test'), assert = require('node:assert'), path = require('node:path');
global.window = {};
require(path.join(__dirname, '../src/cards-data.js')); require(path.join(__dirname, '../src/theater-data.js'));
test('every card belongs to exactly one theater episode', () => {
  const ids = window.ShioCards.map(c => c.id), all = window.ShioTheater.flatMap(e => e.cards);
  assert.deepStrictEqual([...all].sort(), [...ids].sort());
  assert.strictEqual(new Set(all).size, all.length);
});
test('unlock conditions are a stage index or an ending', () => {
  for (const e of window.ShioTheater){
    const u = e.unlock;
    assert.ok((Number.isInteger(u.stage) && u.stage >= 0 && u.stage <= 4) || ['happy', 'bad'].includes(u.ending), e.id);
  }
});
test('every episode title has English and Japanese translations', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../tools/i18n/strings.py'), 'utf8');
  for (const e of window.ShioTheater) assert.ok(src.includes(`('${e.title}', `), `小剧场「${e.title}」没有翻译`);
  assert.ok(src.includes("('其他', "), '退路分组「其他」没有翻译');
});
test('URLs written into CSS variables are absolute (url() in a custom property resolves against the stylesheet)', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/app.js'), 'utf8');
  const bad = src.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => /setProperty\('--[\w-]+',\s*`url\(/.test(l) && !/new URL\(/.test(l));
  assert.deepStrictEqual(bad.map(([n]) => n), [], 'CSS 变量里的 url() 要用 new URL(..., document.baseURI) 写成绝对地址');
});
