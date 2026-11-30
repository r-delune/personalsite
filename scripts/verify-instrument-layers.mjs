// Verifies instrument layers.
import {launchVisualBrowser} from './visual-browser.mjs';
import {writeFile,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser=await launchVisualBrowser(),errors=[],samples=[];
try {
 const context=await browser.newContext({viewport:{width:1280,height:800},recordVideo:{dir:'artifacts/cues/layers',size:{width:1280,height:800}}});
 const page=await context.newPage();
 // Freeze this recording's module graph while other local edits continue.
 await page.routeWebSocket('**',()=>{});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text());});
 await page.goto('http://127.0.0.1:4362/cues?id=188666105');
 await page.waitForFunction(()=>window.__cues && document.querySelector('#stage')?.dataset.renderer==='webgl');
 await page.getByRole('button',{name:'Play',exact:true}).click();
 await page.evaluate(async()=>{const u=performance.getEntriesByType('resource').map(e=>e.name).find(u=>/\/src\/lib\/player\.ts(?:\?|$)/.test(u));window.__recordPlayer=await import(u);});
 await page.waitForFunction(()=>window.__recordPlayer.$player.get().playing);
 await page.waitForFunction(()=>document.querySelector('#stage').dataset.instrumentSource==='auto');
 for(const [label,start,seconds] of [['peak',69,13],['bass-enter',19,17],['bass-leave',102,17]]) {
   await page.evaluate(t=>window.__recordPlayer.seek(t),start);await page.waitForTimeout(500);
   for(let i=0;i<seconds;i++){
     await page.waitForTimeout(1000);
     samples.push(await page.locator('#stage').evaluate((e,label)=>({...e.dataset,label,time:window.__recordPlayer.$player.get().time}),label));
   }
   await page.screenshot({path:`artifacts/cues/layers/${label}.jpg`});
 }
 const values=label=>samples.filter(s=>s.label===label).map(s=>({bass:Number(s.instruments.split(',')[0]),rim:Number(s.rim),bands:s.bands.split(',').map(Number)}));
 const entrance=values('bass-enter'),exit=values('bass-leave');
 assert(Math.max(...entrance.map(s=>s.bass))>.7);
 assert(exit.at(-1).bass<.02,'Bass and orbit settle when the arrangement goes quiet');
 assert(exit[2].bass>exit.at(-1).bass+.1);
 for(const s of [...entrance,...exit])assert(Math.abs(s.bass-s.bands[0])<.015,'Low orbit uses bass instead of score low');
 for(const s of samples)assert(Number(s.rim)<=1.4,'D-070 rim cap');
 assert(samples.some(s=>Number(s.peak)>.85),'Authored peak gesture');
 assert(samples.some(s=>s.onsets.split(';').some(e=>Number(e.split(',')[1])>.05)),'Onset glints are present');
 assert(samples.every(s=>s.beatSource==='layers'));
 const video=page.video();await context.close();
 // No layers: load a different real song, verify the native fallback and no stale onset uniforms.
 const fallback=await browser.newPage({viewport:{width:375,height:812}});
 fallback.on('pageerror',e=>errors.push(e.message));
 await fallback.goto('http://127.0.0.1:4362/cues?id=188598993');
 await fallback.waitForFunction(()=>window.__cues && document.querySelector('#stage')?.dataset.renderer==='webgl');
 await fallback.getByRole('button',{name:'Play',exact:true}).click();
 await fallback.waitForTimeout(2200);
 const noLayers=await fallback.locator('#stage').evaluate(e=>({...e.dataset}));
 assert.equal(noLayers.instrumentSource,'score');assert.equal(Number(noLayers.layerMix),0);
 await fallback.screenshot({path:'artifacts/cues/layers/mobile-fallback.jpg'});await fallback.close();
 const reduced=await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce'});
 await reduced.goto('http://127.0.0.1:4362/cues?id=188666105');
 await reduced.waitForFunction(()=>window.__cues && document.querySelector('#stage')?.dataset.renderer==='webgl');
 await reduced.getByRole('button',{name:'Play',exact:true}).click();await reduced.waitForTimeout(1600);
 const still=await reduced.locator('#stage').evaluate(e=>({...e.dataset}));
 assert.equal(Number(still.layerMix),0);await reduced.close();
 const result={nativeAudio:true,video:await video.path(),source:'auto (browser pseudo-stems, not isolated stems)',beat:JSON.parse(await readFile('public/data/layers/188666105.json','utf8')).beat,noLayers,reduced:still,errors,samples};
 await writeFile('artifacts/cues/layers/report.json',JSON.stringify(result,null,2));
 assert.equal(errors.length,0,errors.join('\n'));
 console.log(JSON.stringify({entranceRange:[Math.min(...entrance.map(s=>s.bass)),Math.max(...entrance.map(s=>s.bass))],exitFinal:exit.at(-1),checks:'Native layer playback, bass enters/leaves, orbit, onset cohorts, peak, caps, mobile fallback and reduced motion passed.',errors}));
} finally {await browser.close();}
