// Verifies rhythm.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
const browser=await launchVisualBrowser();
await mkdir('artifacts/rhythm',{recursive:true});
const report=[];
try {
 for(const [width,reduced] of [[1440,false],[390,false],[390,true]]) {
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:reduced?'reduce':'no-preference'});
  await page.routeWebSocket('**',()=>{});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&/shader|THREE/.test(m.text()))errors.push(m.text());});
  await page.goto(`${labUrl}/unreleased`);
  await page.waitForFunction(expected=>document.querySelector('#stage')?.dataset.renderer===expected,reduced?'poster':'webgl');
  await page.locator('[data-local-demo-id]').first().click();
  await page.evaluate(async()=>{
   const url=performance.getEntriesByType('resource').map(e=>e.name).find(u=>/\/src\/lib\/player\.ts(?:\?|$)/.test(u));
   window.__rhythmPlayer=await import(url);
  });
  await page.waitForFunction(()=>window.__rhythmPlayer.$player.get().playing);
  await page.evaluate(async()=>{
   const {stageBridge}=await import('/src/lib/stage-bridge.ts');
   const until=performance.now()+10000;
   while(!stageBridge.getSnapshot().scoreAvailable&&performance.now()<until)await new Promise(r=>setTimeout(r,50));
   const onsets=stageBridge.getScoreWindow(0,1)?.onsets??[];
   const strong=onsets.filter(o=>o[1]>150);
   const start=strong.find((o,i)=>i+5<strong.length&&strong[i+5][0]-o[0]<5)?.[0]??20;
   window.__rhythmPlayer.seek(Math.max(0,start-.3));
  });
  await page.waitForTimeout(1800);
  const samples=await page.evaluate(()=>new Promise(resolve=>{
   const frames=[],start=performance.now();
   function sample(){const el=document.querySelector('#stage');frames.push({t:window.__rhythmPlayer.$player.get().time,rhythm:el.dataset.rhythm,radius:el.dataset.radius,source:el.dataset.beatSource});if(performance.now()-start<6500)requestAnimationFrame(sample);else resolve(frames);}
   sample();
  }));
  const accents=samples.map(s=>Number(s.rhythm?.split(',')[3]??0));
  const presence=samples.map(s=>Number(s.rhythm?.split(',')[2]??0));
  await writeFile(`artifacts/rhythm/diagnostic-${width}-${reduced}.json`,JSON.stringify({samples,player:await page.evaluate(()=>window.__rhythmPlayer.$player.get()),stage:await page.locator('#stage').evaluate(e=>({...e.dataset}))},null,2));
  await page.screenshot({path:`artifacts/rhythm/diagnostic-${width}.png`});
  if(!reduced){assert(Math.max(...accents)>.2,'Detected accents reach render uniforms');assert(Math.max(...accents)-Math.min(...accents)>.15,'Accents vary rhythmically');assert(Math.min(...presence)>.99);}
  else assert(Math.max(...presence)===0,'Reduced motion disables rhythmic displacement');
  await page.screenshot({path:`artifacts/rhythm/${width}-${reduced?'reduced':'playing'}.png`});
  await page.evaluate(()=>window.__rhythmPlayer.pause());
  await page.waitForTimeout(550);
  const paused=await page.locator('#stage').evaluate(e=>({...e.dataset}));
  assert(Number(paused.rhythm?.split(',')[2]??0)<.01,'Pause releases presence');
  assert.equal(errors.length,0,errors.join('\n'));
  report.push({width,reduced,source:samples[0].source,min:Math.min(...accents),max:Math.max(...accents),samples:samples.length,paused:paused.rhythm,errors});
  await page.close();
 }
 await writeFile('artifacts/rhythm/verification.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify(report,null,2));
} finally {await browser.close();}
