// Verifies mix reduced.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
const browser=await launchVisualBrowser();try{
 const page=await browser.newPage({reducedMotion:'reduce'});
 await page.goto(`${labUrl}/sky`);await page.waitForFunction(()=>window.__sky);
 await page.evaluate(()=>window.__sky.playTrack('mix:roam-mix-2026',1800));
 await page.waitForFunction(()=>window.__sky.state().time>1790);
 await page.waitForTimeout(1000);
 const before=await page.locator('#stage').evaluate(e=>({...e.dataset}));
 await page.getByRole('combobox',{name:'Mix mood'}).selectOption('drift');await page.waitForTimeout(1200);
 const after=await page.locator('#stage').evaluate(e=>({...e.dataset}));
 assert.equal(before.pose,after.pose);assert.equal(before.radius,after.radius);assert.equal(after.mood,'drift');
 await writeFile('artifacts/moods/reduced-mood-change.json',JSON.stringify({stillCamera:true,before,after},null,2));
 console.log('Changing mood under reduced motion keeps framing still.');
}finally{await browser.close();}
