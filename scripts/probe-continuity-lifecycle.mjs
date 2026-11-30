// Measures continuity lifecycle.
import{readFile,writeFile,mkdir}from'node:fs/promises';
import{launchVisualBrowser,labUrl}from'./visual-browser.mjs';
import{detectMotion}from'./continuity-detector.mjs';
import{gzipSync}from'node:zlib';
const manifest=JSON.parse(await readFile('.local-tracks/manifest.json','utf8')),tracks=[];
for(const slug of ['electrocratloe10_cm26','monica3']){
 const preview=JSON.parse(await readFile(`.local-tracks/ableton/${slug}/preview.json`,'utf8')),entry=manifest.entries[preview.id.slice(6)];
 tracks.push({slug,id:preview.id,story:JSON.parse(await readFile(`.local-tracks/data/${entry.key}/storyboard.json`,'utf8')),score:JSON.parse(await readFile(`.local-tracks/data/${entry.key}/score.json`,'utf8'))});
}
const out=`artifacts/continuity/lifecycle-${new Date().toISOString().replace(/[:.]/g,'-')}`;await mkdir(out,{recursive:true});
const synthetic=JSON.parse(await readFile('tests/fixtures/continuity-storyboard.json','utf8'));
const duration=synthetic.sections.at(-1).end;
const syntheticScore={version:1,rateHz:4,duration,bands:['energy','low','mid','high'],data:Object.fromEntries(['energy','low','mid','high'].map(b=>[b,Array(Math.ceil(duration*4)).fill(100)])),boundaries:synthetic.sections.slice(1).map(s=>s.start),onsets:[]};
const testingTracks=process.argv.includes('--synthetic')?[{slug:'synthetic',id:'synthetic',story:synthetic,score:syntheticScore}]:tracks;
const report={version:2,method:'Production GPU shader; actual positions plus second GPU sample at constant reference camera/viewport; reference early opacity returns disabled to retain coordinates; actual visibility retained',scenarios:[],errors:[]};let browser;
try{
 browser=await launchVisualBrowser();
 for(const track of testingTracks){
  const context=await browser.newContext({viewport:{width:1200,height:900},deviceScaleFactor:1}),page=await context.newPage();
  page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/THREE|shader|GL_INVALID/.test(m.text()))report.errors.push(m.text());});await page.routeWebSocket('**',s=>s.close());
  let activeStory=track.story,late=false;
  await page.route('**/data/storyboards/mix-roam-mix-2026.json',async r=>{if(late)await new Promise(resolve=>setTimeout(resolve,500));await r.fulfill({json:activeStory});});
  await page.route('**/data/roam-mix-2026.*.score.json',r=>r.fulfill({json:track.score}));
  await page.goto(`${labUrl}/lab?look=${process.argv.includes('--look=1')?'1':'0'}&mock=0&quality=1&seed=26&inscriptions=1&debug=1`);await page.waitForFunction(()=>window.__lab?.controller?.continuityReference);
  await page.evaluate(duration=>{const l=window.__lab;l.state.duration=duration;l.state.playing=false;l.state.phase='playing';l.state.pos=80;l.writer.transport('playing',80,duration);l.writer.ui('storyboard');},track.score.duration);
  await page.evaluate(()=>window.__lab.controller.refreshMusicData());
  await page.evaluate(()=>{const l=window.__lab;for(let i=0;i<180;i++)l.controller.continuityFrame({dt:1/60,render:false,readback:false});});
  const reference=await page.evaluate(()=>{const s=window.__lab.controller.continuityFrame({dt:0,render:false});return{width:1200,height:900,cx:s.camera[0],cy:s.camera[1],radius:s.camera[2]};});
  for(const fps of [30,60])for(const scenario of ['resize','late-plan','item-change']){
   const frames=[];let ids;
   for(let i=0;i<fps*3;i++){
    if(i===fps/2){
     if(scenario==='resize')await page.setViewportSize({width:1000,height:900});
     if(scenario==='late-plan'){
      activeStory=structuredClone(track.story);activeStory.sections.forEach(s=>{if(s.look){s.look.flow=-s.look.flow;s.look.stream=1-s.look.stream;}});late=true;
      await page.evaluate(()=>{void window.__lab.controller.refreshMusicData();});
     }
     if(scenario==='item-change')await page.evaluate(track=>{const l=window.__lab;l.state.pos=20;l.writer.item(track.id,'track',track.score.duration,{itemKind:'track',itemId:track.id,durationSec:track.score.duration,peaksUrl:null,scoreUrl:`/__local-tracks/data/${track.id.slice(6)}/score.json`,boundariesSec:[],bpm:145,beatStartAtSec:0});},tracks.find(t=>t.id!==track.id));
    }
    if(i===fps*2&&scenario==='resize')await page.setViewportSize({width:1200,height:900});
    const sample=await page.evaluate(({dt,reference})=>{const l=window.__lab;l.state.pos+=dt;l.writer.transport('playing',l.state.pos,l.state.duration);const actual=l.controller.continuityFrame({dt,render:false}),neutral=l.controller.continuityReference(reference);return{...actual,neutral};},{dt:1/fps,reference});
    ids??=sample.ids;
    const compensated=sample.neutral;for(let k=0;k<compensated.length;k+=4)compensated[k+2]=sample.pixels[k+2];
    frames.push({dt:1/fps,time:sample.time,camera:sample.camera,pixels:compensated,actual:sample.pixels});
   }
   const detection=detectMotion(frames,{height:900});
   const file=`${track.slug}-${scenario}-${fps}.json.gz`;
   await writeFile(`${out}/${file}`,gzipSync(JSON.stringify({scenario,fps,reference,ids,frames:frames.map(f=>({...f,pixels:Buffer.from(new Float32Array(f.pixels).buffer).toString('base64'),actual:Buffer.from(new Float32Array(f.actual).buffer).toString('base64')})),...detection})));
   report.scenarios.push({slug:track.slug,scenario,fps,file,jumps:detection.flags.length,velocityFlags:detection.velocityFlags.length});console.log(`${track.slug} ${scenario} ${fps}: ${detection.flags.length} flags`);
   await page.setViewportSize({width:1200,height:900});late=false;activeStory=track.story;
   // Return to the original lab item and exact reviewed plan for the next case.
   await page.evaluate(duration=>{const l=window.__lab;l.state.duration=duration;l.state.pos=80;l.writer.item('mix:roam-mix-2026','mix',duration,{itemKind:'mix',itemId:'mix:roam-mix-2026',durationSec:duration,scoreUrl:'/data/roam-mix-2026.f843b1b3.score.json',peaksUrl:null,boundariesSec:[],bpm:145,beatStartAtSec:0});},track.score.duration);
   await page.evaluate(()=>window.__lab.controller.refreshMusicData());
   await page.evaluate(()=>{for(let i=0;i<90;i++)window.__lab.controller.continuityFrame({dt:1/60,render:false,readback:false});});
  }
  const repeat=await page.evaluate(()=>{
    const l=window.__lab,c=l.controller,results=[];
    for(const from of [15,160]){
      l.state.pos=from;l.seek(from);for(let i=0;i<90;i++)c.continuityFrame({dt:1/60,render:false,readback:false});
      l.state.pos=100;l.seek(100);for(let i=0;i<360;i++)c.continuityFrame({dt:1/60,render:false,readback:false});
      results.push(c.continuityFrame({dt:0,render:false}).pixels);
    }
    let position=0,opacity=0,luminance=0,visible=0;
    for(let i=0;i<results[0].length;i+=4)if(results[0][i+2]>.004&&results[1][i+2]>.004){visible++;position=Math.max(position,Math.hypot(results[0][i]-results[1][i],results[0][i+1]-results[1][i+1]));opacity=Math.max(opacity,Math.abs(results[0][i+2]-results[1][i+2]));luminance=Math.max(luminance,Math.abs(results[0][i+3]-results[1][i+3]));}
    return{position,opacity,luminance,visible,target:100};
  });
  (report.repeatedSettled??=[]).push({slug:track.slug,...repeat});
  const download=page.waitForEvent('download');await page.keyboard.press('j');await page.evaluate(()=>window.__lab.controller.continuityFrame({dt:1/60,render:true,readback:false}));
  const captured=await download;const path=await captured.path(),data=JSON.parse(await readFile(path,'utf8'));
  if(!data.journal?.rows.length||!data.screenshots?.before.startsWith('data:image/png')||!data.screenshots?.after.startsWith('data:image/png'))throw Error('Jump capture missing journal or screenshot pair');
  report.jumpCapture={rows:data.journal.rows.length,fields:data.journal.fields.length,screenshotPair:true,owners:!!data.journal.owners};
  await context.close();
 }
}catch(e){report.errors.push(String(e));process.exitCode=1;}
finally{await browser?.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2)+'\n');console.log(out);}
