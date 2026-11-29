// Check the deliverable contract, independent of the export implementation.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict'), sharp=require('sharp');
const ROOT=path.resolve(__dirname,'../..');
(async()=>{
 const sizes={header_capsule:[920,430],small_capsule:[462,174],main_capsule:[1232,706],vertical_capsule:[748,896],library_capsule:[600,900],library_header:[920,430],library_hero:[3840,1240],library_logo:[1280,416]};
 for(const [name,size]of Object.entries(sizes)){
  const file=path.join(ROOT,`docs/art/steam/${name}.png`),m=await sharp(file).metadata();
  assert.deepEqual([m.width,m.height],size,name);
  if(name==='library_logo'){assert.ok(m.hasAlpha);assert.equal((await sharp(file).stats()).channels[3].min,0);}
 }
 for(const time of ['morning','rain','dusk','night']){
  const m=await sharp(path.join(ROOT,`assets/bg/bg_title-${time}.webp`)).metadata();assert.deepEqual([m.width,m.height],[2560,1440]);
 }
 for(const name of ['shio-logo-vector','shio-logo-stacked']){
  const svg=fs.readFileSync(path.join(ROOT,`assets/logo/${name}.svg`),'utf8');
  assert.ok(svg.includes('<path'));assert.ok(!/<(?:image|text)\b|data:image|https?:\/\/(?!www.w3.org)/.test(svg));
 }
 const dir=path.join(ROOT,'docs/art/steam/screenshots'), shots=fs.readdirSync(dir).filter(x=>x.endsWith('.png'));
 assert.ok(shots.length>=5,'At least five actual screenshots');
 for(const name of shots){const m=await sharp(path.join(dir,name)).metadata();assert.deepEqual([m.width,m.height],[1920,1080]);}
 const report=JSON.parse(fs.readFileSync(path.join(dir,'capture.json'),'utf8'));
 assert.equal(report.errors.length,0);assert.equal(report.shots.length,shots.length);
 console.log('Delivery verified: 8 Steam images, 4 title variants, 2 portable SVGs, '+shots.length+' game screenshots.');
})().catch(e=>{console.error(e);process.exitCode=1;});
