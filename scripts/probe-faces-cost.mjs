// Measures faces cost.
import {mkdir,writeFile} from 'node:fs/promises';
import {launchVisualBrowser} from './visual-browser.mjs';
import {lookReferences,openReference} from './look-support.mjs';
import {FACES} from '../src/components/stage/faces.ts';
const out=`artifacts/faces/cost-${new Date().toISOString().replace(/[:.]/g,'-')}`;await mkdir(out,{recursive:true});
const browser=await launchVisualBrowser(),report={method:'Three interleaved one-second A/B GPU windows per face, same renderer, fixed seed/camera/time, 1280x720 DPR1. First 250ms discarded. Concurrent capture load may affect results; this is a diagnostic, not M1 certification.',samples:[],errors:[]};
try{
 const ref=(await lookReferences()).find(r=>r.slug==='roundy-dn'),h=await openReference(browser,ref,{look:1,fixed:true});await h.seek(90);
 for(let face=1;face<FACES.length;face++)for(let pair=0;pair<3;pair++)for(const enabled of pair%2?[1,0]:[0,1]){
  const sample=await h.page.evaluate(async({face,enabled})=>{
   const c=window.__lab.controller,values=[];c.previewFaces({face:enabled?['terrain','veins','night-lights','bands','contours','cells','ripples','vortex','iridescence','x-ray'][face]:'off',strength:'1'});let serial=-1,start=performance.now(),last=start;
   while(performance.now()-start<1000){await new Promise(requestAnimationFrame);const now=performance.now();c.continuityFrame({dt:(now-last)/1000,uniforms:{uFaceEnabled:enabled,uFace:[face,face,0,1],uFaceMod:[0,.4,0,.4],uFaceParams:[2,1,.6,.6]},render:true,readback:false});const p=c.inspect().probe;if(now-start>250&&p.serial!==serial&&p.gpu!==null)values.push(p.gpu);serial=p.serial;last=now;}
   return {values,probe:c.inspect().probe};
  },{face,enabled});report.samples.push({face:FACES[face],pair,enabled,...sample});
 }
 report.errors.push(...h.errors);await h.context.close();
}finally{await browser.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2));console.log(out);}
if(report.errors.length)process.exitCode=1;
