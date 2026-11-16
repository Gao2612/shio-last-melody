(function(root){
'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
class RhythmEngine{
  constructor(canvas){
    this.canvas=canvas;this.ctx=canvas.getContext('2d');this.active=false;this.keyHeld=new Set();this.pointerHeld=false;this.pauseSince=0;this.pauseDuration=0;this.raf=0;
    this.onKeyDown=e=>{if(!this.active)return;const key=e.key.toLowerCase();if(['d','f','j','k','a',' '].includes(key))e.preventDefault();if(this.keyHeld.has(key))return;this.keyHeld.add(key);const lanes={d:0,f:1,j:2,k:3};if(key in lanes)this.press('tap',lanes[key]);else if(key===' ')this.press('sky');else if(key==='a')this.press('arc');};
    this.onKeyUp=e=>{this.keyHeld.delete(e.key.toLowerCase());};
    this.onPointerDown=e=>{if(!this.active)return;e.preventDefault();const r=canvas.getBoundingClientRect();const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;this.pointerHeld=true;try{canvas.setPointerCapture(e.pointerId)}catch{};if(y>.65){let lane=Math.round((x-.5)/.65*3+1.5);this.press('tap',clamp(lane,0,3));}else{this.press('arc');this.press('sky');}};
    this.onPointerUp=()=>{this.pointerHeld=false;};
    window.addEventListener('keydown',this.onKeyDown);window.addEventListener('keyup',this.onKeyUp);canvas.addEventListener('pointerdown',this.onPointerDown);canvas.addEventListener('pointerup',this.onPointerUp);canvas.addEventListener('pointercancel',this.onPointerUp);
    document.addEventListener('visibilitychange',()=>{
      if(!this.active)return;
      if(document.hidden){this.pauseSince=performance.now();this.audio?.suspend().catch(()=>{});}
      else if(this.pauseSince){this.pauseDuration+=performance.now()-this.pauseSince;this.pauseSince=0;this.audio?.resume().catch(()=>{});}
    });
    window.addEventListener('resize',()=>this.resize());this.resize();
  }
  resize(){const r=this.canvas.getBoundingClientRect();if(r.width===0||r.height===0)return;this.width=r.width;this.height=r.height;const dpr=Math.min(window.devicePixelRatio||1,2);this.canvas.width=Math.round(r.width*dpr);this.canvas.height=Math.round(r.height*dpr);this.ctx.setTransform(dpr,0,0,dpr,0,0);}
  async start(stage,chart,accelerated,onUpdate,onComplete){
    if(this.active)this.stop();this.stage=stage;this.accelerated=accelerated;this.onUpdate=onUpdate;this.onComplete=onComplete;this.chart=chart.map((n,i)=>({...n,id:i,status:'pending',arcAccum:0,started:false}));this.active=true;this.elapsed=0;this.combo=0;this.maxCombo=0;this.score=0;this.hitCount=0;this.miss=0;this.totalPoints=0;this.judgeLabel='GET READY';this.lastJudgeAt=0;this.lastTime=0;this.pauseDuration=0;this.pauseSince=0;this.playedBeat=-1;this.keyHeld.clear();this.pointerHeld=false;
    this.beatSec=60/stage.bpm;this.approach=2.1;this.endTime=stage.beats*this.beatSec+1;
    this.audioSupported=!!(window.AudioContext||window.webkitAudioContext);
    if(this.audioSupported){try{this.audio=this.audio||new (window.AudioContext||window.webkitAudioContext)();await this.audio.resume();}catch(err){this.audioSupported=false;}}
    if(!this.active)return;this.startAt=performance.now();this.resize();this.frame();
  }
  stop(){this.active=false;cancelAnimationFrame(this.raf);this.keyHeld.clear();this.pointerHeld=false;}
  press(type,lane){
    if(!this.active||this.pauseSince)return;
    const t=(performance.now()-this.startAt-this.pauseDuration)/1000;
    const candidates=this.chart.filter(n=>n.status==='pending'&&n.type===type&&(type!=='tap'||n.lane===lane)&&Math.abs(n.beat*this.beatSec-t)<=.24).sort((a,b)=>Math.abs(a.beat*this.beatSec-t)-Math.abs(b.beat*this.beatSec-t));
    const n=candidates[0];if(!n)return;
    if(type==='arc'){n.started=true;n.arcAccum=0;n.arcLast=t;this.judgeLabel='ARC HOLD';this.lastJudgeAt=t;return;}
    const difference=Math.abs(n.beat*this.beatSec-t),value=difference<=.075?1:difference<=.145?.78:.5;
    this.hit(n,value,value===1?'PURE':value>.7?'FAR':'GOOD');
  }
  hit(n,val,word){if(n.status!=='pending')return;n.status='hit';this.score+=val;this.hitCount++;this.combo++;this.maxCombo=Math.max(this.maxCombo,this.combo);this.judgeLabel=word;this.lastJudgeAt=this.elapsed;}
  missed(n){if(n.status!=='pending')return;n.status='miss';this.miss++;this.combo=0;this.judgeLabel='LOST';this.lastJudgeAt=this.elapsed;}
  sound(beat){if(!this.audioSupported||!this.audio||this.audio.state!=='running')return;const ctx=this.audio,idx=beat%this.stage.melody.length,offset=this.stage.melody[idx],freq=220*Math.pow(2,offset/12);const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.setValueAtTime(freq,ctx.currentTime);gain.gain.setValueAtTime(.0001,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(beat%4===0?.062:.033,ctx.currentTime+.013);gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.26);osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+.28);}
  frame(){if(!this.active)return;const now=performance.now();if(!this.pauseSince){this.elapsed=(now-this.startAt-this.pauseDuration)/1000;const dt=Math.max(0,this.elapsed-this.lastTime);this.lastTime=this.elapsed;
      const currentBeat=Math.floor(this.elapsed/this.beatSec);if(currentBeat>this.playedBeat&&currentBeat<this.stage.beats){this.playedBeat=currentBeat;this.sound(currentBeat);}
      for(const n of this.chart){if(n.status!=='pending')continue;const target=n.beat*this.beatSec;
        if(n.type==='arc'){
          if(n.started){if(this.keyHeld.has('a')||this.pointerHeld)n.arcAccum+=dt;
            if(this.elapsed>=n.endBeat*this.beatSec){const needed=(n.endBeat-n.beat)*this.beatSec*.58;if(n.arcAccum>=needed)this.hit(n,1,'ARC PURE');else this.missed(n);}
          }else if(this.elapsed>target+.24)this.missed(n);
        }else if(this.elapsed>target+.24)this.missed(n);
      }
      this.draw();this.onUpdate?.({score:Math.round(1000000*this.score/Math.max(this.chart.length,1)),combo:this.combo,judge:this.elapsed-this.lastJudgeAt<.55?this.judgeLabel:'',progress:clamp(this.elapsed/this.endTime,0,1)});
      if(this.elapsed>=this.endTime){this.finish();return;}
    }
    this.raf=requestAnimationFrame(()=>this.frame());
  }
  project(t,lane,sky=false){const p=clamp(t/this.approach,0,1),ease=p*p*.63+p*.37;const nearW=this.width*.70,farW=this.width*.17,w=nearW*(1-ease)+farW*ease;const yNear=this.height*.83,yFar=this.height*.19,y=(sky?this.height*.49:yNear)*(1-ease)+(sky?this.height*.11:yFar)*ease;const x=this.width*.5+(lane-1.5)/3*w;return {x,y,w,p};}
  draw(){const ctx=this.ctx,w=this.width,h=this.height;if(!w||!h)return;ctx.clearRect(0,0,w,h);ctx.fillStyle='rgba(38,61,92,.21)';ctx.fillRect(0,0,w,h);
    const far=this.project(this.approach,1.5),near=this.project(0,1.5),yFar=far.y,yNear=near.y;
    const grad=ctx.createLinearGradient(0,yFar,0,yNear);grad.addColorStop(0,'rgba(42,90,130,.10)');grad.addColorStop(1,'rgba(32,56,95,.66)');ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(w/2-far.w*.57,yFar);ctx.lineTo(w/2+far.w*.57,yFar);ctx.lineTo(w/2+near.w*.57,yNear);ctx.lineTo(w/2-near.w*.57,yNear);ctx.closePath();ctx.fill();
    for(let j=0;j<=4;j++){const fx=w/2-far.w*.5+far.w*j/4,nx=w/2-near.w*.5+near.w*j/4;ctx.beginPath();ctx.moveTo(fx,yFar);ctx.lineTo(nx,yNear);ctx.strokeStyle='rgba(220,241,255,.42)';ctx.lineWidth=1.1;ctx.stroke();}
    for(let b=Math.floor(this.elapsed/this.beatSec);b<=Math.ceil((this.elapsed+this.approach)/this.beatSec);b++){
      const d=b*this.beatSec-this.elapsed;if(d<0||d>this.approach)continue;const p=this.project(d,1.5);ctx.beginPath();ctx.moveTo(w/2-p.w*.52,p.y);ctx.lineTo(w/2+p.w*.52,p.y);ctx.strokeStyle=b%4===0?'rgba(241,244,255,.38)':'rgba(245,247,255,.12)';ctx.lineWidth=b%4===0?2:1;ctx.stroke();
    }
    ctx.strokeStyle='rgba(247,251,255,.92)';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(w/2-near.w*.55,yNear);ctx.lineTo(w/2+near.w*.55,yNear);ctx.stroke();
    ctx.strokeStyle='rgba(247,243,255,.84)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(w/2-near.w*.4,h*.49);ctx.lineTo(w/2+near.w*.4,h*.49);ctx.stroke();
    ctx.save();ctx.shadowColor='#fff';ctx.shadowBlur=11;for(const n of this.chart){if(n.status!=='pending')continue;let dt=n.beat*this.beatSec-this.elapsed;if(n.type==='arc'){
      const remaining=(n.endBeat*this.beatSec-this.elapsed);if(remaining<-.2||dt>this.approach)continue;this.drawArc(n);continue;
    }if(dt<-.25||dt>this.approach)continue;const p=this.project(dt,n.type==='sky'?1.5:n.lane,n.type==='sky');const scale=1-p.p*.60;
    if(n.type==='tap'){ctx.fillStyle='#f9ffff';ctx.strokeStyle='#86d3ed';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(p.x-p.w/8,p.y-5*scale,p.w/4,11*scale,3);ctx.fill();ctx.stroke();}
    else{ctx.fillStyle='#f9d7ec';ctx.strokeStyle='#e89dbd';ctx.lineWidth=2.5;ctx.beginPath();ctx.roundRect(p.x-25*scale,p.y-10*scale,50*scale,17*scale,8);ctx.fill();ctx.stroke();}
    }ctx.restore();
    ctx.fillStyle='rgba(255,255,255,.89)';ctx.textAlign='center';ctx.font='600 13px system-ui';const keys=['D','F','J','K'];for(let i=0;i<4;i++){const p=this.project(0,i);ctx.fillText(keys[i],p.x,h*.90);}ctx.fillText('SPACE / SKY',w*.5,h*.43);ctx.font='11px system-ui';ctx.fillText('HOLD A / ARC',w*.5,h*.35);
    const bar=clamp(this.elapsed/this.endTime,0,1);ctx.fillStyle='rgba(255,255,255,.28)';ctx.fillRect(w*.1,14,w*.8,5);ctx.fillStyle='#faf0fb';ctx.fillRect(w*.1,14,w*.8*bar,5);
  }
  drawArc(n){const ctx=this.ctx,pts=[];for(let i=0;i<=24;i++){let beat=n.beat+(n.endBeat-n.beat)*i/24,dt=beat*this.beatSec-this.elapsed;if(dt<-.10||dt>this.approach)continue;const lateral=n.fromX+(n.toX-n.fromX)*i/24;const p=this.project(dt,1.5,true);pts.push({x:this.width/2+lateral*(p.w*.47),y:p.y-20});}if(pts.length<2)return;ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.strokeStyle='rgba(252,153,190,.47)';ctx.lineWidth=19;ctx.stroke();ctx.strokeStyle=n.started?'#fdedff':'#f8b0d0';ctx.lineWidth=6;ctx.shadowBlur=12;ctx.shadowColor='#ffa5d8';ctx.stroke();ctx.restore();}
  finish(){if(!this.active)return;const good=this.score/Math.max(this.chart.length,1),clear=this.accelerated||good>=.50;
    // CORE-001：整首歌播放完毕时生成演奏凭证（终曲结算必需）
    const performance={totalNotes:this.chart.length,judgedNotes:this.hitCount+this.miss,songMs:Math.round(this.endTime*1000),playedMs:Math.round(this.elapsed*1000)};
    const finalePerformed=performance.totalNotes>0&&performance.judgedNotes===performance.totalNotes&&performance.playedMs>=performance.songMs;
    const result={clear,accuracy:good,score:Math.round(1000000*good),maxCombo:this.maxCombo,hits:this.hitCount,total:this.chart.length,miss:this.miss,durationMs:Math.max(0,Math.round(this.elapsed*1000)),accelerated:this.accelerated,mode:this.accelerated?'ACCELERATED':'NORMAL',finalePerformed,performance};this.stop();this.onComplete?.(result);}
}
root.RhythmEngine=RhythmEngine;
})(window);
