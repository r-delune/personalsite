// Native-clock 20s excerpts at 3fps, encoded at their original musical duration.
import {mkdir,writeFile,readFile,mkdtemp,rm} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {loadEnv} from 'vite';
import {indexLocalTracks} from './local-tracks.mjs';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
import {arcReferences} from './arc-references.mjs';
const require=createRequire(import.meta.url),sharp=createRequire(require.resolve('astro/package.json'))('sharp'),exec=promisify(execFile);
const out=process.argv.find(a=>a.startsWith('--output='))?.slice(9)??'artifacts/arcs';if(!/^artifacts\/[a-z0-9-]+$/.test(out))throw Error('Output must be an artifacts subdirectory');await mkdir(out+'/clips',{recursive:true});
const refs=await arcReferences(),mix=JSON.parse(await readFile('src/fixtures/mixes.json','utf8')).find(m=>m.id==='mix:roam-mix-2026');
const directory=loadEnv('development',process.cwd(),'LOCAL_TRACKS_DIR').LOCAL_TRACKS_DIR;
const local=directory?(await indexLocalTracks(directory)).files:new Map();
let report={method:'Fixed camera, native-clock simulation at 60Hz; 3fps canvas captures encoded to 20s. Linear sRGB Rec.709 mean over canvas. Eight one-second samples per rung at identical native times; forced rung for controlled comparison.',measurements:[],clips:[],errors:[]};
if(process.argv.includes('--resume'))try{report=JSON.parse(await readFile(out+'/review.json','utf8'));}catch{}
const browser=await launchVisualBrowser();
const measure=async buffer=>{const {data}=await sharp(buffer).removeAlpha().raw().toBuffer({resolveWithObject:true});let sum=0;for(let i=0;i<data.length;i+=3){const c=[];for(let j=0;j<3;j++){const x=data[i+j]/255;c.push(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);}sum+=.2126*c[0]+.7152*c[1]+.0722*c[2];}return sum/(data.length/3);};
try{
 for(const ref of refs){
  const filter=process.argv.find(a=>a.startsWith('--track='))?.slice(8);if(filter&&filter!==ref.slug)continue;
  for(const enabled of [false,true]){
   if(process.argv.includes('--resume')&&report.clips.filter(r=>r.track===ref.slug&&r.ladder===enabled).length>=ref.story.sections.length+1)continue;
   const context=await browser.newContext({viewport:{width:640,height:480},deviceScaleFactor:1}),page=await context.newPage();let forced=null;
   page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/THREE|shader|GL_INVALID/.test(m.text()))report.errors.push(m.text());});
   await page.routeWebSocket('**',s=>s.close());
   await page.route('**/data/storyboards/mix-roam-mix-2026.json',r=>{const story=structuredClone(ref.story);if(forced!==null){story.sections.forEach(s=>{s.rung=forced;delete s.break;});story.signature='none';}return r.fulfill({json:story});});
   await page.route('**'+mix.score,r=>r.fulfill({json:ref.score}));
   await page.goto(`${labUrl}/lab?mock=0&camera=fixed&seed=26&quality=1&inscriptions=0&ladder=${enabled?1:0}`);
   await page.waitForFunction(()=>window.__lab?.controller?.continuityFrame);
   await page.evaluate(duration=>{const l=window.__lab;l.state.duration=duration;l.state.playing=false;l.state.phase='playing';l.writer.transport('playing',0,duration);l.writer.ui('storyboard');},ref.duration);
   await page.evaluate(()=>window.__lab.controller.refreshMusicData());
   await page.waitForFunction(title=>window.__lab.controller.directorInfo().plan?.story.title===title,ref.story.title);
   await page.addStyleTag({content:'.lab-panel,.lab-timeline,.lab-strip,.lab-mock,.stage-caption{visibility:hidden!important}'});
   const advance=async (seconds,capture=true)=>page.evaluate(({seconds,capture})=>{const l=window.__lab,c=l.controller;for(let i=0;i<Math.round(seconds*60);i++){l.state.pos+=1/60;l.writer.transport('playing',l.state.pos,l.state.duration);c.continuityFrame({dt:1/60,readback:false,render:capture&&i===Math.round(seconds*60)-1});}}, {seconds,capture});
   const seek=async start=>{await page.evaluate(start=>{const l=window.__lab;l.state.pos=start;l.seek(start);for(let i=0;i<120;i++)l.controller.continuityFrame({dt:1/60,readback:false,render:false});},start);};
   const values=[];
   for(const rung of enabled?[1,2,3,4,5]:[0]){
    forced=rung||1;await page.evaluate(()=>window.__lab.controller.refreshMusicData());
    await page.waitForFunction(rung=>window.__lab.controller.directorInfo().plan?.story.sections.every(s=>s.rung===rung),forced);
    await seek(Math.min(ref.duration-20,ref.duration*.25));const samples=[];
    for(let i=0;i<8;i++){await advance(1);samples.push(await measure(await page.locator('#stage canvas').screenshot()));}
    values.push({rung,mean:samples.reduce((a,b)=>a+b,0)/samples.length,samples});
   }
   report.measurements=report.measurements.filter(r=>!(r.track===ref.slug&&r.ladder===enabled));report.measurements.push({track:ref.slug,ladder:enabled,values});forced=null;
   await page.evaluate(()=>window.__lab.controller.refreshMusicData());
   await page.waitForFunction(rungs=>JSON.stringify(window.__lab.controller.directorInfo().plan?.story.sections.map(s=>s.rung))===rungs,JSON.stringify(ref.story.sections.map(s=>s.rung)));
   if(!process.argv.includes('--measure-only')){
    const windows=[...ref.story.sections.map((s,i)=>({name:`major-${i}`,at:s.start})),{name:'peak',at:ref.story.peakAt??ref.story.arc.peak}];
    for(const window of windows){
     if(process.argv.includes('--resume')&&report.clips.some(r=>r.track===ref.slug&&r.ladder===enabled&&r.window===window.name))continue;
     const start=Math.max(0,Math.min(ref.duration-20,window.at-10)),folder=await mkdtemp(join(tmpdir(),'arc-frames-'));
     try{
      await seek(start);await page.evaluate(()=>window.__lab.controller.refreshMusicData());await page.waitForFunction(title=>window.__lab.controller.directorInfo().plan?.story.title===title,ref.story.title);
      for(let frame=0;frame<60;frame++){await advance(1/3);await page.locator('#stage canvas').screenshot({path:join(folder,`${String(frame).padStart(3,'0')}.png`)});}
      const file=`clips/${ref.slug}-${window.name}-${enabled?'on':'off'}.mp4`,audio=ref.id.startsWith('local:')?local.get(ref.id.slice(6))?.path:ref.src;
      const args=['-v','error','-y','-framerate','3','-i',join(folder,'%03d.png'),...(audio?['-ss',String(start),'-i',audio]:[]),'-t','20','-map','0:v:0',...(audio?['-map','1:a:0']:[]),'-c:v','libx264','-preset','veryfast','-crf','23','-pix_fmt','yuv420p',...(audio?['-c:a','aac','-b:a','128k']:[]),'-movflags','+faststart',`${out}/${file}`];
      let status=audio?'matched audio; 3fps native-clock visual':'silent; audio unavailable';
      try{await exec('ffmpeg',args,{timeout:60000});}catch(e){status='silent; audio mux failed';report.errors.push(`${ref.slug}: ${String(e).slice(0,200)}`);await exec('ffmpeg',['-v','error','-y','-framerate','3','-i',join(folder,'%03d.png'),'-t','20','-an','-c:v','libx264','-preset','veryfast','-crf','23','-pix_fmt','yuv420p',`${out}/${file}`]);}
      report.clips.push({track:ref.slug,window:window.name,at:window.at,start,ladder:enabled,file,status,noticed:'',motivated:'',tooMuch:''});
      console.log(ref.slug,window.name,enabled?'on':'off');await writeFile(out+'/review.json',JSON.stringify(report,null,2)+'\n');
     }finally{await rm(folder,{recursive:true,force:true});}
    }
   }
   await context.close();await writeFile(out+'/review.json',JSON.stringify(report,null,2)+'\n');
  }
 }
}finally{await browser.close();await writeFile(out+'/review.json',JSON.stringify(report,null,2)+'\n');}
await writeFile(out+'/listening.md',`# Arc listening review\n\n20s clips, 3fps native-clock visuals. Audio availability is recorded per clip.\n\n| Track / entry | Ladder | Clip | Noticed? | Motivated? | Too much? |\n|---|---|---|---|---|---|\n`+report.clips.map(r=>`| ${r.track} / ${r.window} | ${r.ladder?'on':'off'} | [play](${r.file}) | | | |`).join('\n')+'\n');
