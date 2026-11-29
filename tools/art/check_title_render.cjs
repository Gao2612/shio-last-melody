const fs=require('fs'),path=require('path'),os=require('os');
const ROOT=path.resolve(__dirname,'../..'),{_electron}=require(path.join(ROOT,'node_modules/playwright'));
const OUT=process.env.ART_QA_OUT||path.join(os.tmpdir(),'shio-title-render-qa');fs.mkdirSync(OUT,{recursive:true});const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'shio-title-qa-')),boot=path.join(profile,'main.cjs');
 fs.writeFileSync(boot,`const {app}=require('electron');app.setPath('appData',${JSON.stringify(profile)});require(${JSON.stringify(path.join(ROOT,'desktop/main.cjs'))});`);
 const app=await _electron.launch({executablePath:require(path.join(ROOT,'node_modules/electron')),args:[boot],cwd:ROOT});
 try{
 const p=await app.firstWindow(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await p.waitForFunction(()=>window.__shio?.screen==='title');await wait(1600);
 for(const [w,h]of [[1920,1080],[1366,768]]){
 await app.evaluate(({BrowserWindow},[w,h])=>{const b=BrowserWindow.getAllWindows()[0];b.setMinimumSize(800,600);b.setContentSize(w,h);b.showInactive();},[w,h]);
 for(const time of ['morning','rain','dusk','night']){
 const state=await p.evaluate(async time=>{
 const id='title-'+time,html=ShioAssets.sceneMarkup(id);if(!html.includes('bg_'+id+'.webp'))throw Error('Wrong title asset');
 document.getElementById('bgA').innerHTML=html;document.getElementById('bgA').classList.add('on');
 document.getElementById('bgB').classList.remove('on');document.getElementById('stage').dataset.tone=ShioAssets.SCENES[id].tone;
 const im=new Image();im.src='assets/bg/bg_'+id+'.webp';await im.decode();return [im.naturalWidth,im.naturalHeight];
 },time);
 if(state[0]!==2560||state[1]!==1440)throw Error('Background dimensions');
 await wait(1600);await p.screenshot({path:path.join(OUT,`title-${time}-${w}.png`)});
 }
 }
 if(errors.length)throw Error(JSON.stringify(errors));
 fs.writeFileSync(path.join(OUT,'title-render.json'),JSON.stringify({viewports:[[1920,1080],[1366,768]],times:['morning','rain','dusk','night'],errors},null,2));
 console.log('Eight title renders captured; no renderer errors.');
 }finally{await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
