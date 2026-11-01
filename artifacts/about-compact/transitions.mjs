import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({channel:'chrome',headless:true});
try {
  const page = await browser.newPage({viewport:{width:1280,height:900}});
  await page.goto('http://127.0.0.1:4362/about');
  const details=page.locator('.cv-disclosure').nth(1);
  const summary=details.locator('summary');
  const height=()=>details.evaluate(e=>e.getBoundingClientRect().height);
  const collapsed=await height();
  await summary.click();
  await page.waitForTimeout(90);
  const opening=await height();
  await page.waitForTimeout(400);
  const expanded=await height();
  assert(opening>collapsed && opening<expanded,`Opening should interpolate: ${collapsed}, ${opening}, ${expanded}`);
  await summary.click();
  await page.waitForTimeout(90);
  const closing=await height();
  assert(closing>collapsed && closing<expanded,`Closing should interpolate: ${closing}`);
  await page.waitForTimeout(400);
  assert(Math.abs(await height()-collapsed)<1);
  // Reversing direction repeatedly must leave the native state and layout in sync.
  for(let i=0;i<5;i++){await summary.click();await page.waitForTimeout(35);}
  await page.waitForTimeout(400);
  assert(await details.evaluate(e=>e.open));
  assert(Math.abs(await height()-expanded)<1);
  await page.emulateMedia({reducedMotion:'reduce'});
  await summary.focus();await page.keyboard.press('Enter');
  await page.waitForTimeout(30);
  assert(Math.abs(await height()-collapsed)<1);
  assert.equal(await details.evaluate(e=>getComputedStyle(e,'::details-content').transitionDuration),'0s');
  await page.setViewportSize({width:375,height:812});
  await summary.click();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.evaluate(()=>dispatchEvent(new Event('beforeprint')));
  await page.emulateMedia({media:'print'});
  await page.waitForTimeout(50);
  assert.equal(await page.locator('.cv-disclosure[open]').count(),4);
  console.log(JSON.stringify({collapsed,opening,expanded,closing,checks:'Opening, closing, rapid reversals, keyboard, reduced motion, mobile overflow and print passed.'}));
} finally {await browser.close();}
