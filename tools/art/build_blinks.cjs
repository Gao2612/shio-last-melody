// Register AI-edited eye patches onto untouched original PNGs.
// This avoids full-image generative drift. All pixels outside the two eye boxes
// and the entire alpha channel must remain identical to the source sprite.
const sharp=require('sharp'), fs=require('node:fs'), path=require('node:path');
const ROOT=path.resolve(__dirname,'../..');
const config=[
  {outfit:'spring',expr:'smile',targets:[[629,278,100,58],[755,257,100,62]],half:[[305,219,62,36],[398,206,62,36]],closed:[[303,223,62,36],[396,210,62,36]]},
  {outfit:'summer',expr:'smile',targets:[[630,298,104,62],[758,277,104,64]],half:[[306,239,66,38],[401,225,66,38]],closed:[[305,228,66,38],[401,215,66,38]]},
  {outfit:'hospital',expr:'neutral',targets:[[628,287,106,66],[753,263,106,69]],half:[[307,216,66,38],[400,202,66,38]],closed:[[309,219,66,38],[399,205,66,38]]},
];
(async()=>{
  for(const c of config){
    const stem=`shio_${c.outfit}_stand_${c.expr}`,dir=path.join(ROOT,'assets/characters/shio');
    const orig=await sharp(path.join(dir,stem+'.png')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    for(const state of ['half','closed']){
      const data=Buffer.from(orig.data), gen=path.join(ROOT,`docs/art/blink/source/${c.outfit}-${state}.png`);
      for(let e=0;e<2;e++){
        const [x,y,w,h]=c.targets[e], [gx,gy,gw,gh]=c[state][e];
        const patch=await sharp(gen).extract({left:gx,top:gy,width:gw,height:gh}).resize(w,h).ensureAlpha().raw().toBuffer();
        // Match surrounding skin before feathering, avoiding rectangular colour seams.
        const a0=[0,0,0],b0=[0,0,0];let count=0;
        for(let j=0;j<h;j++)for(let i=0;i<w;i++){
          const dst=((y+j)*orig.info.width+x+i)*4,src=(j*w+i)*4;
          if(orig.data[dst]>180&&orig.data[dst+1]>140&&patch[src]>180&&patch[src+1]>140){
            for(let k=0;k<3;k++){a0[k]+=orig.data[dst+k];b0[k]+=patch[src+k];}count++;
          }
        }
        const shift=a0.map((v,k)=>(v-b0[k])/Math.max(1,count));
        for(let j=0;j<h;j++)for(let i=0;i<w;i++){
          const dst=((y+j)*orig.info.width+x+i)*4,src=(j*w+i)*4;
          // Feather the patch perimeter; preserve source transparency exactly.
          const a=Math.min(1,Math.min(i,j,w-1-i,h-1-j)/12);
          for(let k=0;k<3;k++)data[dst+k]=Math.round(data[dst+k]*(1-a)+Math.max(0,Math.min(255,patch[src+k]+shift[k]))*a);
        }
      }
      const dest=path.join(dir,`${stem}_blink-${state}.png`);
      await sharp(data,{raw:{width:orig.info.width,height:orig.info.height,channels:4}}).png().toFile(dest);
      // Verify generated frame against source before accepting it.
      for(let i=0;i<data.length;i++){
        const px=Math.floor(i/4),x=px%orig.info.width,y=Math.floor(px/orig.info.width);
        const eye=c.targets.some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h);
        if((!eye||i%4===3)&&data[i]!==orig.data[i])throw Error('Sprite invariant failed: '+dest);
      }
      console.log(stem,state,'registered; non-eye pixels and alpha unchanged');
    }
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
