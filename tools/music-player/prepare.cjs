#!/usr/bin/env node
// 把仓库里的 BGM、插曲、试听稿复制到 tools/music-player/tracks/，并生成曲目表（标题、用途、BPM 取自 src/data.js 与 docs/music/MUSIC_BRIEF.md）
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(__dirname, 'tracks');
fs.rmSync(OUT, { recursive:true, force:true }); fs.mkdirSync(OUT, { recursive:true });
global.window = global; require(path.join(ROOT, 'src/script.js')); require(path.join(ROOT, 'src/data.js'));
const D = global.ShioData, list = [];
const add = (group, file, title, desc, meta, loop) => { const f = path.join(ROOT, file); if (!fs.existsSync(f)) return; const name = `${list.length + 1}_${path.basename(file)}`; fs.copyFileSync(f, path.join(OUT, name)); list.push({ group, file:name, title, desc, meta, loop:!!loop }); };
const BGM = { morning:['清晨', '第一、三章的早上；标题（序章进度）'], daily:['日常', '第一、三章的日常；标题（第一章进度）'], rain:['雨', '第二章；标题（第二章进度）'], dusk:['黄昏', '序章、第三章、终章的黄昏；标题（第三章进度）'], night:['夜', '第一、三章、终章的夜晚，结局；标题（终章进度）'], spring:['春天', 'Happy End（春天的海边）'], silence:['静默', '终章与 Bad End 最安静的时刻'] };
for (const [id, [t, d]] of Object.entries(BGM)) add('剧情 BGM（循环）', `assets/bgm/${id}.ogg`, `${t}（${id}）`, d, '', true);
for (const [no, il] of Object.entries(D.interludes)){ const st = D.stages.find(s => s.id === il.stage); add('插曲（剧情中途一起弹）', `assets/music/${il.id}.ogg`, `${no}《${il.title}》`, `${st ? st.chapter : ''}`, `${il.bpm} BPM`); }
for (const s of D.stages) add('主线歌曲', `assets/music/${s.id}.ogg`, `${s.chapter}《${s.title}》`, '', `${s.bpm} BPM`);
for (const f of fs.existsSync(path.join(ROOT, 'docs/music/claude')) ? fs.readdirSync(path.join(ROOT, 'docs/music/claude')).filter(x => x.endsWith('.ogg')).sort() : []){
  const m = f.match(/^bgm_([a-z]+)_v(\d+)/), b = m && BGM[m[1]];
  add('Claude 编曲试作', `docs/music/claude/${f}`, b ? `${b[0]}（${m[1]}）· 试作第 ${m[2]} 版` : f, b ? `对比上面的同名 BGM；${b[1]}` : '', '', !!b);
}
add('试听稿', 'docs/music/demos/prologue-piano-strings-demo.ogg', '序章《你听见了我的歌》钢琴与弦乐试听稿', '器乐，没有人声', '112 BPM');
add('试听稿', 'docs/music/demos/interlude-3-solo-piano-draft.ogg', '插曲三《一个人的半首歌》钢琴草稿（旧版）', '已被正式版取代', '84 BPM');
for (const f of fs.existsSync(path.join(ROOT, 'docs/audio/audition')) ? fs.readdirSync(path.join(ROOT, 'docs/audio/audition')).filter(x => /\.(ogg|mp3|wav|m4a)$/.test(x)).sort() : []) add('汐的试音', `docs/audio/audition/${f}`, f, '', '');
fs.writeFileSync(path.join(OUT, 'tracks.json'), JSON.stringify(list, null, 1));
console.log(`已准备 ${list.length} 首：`, [...new Set(list.map(t => t.group))].map(g => `${g} ${list.filter(t => t.group === g).length}`).join('，'));
