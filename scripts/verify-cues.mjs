// Verifies cues.
import {launchVisualBrowser} from './visual-browser.mjs';
import {writeFile,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser=await launchVisualBrowser(),samples=[],errors=[];
const id='188666105';
try {
 const context=await browser.newContext({viewport:{width:1280,height:800},recordVideo:{dir:'artifacts/cues/after',size:{width:1280,height:800}}});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text());});
 await page.goto(`http://127.0.0.1:4362/cues?id=${id}`);
 await page.waitForFunction(()=>window.__cues && document.querySelector('#stage')?.dataset.renderer==='webgl');
 const canvas=page.locator('.timeline canvas'),box=await canvas.boundingBox();
 const before=JSON.parse(await readFile(`public/data/storyboards/${id}.json`,'utf8'));
 const arrival=before.markers.find(m=>m.kind==='arrival');assert(arrival);
 if(arrival.at===24) {
 // Use the editor's actual selection, nudge, kind and strength controls.
 await canvas.click({position:{x:arrival.at/120.0065*box.width,y:40}});
 await page.keyboard.press('Shift+ArrowRight'); // one authored bar at 80 BPM
 await page.getByLabel('Strength').fill('1');
 await page.getByRole('button',{name:'Save',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('.status').textContent==='Saved edits in use');
 await canvas.dblclick({position:{x:45/120.0065*box.width,y:90}});
 await page.getByRole('button',{name:'drop',exact:true}).click();
 await page.getByLabel('Strength').fill('1');
 await page.getByRole('button',{name:'Save',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('.status').textContent==='Saved edits in use');
 }
 const edited=JSON.parse(await readFile(`public/data/storyboards/${id}.json`,'utf8'));
 assert(edited.markers.some(m=>m.kind==='arrival'&&m.at===27&&m.strength===1));
 assert(edited.markers.some(m=>m.kind==='drop'&&m.at===45&&m.strength===1));
 if(await page.getByRole('button',{name:'Play',exact:true}).count())await page.getByRole('button',{name:'Play',exact:true}).click();
 await page.evaluate(async()=>{const u=performance.getEntriesByType('resource').map(e=>e.name).find(u=>/\/src\/lib\/player\.ts(?:\?|$)/.test(u));window.__recordPlayer=await import(u);});
 await page.waitForFunction(()=>window.__recordPlayer.$player.get().playing);
 for(const [start,seconds] of [[19,15],[39,12]]) {
  await page.evaluate(t=>window.__recordPlayer.seek(t),start);await page.waitForTimeout(500);
  for(let i=0;i<seconds;i++){await page.waitForTimeout(1000);samples.push(await page.locator('#stage').evaluate(e=>({...e.dataset,time:window.__recordPlayer.$player.get().time})));}
 }
 await page.screenshot({path:'artifacts/cues/after/enrose.jpg'});
 const video=page.video();await context.close();
 assert(samples.some(s=>Number(s.marker.split(',')[1])>.8),'Strong arrival bloom');
 assert(samples.some(s=>Number(s.marker.split(',')[3])>.9),'Edited drop state');
 assert(new Set(samples.map(s=>s.pose)).size>1,'Runtime uses selected views');
 assert.equal(errors.length,0,errors.join('\n'));
 await writeFile('artifacts/cues/after/report.json',JSON.stringify({nativeAudio:true,video:await video.path(),edited,errors,samples},null,2));
 console.log('Cue edits, live refresh, reaction size and varying camera passed.');
 // Analyse a real full mix through the editor, not a synthetic layer file.
 const analysis=await browser.newPage({viewport:{width:1280,height:800}});
 analysis.on('pageerror',e=>errors.push(e.message));
 await analysis.goto(`http://127.0.0.1:4362/cues?id=${id}`);
 await analysis.waitForFunction(()=>window.__cues);
 await analysis.getByRole('button',{name:'Analyse layers',exact:true}).click();
 await analysis.waitForFunction(()=>Array.from(document.querySelectorAll('.inspector .note')).some(n=>n.textContent==='Layers saved.'),null,{timeout:180000});
 await analysis.screenshot({path:'artifacts/cues/layers-analysed.jpg'});
 console.log('Enrose instrument layers analysed and saved.');
 await analysis.close();
} finally {await browser.close();}
