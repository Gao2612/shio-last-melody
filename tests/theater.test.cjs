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
