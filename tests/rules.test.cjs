const assert=require('node:assert/strict');
const test=require('node:test');
const R=require('../src/rules.js');
// CORE-001：终曲需要演奏凭证（finalePerformed + performance），否则核心层拒绝结算。
// 这里只更新测试夹具以提供合法凭证，原有 8 项断言保持不变。
const clear=(accelerated=false)=>({clear:true,durationMs:1000,score:700000,accelerated,finalePerformed:true,performance:{totalNotes:10,judgedNotes:10,songMs:1000,playedMs:1000}});
const completeAll=(run)=>{for(let i=0;i<R.REQUIRED_CHAPTERS;i++)R.completeStage(run,i,clear());return run;};
test('完成全部五关且不加速，应当好结局',()=>{const r=completeAll(R.createRun());assert.equal(r.ending,'HAPPY');assert.equal(r.totalMs,5000);assert.equal(r.completed,true);});
test('任何一关加速，最终都是坏结局',()=>{for(let x=0;x<5;x++){const r=R.createRun();for(let i=0;i<5;i++){if(i===x)R.useAcceleration(r,i);R.completeStage(r,i,clear(i===x));}assert.equal(r.ending,'BAD',`加速第${x+1}关`);assert.equal(r.fastStages.length,1);}});
test('加速后其余关卡正常演奏，不会清除标记',()=>{const r=R.createRun();R.useAcceleration(r,0);completeAll(r);assert.equal(r.fastUsed,true);assert.equal(r.ending,'BAD');});
test('新周目应重置加速标记',()=>{let r=R.createRun();R.useAcceleration(r,0);r=R.createRun();assert.equal(r.fastUsed,false);assert.deepEqual(r.fastStages,[]);});
test('禁止跳关与失败直接通关',()=>{const r=R.createRun();assert.throws(()=>R.completeStage(r,1,clear()));assert.throws(()=>R.completeStage(r,0,{...clear(),clear:false}));assert.equal(r.currentStage,0);});
test('重复加速记录不会重复计数',()=>{const r=R.createRun();R.useAcceleration(r,0);R.useAcceleration(r,0);assert.deepEqual(r.fastStages,[0]);});
test('编辑器拒绝无效音符和越界音弧',()=>{assert.throws(()=>R.validateChart([{type:'tap',beat:5,lane:4}],30));assert.throws(()=>R.validateChart([{type:'arc',beat:12,endBeat:32}],30));assert.deepEqual(R.validateChart([{type:'tap',beat:1,lane:1}],30),[{type:'tap',beat:1,lane:1}]);});
