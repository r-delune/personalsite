import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
import {loadAlbumBoard} from './album-storyboard.mjs';
const out='artifacts/progressions',board=await loadAlbumBoard(),browser=await launchVisualBrowser(),report={errors:[],controls:[],handovers:[]};
await mkdir(out,{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}});page.setDefaultTimeout(30000);
 let playerURL='';page.on('request',r=>{if(/\/src\/lib\/player\.ts(?:\?|$)/.test(r.url()))playerURL=r.url();});page.on('pageerror',e=>report.errors.push(e.message));
 async function goto(){await page.goto(`${labUrl}/lab/storyboard?album=vu`,{waitUntil:'networkidle'});await page.waitForFunction(()=>document.getElementById('board-feedback')?.dataset.initialized==='true');await page.evaluate(url=>window.__qaPlayerURL=url,playerURL);}
 await goto();console.log('Storyboard initialized.');assert.equal(await page.locator('[data-progression-controls]').count(),9);assert.equal(await page.locator('[data-progression-sheet]').count(),9);
 // Exercise the track control and restore its original value through the same UI.
 const strip=page.locator('[data-track]').first(),reverse=strip.locator('[data-progression="reverse"]');const original=await reverse.isChecked();
 for(const value of [!original,original]){await reverse.setChecked(value);await page.waitForEvent('load');await page.waitForLoadState('networkidle');assert.equal(await page.locator('[data-track]').first().locator('[data-progression="reverse"]').isChecked(),value);}
 console.log('Track controls passed.');report.controls.push('Track reverse changed, draft cards re-resolved, original setting restored.');
 const override=page.locator('[data-track]').first().locator('[data-progression-override]:enabled').first();
 for(const value of ['2','']){await override.selectOption(value);await page.waitForEvent('load');await page.waitForLoadState('networkidle');assert.equal(await page.locator('[data-track]').first().locator('[data-progression-override]:enabled').first().inputValue(),value);}
 console.log('Override controls passed.');report.controls.push('Card stage override applied and cleared through UI.');
 await page.screenshot({path:`${out}/storyboard-controls.png`});
 // Start the real Watch the album path. Seek only the source audio near tails;
 // let its own transition code perform the joins with native audio playback.
 await page.evaluate(url=>window.__qaPlayerURL=url,playerURL);
 await page.locator('#watch-album').click();
 const media=await page.locator('#storyboard-media').evaluate(e=>JSON.parse(e.textContent));
 for(let i=0;i<3;i++){
  const current=media[i],next=media[i+1];
  await page.waitForFunction(async id=>(await import(window.__qaPlayerURL)).$player.get().id===id,current.id);
  await page.evaluate(async at=>{const p=await import(window.__qaPlayerURL);const audio=p.devAudioElement();audio.currentTime=at;await audio.play();},current.duration-6);
  if(i>0){await page.waitForTimeout(500);await page.screenshot({path:`${out}/handover-${i}-tail.png`});}
  await page.waitForFunction(async id=>(await import(window.__qaPlayerURL)).$player.get().id===id,next.id,{timeout:15000});
  await page.waitForFunction(id=>document.getElementById('stage')?.dataset.storyItem===id,next.id);
  await page.waitForTimeout(4500);
  if(i>0){await page.screenshot({path:`${out}/handover-${i}-head.png`});const stage=await page.locator('#stage').evaluate(e=>({...e.dataset}));report.handovers.push({from:current.title,to:next.title,sourceDuration:current.duration,targetTime:await page.evaluate(async()=>(await import(window.__qaPlayerURL)).$player.get().time),stage});}
 }
 await page.evaluate(async()=>(await import(window.__qaPlayerURL)).pause());
 assert.deepEqual(report.errors,[]);console.log(JSON.stringify({controls:report.controls,handovers:report.handovers.map(h=>`${h.from} → ${h.to}`)}));
 // Selections and note text are invariants of every UI operation above.
 const after=await loadAlbumBoard();for(const row of board.rows){const next=after.rows.find(r=>r.id===row.id);assert.deepEqual(next.selected,row.selected);assert.deepEqual(next.project,row.project);assert.deepEqual(next.cards.map(c=>c.note),row.cards.map(c=>c.note));}
}finally{await browser.close();await writeFile(`${out}/browser-check.json`,JSON.stringify(report,null,2)+'\n');}
