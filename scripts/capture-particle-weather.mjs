import {mkdir,writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {loadAlbumBoard} from './album-storyboard.mjs';
import {privateWeatherStory} from './weather-workbench.mjs';
import {unpackPrivateStory} from '../src/components/stage/orchestration.ts';
import {contactSheet} from './look-metrics.mjs';
import {launchVisualBrowser} from './visual-browser.mjs';
import {openReference} from './look-support.mjs';
const out=process.env.PARTICLE_OUT||'artifacts/plan31/particles';await mkdir(out,{recursive:true});
const board=await loadAlbumBoard(),browser=await launchVisualBrowser();
const report={method:'Deterministic production renderer advanced in exact 1/30 s song-clock steps. Canvas frames encoded at 30 fps with the matching selected recording, AAC 192 kbps. Desktop 1280×720 and phone 390×844, DPR1 for review media. These are native-time offline captures, not a claim of realtime physical-device playback.',clips:[],sheets:[],stills:[],errors:[]};
const reference=row=>({id:row.selected.localId,title:row.title,duration:row.duration,story:privateWeatherStory(row),score:row.score});
const slug=title=>title.toLowerCase().replace(/[^a-z0-9]+/g,'-');
async function still(h,path){await writeFile(path,Buffer.from(await h.page.evaluate(()=>document.querySelector('#stage canvas').toDataURL('image/png').split(',')[1]),'base64'));}
async function clip(h,row,start,seconds,path){
 await h.seek(start);
 const encoder=spawn('/usr/local/bin/ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0','-ss',String(start),'-i',row.selected.sourcePath,'-map','0:v:0','-map','1:a:0','-t',String(seconds),'-c:v','libx264','-preset','fast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k',path]);
 let error='';encoder.stderr.on('data',d=>error+=d);
 const done=new Promise((resolve,reject)=>{encoder.once('error',reject);encoder.once('exit',code=>code===0?resolve():reject(Error(error)));});
 // Observe encoder errors immediately, including early exits with a closed pipe.
 done.catch(()=>{});
 for(let frame=0;frame<seconds*30;frame++){
  const jpeg=await h.page.evaluate(({time,dt})=>{const l=window.__lab;l.state.pos=time;l.writer.transport('playing',time,l.state.duration);l.controller.continuityFrame({dt,render:true,readback:false});return document.querySelector('#stage canvas').toDataURL('image/jpeg',.9).split(',')[1];},{time:start+frame/30,dt:1/30});
  if(!encoder.stdin.write(Buffer.from(jpeg,'base64')))await once(encoder.stdin,'drain');
 }
 encoder.stdin.end();await done;report.clips.push({title:row.title,start,seconds,fps:30,path,audio:'selected recording, source unchanged'});console.log(path);await writeFile(`${out}/media.json`,JSON.stringify(report,null,2));
}
try{
 if(!process.argv.includes('--clips'))for(const row of board.rows){
  const h=await openReference(browser,reference(row),{look:1,rings:'off',rain:'particles'}),cells=[];
  const sections=unpackPrivateStory(privateWeatherStory(row)).sections;
  for(const [index,section]of sections.entries()){
   const at=Math.min(section.end-.1,section.start+Math.min(18,(section.end-section.start)/2));await h.seek(at);
   const path=`${out}/${slug(row.title)}-section-${index}.png`;await still(h,path);cells.push({path,label:`${index+1} · ${section.start.toFixed(2)}s · ${section.label||section.act||''}`});
  }
  const path=`${out}/${slug(row.title)}-sections.png`;await contactSheet(cells,path,{columns:3,tileWidth:400});report.sheets.push({title:row.title,path,sections:cells.length});
  if(['Cloud Again','Roundy DN'].includes(row.title))for(const time of row.title==='Cloud Again'?[6,235]:[7,...[.12,.38,.7,.92].map(f=>f*row.duration)]){await h.seek(time);const path=`${out}/${slug(row.title)}-after-a-${time.toFixed(2)}.png`;await still(h,path);report.stills.push({title:row.title,time,path});}
  report.errors.push(...h.errors);await h.context.close();console.log(row.title,'sheet');await writeFile(`${out}/sheets.json`,JSON.stringify(report,null,2));
 }
 if(!process.argv.includes('--stills'))for(const phone of [false,true]){
  const view={width:phone?390:1280,height:phone?844:720,look:1,rings:'off'},name=phone?'phone':'desktop';
  const cloud=board.rows.find(r=>r.title==='Cloud Again');
  for(const rain of ['0','particles']){
   const h=await openReference(browser,reference(cloud),{...view,rain});
   for(const [start,seconds,label]of [[0,45,'arrival'],[55,20,'leaving']])await clip(h,cloud,start,seconds,`${out}/cloud-${label}-${rain==='0'?'current':'particles'}-${name}.mp4`);
   report.errors.push(...h.errors);await h.context.close();
  }
  for(const title of ['Kohnut Charm','Sa Pa','Atlya']){
   const row=board.rows.find(r=>r.title===title),s=unpackPrivateStory(privateWeatherStory(row));
   const start=title==='Atlya'?row.duration*.6:Math.max(0,(s.peakAt??s.arc?.peak??row.duration*.7)-5);
   const h=await openReference(browser,reference(row),{...view,rain:'particles'});await clip(h,row,start,20,`${out}/${slug(title)}-solar-${name}.mp4`);report.errors.push(...h.errors);await h.context.close();
  }
 }
}catch(error){report.errors.push(String(error));throw error;}finally{await browser.close();await writeFile(`${out}/${process.argv.includes('--stills')?'sheets':'media'}.json`,JSON.stringify(report,null,2));}
if(report.errors.length)throw Error(report.errors.join('\n'));
