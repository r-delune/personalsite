// Verifies real bridge.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
const browser=await launchVisualBrowser();
try {
 const page=await browser.newPage();await page.goto(`${labUrl}/lab?mock=0`);
 await page.waitForFunction(()=>window.__lab?.stats());
 await page.getByText('Simulation & diagnostics',{exact:true}).click();
 await page.getByLabel('Use local mix audio').check();
 await page.waitForFunction(()=>window.__lab.state.realAudio||document.querySelector('.lab-status').textContent.includes('unavailable'));
 assert(await page.getByLabel('Use local mix audio').isChecked(),await page.locator('.lab-status').textContent());
 await page.getByRole('button',{name:'Play preview',exact:true}).click();await page.waitForTimeout(3500);
 const result=await page.evaluate(async()=>{
   const {stageBridge}=await import('/src/lib/stage-bridge.ts');
   const {scoreMatchesDuration}=await import('/src/components/stage/coupling.ts');
   const snapshot={...stageBridge.getSnapshot()},window=stageBridge.getScoreWindow(0,1);
   return {snapshot,scoreDuration:window?.duration,durationMatches:window&&scoreMatchesDuration(window.duration,snapshot.durationSec),stats:{...globalThis.__lab.stats()},hud:document.querySelector('.lab-hud').textContent};
 });
 assert.equal(result.snapshot.phase,'playing');assert.ok(result.snapshot.positionSec>1);
 assert.ok(result.stats.colour>.85);assert.equal(result.stats.scored,result.durationMatches);
 await writeFile('artifacts/visual-verification/real-audio.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
} finally {await browser.close();}
