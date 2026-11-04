// Matched score/storyboard excerpts and lab comparisons. Run after the GPU probe.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {loadEnv} from 'vite';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
const out='artifacts/surface-moments';await mkdir(out+'/clips',{recursive:true});
const read=async f=>JSON.parse(await readFile(f,'utf8'));
const tracks=await read('src/fixtures/playable-tracks.json'),mixes=await read('src/fixtures/mixes.json'),worlds=await read(out+'/worlds.json');
const configuredBase=loadEnv('development',process.cwd(),'PUBLIC_').PUBLIC_MIX_MEDIA_BASE;
const base=configuredBase?new URL(configuredBase.replace(/\/$/,'')+'/',labUrl).href.replace(/\/$/,''):null;
const items=[...tracks,...mixes.map(m=>({...m,kind:'mix',src:base&&m.streamFilename?`${base}/${m.streamFilename}`:null,scoreUrl:m.score}))];
const choices=[...['188496718','188666105','188469208','188470585','mix:holiday-fizzler','mix:bank-holiday-chillout'].map(id=>({id,name:id,start:null,solo:null})),
 ...[['seed',1,0,false],['band',1,1,false],['patch',1,2,false],['amber',2,2,false],['earth-cover',3,2,false],['earth-literal',3,2,true],['earth-simultaneous',3,2,false]].map(([name,kind,mask,literal])=>({id:'16572',name,start:45,solo:{kind,mask,literal}}))];
