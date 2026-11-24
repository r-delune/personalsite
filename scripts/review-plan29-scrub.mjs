import {mkdir,writeFile,rename} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {loadAlbumBoard} from './album-storyboard.mjs';
import {weatherView,privateWeatherStory} from './weather-workbench.mjs';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
const out='artifacts/plan29/scrub';await mkdir(out,{recursive:true});
const board=await loadAlbumBoard(),browser=await launchVisualBrowser(),report={server:labUrl,controlledPrivatePayload:true,liveApiVerificationPending:true,method:'Actual home-page expanded dock with fresh private payloads intercepted while the server awaits backend restart. Muted native audio held paused. Repeated real pointer drags committed from start to end over 30 seconds; ordinary preview-until-release seeking contract retained. Each committed look checked after 900ms through the real runtime handoff. 1527×851 CSS, DPR2, seed26, fixed camera. Silent review recordings.',rows:[],errors:[]};
try{
 for(const row of board.rows){
  const slug=row.id.replace(/\W/g,'-'),context=await browser.newContext({viewport:{width:1527,height:851},deviceScaleFactor:2,recordVideo:{dir:`${out}/raw`,size:{width:1527,height:851}}}),page=await context.newPage();
  const born=Date.now();page.on('pageerror',e=>report.errors.push(e.message));await page.routeWebSocket('**',s=>s.close());
  await page.route('**/__lab/weather-workbench?**',route=>route.fulfill({json:new URL(route.request().url()).searchParams.has('story')?privateWeatherStory(row):weatherView(row)}));
  await page.goto(`${labUrl}/?look=1&quality=1&debug=1&seed=26&inscriptions=0&camera=fixed`,{waitUntil:'networkidle'});
  await page.waitForFunction(()=>document.querySelector('#stage')?.dataset.renderer==='webgl');
  await page.evaluate(async id=>{
   const module=async path=>{const url=performance.getEntriesByType('resource').map(e=>e.name).filter(url=>new URL(url).pathname===path).at(-1);if(!url)throw Error(`Missing module ${path}`);return import(url);};
   const p=await module('/src/lib/player.ts'),{stageWriter}=await module('/src/lib/stage-bridge.ts'),{initStage}=await module('/src/components/stage/runtime.ts');
   const response=await fetch(`/__lab/weather-workbench?id=${encodeURIComponent(id)}`);if(!response.ok)throw Error(`Authoring API ${response.status}`);const {media}=await response.json();
   p.registerDevMedia(media);p.devAudioElement().muted=true;await p.playTrack(media.id,0);p.pause();
   stageWriter.ui('listen');const c=await initStage();await c.refreshMusicData();window.__scrubReview={p,c};
  },row.id);
  await page.addStyleTag({content:'body>button,body>pre{visibility:hidden!important}'});
  await page.locator('.player-dock').hover();await page.waitForTimeout(220);
  const slider=page.getByRole('slider',{name:'Playback position',exact:true}),bounds=await slider.boundingBox();if(!bounds)throw Error('Missing dock scrubber');
  const times=[0,...row.story.sections.map(s=>Math.max(Math.ceil(s.start),Math.floor((s.start+s.end)/2))),Math.floor(row.duration-1)],samples=[];
  const started=Date.now(),offset=(started-born)/1000;
  for(const [index,at] of times.entries()){
   const x=bounds.x+8+Math.max(0,Math.min(1,at/row.duration))*(bounds.width-16),y=bounds.y+bounds.height/2;
   await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+.15,y,{steps:3});await page.mouse.up();
   const result=await page.evaluate(async()=>{
    const {p,c}=window.__scrubReview,start=performance.now();let previous=start;
    while(performance.now()-start<900){await new Promise(requestAnimationFrame);const now=performance.now();c.continuityFrame({dt:(now-previous)/1000,readback:false});previous=now;}
    const dataset={...document.querySelector('#stage').dataset};return {time:p.$player.get().time,elapsedMs:performance.now()-start,dataset,palette:c.inspect().palette};
   });
   const expected=row.story.sections.findLastIndex(s=>s.start<=at),handoff=result.dataset.handoff.split(',').map(Number);
   const pass=Number(result.dataset.sampledSection)===expected&&Math.abs(result.time-at)<=1.1&&Math.abs(Number(result.dataset.renderedTime)-result.time)<.05&&handoff[1]===0&&handoff[2]>.99&&result.elapsedMs<=1000;
   samples.push({target:at,expectedSection:expected,pass,...result});
   const deadline=started+(index+1)*30000/times.length;
   if(Date.now()<deadline)await page.waitForTimeout(deadline-Date.now());
  }
  const elapsed=(Date.now()-started)/1000,video=page.video();await context.close();const raw=await video.path(),path=`${out}/${slug}.mp4`;
  execFileSync('/usr/local/bin/ffmpeg',['-y','-loglevel','error','-ss',String(offset),'-i',raw,'-t','30','-an','-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart',path]);
  report.rows.push({id:row.id,title:row.title,path,raw,elapsed,samples,pass:samples.every(s=>s.pass)});await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2)+'\n');console.log(row.title,`${elapsed.toFixed(1)}s`,samples.filter(s=>!s.pass).length,'failed seeks');
 }
}finally{await browser.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2)+'\n');}
if(report.errors.length||report.rows.some(r=>!r.pass))process.exitCode=1;
