// Measures continuity.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
import {detectMotion,HIT_ACCELERATION} from './continuity-detector.mjs';

const label=process.argv.find(a=>a.startsWith('--label='))?.slice(8)??'before';
if(!/^[a-z0-9-]+$/.test(label))throw Error('Invalid label');
const stamp=new Date().toISOString().replace(/[:.]/g,'-'),out=`artifacts/continuity/${label}-${stamp}`;
await mkdir(out,{recursive:true});
const manifest=JSON.parse(await readFile('.local-tracks/manifest.json','utf8'));
const tracks=[{slug:'synthetic',story:JSON.parse(await readFile('tests/fixtures/continuity-storyboard.json','utf8'))}];
for(const slug of ['electrocratloe10_cm26','monica3']){
 const preview=JSON.parse(await readFile(`.local-tracks/ableton/${slug}/preview.json`,'utf8'));
 const entry=manifest.entries[preview.id.slice(6)];
 tracks.push({slug,story:JSON.parse(await readFile(`.local-tracks/data/${entry.key}/storyboard.json`,'utf8'))});
 tracks.at(-1).score=JSON.parse(await readFile(`.local-tracks/data/${entry.key}/score.json`,'utf8'));
}
if(process.argv.includes('--arcs')){const {arcReferences}=await import('./arc-references.mjs');tracks.splice(0,tracks.length,...(await arcReferences()).map(r=>({slug:r.slug,story:r.story,score:r.score})));}
const report={version:2,label,method:'RGBA32F debug target; unchanged production vertex shader; point-centre fragment opacity before body occlusion/postprocessing',limitations:['Fixed-camera runs; far-dust opacity is before opaque body occlusion, so flags require attribution.','Synthetic lab transport samples real trial storyboards, not an audible-device alignment test.','No claim of exhaustive seed coverage.'],detector:{acceleration:12,hitAcceleration:HIT_ACCELERATION,alphaFloor:.004},tracks:[],errors:[]};
let browser;
try{
 browser=await launchVisualBrowser();
 for(const {slug,story,score} of tracks.filter(t=>!process.argv.some(a=>a.startsWith('--track='))||t.slug===process.argv.find(a=>a.startsWith('--track='))?.slice(8))){
  const context=await browser.newContext({viewport:{width:1200,height:900},deviceScaleFactor:1});const page=await context.newPage();
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&/THREE|shader|GL_INVALID/.test(m.text()))report.errors.push(m.text());});
  await page.routeWebSocket('**',s=>s.close());
  await page.route('**/data/storyboards/mix-roam-mix-2026.json',r=>r.fulfill({json:story}));
  if(score)await page.route('**/data/roam-mix-2026.*.score.json',r=>r.fulfill({json:score}));
  await page.goto(`${labUrl}/lab?look=${process.argv.includes('--look=1')?'1':'0'}&curl=${process.argv.includes('--curl=1')?'1':'0'}&mock=0&camera=fixed&seed=26&quality=1&inscriptions=1`);
  await page.waitForFunction(()=>window.__lab?.controller?.continuityFrame);
  await page.evaluate(duration=>{const l=window.__lab;l.state.duration=duration;l.state.playing=false;l.state.phase='playing';l.writer.transport('playing',l.state.pos,duration);l.writer.ui('storyboard');},story.sections.at(-1).end);
  await page.evaluate(()=>window.__lab.controller.refreshMusicData());
  const result={slug,storyHash:createHash('sha256').update(JSON.stringify(story)).digest('hex'),matchingAnalysis:!!score,scenarios:[],sections:[]};
  report.tracks.push(result);
  // Capture every authored state before touching trajectory logic.
  for(let i=0;!process.argv.includes('--no-stills')&&i<story.sections.length;i++){
   const section=story.sections[i],time=Math.min(section.end-.1,section.start+10);
   console.log(`${slug} still ${i}`);
   await page.evaluate(t=>{const l=window.__lab;l.state.pos=t;l.seek(t);for(let n=0;n<90;n++)l.controller.continuityFrame({dt:1/60,render:n===89,readback:false});},time);
   const file=`${slug}-section-${i}.png`;
   const png=await page.evaluate(()=>{window.__lab.controller.continuityFrame({dt:0,render:true,readback:false});return document.querySelector('#stage canvas').toDataURL('image/png').split(',')[1];});
   await writeFile(`${out}/${file}`,Buffer.from(png,'base64'));result.sections.push({index:i,time,file});
  }
  const scenarios=[];
  for(const fps of [30,60]){
   for(const stream of [0,.2,.4,.65,.85,1])scenarios.push({name:`held-${stream}-${fps}`,fps,start:10,seconds:8,stream});
   scenarios.push({name:`sweep-reversal-${fps}`,fps,start:10,seconds:8,sweep:true});
   for(const boundary of story.sections.slice(1))scenarios.push({name:`boundary-${boundary.start}-${fps}`,fps,start:Math.max(0,boundary.start-1),seconds:6});
   scenarios.push({name:`stalls-${fps}`,fps,start:75,seconds:4,stalls:true});
   scenarios.push({name:`pause-buffer-quality-${fps}`,fps,start:75,seconds:6,interruptions:true});
   scenarios.push({name:`repeated-seeks-${fps}`,fps,start:80,seconds:6,seeks:true});
   scenarios.push({name:`inscription-${fps}`,fps,start:80,seconds:9,inscription:true});
   scenarios.push({name:`exclusion-${fps}`,fps,start:80,seconds:8,exclusions:true,stream:.4});
   scenarios.push({name:`ring-${fps}`,fps,start:80,seconds:8,ring:true});
   if(story.arc)scenarios.push({name:`peak-${fps}`,fps,start:Math.max(0,story.arc.peak-2),seconds:12});
   for(const signature of ['storm','rain','river'])scenarios.push({name:`signature-${signature}-${fps}`,fps,start:80,seconds:12,signature});
  }
  if(process.argv.includes('--smoke'))scenarios.splice(1);
  for(const scenario of scenarios){
   const filter=process.argv.find(a=>a.startsWith('--scenario='))?.slice(11);if(filter&&!new RegExp(filter).test(scenario.name))continue;
   const raw=await page.evaluate(async s=>{
    const l=window.__lab,c=l.controller,frames=[];l.state.pos=s.start;l.seek(s.start);
    c.setVariant(s.ring?'b':'a');
    let exclusion=document.getElementById('continuity-exclusion');
    if(!exclusion){exclusion=document.createElement('div');exclusion.id='continuity-exclusion';exclusion.style.cssText='position:fixed;left:900px;top:200px;width:180px;height:240px;opacity:0;pointer-events:none';document.body.append(exclusion);}
    l.writer.exclusions(s.exclusions?[exclusion]:[]);
    for(let i=0;i<60;i++)c.continuityFrame({dt:1/60,render:false,readback:false});
    if(s.inscription)await c.inscribe('CONTINUITY',{cohort:3000});
    let elapsed=0,ids;
    for(let i=0;i<Math.ceil(s.seconds*s.fps);i++){
     const dt=s.stalls&&i===40?.1:s.stalls&&i===65?.4:1/s.fps;
     const phase=s.interruptions&&i>40&&i<60?'paused':s.interruptions&&i>80&&i<100?'buffering':'playing';
     elapsed+=dt;if(phase==='playing')l.state.pos+=dt;
     if(s.seeks&&[35,75,115].includes(i)){l.state.pos=i===75?30:100;l.seek(l.state.pos);}
     l.state.phase=phase;l.writer.transport(phase,l.state.pos,l.state.duration);
     const uniforms={};
     const v=Math.min(2,Math.max(0,elapsed-3));
     const phaseIntegral=elapsed<=3?elapsed:3+v-2*(v*v*v/4-v*v*v*v/16)-Math.max(0,elapsed-5);
     if(s.stream!==undefined||s.sweep)uniforms.uSectionLook=[s.sweep?phaseIntegral:elapsed,s.sweep?elapsed/8:s.stream,.35,1];
     if(s.signature){
      const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
      const amount=elapsed<4?.6*smooth(elapsed/4):elapsed<4.25?.6+.4*smooth((elapsed-4)/.25):elapsed<9?1:1-smooth((elapsed-9)/3);
      uniforms.uStorm=[amount*(s.signature==='storm'?1:.7),s.signature==='rain'?1:smooth((elapsed-4)/.25)*(s.signature==='river'?.35:1),s.signature==='rain'?-1:0,elapsed];
      uniforms.uSectionLook=[0,0,.35,1];
     }
     const quality=s.interruptions?(i<70?1:i<130?.5:1):1;
     const sample=c.continuityFrame({dt,uniforms,quality,render:false});ids??=sample.ids;
     const bytes=new Uint8Array(new Float32Array(sample.pixels).buffer);
     // Signature spread changes column height by 4.72 units in a .25s
     // smoothstep: |y|<=height/2, |smoothstep''|<=6/d². This is an
     // analytic configured envelope, not a threshold fitted to these frames.
     const acceleration=s.signature&&s.signature!=='rain'&&elapsed>=4&&elapsed<=4.3?12+6*4.72*.5*sample.camera[2]/(.25*.25):12;
     frames.push({time:l.state.pos,dt,transport:phase,hit:sample.hit,acceleration,textActive:c.inspect().inscription.active,camera:sample.camera,pixels:btoa(String.fromCharCode(...bytes))});
    }
    return {ids,frames};
   },scenario);
   if(report.errors.length)throw Error('Browser/shader error; refusing evidence');
   if(scenario.inscription&&!raw.frames.some(f=>f.textActive))throw Error('Inscription scenario fell back; no rendered text evidence');
   const detection=detectMotion(raw.frames.map(f=>{const b=Buffer.from(f.pixels,'base64');return {...f,pixels:new Float32Array(b.buffer,b.byteOffset,b.byteLength/4)};}),{height:900});
   const frames=raw.frames;
   const file=`${slug}-${scenario.name}.json.gz`;
   await writeFile(`${out}/${file}`,gzipSync(JSON.stringify({scenario,format:'pixels = base64 little-endian Float32 [cssX,cssY,pointCentreAlpha,luminance] per ID',ids:raw.ids,frames,...detection})));
   result.scenarios.push({name:scenario.name,file,frames:frames.length,jumps:detection.flags.length,stalls:detection.stalls.length});
   await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2)+'\n');
   console.log(`${slug} ${scenario.name}: ${detection.flags.length} flags, ${detection.stalls.length} stalls`);
  }
  await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2)+'\n');await context.close();
 }
}catch(e){report.errors.push(String(e));process.exitCode=1;}
finally{await browser?.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2)+'\n');console.log(out);}
