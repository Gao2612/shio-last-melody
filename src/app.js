(function(){
'use strict';
const R=window.ShioRules,D=window.ShioData,stages=D.stages;
const byId=id=>document.getElementById(id);
const store={get(k,fallback){try{const v=localStorage.getItem(k);return v?JSON.parse(v):fallback}catch{return fallback}},set(k,val){try{localStorage.setItem(k,JSON.stringify(val))}catch{}}};
// CORE-001：严格校验 + v1→v2 迁移；独立加速日志防止主存档损坏/改写后丢失加速标记
let fastLog=store.get('shio.fastlog.v1',{});if(!fastLog||typeof fastLog!=='object'||Array.isArray(fastLog))fastLog={};
let run=R.loadRun(store.get('shio.run.v2',null),fastLog)||R.loadRun(store.get('shio.run.v1',null),fastLog)||R.createRun();
let rank=store.get('shio.rank.v1',{total:[],single:[]});if(!rank||!Array.isArray(rank.total)||!Array.isArray(rank.single))rank={total:[],single:[]};
let storyStep=0,playing=false,customCharts={};const engine=new window.RhythmEngine(byId('rhythmCanvas'));
function save(){run.lastSavedAt=new Date().toISOString();store.set('shio.run.v2',run);store.set('shio.fastlog.v1',fastLog);store.set('shio.rank.v1',rank);}
function fmt(ms){const t=Math.floor(Math.max(0,ms)/1000),s=t%60,m=Math.floor(t/60)%60,h=Math.floor(t/3600);return(h?`${String(h).padStart(2,'0')}:`:'')+`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;}
const activeStage=()=>Math.min(run.currentStage,stages.length-1);
function paint(){
  const i=activeStage(),s=stages[i],progress=Math.floor(run.currentStage/stages.length*100);
  byId('remainingDays').textContent=run.completed?0:Math.max(0,121-s.day);
  byId('progressText').textContent=`${progress}%`;byId('progressBar').style.width=`${progress}%`;
  byId('stageProgress').textContent=`${run.currentStage} / ${stages.length}`;
  byId('runTime').textContent=fmt(run.totalEffectiveMs);
  byId('fastStatus').textContent=run.fastUsed?`已使用 ${run.fastStages.length} 次`:'未使用';
  byId('fastStatus').className=run.fastUsed?'bad':'good';
  byId('endStatus').textContent=run.completed?(run.ending==='HAPPY'?'Happy End':'Bad End'):'尚未揭晓';
  byId('chapterLabel').textContent=`${s.chapter} · DAY ${String(s.day).padStart(3,'0')}`;
  byId('sceneTitle').textContent=s.title;byId('sceneBlurb').textContent=s.blurb;
  byId('difficultyText').textContent='♪ '.repeat(s.difficulty).trim();byId('chapterSong').textContent=s.title;
  const chapterList=byId('stageList');chapterList.replaceChildren();
  stages.forEach((chapter,index)=>{
    const row=document.createElement('div');row.className=`stage-item ${index===run.currentStage?'current':index<run.currentStage?'done':''}`;
    const ix=document.createElement('div');ix.className='idx';ix.textContent=index<run.currentStage?'✓':String(index+1).padStart(2,'0');
    const txt=document.createElement('div');txt.className='txt';const label=document.createElement('span');label.textContent=chapter.chapter;const title=document.createElement('strong');title.textContent=chapter.title;txt.append(label,title);row.append(ix,txt);chapterList.append(row);
  });
  byId('playControls').classList.toggle('hidden',playing||run.completed);
  byId('fastPlay').textContent=i===stages.length-1?'⏩ 加速演奏（免成绩要求）':'⏩ 加速跳过本关';
  byId('startPlay').textContent='♫ 正常演奏本关';
  byId('storyHint').textContent=run.completed?'这一段故事已经结束。':'这是一次关于“不跳过”的故事。';
  byId('storyCard').classList.toggle('hidden',playing);
  showLine();
}
function showLine(){const s=stages[activeStage()],line=s.dialogue[storyStep%s.dialogue.length];byId('speaker').textContent=line[0];byId('storyLine').textContent=`“${line[1]}”`;}
function modal(title,body,actions=[],eyebrow='SYSTEM'){
  byId('overlayTitle').textContent=title;byId('overlayEyebrow').textContent=eyebrow;
  const target=byId('overlayBody');target.innerHTML='';if(typeof body==='string')target.innerHTML=body;else if(body)target.append(body);
  const zone=byId('overlayActions');zone.replaceChildren();actions.forEach(a=>{const b=document.createElement('button');b.className=a.className||'soft-button';b.textContent=a.text;b.onclick=()=>a.action?.();zone.append(b);});byId('overlay').classList.remove('hidden');
}
function close(){byId('overlay').classList.add('hidden');}
function startPlay(accel=false){if(playing||run.completed)return;close();playing=true;byId('gameScene').classList.add('playing');byId('musicHud').classList.remove('hidden');byId('sceneCaption').textContent='演奏进行中 · 谱面为原创开发示例';paint();
  const i=activeStage(),chart=customCharts[i]||D.chartFor(i);
  engine.start(stages[i],chart,accel,u=>{
    byId('combo').textContent=`COMBO ${u.combo}`;byId('judge').textContent=u.judge||'♪';byId('score').textContent=String(u.score).padStart(7,'0');
    byId('runTime').textContent=fmt(run.totalEffectiveMs+u.progress*(stages[i].beats*60/stages[i].bpm+1)*1000);
  },result=>{
    playing=false;byId('gameScene').classList.remove('playing');byId('musicHud').classList.add('hidden');byId('sceneCaption').textContent='海滨车站 · 傍晚 17:42';
    if(!result.clear){R.addAttemptTime(run,result.durationMs);save();paint();modal('演奏未达到通关要求',`<p>命中率 ${(result.accuracy*100).toFixed(1)}%，本关基础要求为 50%。失败耗时会计入本关累计通关时间，你可以重试，也可以选择加速。</p>`,[{text:'重新演奏',className:'primary',action:()=>startPlay(false)},{text:'返回剧情',action:close}], 'STAGE FAILED');return;}
    result.durationMs+=run.pendingAttemptMs||0;finishStage(result);
  }).catch(err=>{playing=false;engine.stop();byId('gameScene').classList.remove('playing');paint();modal('音频或游戏启动失败',`<p>${String(err.message||err).replace(/[<>]/g,'')}</p>`,[{text:'知道了',action:close}]);});
}
function finishStage(result){const index=run.currentStage;const wasAccelerated=run.fastUsed;
  try{R.completeStage(run,index,{...result,stageId:stages[index].id});}catch(err){save();paint();modal('结算被拒绝',`<p>${String(err.message||err).replace(/[<>]/g,'')}</p>`,[{text:'知道了',action:close}],'RULE CHECK');return;}
  if(R.canSubmitLeaderboard(run)){R.addRankEntry(rank.single,{key:`${run.runId}:${index}`,runId:run.runId,stageIndex:index,time:result.durationMs,score:result.score||0,accelerated:result.mode==='ACCELERATED',fastUsed:wasAccelerated,at:Date.now()},400);}
  if(run.completed&&R.canSubmitLeaderboard(run)){R.addRankEntry(rank.total,{key:run.runId,runId:run.runId,time:run.totalEffectiveMs,ending:run.ending,fastUsed:run.fastUsed,at:Date.now()},200);}
  save();storyStep=0;paint();
  if(run.completed){showEnding();return;}
  const extra=result.accelerated?'<p class="endpoint">你跳过了一段本应亲自演奏的时光。</p>':'<p class="happy">这一段旋律，被完整地保留下来了。</p>';
  modal('本关完成',`<div class="score-summary"><div><small>关卡用时</small><b>${fmt(result.durationMs)}</b></div><div><small>演奏得分</small><b>${result.score||0}</b></div><div><small>最大连击</small><b>${result.maxCombo||0}</b></div></div>${extra}<p>主线进度 ${Math.floor(run.currentStage/stages.length*100)}%，下一段故事已解锁。</p>`,[{text:'进入下一章 →',className:'primary',action:close}],'STAGE CLEAR');
}
function showEnding(){const happy=run.ending==='HAPPY';
  const text=happy?`<p>最后一首歌结束后，汐被送往医院。此前的完整音乐干预与持续医疗终于让她的病情迎来转机。数月后，她重新走到海边。</p><p>“这次不用数还剩多少天了。我们还有很多很多首歌，可以一起听。”</p><p class="endpoint happy">距离下一次相遇：明天。</p>`:`<p>最后的灯光渐渐熄灭。汐的病情没有得到逆转，她在医院走完了生命最后的旅程。</p><p>你收到一段她留下的录音：“谢谢你陪我走到最后。只是……真希望我们能再多听几首歌。”</p><p class="endpoint">她的耳机还在，歌声却已经停了。</p>`;
  modal(happy?'Happy End · 春天仍会到来':'Bad End · 无声的汐',`${text}<div class="score-summary"><div><small>总通关时长</small><b>${fmt(run.totalEffectiveMs)}</b></div><div><small>加速关卡</small><b>${run.fastStages.length}</b></div><div><small>主线完成度</small><b>100%</b></div></div><p class="notice">${run.modifiedChart?'本周目应用过自定义谱面，因此不会进入正式排行榜。':'本次记录已保存至浏览器本地排行榜。'} 重新开始会清除本周目的加速记录，不会删除历史记录。</p>`,[{text:'查看排行榜',action:showRank},{text:'开始新周目',className:'primary',action:()=>doNewRun()}],happy?'THE LAST MELODY':'THE FINAL SILENCE');
}
function accelerate(){if(playing||run.completed)return;const index=run.currentStage,final=index===stages.length-1;
  modal('确认使用加速？',`<p>使用加速后，<strong>本周目的加速标记不可撤销</strong>。它将影响最终结局。</p><p>${final?'最终关仍需亲自演奏，但通关不再有分数门槛。':'当前关卡可以不演奏，直接进入下一章。'}</p><p class="notice">这是有意设计的不可逆选择。重新开始新的周目才会清除标记。正常模式可以选择低难度和辅助判定，不算加速。</p>`,[
    {text:'取消',action:close},
    {text:final?'确认加速并演奏':'确认加速并跳过',className:'danger-button',action:()=>{
      close();R.confirmAcceleration(run,index);fastLog[run.runId]=[...run.fastStages];save();paint();
      if(final){startPlay(true);return;}
      skipAccelerated(index);
    }}
  ],'SPEED UP');
}
function skipAccelerated(index){const started=performance.now(),capturedRunId=run.runId;setTimeout(()=>{if(run.runId!==capturedRunId||run.completed||run.currentStage!==index)return;finishStage({clear:true,mode:'ACCELERATED',accelerated:true,durationMs:Math.max(1,Math.round(performance.now()-started))+(run.pendingAttemptMs||0),score:0,maxCombo:0});},650);}
function doNewRun(){engine.stop();playing=false;run=R.resetForNewRun();customCharts={};storyStep=0;close();byId('gameScene').classList.remove('playing');byId('musicHud').classList.add('hidden');save();paint();}
function newRun(){if(playing){modal('演奏进行中','<p>请先完成当前演奏，再开始新的周目。</p>',[{text:'知道了',action:close}]);return;}
  modal('开始新周目？','<p>当前周目的未完成进度将被覆盖。已完成的排行榜记录不会删除。新周目的加速记录会清零。</p>',[{text:'取消',action:close},{text:'确认重新开始',className:'danger-button',action:doNewRun}],'NEW GAME');}
function makeRankTable(rows,kind){const table=document.createElement('table');const head=document.createElement('thead');head.innerHTML='<tr><th>排名</th><th>记录</th><th>耗时</th><th>模式/结局</th></tr>';table.append(head);const body=document.createElement('tbody');
  rows.slice(0,20).forEach((r,i)=>{const tr=document.createElement('tr');const values=[String(i+1),`周目 ${String(r.runId).slice(-5)}`,fmt(r.time),kind==='total'?(r.ending==='HAPPY'?'Happy End':'Bad End'):(r.accelerated?'加速':'完整演奏')];values.forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.append(td)});body.append(tr);});table.append(body);return table;}
function showRank(kind='total',stageIndex=0){const wrapper=document.createElement('div');const p=document.createElement('p');p.className='notice';p.textContent='本地演示排行榜：数据仅保存在当前浏览器。没有服务器、跨设备同步或防作弊验证。';wrapper.append(p);const choose=document.createElement('select');choose.setAttribute('aria-label','排行榜分类');
  [['total','总通关时长'],...stages.map((s,i)=>[`stage-${i}`,`单关 · ${s.title}`])].forEach(([v,t])=>{const op=document.createElement('option');op.value=v;op.textContent=t;choose.append(op);});choose.value=kind==='total'?'total':`stage-${stageIndex}`;choose.onchange=()=>{const sel=choose.value;showRank(sel==='total'?'total':'stage',sel==='total'?0:Number(sel.split('-')[1]));};wrapper.append(choose);
  const records=kind==='total'?rank.total.filter(x=>x&&Number.isFinite(x.time)):rank.single.filter(x=>x&&x.stageIndex===stageIndex&&Number.isFinite(x.time));records.sort((a,b)=>a.time-b.time);if(records.length)wrapper.append(makeRankTable(records,kind));else{const empty=document.createElement('p');empty.textContent='目前还没有本地记录，完成一次演奏或周目后即可查看。';wrapper.append(empty);}
  modal('排行榜',wrapper,[{text:'关闭',action:close}],'LOCAL RECORDS');}
function showEditor(){if(playing){modal('无法编辑','<p>请完成当前演奏后再修改谱面。</p>',[{text:'确定',action:close}]);return;}
  if(run.completed){modal('本周目已完成','<p>开始新周目后，可以继续编辑和试听关卡。</p>',[{text:'好的',action:close}]);return;}
  const index=activeStage(),s=stages[index],chart=customCharts[index]||D.chartFor(index),wrap=document.createElement('div');
  const info=document.createElement('p');info.className='notice';info.textContent=`${s.title} · ${s.bpm} BPM · ${s.beats} 拍。支持 tap（lane:0-3）、sky、arc（endBeat、fromX、toX）。应用自定义谱面后，本周目成绩不进入排行榜。`;wrap.append(info);
  const editor=document.createElement('textarea');editor.spellcheck=false;editor.value=JSON.stringify(chart,null,2);wrap.append(editor);
  const error=document.createElement('p');error.className='endpoint';error.textContent='';wrap.append(error);
  function parse(){try{const parsed=R.validateChart(JSON.parse(editor.value),s.beats);error.textContent='';return parsed;}catch(e){error.textContent=e.message;return null;}}
  modal('谱面编辑器 · JSON 预览',wrap,[
    {text:'导出 JSON',action:()=>{const c=parse();if(!c)return;const payload={stageId:s.id,bpm:s.bpm,beats:s.beats,notes:c};const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`shio-${s.id}.chart.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}},
    {text:'应用到本关',className:'primary',action:()=>{const c=parse();if(!c)return;customCharts[index]=c;run.modifiedChart=true;save();close();modal('自定义谱面已应用','<p>现在可以演奏修改后的谱面。本周目自动标记为“开发测试”，不会进入本地正式排行榜。</p>',[{text:'开始演奏',className:'primary',action:()=>startPlay(false)},{text:'返回',action:close}]);}},
    {text:'关闭',action:close}
  ],'CHART EDITOR / DEVELOPER PREVIEW');}
byId('nextLine').addEventListener('click',()=>{storyStep++;showLine();});byId('startPlay').addEventListener('click',()=>startPlay(false));byId('fastPlay').addEventListener('click',accelerate);byId('newRun').addEventListener('click',newRun);byId('openRank').addEventListener('click',()=>showRank());byId('openEditor').addEventListener('click',showEditor);byId('closeOverlay').addEventListener('click',close);
byId('overlay').addEventListener('pointerdown',e=>{if(e.target===byId('overlay'))close();});
save();paint();
if(run.completed){setTimeout(showEnding,250);}
// 崩溃恢复：本关已确认加速但尚未结算 → 继续加速流程（终章仍需演奏）
else if(R.isStageAccelerated(run,run.currentStage)){const i=run.currentStage;if(i===stages.length-1)modal('继续终章',`<p>本周目已在终章确认加速。最后一首歌仍需完整演奏，但不再设置成绩门槛。</p>`,[{text:'开始演奏',className:'primary',action:()=>startPlay(true)}],'RESUME');else skipAccelerated(i);}
})();
