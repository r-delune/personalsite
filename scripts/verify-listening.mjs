// Verifies listening.
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const out='artifacts/listening-room';await mkdir(out+'/pages',{recursive:true});
const browser=await launchVisualBrowser(),errors=[],checks=[],screenshots=[];
const routes=['/','/music','/music/anna-doni','/music/back-to-sleep','/music/banana-bread','/mixes','/work','/writing','/about','/offline','/missing-listening-review'];
const discovery=await browser.newPage();
for(const section of ['mixes','writing']){
 await discovery.goto(labUrl+'/'+section);await discovery.waitForTimeout(400);
 for(const href of await discovery.locator(`a[href^="/${section}/"]`).evaluateAll(links=>links.map(a=>a.getAttribute('href'))))if(!routes.includes(href))routes.push(href);
}await discovery.close();
async function navigate(page,path){
 if(new URL(page.url()).pathname===path)return;
 await page.evaluate(path=>{const a=document.createElement('a');a.href=path;document.body.append(a);a.click();a.remove();},path);
 await page.waitForURL(url=>url.pathname===path);await page.waitForTimeout(500);
}
const clock=page=>page.locator('.capsule .player-progress .t').first().textContent().then(text=>text.trim().split(':').reduce((n,v)=>n*60+Number(v),0));
async function widthRun(width){
 const context=await browser.newContext({viewport:{width,height:width<768?852:900}}),page=await context.newPage();page.on('pageerror',e=>errors.push({width,message:e.message}));
 for(const route of routes){
  await page.goto(labUrl+route);await page.waitForTimeout(1100);
  const name=route==='/'?'home':route.slice(1).replaceAll('/','-');
  await page.screenshot({path:`${out}/pages/${name}-${width}-idle.jpg`,type:'jpeg',quality:70});
  await navigate(page,'/music/anna-doni');await page.locator('.track-row').first().click();
  await page.waitForFunction(()=>document.documentElement.dataset.phase==='playing');await navigate(page,route);await page.waitForTimeout(400);
  screenshots.push({route,width,...await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,phase:document.documentElement.dataset.phase,lastTrackBottom:document.querySelector('.track-row:last-child')?.getBoundingClientRect().bottom,playerWidth:document.querySelector('.capsule')?.getBoundingClientRect().width}))});
  await page.screenshot({path:`${out}/pages/${name}-${width}-playing.jpg`,type:'jpeg',quality:70});
 }
 await context.close();console.log(`Captured ${routes.length} routes at ${width}px`);
 await writeFile(out+'/matrix-progress.json',JSON.stringify({routes,screenshots,errors},null,2));
}
for(const pair of [[375,393],[768,1024],[1440,1920]])await Promise.all(pair.map(widthRun));
const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage();page.on('pageerror',e=>errors.push({message:e.message}));
await page.goto(labUrl+'/music');await page.locator('a[href="/music/anna-doni"]').first().click();await page.locator('.track-row').first().click();await page.waitForFunction(()=>document.documentElement.dataset.phase==='playing');await page.waitForTimeout(1500);
let before=await clock(page);await page.mouse.click(1420,250);await page.waitForURL('**/music');await page.waitForTimeout(2000);let after=await clock(page);assert(after>before);checks.push({check:'sky detail to parent preserves playback',before,after});
await navigate(page,'/');assert.equal(await page.getAttribute('html','data-ui'),'listen');assert(await page.locator('.capsule').evaluate(e=>e.inert));
before=await clock(page);await page.keyboard.press('f');await page.waitForTimeout(1600);assert.equal(await page.getAttribute('html','data-ui'),'storyboard');await page.keyboard.press('Escape');await page.waitForTimeout(1500);after=await clock(page);assert(after>before);checks.push({check:'listen to storyboard and back preserves playback',before,after});
await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>document.activeElement?.blur());await page.waitForTimeout(10500);assert.notEqual(await page.getAttribute('html','data-ui'),'storyboard');await page.keyboard.press('f');await page.waitForTimeout(400);assert.equal(await page.getAttribute('html','data-ui'),'storyboard');assert.equal(await page.locator('main').evaluate(e=>getComputedStyle(e).filter),'none');await page.keyboard.press('Escape');checks.push({check:'reduced motion blocks auto-entry; manual focus uses fades'});
await page.emulateMedia({reducedMotion:'no-preference'});await page.goto(labUrl+'/');await page.locator('.room-play').click();await page.evaluate(()=>document.activeElement?.blur());await page.waitForTimeout(11200);assert.equal(await page.getAttribute('html','data-ui'),'storyboard');await page.keyboard.press('Escape');checks.push({check:'idle home enters storyboard automatically after 10 seconds'});
await page.setViewportSize({width:393,height:852});await page.goto(labUrl+'/music/anna-doni');await page.locator('.track-row').first().click();await page.waitForTimeout(700);await page.locator('.player-text').click();assert(await page.locator('.now-sheet').evaluate(e=>e.open));await page.keyboard.press('Escape');await page.waitForTimeout(200);assert.equal(await page.locator('.now-sheet').evaluate(e=>e.open),false);assert(new URL(page.url()).pathname==='/music/anna-doni');checks.push({check:'phone sheet opens; Escape dismisses before navigation'});
await page.locator('.play-toggle').evaluate(e=>e.click());await context.close();await browser.close();
await writeFile(out+'/verification.json',JSON.stringify({routes,checks,errors,screenshots},null,2));assert.equal(errors.length,0);assert.equal(screenshots.filter(r=>r.overflow).length,0);assert.equal(screenshots.filter(r=>r.phase!=='playing').length,0);console.log(JSON.stringify({checks,errors,captures:screenshots.length*2}));
