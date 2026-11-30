// Verifies landing polish.
import { launchVisualBrowser, labUrl } from './visual-browser.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const out='artifacts/landing-polish';await mkdir(out,{recursive:true});
const browser=await launchVisualBrowser(),results=[];
try {
 const firstPaint=await browser.newPage({javascriptEnabled:false,viewport:{width:1440,height:900}});
 await firstPaint.goto(labUrl);
 assert.equal(await firstPaint.locator('.stage-poster img').getAttribute('src'),'/poster/home.avif');
 assert.equal(await firstPaint.locator('.capsule.is-ready').count(),1);
 await firstPaint.screenshot({path:`${out}/home-first-paint-1440x900.png`});await firstPaint.close();
 for(const [width,height] of [[1440,900],[1920,1080],[1280,720],[375,812]]) {
  const page=await browser.newPage({viewport:{width,height}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('player-keyboard-hint','true'));
  await page.goto(labUrl);await page.waitForFunction(()=>document.querySelector('#stage.is-ready'));
  await page.waitForTimeout(1600);
  assert.equal(await page.locator('.home-listen,.home-overlay').count(),0);
  assert.equal(await page.locator('.capsule.is-ready').count(),1);
  assert.equal(await page.locator('.capsule input[type=range]').count(),0);
  assert.equal(await page.locator('main h1').evaluate(e=>e.getBoundingClientRect().width),1);
  assert.equal(await page.locator('.identity-descriptor').isVisible(),width>=768);
  const box=await page.locator('.capsule').boundingBox();assert(box.x>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1);
  await page.screenshot({path:`${out}/home-idle-${width}x${height}.png`});
  await page.getByRole('button',{name:/Listen to/}).click();await page.waitForFunction(()=>document.documentElement.dataset.phase==='playing');
  await page.waitForTimeout(5000);
  assert.equal(await page.locator('.capsule.is-ready').count(),0);assert.equal(await page.locator('.capsule .play-toggle').count(),1);
  await page.screenshot({path:`${out}/home-playing-${width}x${height}.png`});
  results.push({width,height,readyBox:box,errors,stage:await page.locator('#stage').evaluate(e=>({...e.dataset}))});assert.deepEqual(errors,[]);
  await page.close();
 }
 const reduced=await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce'});
 await reduced.goto(labUrl);await reduced.waitForTimeout(1500);assert.equal(await reduced.locator('#stage').getAttribute('data-renderer'),'poster');assert.equal(await reduced.getByRole('button',{name:/Listen to/}).count(),1);await reduced.close();
 await writeFile(`${out}/checks.json`,JSON.stringify({sizes:results,firstPaint:'correct home poster and ready player without JavaScript',reducedMotion:'poster with usable ready player'},null,2));console.log('Four idle/playing sizes, first paint without JavaScript and reduced motion passed.');
}finally{await browser.close();}
