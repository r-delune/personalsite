// Reviews vu orchestration.
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {loadAlbumBoard} from './album-storyboard.mjs';
import {privateWeatherStory} from './weather-workbench.mjs';
import {unpackPrivateStory} from '../src/components/stage/orchestration.ts';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
import {openReference} from './look-support.mjs';
import {contactSheet} from './look-metrics.mjs';
const out=process.env.ORCHESTRATION_OUT||'artifacts/orchestration/rendered';await mkdir(out,{recursive:true});
const files=['src/components/stage/runtime.ts','src/components/stage/scene.ts','src/components/stage/weather-glsl.ts','src/components/stage/weather-transition-glsl.ts'];
const recipe=async()=>Object.fromEntries(await Promise.all(files.map(async file=>[file,createHash('sha256').update(await readFile(file)).digest('hex')])));
const report={recipeBefore:await recipe(),recipeAfter:null,rows:[],errors:[],unverified:['Wave ladder and fractal rendering remain disabled pending the Plan 25 gate.']};
const board=await loadAlbumBoard(),browser=await launchVisualBrowser();
try{
 for(const row of board.rows){
  const story=unpackPrivateStory(privateWeatherStory(row)),ref={id:row.selected.localId,title:row.title,slug:row.id.replace(/\W/g,'-'),duration:row.duration,story,score:row.score};
  const h=await openReference(browser,ref,{look:1,rings:'off'});
  await h.page.evaluate(()=>window.__lab.controller.playWeatherLooks(true));
  const cells=[];
  for(const [i,section] of row.story.sections.entries()){
   await h.seek(Math.min(row.duration-.02,section.start+2));const path=`${out}/${ref.slug}-${i}.png`;await h.page.screenshot({path});
   cells.push({path,label:`${row.title} · ${section.label||i+1} · ${section.start.toFixed(1)}s`});
  }
  await contactSheet(cells,`${out}/${ref.slug}-sheet.png`,{columns:3});
  // Native clock and rendered linear Rec.709 differences, same metric as the
  // Plan 24 probe. Report flags; no taste or safety claim follows from this.
  await h.seek(0);
  const samples=await h.page.evaluate(async duration=>{
   const l=window.__lab,stage=document.querySelector('#stage canvas'),c=document.createElement('canvas');c.width=64;c.height=36;const ctx=c.getContext('2d',{willReadFrequently:true}),history=[],samples=[],linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
   for(let tick=0;tick<=Math.floor(duration*2);tick++){
    if(tick)for(let step=0;step<30;step++){l.state.pos+=1/60;l.writer.transport('playing',l.state.pos,l.state.duration);l.controller.continuityFrame({dt:1/60,render:step===29,readback:false});}
    ctx.drawImage(stage,0,0,64,36);const bytes=ctx.getImageData(0,0,64,36).data,Y=new Float32Array(64*36);let mean=0;
    for(let i=0;i<Y.length;i++){Y[i]=.2126*linear(bytes[i*4]/255)+.7152*linear(bytes[i*4+1]/255)+.0722*linear(bytes[i*4+2]/255);mean+=Y[i];}mean/=Y.length;
    if(history.length===4){const old=history.shift();let delta=0;for(let i=0;i<Y.length;i++)delta+=Math.abs(Y[i]-old[i]);samples.push([tick/2,delta/Y.length,mean,delta/Y.length/Math.max(.0001,mean)]);}
    history.push(Y);if(tick%20===0)await new Promise(r=>setTimeout(r,0));
   }return samples;
  },row.duration);
  const flags=[];let start=null;for(let i=0;i<=samples.length;i++){const sample=samples[i];if(sample&&sample[3]<.355){start??=sample[0];continue;}if(start!==null){const end=samples[i-1][0];if(end-start>(start<60?8:12))flags.push({start,end});start=null;}}
  report.rows.push({id:row.id,title:row.title,duration:row.duration,sections:cells.length,samples,flags});report.errors.push(...h.errors);await h.context.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2));console.log(row.title,`${cells.length} stills`,`${flags.length} stillness flags`);
 }
 const all=report.rows.flatMap(r=>Array.from({length:r.sections},(_,i)=>({path:`${out}/${r.id.replace(/\W/g,'-')}-${i}.png`,label:`${r.title} · section ${i+1}`})));await contactSheet(all,`${out}/album-sheet.png`,{columns:6,tileWidth:320});
}finally{await browser.close();report.recipeAfter=await recipe();report.recipeStable=JSON.stringify(report.recipeBefore)===JSON.stringify(report.recipeAfter);await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2));}
if(report.errors.length||!report.recipeStable)process.exitCode=1;
