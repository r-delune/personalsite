// Provides record listening tooling.
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
import assert from 'node:assert/strict';
import {mkdir,writeFile,rename} from 'node:fs/promises';
const out='artifacts/listening-room';await mkdir(out+'/recordings',{recursive:true});
const browser=await launchVisualBrowser(),results=[];
const clock=page=>page.locator('.capsule .player-progress .t').first().textContent().then(text=>text.trim().split(':').reduce((n,v)=>n*60+Number(v),0));
async function navigate(page,path){await page.evaluate(path=>{const a=document.createElement('a');a.href=path;document.body.append(a);a.click();a.remove();},path);await page.waitForURL(url=>url.pathname===path);await page.waitForTimeout(4000);}
for(const width of [1024,393]){
 const context=await browser.newContext({viewport:{width,height:768},recordVideo:{dir:out+'/recordings',size:{width,height:768}}}),page=await context.newPage();
 await page.goto(labUrl+'/');await page.waitForTimeout(1000);
 const cdp=await context.newCDPSession(page);await cdp.send('Animation.enable');await cdp.send('Animation.setPlaybackRate',{playbackRate:.1});
 await page.locator('.room-play').click();await page.waitForFunction(()=>document.documentElement.dataset.phase==='playing');await page.waitForTimeout(3500);
 const before=await clock(page);await page.keyboard.press('f');await page.waitForTimeout(200);assert.equal(await page.getAttribute('html','data-ui'),'storyboard');await page.waitForTimeout(15500);await page.keyboard.press('Escape');await page.waitForTimeout(3500);const after=await clock(page);
 await navigate(page,'/music/anna-doni');await page.mouse.click(width-8,300);await page.waitForTimeout(3500);await page.waitForURL('**/music');const albumParent=page.url();
 await navigate(page,'/mixes/roam-mix-2026');await page.mouse.click(width-8,300);await page.waitForTimeout(3500);await page.waitForURL('**/mixes');
 assert(after>before);results.push({width,before,after,albumParent,mixParent:page.url(),playbackRate:.1});
 await page.locator('.play-toggle').evaluate(e=>e.click());const video=page.video();await page.close();await context.close();await rename(await video.path(),`${out}/recordings/modes-and-sky-${width}.webm`);console.log(`Recorded ${width}px`);
}await writeFile(out+'/recordings/checks.json',JSON.stringify(results,null,2));await browser.close();
