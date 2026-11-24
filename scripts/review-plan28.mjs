import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {loadAlbumBoard} from './album-storyboard.mjs';
import {privateWeatherStory} from './weather-workbench.mjs';
import {unpackPrivateStory} from '../src/components/stage/orchestration.ts';
import {launchVisualBrowser} from './visual-browser.mjs';
import {openReference} from './look-support.mjs';
import {contactSheet} from './look-metrics.mjs';

const phase=process.argv[2];
if(!['before','after'].includes(phase))throw Error('Choose before or after');
const out=`artifacts/plan28/${phase}`;
await mkdir(out,{recursive:true});
const board=await loadAlbumBoard();
const files=['src/components/stage/params.ts','src/components/stage/runtime.ts','src/components/stage/scene.ts','src/components/stage/compositor.ts'];
const recipe=async()=>Object.fromEntries(await Promise.all(files.map(async file=>[file,createHash('sha256').update(await readFile(file)).digest('hex')])));
const report={phase,method:'1527×851 CSS, DPR 2, seed 26, fixed camera, native song clock, saved private weather. Mean linear Rec.709 luminance of every final framebuffer pixel at every integer song second (including t=0). No UI in luminance samples. Separate screenshots include the real review playhead. Not native audio playback evidence.',recipe:await recipe(),rows:[],errors:[]};
if(process.argv.includes('--resume')){
 const previous=JSON.parse(await readFile(`${out}/summary.json`,'utf8'));
 if(previous.phase!==phase||JSON.stringify(previous.recipe)!==JSON.stringify(report.recipe))throw Error('Cannot resume across renderer changes');
 report.rows=previous.rows;report.errors=previous.errors;
}
const browser=await launchVisualBrowser();
const before=phase==='after'?JSON.parse(await readFile('artifacts/plan28/before/summary.json','utf8')):null;
try{
 for(const row of board.rows){
  const completed=report.rows.find(r=>r.id===row.id);
  if(completed){if(completed.recording!==row.selected.sha256)throw Error('Recording changed during capture');continue;}
  const slug=row.id.replace(/\W/g,'-');
  const ref={id:row.selected.localId,title:row.title,duration:row.duration,story:unpackPrivateStory(privateWeatherStory(row)),score:row.score};
  const h=await openReference(browser,ref,{width:1527,height:851,dpr:2,look:1,rings:'off',fixed:true});
  await h.page.evaluate(()=>window.__lab.controller.playWeatherLooks(true));
  await h.seek(0);
  const samples=[];
  for(let start=0;start<Math.floor(row.duration)+1;start+=10){
   samples.push(...await h.page.evaluate(({start,end})=>{
    const l=window.__lab,stage=document.querySelector('#stage canvas'),canvas=document.createElement('canvas');
    canvas.width=stage.width;canvas.height=stage.height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true}),lut=Float64Array.from({length:256},(_,i)=>i/255<=.04045?i/255/12.92:((i/255+.055)/1.055)**2.4),result=[];
    for(let second=start;second<end;second++){
     if(second)for(let step=0;step<60;step++){
      l.state.pos=second-1+(step+1)/60;
      l.writer.transport('playing',l.state.pos,l.state.duration);
      l.controller.continuityFrame({dt:1/60,render:step===59,readback:false});
     }
     ctx.drawImage(stage,0,0);const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
     let sum=0;
     for(let i=0;i<data.length;i+=4)sum+=.2126*lut[data[i]]+.7152*lut[data[i+1]]+.0722*lut[data[i+2]];
     result.push({at:second,mean:sum/(data.length/4),pixels:data.length/4});
    }
    return result;
   },{start,end:Math.min(start+10,Math.floor(row.duration)+1)}));
  }
  const minimum=samples.reduce((a,b)=>b.mean<a.mean?b:a);
  const requested=[{name:'minimum',at:minimum.at}];
  if(row.id==='site:188666117')requested.push(...[5,20,45].map(at=>({name:`rain-${at}`,at})));
  if(row.title==='Atlya')requested.push({name:'atlya-64',at:64});
  const baseline=before?.rows.find(r=>r.id===row.id);
  if(baseline&&baseline.minimum.at!==minimum.at)requested.push({name:'before-minimum',at:baseline.minimum.at});
  const stills=[];
  for(const item of requested){
   await h.seek(item.at);const path=`${out}/${slug}-${item.name}.png`;
   await h.page.screenshot({path});stills.push({...item,path});
  }
  report.rows.push({id:row.id,title:row.title,recording:row.selected.sha256,duration:row.duration,minimum,samples,stills});
  report.errors.push(...h.errors);await h.context.close();
  await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2)+'\n');
  console.log(`${phase}: ${row.title}: min ${minimum.mean.toFixed(6)} at ${minimum.at}s (${samples.length} samples)`);
 }
 await contactSheet(report.rows.flatMap(r=>r.stills.map(s=>({path:s.path,label:`${r.title} · ${s.at}s · ${phase}`}))),`${out}/sheet.png`,{columns:3});
 if(before){
  const pairs=[];
  for(const row of report.rows){
   const old=before.rows.find(r=>r.id===row.id);
   for(const s of old.stills){
    const current=row.stills.find(c=>c.at===s.at);
    if(current)pairs.push({path:s.path,label:`${row.title} ${s.at}s · BEFORE`},{path:current.path,label:`${row.title} ${s.at}s · AFTER`});
   }
  }
  await contactSheet(pairs,'artifacts/plan28/comparison.png',{columns:2,tileWidth:640});
 }
}finally{
 await browser.close();report.recipeAfter=await recipe();
 report.recipeStable=JSON.stringify(report.recipe)===JSON.stringify(report.recipeAfter);
 await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2)+'\n');
}
if(report.errors.length||!report.recipeStable)process.exitCode=1;
