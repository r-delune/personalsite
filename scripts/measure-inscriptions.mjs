// Measures inscriptions.
import {mkdir,writeFile} from 'node:fs/promises';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
const browser=await launchVisualBrowser();const samples=[];
const report={date:new Date().toISOString(),viewport:{width:1527,height:851,dpr:2},method:'paired active/inactive inscription at the same unscored home pose, real stage timer query; headless Chrome; silent transport',samples};
try {
 const page=await browser.newPage({viewport:{width:1527,height:851},deviceScaleFactor:2});
 await page.goto(`${labUrl}/lab?mock=0&score=0&phase=playing&play=1&director=0&quality=1`);
 await page.waitForFunction(()=>window.__lab?.controller?.inspect&&window.__stageReady);
 await page.evaluate(()=>{window.__lab.writer.ui('storyboard');document.documentElement.dataset.ui='storyboard';});
 await page.waitForTimeout(4000);
 report.renderer=await page.evaluate(()=>{const gl=document.querySelector('#stage canvas').getContext('webgl2'),e=gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'unavailable';});
 for(let i=0;i<4;i++) {
  const baseline=await page.evaluate(async()=>{const out=[];for(let i=0;i<12;i++){await new Promise(r=>setTimeout(r,150));out.push({...window.__lab.stats()});}return out;});
  await page.evaluate(()=>window.__lab.controller.inscribe('Ehten'));
  await page.waitForTimeout(2400);
  const active=await page.evaluate(async()=>{const out=[];for(let i=0;i<12;i++){await new Promise(r=>setTimeout(r,150));out.push({...window.__lab.stats(),inscription:window.__lab.controller.inspect().inscription});}return out;});
  samples.push({baseline,active});
  await page.waitForTimeout(4000);
 }
 const avg=a=>a.reduce((s,n)=>s+n,0)/a.length;
 report.baselineGpuMs=avg(samples.flatMap(s=>s.baseline.map(v=>v.gpuMs).filter(n=>n!==null)));
 report.activeGpuMs=avg(samples.flatMap(s=>s.active.map(v=>v.gpuMs).filter(n=>n!==null)));
 report.addedGpuMs=report.activeGpuMs-report.baselineGpuMs;
 report.sameQuality=samples.every(s=>[...s.baseline,...s.active].every(v=>v.quality===1));
 report.allWordsActive=samples.every(s=>s.active.every(v=>v.inscription.active));
 await page.close();
}finally{await browser.close();await mkdir('artifacts/inscriptions',{recursive:true});await writeFile('artifacts/inscriptions/performance.json',JSON.stringify(report,null,2));}
console.log(JSON.stringify({baseline:report.baselineGpuMs,active:report.activeGpuMs,delta:report.addedGpuMs,renderer:report.renderer}));
