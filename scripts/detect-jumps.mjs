// Run against pnpm dev: node scripts/detect-jumps.mjs [--label=before]
// Captures the actual canvas at up to 30fps, plus a full-session video.
import { launchVisualBrowser, labUrl } from './visual-browser.mjs';
import { classifyJumps } from './jump-metrics.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
const label=process.argv.find(a=>a.startsWith('--label='))?.slice(8)||'after';
const out=`artifacts/jumps/${label}`;await mkdir(out,{recursive:true});
const browser=await launchVisualBrowser();
try {
 const context=await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1});
 const page=await context.newPage();page.setDefaultTimeout(20000);
 await page.addInitScript(()=>localStorage.setItem('scene-paused','true'));
 // Exercise data that arrives after the audio has already started.
 await page.route('**/data/storyboards/*.json',async route=>{await new Promise(resolve=>setTimeout(resolve,650));await route.continue();});
 await page.goto(labUrl);await page.waitForSelector('#horizon-canvas');
 await page.evaluate(()=>{
  const sample=document.createElement('canvas');sample.width=160;sample.height=90;
  const ctx=sample.getContext('2d',{willReadFrequently:true});
  const run=window.__jumps={events:[],frames:[],flags:[],running:true};
  const recording=document.createElement('canvas');recording.width=1280;recording.height=720;const composed=recording.getContext('2d');
  const stream=recording.captureStream(30), chunks=[];
  const recorder=new MediaRecorder(stream,{mimeType:'video/webm'});recorder.ondataavailable=e=>chunks.push(e.data);recorder.start();
  window.__stopJumpVideo=()=>new Promise(resolve=>{recorder.onstop=()=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}));stream.getTracks().forEach(t=>t.stop());};recorder.stop();});
  let previous=null,previousImage='',last=0,history=[],lastMeta='';
  const loop=now=>{
   if(!run.running)return;
   requestAnimationFrame(loop);if(now-last<1000/30-2)return;last=now;
   const canvas=document.querySelector('#horizon-canvas'),stage=document.querySelector('#stage');if(!canvas)return;
   const meta=JSON.stringify([location.pathname,document.documentElement.dataset.ui,stage.dataset.pose,stage.dataset.quality,canvas.width,canvas.height,stage.dataset.storyboard,stage.dataset.section,stage.dataset.palette,document.querySelector('.story-caption')?.textContent,stage.className]);
   if(meta!==lastMeta){run.events.push({time:now,kind:'route/shot/quality/DPR/data/caption/poster',meta});lastMeta=meta;}
   // Record the displayed poster/canvas dissolve, not just an opaque buffer.
   composed.globalAlpha=1;composed.fillStyle='#0b0c0e';composed.fillRect(0,0,1280,720);
   const poster=stage.querySelector('img');
   if(poster?.complete&&poster.naturalWidth){const scale=Math.max(1280/poster.naturalWidth,720/poster.naturalHeight);const w=poster.naturalWidth*scale,h=poster.naturalHeight*scale;composed.drawImage(poster,(1280-w)/2,(720-h)/2,w,h);}
   composed.globalAlpha=Number(getComputedStyle(canvas).opacity);composed.drawImage(canvas,0,0,1280,720);composed.globalAlpha=1;
   ctx.drawImage(recording,0,0,160,90);const pixels=ctx.getImageData(0,0,160,90).data;
   let diff=0;if(previous)for(let i=0;i<pixels.length;i+=4)diff+=(Math.abs(pixels[i]-previous[i])+Math.abs(pixels[i+1]-previous[i+1])+Math.abs(pixels[i+2]-previous[i+2]))/(160*90*3);
   const sorted=history.toSorted((a,b)=>a-b),median=sorted[Math.floor(sorted.length/2)]||0;
   const png=sample.toDataURL('image/png');
   if(history.length>=30&&diff>Math.max(.8,median*4))run.flags.push({time:now,diff,median,trigger:run.events.at(-1),recentEvents:run.events.filter(e=>now-e.time<1500).slice(-20),before:previousImage,after:png});
   run.frames.push({time:now,diff,median,fps:Number(stage.dataset.fps),gpuMs:Number(stage.dataset.gpuMs),phase:document.documentElement.dataset.phase});history.push(diff);if(history.length>90)history.shift();previous=pixels;previousImage=png;
  };requestAnimationFrame(loop);
 });
 const act=async(kind,fn)=>{console.log(kind);await page.evaluate(kind=>window.__jumps.events.push({time:performance.now(),kind}),kind);await fn();await page.waitForTimeout(2200);};
 const api=(name,arg)=>page.evaluate(async({name,arg})=>{const p=await import('/src/lib/player.ts');void p[name](arg);},{name,arg});
 await page.waitForTimeout(1200);
 await act('poster swap',()=>page.locator('.motion-toggle').last().evaluate(button=>{if(button instanceof HTMLButtonElement)button.click();}));
 await page.waitForFunction(()=>document.querySelector('#stage.is-ready'));
 await page.waitForTimeout(1000);
 await page.mouse.click(640,100);
 // Use explicit catalogue IDs rather than relying on an empty selection.
 await act('song',()=>page.evaluate(async()=>{const p=await import('/src/lib/player.ts');const id=(await import('/src/lib/ui-mode.ts')).featuredTrackId();p.playTrack(id);}));
 await page.waitForFunction(()=>document.documentElement.dataset.phase==='playing');
 async function route(path){await act('route '+path,async()=>{await page.evaluate(path=>{const a=document.createElement('a');a.href=path;document.body.append(a);a.click();a.remove();},path);await page.waitForURL(u=>u.pathname===path);});}
 await route('/music');await act('seek 1',()=>api('seek',40));await act('pause',()=>api('toggle'));await act('resume',()=>api('toggle'));
 await route('/mixes');await act('mix',()=>page.evaluate(async()=>{const p=await import('/src/lib/player.ts');const list=JSON.parse(document.querySelector('#media-catalogue').textContent);p.playTrack(list.find(m=>m.src&&m.id==='mix-roam-mix-2026')?.id||list[0].id);}));
 await page.waitForFunction(()=>document.documentElement.dataset.phase==='playing');await route('/');
 await act('seek 2',()=>api('seek',1600));await act('F enter',()=>page.keyboard.press('f'));await act('F exit',()=>page.keyboard.press('f'));
 await act('track change',()=>page.evaluate(async()=>{const p=await import('/src/lib/player.ts');p.playTrack((await import('/src/lib/ui-mode.ts')).featuredTrackId());}));
 await act('resize',()=>page.setViewportSize({width:375,height:812}));await page.waitForTimeout(3000);
 const video=await page.evaluate(()=>window.__stopJumpVideo());await writeFile(`${out}/canvas.webm`,Buffer.from(video.split(',')[1],'base64'));
 const result=await page.evaluate(()=>{window.__jumps.running=false;return window.__jumps;});
 for(let i=0;i<result.flags.length;i++)for(const side of ['before','after']){await writeFile(`${out}/${i}-${side}.png`,Buffer.from(result.flags[i][side].split(',')[1],'base64'));delete result.flags[i][side];}
 const classification=classifyJumps(result);
 const cadence=result.frames.slice(1).map((f,i)=>f.time-result.frames[i].time).sort((a,b)=>a-b);
 result.summary={samples:result.frames.length,flags:result.flags.length,...classification,captureFps:1000/cadence[Math.floor(cadence.length/2)],threshold:'max(0.8/255, 4× running median)',note:'All raw candidate pairs are retained. Local motion distinguishes sustained glides from isolated cuts; explicit resize is intentional.'};
 await writeFile(`${out}/summary.json`,JSON.stringify(result,null,2));console.log(JSON.stringify(result.summary));
 if(classification.jumpFlags>0)process.exitCode=1;
 await context.close();
} finally {await browser.close();}
