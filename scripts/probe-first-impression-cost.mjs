// Measures first impression cost.
import {mkdir,writeFile} from 'node:fs/promises';
import {launchVisualBrowser} from './visual-browser.mjs';import {openReference} from './look-support.mjs';import {loadAlbumBoard} from './album-storyboard.mjs';
const out=`artifacts/first-impression/cost-${new Date().toISOString().replace(/[:.]/g,'-')}`;await mkdir(out,{recursive:true});
const b=await launchVisualBrowser(),report={method:'Six paired interleaved life-off/life-on rounds; 1527x851 DPR2, fixed seed/camera/quality/time; 2s windows discard first .75s; asynchronous disjoint-safe GPU timers.',samples:[],errors:[]};
try{const row=(await loadAlbumBoard()).rows.find(r=>r.title==='Outhere'),h=await openReference(b,{id:row.selected.localId,title:row.title,duration:row.duration,story:row.story,score:row.score},{width:1527,height:851,dpr:2,look:1,rings:'off',fixed:true});await h.seek(24);
 for(let round=0;round<6;round++)for(const enabled of round%2?[true,false]:[false,true]){
  const sample=await h.page.evaluate(async enabled=>{const c=window.__lab.controller;c.previewLife(enabled);const values=[];let start=performance.now(),last=start,serial=-1;while(performance.now()-start<2000){await new Promise(requestAnimationFrame);const now=performance.now();c.continuityFrame({dt:(now-last)/1000,readback:false});const stats=c.inspect().probe;if(now-start>750&&stats.serial!==serial&&stats.gpu!==null)values.push(stats.gpu);serial=stats.serial;last=now;}return{values,stats:c.inspect().probe};},enabled);report.samples.push({round,enabled,...sample});
 }report.errors.push(...h.errors);await h.context.close();
}finally{await b.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2));console.log(out);}
if(report.errors.length)process.exitCode=1;
