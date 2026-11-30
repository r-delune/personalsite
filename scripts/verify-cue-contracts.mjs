// Verifies cue contracts.
import {launchVisualBrowser} from './visual-browser.mjs';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser=await launchVisualBrowser();
try {
 const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
 await page.routeWebSocket('**',()=>{});page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4362/cues?id=188666105');
 await page.waitForFunction(()=>window.__cues&&document.querySelector('#stage').dataset.renderer==='webgl');
 await page.getByRole('button',{name:'Play',exact:true}).click();
 await page.waitForFunction(()=>Number(document.querySelector('#stage').dataset.layerMix)>.5);
 await page.evaluate(async()=>{const u=performance.getEntriesByType('resource').map(e=>e.name).find(u=>/\/src\/lib\/stage-bridge\.ts(?:\?|$)/.test(u));window.__contractBridge=await import(u);window.__contractBridge.stageWriter.ui('browse');});
 await page.waitForFunction(()=>Number(document.querySelector('#stage').dataset.layerMix)===0);
 assert.equal(await page.locator('#stage').getAttribute('data-palette'),'a9c5e5,a080b5');
 const results=await page.evaluate(async()=>{
   const file='/data/cues/188666105.json',input=await (await fetch(file,{cache:'no-store'})).text();
   const post=body=>fetch('/__lab/cues/188666105',{method:'POST',body:JSON.stringify(body)});
   const invalid=await post({version:1,markers:[{at:10,kind:'peak',strength:1,source:'edited'},{at:20,kind:'peak',strength:1,source:'edited'}]});
   const oversized=await post({version:1,markers:Array.from({length:200},(_,i)=>({at:i*.59,kind:'arrival',strength:1,source:'edited'}))});
   const message=await oversized.text(),restored=await (await fetch(file,{cache:'no-store'})).text();
   return {duplicatePeak:invalid.status,oversized:oversized.status,message,restored:input===restored};
 });
 assert.equal(results.duplicatePeak,422);assert.equal(results.oversized,500);assert.match(results.message,/6 KiB/);assert(results.restored);
 assert.deepEqual(errors,[]);
 await writeFile('artifacts/cues/contracts.json',JSON.stringify({browse:{layerMix:0,palette:'a9c5e5,a080b5'},...results,errors},null,2));
 console.log('Browse palette/layer gating, duplicate-peak rejection and oversized-save rollback passed.');
} finally {await browser.close();}