const browser=await launchVisualBrowser();const rows=[],errors=[];
try {
 for(const choice of choices){
  const item=items.find(x=>x.id===choice.id);if(!item)continue;
  const key=item.id.replace(/[^a-zA-Z0-9_-]/g,'-'),story=await read(`public/data/storyboards/${key}.json`);
  const selected=worlds.find(x=>x.id===item.id)?.worlds.find(w=>w.runtime);
  const start=choice.start??Math.max(0,(selected?.runtime?.start??Math.min(60,item.duration*.3))-5),seconds=choice.solo?12:22;
  if(!item.scoreUrl){rows.push({title:item.title,...choice,start,status:'No matched score available; audition in Sky',clip:null});continue;}
  const score=await read('public'+item.scoreUrl),context=await browser.newContext({viewport:{width:960,height:600},recordVideo:{dir:out+'/clips/raw',size:{width:960,height:600}}});
  const page=await context.newPage();await page.routeWebSocket('**',s=>s.close());page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&m.text().includes('THREE.WebGLProgram'))errors.push(m.text());});
  await page.route('**/data/storyboards/mix-roam-mix-2026.json',r=>r.fulfill({json:story}));
  const originalMix=mixes.find(m=>m.id==='mix:roam-mix-2026');await page.route('**'+originalMix.score,r=>r.fulfill({json:score}));
  const video=page.video(),created=Date.now();
  await page.goto(`${labUrl}/lab?mock=0&quality=1&earth-path=full${choice.name==='earth-simultaneous'?'&earth-reveal=simultaneous':''}`);
  await page.waitForFunction(()=>window.__lab?.controller&&window.__lab.writer.bridge.getSnapshot().scoreAvailable);
  await page.evaluate(({item,start})=>{const l=window.__lab;l.state.phase='playing';l.state.playing=false;l.state.duration=item.duration;l.writer.item(item.id,item.kind??'track',item.duration,{itemKind:item.kind??'track',itemId:item.id,durationSec:item.duration,scoreUrl:item.scoreUrl,peaksUrl:null,boundariesSec:[],bpm:item.bpm??null,beatStartAtSec:item.beatStartAtSec??0,inscriptionItem:{id:item.id,kind:item.kind??'track',title:item.title,artist:item.artist??'Roam',tracklist:item.tracklist}});l.writer.ui('storyboard');l.seek(start);},{item,start});
  await page.waitForFunction(title=>window.__lab.controller.directorInfo().plan?.story.title===title,item.title);
  if(choice.solo?.kind===3){await page.evaluate(()=>window.__lab.controller.soloSurface(3));await page.waitForFunction(()=>window.__lab.controller.inspect().earthReady===1);}
  await page.addStyleTag({content:'.lab-panel,.lab-timeline,.lab-strip,.lab-mock{visibility:hidden!important}'});
  await page.waitForTimeout(2000);
  const trim=(Date.now()-created)/1000;
  await page.evaluate(solo=>{const l=window.__lab;l.state.playing=true;l.state.speed=1;if(solo)l.controller.soloSurface(solo.kind,solo.mask,solo.literal);},choice.solo);
  await page.waitForTimeout(6000);
  await page.locator('#stage canvas').screenshot({path:`${out}/${choice.name}.png`});
  await page.waitForTimeout((seconds-6)*1000);
  await context.close();const raw=await video.path(),file=`clips/${choice.name}.mp4`;
  const args=['-v','error','-y','-ss',String(trim),'-i',raw];
  if(item.src)args.push('-ss',String(start),'-i',item.src);
  args.push('-t',String(seconds),'-map','0:v:0',...(item.src?['-map','1:a:0']:[]),'-c:v','libx264','-preset','veryfast','-crf','22','-pix_fmt','yuv420p',...(item.src?['-c:a','aac','-b:a','128k']:[]),'-movflags','+faststart',`${out}/${file}`);
  let result=spawnSync('ffmpeg',args,{encoding:'utf8',timeout:120000});
  let status=item.src?'Matched score + audio excerpt (capture alignment is approximate)':'Silent clip; media URL unavailable';
  if(result.status!==0){errors.push(`${choice.name}: audio mux unavailable: ${result.stderr?.slice(-300)}`);const fallback=spawnSync('ffmpeg',['-v','error','-y','-ss',String(trim),'-i',raw,'-t',String(seconds),'-an','-c:v','libx264','-preset','veryfast','-crf','22','-pix_fmt','yuv420p',`${out}/${file}`],{encoding:'utf8'});status=fallback.status===0?'Silent clip; audio could not be fetched':'Capture failed';}
  rows.push({title:item.title,...choice,start,seconds,clip:file,status,noticed:'',motivated:'',contrast:'',fatigue:''});
  console.log(choice.name,status);
 }
}finally{await browser.close();await writeFile(out+'/listening.json',JSON.stringify({rows,errors},null,2)+'\n');}
const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
await writeFile(out+'/listening.html',`<!doctype html><meta charset="utf-8"><title>Surface listening review</title><style>body{font:16px system-ui;background:#111;color:#ddd;margin:32px}table{border-collapse:collapse;width:100%}td,th{text-align:left;padding:12px;border:1px solid #444}video{width:320px;max-width:100%}a{color:#aac5e6}td[contenteditable]{min-width:110px;background:#202020}</style><h1>Brian’s surface listening review</h1><p>Play without the lab open first. Fill in whether it was noticed, felt motivated, affected text contrast, or caused attention fatigue. Cells save in this browser. Phone-width clips do not certify a phone.</p><table><thead><tr><th>Excerpt</th><th>Clip</th><th>Noticed?</th><th>Motivated?</th><th>Text contrast</th><th>Fatigue</th></tr></thead><tbody>${rows.map((r,i)=>`<tr><td>${escape(r.title)} · ${escape(r.name)}<br>${r.start.toFixed(1)}s · ${escape(r.status)}<br><a href="${labUrl}/sky?item=${encodeURIComponent(r.id)}&t=${r.start.toFixed(2)}">Full listening view</a></td><td>${r.clip?`<video controls preload="none" src="${r.clip}"></video>`:'No clip'}</td>${['noticed','motivated','contrast','fatigue'].map(k=>`<td contenteditable data-save="${i}-${k}" aria-label="${escape(r.title)} ${k}"></td>`).join('')}</tr>`).join('')}</tbody></table><script>document.querySelectorAll('[data-save]').forEach(n=>{const k='surface-review:'+n.dataset.save;n.textContent=localStorage.getItem(k)||'';n.oninput=()=>localStorage.setItem(k,n.textContent);});</script>`);
