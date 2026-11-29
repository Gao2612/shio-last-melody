// Capture unmodified game renderer, actual New Game flow; input autoplay only.
// Requires local dev dependencies: electron and playwright. No production dependency.
const { _electron } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const ROOT = path.resolve(__dirname, '../..'), OUT = path.join(ROOT, 'docs/art/steam/screenshots');
const wait = ms => new Promise(r => setTimeout(r,ms));
(async () => {
  fs.mkdirSync(OUT,{recursive:true});
  const profile = fs.mkdtempSync(path.join(os.tmpdir(),'shio-store-'));
  // Windows resolves appData through the OS, so APPDATA alone does not isolate it.
  const bootstrap=path.join(profile,'capture-main.cjs');
  fs.writeFileSync(bootstrap,`const {app}=require('electron');app.setPath('appData',${JSON.stringify(profile)});require(${JSON.stringify(path.join(ROOT,'desktop/main.cjs'))});`);
  const save = path.join(profile,'ShioLastMelody/save'); fs.mkdirSync(save,{recursive:true});
  fs.writeFileSync(path.join(save,'shio-save.json'),JSON.stringify({'shio.settings.v1':JSON.stringify({textSpeed:0})}));
  const app = await _electron.launch({ executablePath:require('electron'), args:[bootstrap,'--lang=zh-CN'], cwd:ROOT,
    env:{...process.env,APPDATA:profile,XDG_CONFIG_HOME:profile,LANG:'zh_CN.UTF-8'} });
  const p = await app.firstWindow(), errors=[], shots=[];
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0];w.setMinimumSize(800,600);w.setContentSize(1920,1080);w.hide();});
  try {
    await p.waitForFunction(()=>window.__shio?.screen==='title'); await wait(1500);
    await p.evaluate(()=>{const e=window.__shio.engine,c=e.configure.bind(e);e.configure=s=>c({...s,autoplay:true});});
    await p.evaluate(()=>[...document.querySelectorAll('#titleMenu button')].find(b=>b.querySelector('b').textContent==='New Game').click());
    await wait(700); await p.locator('#modalActions .btn').first().click(); await wait(4200);
    const captured = new Set(), start=Date.now();
    const shot = async name=>{await wait(1800);await p.screenshot({path:path.join(OUT,name+'.png'),scale:'css'});shots.push(name);console.log('Captured',name);};
    while(Date.now()-start<600000 && shots.length<6){
      const st=await p.evaluate(()=>({screen:window.__shio.screen,stage:window.__shio.run.currentStage,
        scene:document.querySelector('#scene')?.innerHTML||'',speaker:document.querySelector('#dlgName')?.textContent||'',
        cg:document.querySelector('#cg')?.classList.contains('on'),
        choices:!document.querySelector('#choices').hidden&&!document.querySelector('#choices').classList.contains('picked')}));
      if(st.screen==='story'){
        if(st.choices){
          const buttons=p.locator('#choices button');const labels=await buttons.allTextContents();
          const no=labels.findIndex(x=>x.includes('下次吧'));await buttons.nth(no>=0?no:0).click();await wait(900);continue;
        }
        // First encounter CG, no ending CG or medical/revelation scenes.
        if(st.stage===0&&st.cg&&!captured.has('cg')){captured.add('cg');await shot('02_first_meeting');}
        const bg=await p.evaluate(()=>document.querySelector('.scene-img')?.getAttribute('style')||'');
        if(!st.cg && st.stage<=1 && st.speaker==='汐' && /train-dusk|station-piano|record-shop|street-day/.test(bg)){
          const id=bg.match(/bg_([^.'\/]+)\./)?.[1];
          if(id&&!captured.has(id)){captured.add(id);if(id==='record-shop')await wait(4000);await shot(`story_${id}`);}
        }
        await p.keyboard.press('Enter');await wait(55);
      } else if(st.screen==='select'){
        if(await p.locator('#selPlay').isVisible()){await p.locator('#selPlay').click();await wait(600);}
      } else if(st.screen==='play'){
        if(await p.locator('.interlude-modal').isVisible()){await p.locator('#modalActions .btn.primary').click();continue;}
        if(!captured.has('play'+st.stage)){captured.add('play'+st.stage);await wait(7500);await shot(`play_${st.stage}`);} else await wait(250);
      } else if(st.screen==='result'){
        if(st.stage>1)break;
        await wait(700);await p.locator('#resActions .btn.primary').click();await wait(500);
      } else if(st.screen==='ending')break; else await wait(150);
    }
    fs.writeFileSync(path.join(OUT,'capture.json'),JSON.stringify({source:'Unmodified Electron development renderer; new game flow, input autoplay',viewport:[1920,1080],shots,errors},null,2)+'\n');
    if(shots.length<5||errors.length)throw new Error(JSON.stringify({shots,errors}));
  } finally {await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
