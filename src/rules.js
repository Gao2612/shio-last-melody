(function(root){
  'use strict';
  const REQUIRED_CHAPTERS = 5;
  function createRun(){
    return {version:1,runId:`run-${Date.now()}`,currentStage:0,fastUsed:false,fastStages:[],totalMs:0,results:[],completed:false,ending:null,createdAt:new Date().toISOString(),modifiedChart:false};
  }
  function useAcceleration(run, stageIndex){
    if(!run || run.completed) throw new Error('周目已结束');
    if(stageIndex!==run.currentStage) throw new Error('不能加速非当前关卡');
    if(!Number.isInteger(stageIndex)||stageIndex<0||stageIndex>=REQUIRED_CHAPTERS) throw new Error('无效关卡');
    run.fastUsed=true;
    if(!run.fastStages.includes(stageIndex)) run.fastStages.push(stageIndex);
    return run;
  }
  function completeStage(run, stageIndex, result){
    if(run.completed) throw new Error('周目已结束');
    if(stageIndex!==run.currentStage) throw new Error('只能按顺序通关');
    if(!result || !result.clear) throw new Error('未满足通关要求');
    if(!Number.isFinite(result.durationMs)||result.durationMs<0) throw new Error('无效通关时长');
    run.totalMs+=result.durationMs;
    run.results.push({stageIndex,durationMs:result.durationMs,score:result.score||0,accelerated:!!result.accelerated,at:new Date().toISOString()});
    run.currentStage+=1;
    if(run.currentStage===REQUIRED_CHAPTERS){
      run.completed=true;
      run.ending=run.fastUsed?'BAD':'HAPPY';
    }
    return run;
  }
  function validateChart(chart,maxBeats){
    if(!Array.isArray(chart)) throw new Error('谱面必须是数组');
    if(chart.length>300) throw new Error('单关音符超过300个');
    return chart.map((n,i)=>{
      if(!n||typeof n!=='object'||!['tap','sky','arc'].includes(n.type)) throw new Error(`第${i+1}个音符类型错误`);
      if(!Number.isFinite(n.beat)||n.beat<0||n.beat>maxBeats) throw new Error(`第${i+1}个音符拍号无效`);
      const result={type:n.type,beat:n.beat};
      if(n.type==='tap'){
        if(!Number.isInteger(n.lane)||n.lane<0||n.lane>3) throw new Error(`第${i+1}个地面音符轨道必须为0-3`);
        result.lane=n.lane;
      }
      if(n.type==='arc'){
        if(!Number.isFinite(n.endBeat)||n.endBeat<=n.beat||n.endBeat>maxBeats) throw new Error(`第${i+1}个音弧结束拍号无效`);
        result.endBeat=n.endBeat;
        result.fromX=Number.isFinite(n.fromX)?Math.max(-1,Math.min(1,n.fromX)):-.5;
        result.toX=Number.isFinite(n.toX)?Math.max(-1,Math.min(1,n.toX)):.5;
      }
      return result;
    }).sort((a,b)=>a.beat-b.beat);
  }
  const api={REQUIRED_CHAPTERS,createRun,useAcceleration,completeStage,validateChart};
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
  root.ShioRules=api;
})(typeof window!=='undefined'?window:globalThis);
