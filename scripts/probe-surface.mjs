// Paired, same-context GPU probe. Raw timer-query completions, never EMA samples.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
const requestedLabel=process.argv.find(x=>x.startsWith('--label='))?.split('=')[1]??'after';
const label=process.argv.includes('--shader-check')&&!requestedLabel.endsWith('shader-check')?`${requestedLabel}-shader-check`:requestedLabel;
const out='artifacts/surface-moments';await mkdir(out,{recursive:true});
let browser;
const report={label,harnessVersion:3,method:'6 AB rounds per effect; 4s condition, discard 1s; raw disjoint-safe GPU query; paired base deltas',visiblePoints:null,visiblePointsReason:'Shader culling has no readback counter; submitted counts are exact, visible counts unavailable.',samples:[],errors:[],network:[],renderers:[]};
const quant=(a,p)=>{a=a.filter(Number.isFinite).sort((a,b)=>a-b);return a.length?a[Math.min(a.length-1,Math.floor(a.length*p))]:null;};
try {
 browser=await launchVisualBrowser();
 for(const [width,height,dpr] of (process.argv.includes('--desktop')?[[1440,900,1],[1527,851,2]]:[[1440,900,1],[1527,851,2],[390,844,2]])) {
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr});const page=await context.newPage();let activeMode='startup';
  await page.routeWebSocket('**',socket=>socket.close());
  page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404')&&!m.text().startsWith('[vite] failed to connect')&&!m.text().startsWith('Failed to send error to Vite'))report.errors.push(m.text().slice(0,2500));});page.on('request',r=>{if(r.url().includes('earth-land'))report.network.push({width,mode:activeMode,url:r.url()});});
  const story=JSON.parse(await readFile('public/data/storyboards/188598993.json','utf8'));
  await page.route('**/data/storyboards/mix-roam-mix-2026.json',r=>r.fulfill({json:story}));
  await page.goto(`${labUrl}/lab?mock=0&inscriptions=1&quality=1&moon=.5&surface-preview=particles`);
  await page.waitForFunction(()=>window.__lab?.controller&&window.__lab.writer.bridge.getSnapshot().scoreAvailable);
  await page.evaluate(()=>{const l=window.__lab;l.writer.ui('storyboard');l.state.phase='playing';l.state.playing=false;l.seek(15);const exclusion=document.createElement('div');exclusion.style.cssText='position:fixed;right:24px;top:12px;width:180px;height:48px;opacity:0;pointer-events:none';document.body.append(exclusion);l.writer.exclusions([exclusion]);});
  await page.waitForTimeout(8000);
  if(await page.evaluate(()=>window.__lab.writer.bridge.getExclusionRects().length)!==1)throw new Error('Fixed exclusion missing');
  if(report.errors.length)throw new Error('Browser/shader errors; refusing GPU measurements');
  report.renderers.push(await page.evaluate(()=>{const gl=document.querySelector('#stage canvas').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),dpr:devicePixelRatio};}));
  if(process.argv.includes('--shader-check')){await context.close();continue;}
  async function sample(mode) {
   activeMode=mode;
   await page.evaluate(m=>window.__lab.controller.surfaceProbe(m),mode);
   if(mode==='earth+inscription'){await page.evaluate(()=>window.__lab.controller.inscribe('SURFACE WORLD',{cohort:4500}));await page.waitForFunction(()=>window.__lab.controller.inspect().inscription.count>=4500);}
   if(!label.startsWith('before')&&mode.startsWith('earth'))await page.waitForFunction(()=>window.__lab.controller.inspect().earthReady===1);
   return await page.evaluate(async()=>{
    const gpu=[],cpu=[],cadence=[];let serial=-1,last=performance.now();const start=last;let stats;
    while(performance.now()-start<4000){await new Promise(requestAnimationFrame);const now=performance.now();stats=window.__lab.controller.inspect().probe;
     if(now-start>=1000){cpu.push(stats.cpu);cadence.push(now-last);if(stats.serial!==serial&&stats.gpu!==null)gpu.push(stats.gpu);}serial=stats.serial;last=now;}
    return {gpu,cpu,cadence,calls:stats.calls,submitted:stats.submitted,visible:stats.visible};
   });
  }
  for(const mode of (process.argv.includes('--overlap')?['earth+inscription']:width<768?['earth']:['glow','complement','amber','earth',...(!label.startsWith('before')?['earth-points']:[]),'earth+hit','earth+inscription','storm+glow'])) {
   
   for(let round=0;round<6;round++) {
    const base=await sample('base'),effect=await sample(mode);
    if(report.errors.length)throw new Error('Browser/shader errors during condition');
    const metrics=x=>({gpuMedian:quant(x.gpu,.5),gpuP95:quant(x.gpu,.95),cpuMedian:quant(x.cpu,.5),cpuP95:quant(x.cpu,.95),frameMedian:quant(x.cadence,.5),calls:x.calls,submitted:x.submitted,visible:x.visible,gpuSamples:x.gpu.length});
    const a=metrics(base),b=metrics(effect);report.samples.push({width,height,dpr,round,mode,base:a,effect:b,delta:{median:a.gpuMedian===null||b.gpuMedian===null?null:b.gpuMedian-a.gpuMedian,p95:a.gpuP95===null||b.gpuP95===null?null:b.gpuP95-a.gpuP95}});
   }
   if(!label.startsWith('before')) {
    await page.locator('#stage canvas').screenshot({path:`${out}/${mode.replaceAll('+','-')}-${width}.png`});
    if(mode==='complement'&&width===1440)for(const mask of ['seed','band','patch']){await page.evaluate(m=>window.__lab.controller.surfaceProbe(`complement-${m}`),mask);await page.waitForTimeout(300);await page.locator('#stage canvas').screenshot({path:`${out}/complement-${mask}.png`});}
    if(mode==='earth'&&width===1440){await page.evaluate(()=>window.__lab.controller.surfaceProbe('earth-literal'));await page.waitForTimeout(300);await page.locator('#stage canvas').screenshot({path:`${out}/earth-literal.png`});}
   }
   await writeFile(`${out}/probe-${label}.json`,JSON.stringify(report,null,2)+'\n');
   console.log(`${label} ${width} DPR${dpr}: ${mode}`);
  }
  await context.close();
 }
} catch(error){report.errors.push(String(error));process.exitCode=1;}
finally {await browser?.close();await writeFile(`${out}/probe-${label}.json`,JSON.stringify(report,null,2)+'\n');}
