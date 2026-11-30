// Measures look cost.
import{mkdir,writeFile}from'node:fs/promises';
import{launchVisualBrowser}from'./visual-browser.mjs';import{lookReferences,openReference}from'./look-support.mjs';
const out=`artifacts/look/cost-${new Date().toISOString().replace(/[:.]/g,'-')}`;await mkdir(out,{recursive:true});
const b=await launchVisualBrowser(),report={method:'Six paired interleaved old-look/new-look rounds in one WebGL context; 1527x851 CSS, DPR2, fixed camera/quality/seed/time. Four-second blocks discard first second. Disjoint-safe asynchronous GPU timer samples, not CPU frame times.',samples:[],errors:[]};
const median=a=>{const b=[...a].sort((a,b)=>a-b);return b.length?b[Math.floor(b.length/2)]:null;};
try{const ref=(await lookReferences()).find(r=>r.slug==='outhere'),h=await openReference(b,ref,{width:1527,height:851,dpr:2,look:1,fixed:true});await h.seek(42);
 report.device=await h.page.evaluate(()=>{const gl=document.querySelector('#stage canvas').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');return{renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),dpr:devicePixelRatio};});
 for(let round=0;round<6;round++)for(const mode of round%2?[1,0]:[0,1]){
  await h.page.evaluate(mode=>window.__lab.controller.reviewLook(!!mode),mode);await h.seek(42);
  const sample=await h.page.evaluate(async()=>{const c=window.__lab.controller,raw=[],cpu=[],cadence=[];let serial=-1,last=performance.now(),start=last,stats;
   while(performance.now()-start<4000){await new Promise(requestAnimationFrame);const now=performance.now();c.continuityFrame({dt:Math.min(.1,(now-last)/1000),render:true,readback:false});stats=c.inspect().probe;if(now-start>=1000){cpu.push(stats.cpu);cadence.push(now-last);if(stats.serial!==serial&&stats.gpu!==null)raw.push(stats.gpu);}serial=stats.serial;last=now;}
   return{raw,cpu,cadence,stats};});
  report.samples.push({round,mode,...sample});console.log(round,mode,sample.raw.length);}
 report.errors.push(...h.errors);report.pairs=Array.from({length:6},(_,round)=>{const a=report.samples.find(s=>s.round===round&&s.mode===0),b=report.samples.find(s=>s.round===round&&s.mode===1);return{round,before:median(a.raw),after:median(b.raw),delta:a.raw.length&&b.raw.length?median(b.raw)-median(a.raw):null,calls:[a.stats.calls,b.stats.calls],submitted:[a.stats.submitted,b.stats.submitted]};});report.pairedMedianDelta=median(report.pairs.map(p=>p.delta).filter(x=>x!==null));await h.context.close();
}finally{await b.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2)+'\n');console.log(out);}
if(report.errors.length)process.exitCode=1;
