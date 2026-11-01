import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({channel:'chrome',headless:true});
try {
const page = await browser.newPage({viewport:{width:1440,height:1080}, reducedMotion:'reduce'});
await page.goto('http://127.0.0.1:4362/about');
await page.locator('.cv-disclosure').last().waitFor();
assert.equal(await page.locator('.cv-disclosure').count(),4);
assert.equal(await page.locator('.cv-disclosure[open]').count(),0);
assert.equal(await page.locator('.rail a[href="/work"]').count(),0);
const summary=page.locator('.cv-disclosure summary').first();
await summary.focus(); await page.keyboard.press('Enter');
assert.equal(await page.locator('.cv-disclosure[open]').count(),1);
assert(await page.getByText('Founding engineer & technical lead').first().isVisible());
await page.evaluate(()=>dispatchEvent(new Event('beforeprint')));
assert.equal(await page.locator('.cv-disclosure[open]').count(),4);
await page.evaluate(()=>dispatchEvent(new Event('afterprint')));
assert.equal(await page.locator('.cv-disclosure[open]').count(),1);
await summary.click();
await page.screenshot({path:'artifacts/about-compact/desktop.png',fullPage:true});
await page.setViewportSize({width:375,height:812});
await page.screenshot({path:'artifacts/about-compact/mobile.png',fullPage:true});
assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
await page.getByRole('link',{name:'Work & CV',exact:true}).click();
assert.equal(new URL(page.url()).hash,'#work');
await page.goto('http://127.0.0.1:4362/work');
await page.waitForURL('**/about#work');
console.log('Verified collapsed CV, keyboard expansion, print restoration, mobile overflow, jump link and /work redirect.');
} finally { await browser.close(); }
