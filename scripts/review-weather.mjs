// Local-only deterministic render evidence. Clips are 10 seconds at 6 fps;
// temporal safety is measured separately at 30 fps, never inferred from these.
import {mkdir,writeFile,rename} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {launchVisualBrowser} from './visual-browser.mjs';
import {openReference} from './look-support.mjs';
import {loadAlbumBoard} from './album-storyboard.mjs';
import {contactSheet} from './look-metrics.mjs';
import {LINE_PRESETS,RAIN_PRESETS,weatherDefaults} from '../src/components/stage/weather.ts';
const out=process.env.WEATHER_OUT||`artifacts/weather/review-${new Date().toISOString().replace(/[:.]/g,'-')}`;
await mkdir(out,{recursive:true});
const b=await loadAlbumBoard(),row=b.rows.find(r=>r.title==='Sa Pa');
const ref={id:row.selected.localId,title:row.title,slug:'sa-pa',duration:row.duration,story:row.story,score:row.score};
const presets=[...LINE_PRESETS.slice(1).map(line=>({name:line,line,rain:'off'})),...RAIN_PRESETS.slice(1).map(rain=>({name:rain,line:'off',rain}))];
let report={method:'Native score clock, fixed seed/camera/quality. Two cover-role palettes and 1280×720 desktop / 390×844 phone (DPR1). Silent 10 s clips at 6 fps for taste review, not temporal safety evidence.',stills:[],clips:[],errors:[]};
const browser=await launchVisualBrowser();
const onlyCombos=process.argv.includes('--combinations');
const linesOnly=process.argv.includes('--lines');
const selectedPreset=process.argv.find(a=>a.startsWith('--preset='))?.split('=')[1];
if(linesOnly||selectedPreset||onlyCombos){const {readFile}=await import('node:fs/promises');report=JSON.parse(await readFile(`${out}/summary.json`,'utf8'));}
const capturePresets=selectedPreset?presets.filter(p=>p.name===selectedPreset):linesOnly?presets.filter(p=>p.line!=='off'):presets;
async function encode(handle,path,seconds,settings,real=false){
 const encoder=spawn('/usr/local/bin/ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','6','-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','20','-pix_fmt','yuv420p',path]);let error='';encoder.stderr.on('data',d=>error+=d);
 const done=new Promise((resolve,reject)=>{encoder.once('error',reject);encoder.on('exit',code=>code===0?resolve():reject(Error(error)));});
 for(let i=0;i<seconds*6;i++){
  await handle.advance(1/6,true);
  const encoded=await handle.page.evaluate(()=>document.querySelector('#stage canvas').toDataURL('image/jpeg',.88).split(',')[1]);
  const buffer=Buffer.from(encoded,'base64');
  if(!encoder.stdin.write(buffer))await new Promise(resolve=>encoder.stdin.once('drain',resolve));
 }
 encoder.stdin.end();await done;
 report.clips=report.clips.filter(c=>c.path!==path);
 report.clips.push({path,seconds,fps:6,settings,drive:real?'track':'sliders'});
}
try{
 if(!onlyCombos)for(const view of [{name:'desktop',width:1280,height:720},{name:'phone',width:390,height:844}]){
  const h=await openReference(browser,ref,{...view,look:1,weather:true,fixed:true});
  for(const palette of ['outhere','sometimes-rain']){
   const cells=[];
   for(const preset of capturePresets){
    const settings={...weatherDefaults(),...preset,palette},stem=`${palette}-${view.name}-${preset.name}`;
    await h.page.evaluate(s=>window.__lab.controller.previewWeather(s),settings);await h.seek(ref.duration*.65);
    const path=`${out}/${stem}.png`;await writeFile(path,Buffer.from(await h.page.evaluate(()=>document.querySelector('#stage canvas').toDataURL('image/png').split(',')[1]),'base64'));cells.push({path,label:preset.name});report.stills=report.stills.filter(s=>s.path!==path);report.stills.push({palette,view:view.name,preset:preset.name,path});
    if(!process.argv.includes('--stills'))await encode(h,`${out}/${stem}.mp4`,10,settings);
    console.log(stem);
   }
   await contactSheet(presets.map(p=>({path:`${out}/${palette}-${view.name}-${p.name}.png`,label:p.name})),`${out}/${palette}-${view.name}-sheet.png`,{columns:4,tileWidth:320});
  }
  report.errors.push(...h.errors);await h.context.close();
 }
 if(!process.argv.includes('--stills')&&!process.argv.includes('--no-combinations'))for(const title of ['Sa Pa','Sometimes Rain++']){
  const r=b.rows.find(r=>r.title===title),h=await openReference(browser,{id:r.selected.localId,title:r.title,slug:title,duration:r.duration,story:r.story,score:r.score},{look:1,weather:true,fixed:true});
  const settings={...weatherDefaults(),line:'exhale',rain:'veil',mist:.5,drive:'track',palette:'track'};
  await h.page.evaluate(s=>window.__lab.controller.previewWeather(s),settings);await h.seek(r.duration-60);
  const slug=title==='Sa Pa'?'sa-pa':'sometimes-rain';await encode(h,`${out}/${slug}-last-minute.mp4`,60,settings,true);
  // Keep private audio only in ignored review artifacts.
  const audioPath=`${out}/${slug}-with-audio.mp4`;
  const mux=spawn('/usr/local/bin/ffmpeg',['-y','-loglevel','error','-i',`${out}/${slug}-last-minute.mp4`,'-ss',String(r.duration-60),'-i',r.selected.sourcePath,'-map','0:v:0','-map','1:a:0','-t','60','-c:v','copy','-c:a','aac','-b:a','192k',audioPath]);
  await new Promise((resolve,reject)=>{mux.once('error',reject);mux.once('exit',code=>code===0?resolve():reject(Error('Audio mux failed')));});
  await rename(audioPath,`${out}/${slug}-last-minute.mp4`);report.clips.at(-1).audio='Selected local recording, last 60 seconds';
  report.errors.push(...h.errors);await h.context.close();console.log(`${slug} last minute`);
 }
}finally{await browser.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2));console.log(out);}
if(report.errors.length)process.exitCode=1;
