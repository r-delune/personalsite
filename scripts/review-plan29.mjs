import {mkdir,readFile,writeFile,stat} from 'node:fs/promises';
import {loadAlbumBoard} from './album-storyboard.mjs';
import {privateWeatherStory} from './weather-workbench.mjs';
import {unpackPrivateStory} from '../src/components/stage/orchestration.ts';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
import {openReference} from './look-support.mjs';
import {contactSheet} from './look-metrics.mjs';
const phase=process.argv[2];if(!['before','after'].includes(phase))throw Error('Choose before or after');
const out=`artifacts/plan29/${phase}`;await mkdir(out,{recursive:true});
const board=await loadAlbumBoard(),manifest=JSON.parse(await readFile('.local-tracks/manifest.json','utf8'));
const report={phase,server:labUrl,controlledPrivatePayload:phase==='after',liveApiVerificationPending:phase==='after',method:'1527×851 DPR2, seed26, fixed camera. AFTER intercepts the private-story response with the freshly compiled payload while the dev server awaits a backend restart; uses the real renderer. GPU: every section sampled for 650ms, discard first 250ms; heaviest section rerun in three 1s windows discarding first 250ms. Raw GPU timer queries; isolated from screenshot/video capture. No fixed performance budget implied.',rows:[],errors:[]};
const browser=await launchVisualBrowser();
const median=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)]??null;
try{
 for(const row of board.rows){
  const slug=row.id.replace(/\W/g,'-'),file=`.local-tracks/data/${manifest.entries[row.selected.localId.slice(6)].key}/storyboard.json`,compiled=unpackPrivateStory(JSON.parse(await readFile(file,'utf8')));
  const story=unpackPrivateStory(privateWeatherStory(row));
  await writeFile(`${out}/${slug}-story.json`,JSON.stringify(story,null,2)+'\n');
  await writeFile(`${out}/${slug}-authoring.json`,JSON.stringify(row.doc,null,2)+'\n');
  const h=await openReference(browser,{id:row.selected.localId,title:row.title,duration:row.duration,story,score:row.score},{width:1527,height:851,dpr:2,look:1,rings:'off',fixed:true,...(phase==='after'?{privatePayload:privateWeatherStory(row)}:{})});
  await h.page.evaluate(()=>window.__lab.controller.playWeatherLooks(true));
  const measure=async ms=>h.page.evaluate(async ms=>{
   const c=window.__lab.controller,values=[];let serial=-1;const start=performance.now();
   while(performance.now()-start<ms){await new Promise(requestAnimationFrame);c.continuityFrame({dt:1/60,readback:false});const probe=c.inspect().probe;if(performance.now()-start>250&&probe.gpu!==null&&probe.serial!==serial)values.push(probe.gpu);serial=probe.serial;}
   return values;
  },ms);
  const costs=[];
  for(const [i,s] of story.sections.entries()){
   const at=Math.min(s.end-.02,s.start+Math.min(2,(s.end-s.start)/2));await h.seek(at);
   const samples=await measure(650);costs.push({section:i,at,samples,median:median(samples)});
  }
  const heaviest=costs.filter(c=>c.median!==null).reduce((a,b)=>!a||b.median>a.median?b:a,null);
  const heavySamples=[];
  if(heaviest){await h.seek(heaviest.at);for(let repeat=0;repeat<3;repeat++)heavySamples.push(...await measure(1000));}
  const stills=[];
  if(phase==='after')for(const [i,s] of story.sections.entries()){
   const at=Math.min(s.end-.02,s.start+Math.min(2,(s.end-s.start)/2));await h.seek(at);
   const colour=await h.page.evaluate(()=>{
    const stage=document.querySelector('#stage canvas'),canvas=document.createElement('canvas');canvas.width=256;canvas.height=144;const ctx=canvas.getContext('2d');ctx.drawImage(stage,0,0,256,144);const d=ctx.getImageData(0,0,256,144).data;let x=0,y=0,saturation=0,n=0;
    for(let i=0;i<d.length;i+=4){const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255,max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;if(max<.035||delta<.005)continue;let h=max===r?((g-b)/delta+6)%6:max===g?(b-r)/delta+2:(r-g)/delta+4;h*=Math.PI/3;const s=delta/max;x+=Math.cos(h)*s;y+=Math.sin(h)*s;saturation+=s;n++;}
    return {meanHueDegrees:(Math.atan2(y,x)*180/Math.PI+360)%360,meanSaturation:n?saturation/n:0,colouredPixels:n,sampling:'256×144 image, HSV means over pixels V>=.035 and chroma>=.005; hue weighted by saturation'};
   });
   const path=`${out}/${slug}-${i}.png`;await h.page.screenshot({path});stills.push({section:i,at,path,...colour});
  }
  if(stills.length)await contactSheet(stills.map(s=>({path:s.path,label:`${row.title} · ${s.section+1} · ${s.at.toFixed(1)}s · H${s.meanHueDegrees.toFixed(0)}`})),`${out}/${slug}-sheet.png`,{columns:3});
  report.rows.push({id:row.id,title:row.title,compiledSections:compiled.sections.length,draftSections:row.story.sections.length,playedPrivateSections:story.sections.length,compiledPalette:compiled.palette,compiledSurfaceSections:compiled.sections.filter(s=>s.surface).length,compiledMtime:(await stat(file)).mtime.toISOString(),authoringMtime:(await stat(row.file)).mtime.toISOString(),privateBytes:Buffer.byteLength(JSON.stringify(privateWeatherStory(row))),costs,heaviest:heaviest?{section:heaviest.section,at:heaviest.at,samples:heavySamples,median:median(heavySamples)}:null,stills});
  report.errors.push(...h.errors);await h.context.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2)+'\n');console.log(phase,row.title,`${compiled.sections.length} compiled / ${story.sections.length} private`,heaviest?.section,median(heavySamples));
 }
 if(phase==='after')await contactSheet(report.rows.map(r=>({path:r.stills[Math.floor(r.stills.length/2)].path,label:r.title})),'artifacts/plan29/album-strip.png',{columns:9,tileWidth:320});
}finally{await browser.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2)+'\n');}
if(report.errors.length)process.exitCode=1;
