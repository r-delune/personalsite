// Verifies motion startup.
import {launchVisualBrowser} from './visual-browser.mjs';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const browser=await launchVisualBrowser();let release;
try {
 const page=await browser.newPage({viewport:{width:390,height:844}});
 await page.routeWebSocket('**',()=>{});
 await page.route('**/stage/runtime.ts*',async route=>{await new Promise(resolve=>{release=resolve;});await route.continue();});
 const pending=page.waitForRequest('**/stage/runtime.ts*');
 await page.goto('http://127.0.0.1:4362/');await pending;
 await page.locator('.menu-trigger').click();
 const button=page.locator('#mobile-menu .motion-toggle');
 assert(await button.isEnabled());await button.click();
 assert.equal(await button.getAttribute('aria-pressed'),'true');
 await button.click();assert.equal(await button.getAttribute('aria-pressed'),'false');
 release();
 await page.waitForFunction(()=>document.querySelector('#stage').dataset.renderer==='webgl');
 assert(await button.isEnabled());
 await writeFile('artifacts/ui-controls/startup.json',JSON.stringify({delayedRenderer:true,pauseResume:'passed',renderer:'webgl'},null,2));
 console.log('Pause/resume preference works while the renderer request is deliberately delayed.');
} finally {release?.();await browser.close();}
