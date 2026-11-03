// Silent replay of real catalogue scores through the existing lab bridge.
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
const out='artifacts/director';mkdirSync(out,{recursive:true});
const items=JSON.parse(readFileSync('src/fixtures/playable-tracks.json'));
const b=await launchVisualBrowser(),errors=[];
const report={viewport:{width:1527,height:851,dpr:2},source:'Fixed quality=1; real scores, silent /lab transport, Chrome headless. Before = director=0 in current renderer; not a pre-patch binary.',measurements:[],errors};
async function pageFor(id,director=1,budget=0,viewport={width:1527,height:851}) {
 const item=items.find(i=>i.id===id),story=JSON.parse(readFileSync(`public/data/storyboards/${id}.json`)),score=readFileSync('public'+item.scoreUrl,'utf8');
 const p=await b.newPage({viewport,deviceScaleFactor:viewport.width>767?2:1});
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text());});
 await p.route('**/data/storyboards/mix-roam-mix-2026.json',r=>r.fulfill({json:story}));
 await p.route('**/data/roam-mix-2026*.score.json',r=>r.fulfill({body:score,contentType:'application/json'}));
 await p.goto(`${labUrl}/lab?mock=0&director=${director}&gesture-budget=${budget}&inscriptions=0&quality=1`);
 await p.waitForFunction(()=>window.__lab?.controller);
 await p.evaluate(()=>{const l=window.__lab;l.writer.ui('storyboard');l.state.phase='playing';l.state.playing=false;});
 await p.waitForTimeout(1500);
 return {p,story,item};
}
async function measure(p,t) {
 await p.evaluate(t=>{window.__lab.seek(t);window.__lab.state.pos=t;},t);await p.waitForTimeout(4500);
 return p.evaluate(async()=>{const samples=[];for(let i=0;i<100;i++){await new Promise(r=>setTimeout(r,30));const s=window.__lab.stats();if(s.gpuMs!==null)samples.push(s.gpuMs);}samples.sort((a,b)=>a-b);return {medianGpuMs:samples[Math.floor(samples.length/2)]??null,p95GpuMs:samples[Math.floor(samples.length*.95)]??null,stats:window.__lab.stats()};});
}
async function clip(p,name,setup) {
 await setup();await p.addStyleTag({content:'.lab-panel,.lab-timeline,.lab-strip,.lab-mock{visibility:hidden!important}'});
 await p.evaluate(()=>{
  const source=document.querySelector('#stage canvas'),canvas=document.createElement('canvas');canvas.width=1527;canvas.height=851;
  const ctx=canvas.getContext('2d'),chunks=[],stream=canvas.captureStream(30),recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:2500000});
  const state={recorder,chunks,stream,stop:false,frame:0};window.__directorRecording=state;
  const paint=()=>{ctx.drawImage(source,0,0,canvas.width,canvas.height);if(!state.stop)state.frame=requestAnimationFrame(paint);};paint();
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.start();
 });
 await p.waitForTimeout(6100);
 const bytes=await p.evaluate(async()=>{const state=window.__directorRecording;await new Promise(resolve=>{state.recorder.onstop=resolve;state.recorder.stop();});state.stop=true;cancelAnimationFrame(state.frame);state.stream.getTracks().forEach(t=>t.stop());return Array.from(new Uint8Array(await new Blob(state.chunks).arrayBuffer()));});writeFileSync(`${out}/${name}.webm`,Buffer.from(bytes));
}
try {
 if(process.env.DIRECTOR_CAPTURE_ONLY!=='1') {
  const {p}=await pageFor('188598993',0);
  for(const enabled of [0,1,1,0,1,0]) {
   await p.evaluate(v=>window.__lab.controller.setDirector(!!v),enabled);
   report.measurements.push({director:enabled,position:60,...await measure(p,60)});
  }
  await p.close();
 }
 if(process.env.DIRECTOR_MEASURE_ONLY!=='1') {
  if(process.env.DIRECTOR_STILLS_ONLY!=='1')for(const enabled of [0,1]) {
   const {p}=await pageFor('188598993',enabled,enabled);
   await clip(p,`ehten-${enabled?'after-budget-preview':'before'}`,async()=>{await p.evaluate(()=>{window.__lab.seek(24);window.__lab.state.playing=true;});});
   if(enabled) {
    for(let i=0;i<8;i++)await clip(p,`solo-${i}`,async()=>{await p.evaluate(i=>window.__lab.controller.soloDirector(i),i);});
    await clip(p,'ehten-gather-release',async()=>{await p.evaluate(()=>{window.__lab.seek(69.5);window.__lab.state.playing=true;});});
   }
   if(enabled) {
    const cdp=await p.context().newCDPSession(p);await cdp.send('HeapProfiler.startSampling',{samplingInterval:512});await p.waitForTimeout(3000);
    const {profile}=await cdp.send('HeapProfiler.stopSampling');const sampled=[];
    const visit=node=>{if(node.selfSize&&['directorAt','directorStructure','applyDirector'].includes(node.callFrame.functionName))sampled.push({function:node.callFrame.functionName,bytes:node.selfSize,url:node.callFrame.url});for(const child of node.children??[])visit(child);};visit(profile.head);
    report.allocationSample={seconds:3,intervalBytes:512,directorAllocations:sampled,note:'Sampling of hot functions; absence of sampled allocation is evidence, not a proof about every engine.'};
   }
   await p.close();
  }
  // Four references selected by real character/gesture evidence, always including Ehten.
  const selected=['188598993'];
  for(const character of ['still','deep','driving']) {
   const item=items.find(i=>!selected.includes(i.id)&&!selected.some(id=>items.find(t=>t.id===id).href===i.href)&&JSON.parse(readFileSync(`public/data/storyboards/${i.id}.json`)).sections.some(s=>s.character===character));if(item)selected.push(item.id);
  }
  report.references=[];
  for(const id of selected) {
   const {p,story,item}=await pageFor(id);await p.addStyleTag({content:'.lab-panel,.lab-timeline,.lab-strip,.lab-mock{visibility:hidden!important}'});report.references.push({id,title:item.title});
   const seen=new Set();for(const section of story.sections){if(seen.has(section.character))continue;seen.add(section.character);await p.evaluate(t=>window.__lab.seek(t),section.start+Math.min(10,(section.end-section.start)/2));await p.waitForTimeout(1800);await p.locator('#stage canvas').screenshot({path:`${out}/${id}-${section.character}.png`});}
   await p.close();
  }
 }
}finally{await b.close();writeFileSync(`${out}/${process.env.DIRECTOR_STILLS_ONLY==='1'?'stills':process.env.DIRECTOR_CAPTURE_ONLY==='1'?'captures':'verification'}.json`,JSON.stringify(report,null,2)+'\n');}
console.log(JSON.stringify(report));
