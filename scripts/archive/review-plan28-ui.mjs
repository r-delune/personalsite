import {mkdir,writeFile} from 'node:fs/promises';
import {loadAlbumBoard} from './album-storyboard.mjs';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
const phase=process.argv[2];
if(!['before','after'].includes(phase))throw Error('Choose before or after');
const out=`artifacts/plan28/${phase}`;await mkdir(out,{recursive:true});
const board=await loadAlbumBoard(),browser=await launchVisualBrowser(),report={phase,method:'Actual home page, real dock and index; selected private score; paused audio, manually reconstructed native visual time. Canvas-only luminance sampled within text rectangles, without glyph pixels. Not a native-playback test.',rows:[],errors:[]};
try{
 const context=await browser.newContext({viewport:{width:1527,height:851},deviceScaleFactor:2}),page=await context.newPage();
 page.on('pageerror',e=>report.errors.push(e.message));
 await page.routeWebSocket('**',s=>s.close());
 await page.goto(`${labUrl}/?look=1&debug=1&seed=26&inscriptions=0`,{waitUntil:'networkidle'});
 await page.waitForFunction(()=>document.querySelector('#stage')?.dataset.renderer==='webgl');
 for(const [title,at] of [['Cloud Again',20],['Atlya',64]]){
  const row=board.rows.find(r=>r.title===title);
  const result=await page.evaluate(async({row,at})=>{
   // Import exactly the module instances used by the page, including Vite's
   // timestamp if HMR supplied one, to avoid a second player/store instance.
   const module=async suffix=>{
    const url=performance.getEntriesByType('resource').map(e=>e.name).filter(url=>new URL(url).pathname===suffix).at(-1);
    if(!url)throw Error(`Page did not load ${suffix}`);
    return import(url);
   };
   const p=await module('/src/lib/player.ts'),{stageWriter}=await module('/src/lib/stage-bridge.ts');
   const {initStage}=await module('/src/components/stage/runtime.ts'),c=await initStage();
   const response=await fetch(`/__lab/weather-workbench?id=${encodeURIComponent(row.id)}`),{media}=await response.json();
   p.registerDevMedia(media);p.devAudioElement().muted=true;
   await p.playTrack(media.id,at);p.pause();p.seek(at);
   const {exitPlayMode}=await module('/src/lib/ui-mode.ts');
   exitPlayMode();
   stageWriter.ui('listen');stageWriter.route('home');
   await c.refreshMusicData();
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   stageWriter.exclusions(Array.from(document.querySelectorAll('[data-stage-exclude]')));
   stageWriter.seek(at);stageWriter.transport('paused',at,row.duration);
   for(let i=0;i<120;i++)c.continuityFrame({dt:1/60,render:i===119,readback:false});
   const canvas=document.querySelector('#stage canvas'),copy=document.createElement('canvas');copy.width=canvas.width;copy.height=canvas.height;
   const ctx=copy.getContext('2d',{willReadFrequently:true});ctx.drawImage(canvas,0,0);
   const dpr=canvas.width/innerWidth,linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
   const samples=[];
   for(const element of document.querySelectorAll('.rail a span:not(.nav-index):not(.nav-dev-badge),.dock-title,.dock-secondary,.dock-times')){
    const rect=element.getBoundingClientRect();if(rect.width<=0||rect.height<=0)continue;
    const x=Math.max(0,Math.floor(rect.left*dpr)),y=Math.max(0,Math.floor(rect.top*dpr)),w=Math.min(copy.width-x,Math.ceil(rect.width*dpr)),h=Math.min(copy.height-y,Math.ceil(rect.height*dpr));
    if(w<=0||h<=0)continue;
    const bytes=ctx.getImageData(x,y,w,h).data;let maxChannel=0,maxY=0;
    for(let i=0;i<bytes.length;i+=4){maxChannel=Math.max(maxChannel,bytes[i]/255,bytes[i+1]/255,bytes[i+2]/255);maxY=Math.max(maxY,.2126*linear(bytes[i]/255)+.7152*linear(bytes[i+1]/255)+.0722*linear(bytes[i+2]/255));}
    const css=getComputedStyle(element),rgba=css.color.match(/[\d.]+/g)?.map(Number);
    let contrast=null;
    if(rgba?.length>=3){const alpha=rgba[3]??1,fg=rgba.slice(0,3).map(v=>linear((alpha*v/255)+(1-alpha)*maxChannel)),fgY=.2126*fg[0]+.7152*fg[1]+.0722*fg[2];contrast=(fgY+.05)/(maxY+.05);}
    samples.push({text:element.textContent,colour:css.color,maxCanvasChannel:maxChannel,maxCanvasLuminance:maxY,contrastEstimate:contrast});
   }
   return {time:at,samples,ceiling:.14+.5/255,ceilingPass:samples.every(s=>s.maxCanvasChannel<=.14+.5/255+1/255),stage:document.querySelector('#stage').dataset};
  },{row:{id:row.id,duration:row.duration},at});
  await page.screenshot({path:`${out}/home-${title.replaceAll(' ','-').toLowerCase()}-${at}.png`});
  report.rows.push({title,...result});
 }
 await context.close();
}finally{await browser.close();await writeFile(`${out}/ui.json`,JSON.stringify(report,null,2)+'\n');}
console.log(JSON.stringify(report,null,2));
if(report.errors.length||report.rows.some(r=>!r.ceilingPass))process.exitCode=1;
