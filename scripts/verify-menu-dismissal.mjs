// Run when local Chrome execution is available: LAB_URL=http://127.0.0.1:4357 node scripts/verify-menu-dismissal.mjs
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
const browser=await launchVisualBrowser(),results=[];
await mkdir('artifacts/menu-dismissal',{recursive:true});
try {
 for(const width of [1440,465,375]) {
  const page=await browser.newPage({viewport:{width,height:812}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(labUrl+'/');
  const trigger=page.locator('.menu-trigger'),menu=page.locator('#mobile-menu');
  await trigger.click();await page.waitForTimeout(260);
  assert.equal(await menu.evaluate(e=>e.open),true);
  const rect=await menu.boundingBox();assert(rect&&rect.x>0&&rect.y>0,'a real outside gutter exists');
  await page.mouse.click(4,Math.min(400,rect.y+50));
  await page.waitForFunction(()=>!document.querySelector('#mobile-menu').open);
  await page.waitForTimeout(260);
  assert.equal(await trigger.getAttribute('aria-expanded'),'false');
  assert.equal(await trigger.evaluate(e=>e===document.activeElement),true);
  await trigger.click();await page.waitForTimeout(260);
  const box=await menu.boundingBox();assert(box);
  await page.mouse.move(box.x+10,box.y+20);await page.mouse.down();await page.mouse.move(4,400);await page.mouse.up();
  assert.equal(await menu.evaluate(e=>e.open),true,'a drag from inside does not dismiss');
  await page.keyboard.press('Escape');await page.waitForTimeout(260);
  assert.equal(await menu.evaluate(e=>e.open),false);
  const dock=page.locator('.player-dock');await dock.waitFor();
  await dock.locator('.dock-toggle').focus();await dock.locator('.dock-toggle').click();
  await page.waitForFunction(()=>document.querySelector('.player-dock').dataset.expanded==='true');
  const url=page.url();await page.mouse.click(4,Math.min(400,rect.y+50));
  await page.waitForFunction(()=>document.querySelector('.player-dock').dataset.expanded==='false');
  assert.equal(page.url(),url,'dismissal must not also navigate');
  assert.deepEqual(errors,[]);results.push({width,backdrop:true,dragGuard:true,escape:true,focusRestored:true,dockOutside:true,errors});
  await page.screenshot({path:`artifacts/menu-dismissal/closed-${width}.png`});await page.close();
 }
} finally {await browser.close();await writeFile('artifacts/menu-dismissal/browser.json',JSON.stringify(results,null,2));}
