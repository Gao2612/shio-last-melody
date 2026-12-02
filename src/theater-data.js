/* 卡册「小剧场」支线（2026-12-02 先生：卡册根据剧情来，算一个小剧场的支线，需要重画立绘和支线剧情）。
   每一话收着几张卡；剧情推进到 unlock 写的位置（跨周目记录的 progress.maxStage，或抵达过的结局）后，这一话与它的卡在档案「卡册」里解锁。
   stage：0 序章 … 4 终章（与 src/data.js 的 stages 下标一致；maxStage ≥ n 即已经走到第 n 关）。ending：'happy' / 'bad'。
   这里只读剧情进度，不影响周目、加速与结局（src/rules.js 不变）。小剧场正文的草稿在 story-drafts/theater/，立绘需求在 docs/art-briefs/THEATER_SPRITES.md；
   正文与新立绘交付前，解锁后直接可以看卡；交付后改为「看完这一话再得到卡」。 */
window.ShioTheater = [
  { id:'th01', title:'雾笛与潮池', unlock:{ stage:1 }, cards:['s01', 's14', 's17', 's12', 's07'] },
  { id:'th02', title:'店长的分类法', unlock:{ stage:1 }, cards:['s02', 's15', 's22', 'c11'] },
  { id:'th03', title:'旧相册·春', unlock:{ stage:1 }, cards:['s08', 'c19', 'c13', 'c15', 'c12', 'c20', 'c14'] },
  { id:'th04', title:'电玩城的周日', unlock:{ stage:1 }, cards:['c09', 's19', 's13'] },
  { id:'th05', title:'洗衣房的雨', unlock:{ stage:2 }, cards:['s04', 's16', 's03', 's24', 'c01'] },
  { id:'th06', title:'运动的声音', unlock:{ stage:2 }, cards:['c10', 'c21', 'c31', 'c06', 'c22'] },
  { id:'th07', title:'照相馆的试衣日', unlock:{ stage:2 }, cards:['c02', 'c03', 'c04'] },
  { id:'th08', title:'室内的雨', unlock:{ stage:2 }, cards:['s20', 'c34', 'c35'] },
  { id:'th09', title:'旧相册·夏', unlock:{ stage:3 }, cards:['c23', 'c26', 'c24', 'c27'] },
  { id:'th10', title:'沿海公路', unlock:{ stage:3 }, cards:['c08', 'c16', 'c17', 'c18', 's25'] },
  { id:'th11', title:'开演之前', unlock:{ stage:3 }, cards:['c05', 'c07', 's23', 's29'] },
  { id:'th12', title:'祭典之后', unlock:{ stage:3 }, cards:['s27', 's18', 's11', 's09'] },
  { id:'th13', title:'夜里的走廊', unlock:{ stage:4 }, cards:['s06', 's28', 's26'] },
  { id:'th14', title:'春天的声音', unlock:{ ending:'happy' }, cards:['s05', 's30', 's21', 's10'] },
];
