// Verifies project refresh.
import { launchVisualBrowser, labUrl } from './visual-browser.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const browser = await launchVisualBrowser();
try {
 await mkdir('artifacts/project-refresh', {recursive:true});
 for (const width of [1440, 768, 390]) {
  const page = await browser.newPage({viewport:{width,height:960},hasTouch:width<=768,isMobile:width===390});
  await page.addInitScript(()=>{localStorage.setItem('player-keyboard-hint','true'); window.Audio=function(){const a=document.createElement('audio');let t=0,src='';Object.defineProperties(a,{src:{get:()=>src,set:v=>{src=new URL(v,location.href).href;}},currentSrc:{get:()=>src},duration:{get:()=>300},readyState:{get:()=>4},currentTime:{get:()=>t,set:v=>{t=v;a.dispatchEvent(new Event('seeked'));}}});a.load=()=>queueMicrotask(()=>a.dispatchEvent(new Event('loadedmetadata')));a.play=()=>{a.dispatchEvent(new Event('playing'));return Promise.resolve();};a.pause=()=>{};return a;};});
  await page.goto(`${labUrl}/projects`);
  await page.locator('.project-entry').first().waitFor();
  assert.deepEqual(await page.locator('.projects-page h2').allTextContents(), ['Professional work','Now','Other and personal','Assorted projects']);
  const names=await page.locator('.projects-page .entry-title').allTextContents();
  assert.equal(names[0],'rdelune');assert.equal(names[1],'CommPAL');assert(!names.includes('A personal brain'));assert(!names.includes('This site'));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:`artifacts/project-refresh/projects-${width}.png`,fullPage:true});
  await page.goto(`${labUrl}/projects/this-site`);assert.match(await page.locator('.project-body').innerText(),/Hermes/);
  await page.goto(`${labUrl}/about`);await page.screenshot({path:`artifacts/project-refresh/about-${width}.png`,fullPage:true});
  await page.goto(labUrl);await page.locator('.dock-play').waitFor();await page.locator('.dock-play').click();
  const before=await page.locator('.dock-play').getAttribute('aria-label');
  await page.getByRole('button',{name:'Shuffle: play another song',exact:true}).click();
  await page.waitForTimeout(400);
  assert.notEqual(await page.locator('.dock-play').getAttribute('aria-label'),before,'shuffle selects another song');
  await page.mouse.move(100, 150);
  await page.locator('.dock-toggle').focus();
  if(await page.locator('.player').getAttribute('data-expanded')!=='true') await page.locator('.dock-toggle').click();
  await page.waitForTimeout(400);
  const box=await page.locator('.player').boundingBox();assert(box.height<140,`compact expanded player: ${box.height}`);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:`artifacts/project-refresh/player-${width}.png`});
  console.log(`${width}px: projects, about and shuffle passed; expanded player ${box.height}px`);
  await page.close();
 }
} finally {await browser.close();}
