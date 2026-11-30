// Measures continuity cost.
import{readFile,writeFile,mkdir}from'node:fs/promises';
import{launchVisualBrowser,labUrl}from'./visual-browser.mjs';
import{MAX_EXCLUSIONS}from'../src/components/stage/params.ts';
import{COLOUR_HISTORY,CULL_BAND,LIFE_PHASE,LIFE_PERIOD}from'../src/components/stage/coupling.ts';
const source=await readFile('.local-tracks/continuity-baseline/scene.ts','utf8');
const values={MAX_EXCLUSIONS,COLOUR_HISTORY,CULL_BAND};
values['CULL_BAND/2']=CULL_BAND/2;values['COLOUR_HISTORY-1']=COLOUR_HISTORY-1;
for(let i=0;i<3;i++){values[`LIFE_PHASE[${i}]`]=LIFE_PHASE[i];values[`LIFE_PERIOD[${i}]`]=LIFE_PERIOD[i];}
function shader(name){const match=source.match(new RegExp(`const ${name} =[^\\x60]*\\x60([\\s\\S]*?)\\x60;`));if(!match)throw Error(`Missing baseline ${name}`);return match[1].replace(/\$\{([^}]+)\}/g,(_,key)=>{if(!(key in values))throw Error(`Unknown shader constant ${key}`);return String(values[key]);});}
values.COMMON=shader('COMMON');values.SURFACE_GLSL=shader('SURFACE_GLSL');const before=shader('POINTS_VERTEX');
const report={method:'6 interleaved paired rounds; original saved vertex vs repaired vertex; same native controls/context; 2s blocks discard .5s; raw disjoint-safe query completions',samples:[],errors:[]};
let browser;
try{
 browser=await launchVisualBrowser();const page=await browser.newPage({viewport:{width:1200,height:900},deviceScaleFactor:1});
 page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/THREE|shader|GL_INVALID/.test(m.text()))report.errors.push(m.text());});
 await page.routeWebSocket('**',s=>s.close());
 await page.goto(`${labUrl}/lab?mock=0&quality=1&camera=fixed&inscriptions=0&seed=26`);await page.waitForFunction(()=>window.__lab?.controller);
 await page.evaluate(()=>{const l=window.__lab;l.state.playing=false;l.state.phase='playing';l.writer.ui('storyboard');l.state.pos=80;l.writer.transport('playing',80,l.state.duration);});
 await page.evaluate(()=>window.__lab.controller.refreshMusicData());
 await page.evaluate(()=>{for(let i=0;i<360;i++)window.__lab.controller.continuityFrame({dt:1/60,render:false,readback:false});});
 report.renderer=await page.evaluate(()=>{const gl=document.querySelector('#stage canvas').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);});
 for(let round=0;round<6;round++)for(const mode of round%2?['after','before']:['before','after']){
  const result=await page.evaluate(async({mode,before})=>{
   const l=window.__lab,c=l.controller;c.continuityVertex(mode==='before'?before:null);
   const raw=[],cpu=[],cadence=[];let serial=-1,last=performance.now();const start=last;
   while(performance.now()-start<2000){await new Promise(requestAnimationFrame);const now=performance.now();c.continuityFrame({dt:(now-last)/1000,render:true,readback:false,uniforms:{uSectionLook:[4,.4,.35,1]}});const stats=c.inspect().probe;
    if(now-start>=500){cpu.push(stats.cpu);cadence.push(now-last);if(stats.serial!==serial&&stats.gpu!==null)raw.push(stats.gpu);}serial=stats.serial;last=now;
   }
   return{raw,cpu,cadence,stats:c.inspect().probe};
  },{mode,before});
  if(report.errors.length)throw Error('Shader/browser errors invalidate GPU measurement');
  report.samples.push({round,mode,...result});console.log(`round ${round} ${mode}: ${result.raw.length} GPU samples`);
 }
 const median=a=>{const b=[...a].sort((a,b)=>a-b);return b.length?(b.length%2?b[Math.floor(b.length/2)]:(b[b.length/2-1]+b[b.length/2])/2):null;};
 report.pairs=Array.from({length:6},(_,round)=>{const samples=report.samples.filter(s=>s.round===round),a=samples.find(s=>s.mode==='before'),b=samples.find(s=>s.mode==='after');return{round,before:median(a.raw),after:median(b.raw),delta:a.raw.length&&b.raw.length?median(b.raw)-median(a.raw):null,calls:[a.stats.calls,b.stats.calls],submitted:[a.stats.submitted,b.stats.submitted]};});
 report.pairedMedianDelta=median(report.pairs.map(p=>p.delta).filter(x=>x!==null));
} catch(e){report.errors.push(String(e));process.exitCode=1;}
finally{await browser?.close();await mkdir('artifacts/continuity',{recursive:true});const file=`artifacts/continuity/cost-${new Date().toISOString().replace(/[:.]/g,'-')}.json`;await writeFile(file,JSON.stringify(report,null,2)+'\n');console.log(file);}
