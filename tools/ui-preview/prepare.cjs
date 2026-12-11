// 生成局内 UI 的预览副本：复制 index.html / src / desktop 到临时目录（其余目录用符号链接），
// 并只在副本的 app.js 末尾暴露内部函数 window.__dev，用来直接构造各画面的状态。仓库里的代码不改。
// 用法：node tools/ui-preview/prepare.cjs（输出副本目录；PREVIEW_DIR 可指定位置；PREVIEW_CSS / PREVIEW_JS 可追加方案样式与脚本）
const path = require('path'), fs = require('fs'), os = require('os');
const REPO = path.join(__dirname, '..', '..');
const DEV = 'window.__dev = { showResult, showInterludeResult, startStory, openSelect, startPlay, showChoices, modal, toast, popAchievements, checkAchievements, get progress(){ return progress; }, get storyFlags(){ return storyFlags; }, startEndingStory, fx, get run(){ return run; }, set run(v){ run = v; }, R, story, stages, renderTitle, showEnding, pauseMenu, showLog, setPrevBest:v => { prevBest = v; }, unlock:n => { progress.maxStage = n; }, settings, applySettings, closeModal };\n';
function prepare(dir = process.env.PREVIEW_DIR || path.join(os.tmpdir(), 'shio-ui-preview')){
  fs.mkdirSync(dir, { recursive:true });
  for (const d of ['assets', 'node_modules', 'content', 'build', 'steam', 'tools', 'server', 'package.json', 'editor.html']){
    const t = path.join(dir, d); if (!fs.existsSync(t)) fs.symlinkSync(path.join(REPO, d), t);
  }
  for (const d of ['src', 'desktop']){ fs.rmSync(path.join(dir, d), { recursive:true, force:true }); fs.cpSync(path.join(REPO, d), path.join(dir, d), { recursive:true }); }
  fs.copyFileSync(path.join(REPO, 'index.html'), path.join(dir, 'index.html'));
  const app = path.join(dir, 'src/app.js'); let s = fs.readFileSync(app, 'utf8'); const i = s.lastIndexOf('})();');
  if (i < 0) throw new Error('app.js 结构变了：找不到结尾的 })();');
  fs.writeFileSync(app, s.slice(0, i) + DEV + s.slice(i));
  // PREVIEW_CSS=文件：把方案的样式追加到副本的 styles.css 末尾，用来出效果图（仓库里的样式不改）
  // PREVIEW_JS=文件：方案需要的少量脚本（例如给弹层按钮加键位提示）追加到副本的 app.js 末尾
  if (process.env.PREVIEW_JS) fs.appendFileSync(app, '\n' + fs.readFileSync(process.env.PREVIEW_JS, 'utf8'));
  if (process.env.PREVIEW_CSS) fs.appendFileSync(path.join(dir, 'src/styles.css'), '\n' + fs.readFileSync(process.env.PREVIEW_CSS, 'utf8'));
  return dir;
}
module.exports = { prepare, REPO };
if (require.main === module) console.log(prepare());
