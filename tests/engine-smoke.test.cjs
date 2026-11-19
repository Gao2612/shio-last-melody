const assert=require('node:assert/strict');
const test=require('node:test');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
test('Canvas 轨道引擎能够初始化、渲染包含 Tap/Sky/Arc 的谱面',()=>{
 const noop=()=>{};
 const canvasContext=new Proxy({setTransform:noop,createLinearGradient(){return {addColorStop:noop}}},{get(target,key){return key in target?target[key]:noop},set(target,key,val){target[key]=val;return true}});
 const canvas={width:0,height:0,getBoundingClientRect(){return {width:720,height:420}},getContext(){return canvasContext},addEventListener:noop};
 const w={devicePixelRatio:1,addEventListener:noop};
 const ctx={window:w,document:{addEventListener:noop},requestAnimationFrame:()=>0,cancelAnimationFrame:noop,performance:{now:()=>0}};
 vm.createContext(ctx);
 for(const f of ['timing.js','engine.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/'+f),'utf8').replace("typeof window !== 'undefined' ? window : globalThis",'window'),ctx);
 const eng=new w.RhythmEngine(canvas);
 eng.stage={bpm:120,beats:32,melody:[0,2,3]};eng.beatSec=.5;eng.approach=2.1;eng.endTime=17;eng.elapsed=1;eng.chart=[{type:'tap',beat:3,lane:1,status:'pending'},{type:'sky',beat:5,status:'pending'},{type:'arc',beat:4,endBeat:6,fromX:-.5,toX:.5,status:'pending'}];
 assert.doesNotThrow(()=>eng.draw());assert.equal(canvas.width,720);assert.equal(canvas.height,420);
});
