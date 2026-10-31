// Invoked by profile-listening.mjs --depth. Isolated browser, real native
// media, UI controls only; statistics come from the visible /sky readout.
import { launchVisualBrowser,labUrl } from './visual-browser.mjs';
import { mkdir,writeFile } from 'node:fs/promises';
const dir='artifacts/visual-depth';await mkdir(dir,{recursive:true});
const browser=await launchVisualBrowser();
const result={at:new Date().toISOString(),samples:[],errors:[],notes:['GPU values use asynchronous EXT_disjoint_timer_query_webgl2; unavailable is not zero.','Automated Chrome on this Mac; not a guarantee for every browser or device.']};
try {
 const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2});
 page.on('pageerror',e=>result.errors.push(String(e)));
 page.on('console',m=>{if(m.type()==='error')result.errors.push(m.text());});
 await page.goto(labUrl+'/sky?mode=browse');
 await page.locator('#stage.is-ready').waitFor({timeout:30000});
 result.gpu=await page.locator('canvas').evaluate(c=>{const gl=c.getContext('webgl2');const e=gl?.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'unavailable';});
 console.log('Sky loaded');
 const read=()=>page.locator('#stage').evaluate(el=>({...el.dataset}));
 const measure=async(label)=>{
  const before=await read(),start=Date.now(),samples=[];
  for(let i=0;i<10;i++){await page.waitForTimeout(500);samples.push(await read());}
  const after=samples.at(-1);
  if(!(Number(after.frames)>Number(before.frames)))throw new Error('Scene restarted or stopped while profiling '+label);
  const gpu=samples.map(s=>Number(s.gpuMs)).filter(Number.isFinite).sort((a,b)=>a-b);
  const r={label,viewport:page.viewportSize(),fps:(Number(after.frames)-Number(before.frames))*1000/(Date.now()-start),gpuMedianMs:gpu.length?gpu[Math.floor(gpu.length/2)]:null,gpuMaxMs:gpu.length?gpu.at(-1):null,last:after};
  result.samples.push(r);console.log(label,r.fps,r.gpuMedianMs,r.last.quality,r.last.dpr);return r;
 };
 await page.waitForTimeout(8000);await measure('idle-desktop');
 await page.screenshot({path:dir+'/sky-idle.png'});
 for(const [name,file] of (process.env.PROFILE_QUICK==='1'?[['Ehten','ehten']]:[['Ehten','ehten'],['Enrose','enrose'],["26'",'mix']])) {
  await page.mouse.move(1100+Math.random(),20);
  await page.getByRole('button',{name:new RegExp('^'+name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+' ')}).click();
  await page.getByRole('button',{name:'Pause',exact:true}).waitFor();
  await page.waitForFunction(()=>document.querySelector('.sky-note')?.textContent.includes('playing'));
  await page.waitForTimeout(7000);await measure(file+'-browse');
  await page.mouse.move(1101,20);
  await page.screenshot({path:dir+`/sky-${file}-playing.png`});
  await page.mouse.move(1100+Math.random(),20);
  await page.getByRole('combobox',{name:'Camera'}).selectOption('storyboard');
  await page.waitForTimeout(4000);await measure(file+'-storyboard');
  await page.mouse.move(1100+Math.random(),20);
  await page.screenshot({path:dir+`/sky-${file}-storyboard.png`});
  await page.mouse.move(1100+Math.random(),20);
  await page.getByRole('combobox',{name:'Camera'}).selectOption('browse');
  await page.getByRole('button',{name:'Pause',exact:true}).click();
  await page.waitForTimeout(2000);
  await page.screenshot({path:dir+`/sky-${file}-paused.png`});
 }
 // New context for 1440p budget: avoids inheriting a prior tier or route.
 const large=await browser.newPage({viewport:{width:2560,height:1440},deviceScaleFactor:2});
 await page.close();
 await large.goto(labUrl+'/sky?mode=storyboard');
 await large.locator('#stage.is-ready').waitFor();
 await large.getByRole('button',{name:/^Ehten /}).click();
 await large.waitForTimeout(18000);
 const a=await large.locator('#stage').evaluate(el=>({...el.dataset})),start=Date.now();
 await large.waitForTimeout(5000);
 const b=await large.locator('#stage').evaluate(el=>({...el.dataset}));
 result.samples.push({label:'1440p-storyboard',viewport:large.viewportSize(),fps:(Number(b.frames)-Number(a.frames))*1000/(Date.now()-start),last:b});
 await large.screenshot({path:dir+'/sky-1440p.png'});
 await large.close();
 // Readability and horizontal overflow on real routes at both requested sizes.
 result.routes=[];
 for(const viewport of [{width:1440,height:900},{width:375,height:812}]) {
  const routePage=await browser.newPage({viewport,deviceScaleFactor:2});
  for(const path of ['/','/music','/mixes','/about']) {
   await routePage.goto(labUrl+path);
   await routePage.locator('#stage.is-ready').waitFor();
   await routePage.waitForTimeout(1400);
   const overflow=await routePage.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
   result.routes.push({path,viewport,overflow});
   await routePage.screenshot({path:dir+`/route-${path==='/'?'home':path.slice(1)}-${viewport.width}.png`});
  }
  await routePage.close();
 }
 const still=await browser.newPage({viewport:{width:375,height:812},deviceScaleFactor:2,reducedMotion:'reduce'});
 await still.goto(labUrl+'/sky?mode=storyboard');
 await still.locator('#stage.is-ready').waitFor();
 await still.getByRole('button',{name:/^Ehten /}).click();
 await still.waitForTimeout(1000);
 const first=await still.locator('#stage').evaluate(el=>({...el.dataset}));
 await still.keyboard.press('h');
 await still.waitForTimeout(600);
 const pixels=await still.screenshot({clip:{x:0,y:0,width:200,height:300}});
 await still.waitForTimeout(2500);
 const second=await still.locator('#stage').evaluate(el=>({...el.dataset}));
 const later=await still.screenshot({clip:{x:0,y:0,width:200,height:300}});
 result.reducedMotion={first,second,identicalPixels:pixels.equals(later)};
 await still.screenshot({path:dir+'/sky-reduced-motion.png'});await still.close();

} catch(e) {result.errors.push(String(e));process.exitCode=1;}
finally {await writeFile(dir+'/performance.json',JSON.stringify(result,null,2)+'\n');await browser.close();}
console.log(JSON.stringify(result,null,2));
