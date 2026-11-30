// Verifies listening feedback.
import assert from 'node:assert/strict';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
const browser=await launchVisualBrowser();
const report=[];
try {
 await mkdir('artifacts/listening-feedback',{recursive:true});
 for(const width of [1440,390]) {
  const page=await browser.newPage({viewport:{width,height:900},hasTouch:width===390,isMobile:width===390});
  await page.routeWebSocket('**',()=>{});
  await page.addInitScript(()=>{localStorage.setItem('player-keyboard-hint','true');window.Audio=function(){const a=document.createElement('audio');let t=0,src='';Object.defineProperties(a,{src:{get:()=>src,set:v=>{src=new URL(v,location.href).href;}},currentSrc:{get:()=>src},duration:{get:()=>300},readyState:{get:()=>4},currentTime:{get:()=>t,set:v=>{t=v;a.dispatchEvent(new Event('seeked'));}}});a.load=()=>queueMicrotask(()=>a.dispatchEvent(new Event('loadedmetadata')));a.play=()=>{a.dispatchEvent(new Event('playing'));return Promise.resolve();};a.pause=()=>{};return a;};});
  await page.goto(`${labUrl}/music`);
  await page.locator('.art-play').first().click();
  await page.evaluate(async()=>{const url=performance.getEntriesByType('resource').map(e=>e.name).find(u=>/\/src\/lib\/player\.ts(?:\?|$)/.test(u));const p=await import(url);p.seek(140);window.__player=p;});
  if(width===390)await page.locator('.dock-toggle').tap();else await page.locator('.player-dock').hover();
  await page.waitForTimeout(500);
  const state=await page.evaluate(()=>({playerCount:document.querySelectorAll('.player-dock').length,lines:[...document.querySelectorAll('.dock-hairline')].map(e=>({html:e.outerHTML,rect:e.getBoundingClientRect().toJSON()})),expanded:document.querySelector('.player-dock').dataset.expanded,years:[...document.querySelectorAll('.release-caption')].map(e=>e.textContent.trim())}));
  assert.equal(state.playerCount,1);
  assert.equal(state.lines.length,1);
  assert.equal(state.expanded,'true');
  const years=state.years.map(y=>Number(y.slice(-4)));
  assert(years.every((y,i)=>i===0||y<=years[i-1]),'Albums descend by release year');
  const slider=page.locator('.dock-scrub input');
  await slider.focus();await slider.press('ArrowRight');
  assert.equal(await page.evaluate(()=>window.__player.$player.get().time),141,'Keyboard seeking works');
  await page.screenshot({path:`artifacts/listening-feedback/${width}-expanded.png`});if(width===390)await page.locator('.page-title').tap();
  else {await page.mouse.move(width/2,150);await page.locator('main').focus();await page.waitForTimeout(1700);}
  await page.waitForTimeout(250);
  assert.equal(await page.locator('.player-dock').getAttribute('data-expanded'),'false');
  assert.equal(await page.locator('.dock-scrub').evaluate(e=>getComputedStyle(e).visibility),'hidden');
  report.push({width,...state,seekWorks:true,collapsedScrubberHidden:true});
  await page.close();
 }
 await writeFile('artifacts/listening-feedback/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{await browser.close();}
