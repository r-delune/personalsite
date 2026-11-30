// Verifies minimal home.
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const out='artifacts/minimal-home';await mkdir(out,{recursive:true});
const browser=await launchVisualBrowser(),errors=[],results=[];
try {
 for(const width of [1440,375]) {
  const page=await browser.newPage({viewport:{width,height:width===375?812:900},deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(labUrl+'/');await page.locator('#stage.is-ready').waitFor();
  const text=await page.locator('h1').textContent();assert.match(text,/software at rdelune/);
  assert.equal(await page.locator('.room-cover,.room-shelf,.room-hint,.room-now').count(),0);
  assert.equal(await page.locator('main button').count(),1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:`${out}/home-idle-${width}.jpg`,type:'jpeg',quality:90});
  await page.locator('.home-listen').click();
  await page.waitForFunction(()=>document.documentElement.dataset.phase==='playing');
  await page.waitForTimeout(5200);
  const playing=await page.evaluate(()=>({mode:document.documentElement.dataset.ui,overlay:getComputedStyle(document.querySelector('.home-overlay')).opacity,nav:getComputedStyle(document.querySelector('.topbar')).opacity,pose:document.querySelector('#stage').dataset.pose}));
  assert.equal(playing.mode,'listen');assert(Number(playing.overlay)<.4);assert(Number(playing.nav)>.6);
  assert.match(playing.pose,/storyboard-/);
  assert(await page.locator('.home-listen').evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'Listen stays clear of footer');
  await page.mouse.move(10,100);await page.waitForTimeout(1200);
  assert.equal(await page.locator('.home-overlay').evaluate(e=>getComputedStyle(e).opacity),'1');
  await page.keyboard.press('f');await page.waitForTimeout(1700);assert.equal(await page.getAttribute('html','data-ui'),'storyboard');
  await page.keyboard.press('Escape');await page.waitForTimeout(1000);assert.equal(await page.getAttribute('html','data-ui'),'listen');
  results.push({width,text,playing});await page.close();
 }
 assert.equal(errors.length,0,errors.join('\n'));
 await writeFile(out+'/home-check.json',JSON.stringify({results,errors},null,2)+'\n');console.log(JSON.stringify({results,errors}));
}finally{await browser.close();}
