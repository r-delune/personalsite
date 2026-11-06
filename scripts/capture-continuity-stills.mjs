import{readFile,writeFile,mkdir}from'node:fs/promises';
import{launchVisualBrowser,labUrl}from'./visual-browser.mjs';
import{baselineVertex}from'./continuity-baseline.mjs';
const before=await baselineVertex(),manifest=JSON.parse(await readFile('.local-tracks/manifest.json','utf8'));
const out=`artifacts/continuity/stills-${new Date().toISOString().replace(/[:.]/g,'-')}`;await mkdir(out,{recursive:true});
const report={method:'Isolated original/repaired particle shader A/B; same current native controls, matching source analysis, fixed seed/camera/time; canvas only',tracks:[],errors:[]};let browser;
try{
 browser=await launchVisualBrowser();
 for(const slug of ['electrocratloe10_cm26','monica3']){
  const preview=JSON.parse(await readFile(`.local-tracks/ableton/${slug}/preview.json`,'utf8')),entry=manifest.entries[preview.id.slice(6)],story=JSON.parse(await readFile(`.local-tracks/data/${entry.key}/storyboard.json`,'utf8')),score=JSON.parse(await readFile(`.local-tracks/data/${entry.key}/score.json`,'utf8'));
  const context=await browser.newContext({viewport:{width:1200,height:900},deviceScaleFactor:1}),page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&/THREE|shader|GL_INVALID/.test(m.text()))report.errors.push(m.text());});await page.routeWebSocket('**',s=>s.close());
  await page.route('**/data/storyboards/mix-roam-mix-2026.json',r=>r.fulfill({json:story}));await page.route('**/data/roam-mix-2026.*.score.json',r=>r.fulfill({json:score}));
  await page.goto(`${labUrl}/lab?mock=0&quality=1&camera=fixed&seed=26&inscriptions=1`);await page.waitForFunction(()=>window.__lab?.controller?.continuityVertex);
  await page.evaluate(duration=>{const l=window.__lab;l.state.duration=duration;l.state.playing=false;l.state.phase='playing';l.writer.transport('playing',0,duration);l.writer.ui('storyboard');},score.duration);
  await page.evaluate(()=>window.__lab.controller.refreshMusicData());const sections=[];
  for(let i=0;i<story.sections.length;i++){
   const section=story.sections[i],time=Math.min(section.end-.1,section.start+10);
   await page.evaluate(t=>{const l=window.__lab;l.state.pos=t;l.seek(t);for(let n=0;n<360;n++)l.controller.continuityFrame({dt:1/60,render:false,readback:false});},time);
   for(const mode of ['before','after']){
    const png=await page.evaluate(({mode,before})=>{const c=window.__lab.controller;c.continuityVertex(mode==='before'?before:null);c.continuityFrame({dt:0,render:true,readback:false});return document.querySelector('#stage canvas').toDataURL('image/png').split(',')[1];},{mode,before});
    await writeFile(`${out}/${slug}-${i}-${mode}.png`,Buffer.from(png,'base64'));
   }
   sections.push({index:i,time,look:section.look,before:`${slug}-${i}-before.png`,after:`${slug}-${i}-after.png`});console.log(`${slug} section ${i+1}`);
  }
  report.tracks.push({slug,sections});await context.close();
 }
}catch(e){report.errors.push(String(e));process.exitCode=1;}
finally{await browser?.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2)+'\n');console.log(out);}
