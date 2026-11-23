// Release 附件的静态检查：完整剧本（Word）由 tools/story/export_docx.py 在发布时导出并附上。说明见 docs/RELEASE.md。
const test = require('node:test'), assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), read = p => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');   // Windows 检出时是 CRLF

test('发布时导出完整剧本，文件名落在 Release 附件的匹配范围内', () => {
  const wf = read('.github/workflows/desktop.yml');
  assert.match(wf, /python3 tools\/story\/export_docx\.py "\$TAG" "docs\/releases\/ShioLastMelody-\$\{TAG\}-script\.docx"/);
  assert.match(wf, /docs\/releases\/ShioLastMelody-\$\{\{ env\.TAG \}\}-\*\.docx/);
});

test('补传附件的工作流只附剧本、不打包，版本没发布过时不会新建 Release', () => {
  const wf = read('.github/workflows/release-assets.yml');
  assert.match(wf, /gh release view "\$TAG"/);
  assert.match(wf, /--src "\$RUNNER_TEMP\/tag\/story-drafts"/);
  assert.doesNotMatch(wf, /electron-builder|gradlew/);
});

test('导出工具列出的分场与附录文件都存在（新增场景时要同步加进去）', () => {
  const tool = read('tools/story/export_docx.py');
  const list = name => JSON.parse(tool.match(new RegExp(`^${name} = (\\[[\\s\\S]*?\\])`, 'm'))[1].replace(/'/g, '"'));
  const files = [...list('SCENES'), ...list('APPENDIX')];
  for (const f of files) assert.ok(fs.existsSync(path.join(ROOT, 'story-drafts', `${f}.md`)), f);
  const scenes = fs.readdirSync(path.join(ROOT, 'story-drafts')).filter(f => /^(\d-\d|ending-\w+)\.md$/.test(f)).map(f => f.slice(0, -3));
  assert.deepEqual([...scenes].sort(), [...list('SCENES')].sort(), '分场文件与导出顺序不一致');
});
