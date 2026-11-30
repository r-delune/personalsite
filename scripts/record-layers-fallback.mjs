// Provides record layers fallback tooling.
import {launchVisualBrowser} from './visual-browser.mjs';
import {writeFile} from 'node:fs/promises';
const browser=await launchVisualBrowser();
try {
 const context=await browser.newContext({viewport:{width:1280,height:800},recordVideo:{dir:'artifacts/cues/layers-before',size:{width:1280,height:800}}});
 const page=await context.newPage();
 // Freeze this recording's module graph while other local edits continue.
 await page.routeWebSocket('**',()=>{});
 await page.route('**/data/layers/188666105.json',route=>route.fulfill({status:404,body:'No layers for controlled score-only comparison'}));
 await page.goto('http://127.0.0.1:4362/cues?id=188666105');
 await page.waitForFunction(()=>window.__cues && document.querySelector('#stage')?.dataset.renderer==='webgl');
 await page.getByRole('button',{name:'Play',exact:true}).click();
 await page.evaluate(async()=>{const u=performance.getEntriesByType('resource').map(e=>e.name).find(u=>/\/src\/lib\/player\.ts(?:\?|$)/.test(u));window.__recordPlayer=await import(u);});
 await page.waitForFunction(()=>window.__recordPlayer.$player.get().playing);
 const report=[];
 for(const [start,seconds] of [[19,17],[102,17]]) {
  await page.evaluate(t=>window.__recordPlayer.seek(t),start);
  await page.waitForTimeout(600);
  for(let i=0;i<seconds;i++){await page.waitForTimeout(1000);report.push(await page.locator('#stage').evaluate(e=>({...e.dataset,time:window.__recordPlayer.$player.get().time})));}
 }
 await page.screenshot({path:'artifacts/cues/layers-before/enrose.jpg'});
 const video=page.video();await context.close();
 await writeFile('artifacts/cues/layers-before/report.json',JSON.stringify({video:await video.path(),nativeAudio:true,samples:report},null,2));
 console.log('Score-only layer comparison captured');
} finally {await browser.close();}
