// Verifies player redesign.
import { launchVisualBrowser, labUrl } from './visual-browser.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const phase=process.argv[2] || 'after';
const browser=await launchVisualBrowser();
const results=[];
try {
for(const width of [1440,1024,390]) {
 const page=await browser.newPage({viewport:{width,height:900},hasTouch:width===390,isMobile:width===390});
 await page.routeWebSocket('**',()=>{});
 await page.addInitScript(()=>{localStorage.setItem('player-keyboard-hint','true'); window.Audio=function(){const a=document.createElement('audio');let t=0,src='';Object.defineProperties(a,{src:{get:()=>src,set:v=>{src=new URL(v,location.href).href;}},currentSrc:{get:()=>src},duration:{get:()=>300},readyState:{get:()=>4},currentTime:{get:()=>t,set:v=>{t=v;a.dispatchEvent(new Event('seeked'));}}});a.load=()=>queueMicrotask(()=>a.dispatchEvent(new Event('loadedmetadata')));a.play=()=>{a.dispatchEvent(new Event('playing'));return Promise.resolve();};a.pause=()=>{};return a;};});
 await page.goto(labUrl);await page.locator('.player').waitFor();await page.waitForTimeout(500);await page.evaluate(async()=>{const url=performance.getEntriesByType('resource').map(e=>e.name).find(url=>/\/src\/lib\/player\.ts(?:\?|$)/.test(url));if(!url)throw new Error('No loaded player module');window.__verifyPlayer=await import(url);});
 await mkdir(`artifacts/player-redesign/${phase}`,{recursive:true});
 const shot=async name=>page.screenshot({path:`artifacts/player-redesign/${phase}/${width}-${name}.png`});
 await shot('idle');
 if(phase==='after') {assert.equal(await page.getByRole('button',{name:'Play Ehten by roam',exact:true}).count(),1);}
 await page.locator('.player button').first().click();
 await page.evaluate(async()=>{const p=window.__verifyPlayer;p.seek(84);p.$player.set({...p.$player.get(),phase:'playing',playing:true,pending:false,time:84,duration:300});});
 await page.mouse.move(width/2,150);await page.locator('main').focus();await page.waitForTimeout(1800);await shot('playing');if(phase==='after') assert.equal(await page.locator('.player .dock-hairline').count(),1);if(phase==='after') assert.equal(await page.getByRole('button',{name:'Pause Ehten by roam',exact:true}).count(),1);
 const overlap=await page.evaluate(()=>{const p=document.querySelector('.player').getBoundingClientRect();return [...document.querySelectorAll('.site-footer a,.footer-copyright')].some(e=>{const r=e.getBoundingClientRect();return p.left<r.right&&p.right>r.left&&p.top<r.bottom&&p.bottom>r.top;});});
 if(phase==='after') {
  assert.equal(overlap,false,`footer overlap at ${width}`);
  const layout=await page.locator('.player').evaluate(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {x:r.x,bg:s.backgroundColor,border:s.borderTopWidth,shadow:s.boxShadow};});
  assert.equal(layout.x,width===390?16:88);assert.equal(layout.bg,'rgba(0, 0, 0, 0)');assert.equal(layout.border,'0px');assert.equal(layout.shadow,'none');
  if(width!==390) assert(await page.evaluate(()=>{const a=document.querySelector('.dock-line').getBoundingClientRect(),b=document.querySelector('.footer-links a').getBoundingClientRect();return Math.abs((a.top+a.bottom)/2-(b.top+b.bottom)/2)<1;}),'player and footer baseline');
  if(width===390) assert(await page.locator('.dock-toggle').evaluate(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44;}));

  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }

 if(width===390 && phase==='after') await page.locator('.player .dock-toggle').tap().catch(()=>{});else if(width!==390) await page.locator('.player').hover();
 await page.waitForTimeout(400);await shot('expanded');
 if(phase==='after') {
  assert.equal(await page.locator('.player').getAttribute('data-expanded'),'true');
  assert.equal(await page.locator('.player .dock-hairline').count(),1,'exactly one progress element exists while expanded');
  await page.getByRole('button',{name:'Open full-screen player',exact:true}).click();
  await page.waitForFunction(()=>document.documentElement.dataset.ui==='storyboard');
  await page.evaluate(()=>{const caption=document.createElement('div');caption.className='story-caption is-visible verification-caption';caption.innerHTML='<strong>Ehten</strong>roam';document.body.append(caption);});
  await page.waitForTimeout(2400);
  assert.equal(await page.locator('.verification-caption').evaluate(e=>getComputedStyle(e).visibility),'hidden','scene title cannot duplicate the full-screen title');
  assert.equal(await page.locator('.player').evaluate(e=>e.inert),true);
  await shot('full-screen');
  await page.getByRole('button',{name:'Exit focus mode',exact:true}).click();
  await page.evaluate(()=>document.querySelector('.verification-caption').remove());
  await page.waitForTimeout(400);
  if(width===390) { if(await page.locator('.player').getAttribute('data-expanded')!=='true') await page.locator('.dock-toggle').tap(); }
  else await page.locator('.player').hover();
  await page.getByRole('link',{name:'View release'}).focus();await page.waitForTimeout(1600);assert.equal(await page.locator('.player').getAttribute('data-expanded'),'true');
  await page.mouse.move(width/2,150);await page.locator('main').focus();await page.waitForTimeout(1700);assert.equal(await page.locator('.player').getAttribute('data-expanded'),'false');
  if(width===1440) {
   await page.locator('.dock-play').focus();await page.waitForTimeout(350);
   const r=await page.getByRole('slider',{name:'Playback position'}).boundingBox();
   await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();
   await page.mouse.move(width/2,200);await page.locator('main').focus();await page.waitForTimeout(1700);
   assert.equal(await page.locator('.player').getAttribute('data-expanded'),'true','scrubbing pins disclosure');
   await page.mouse.up();await page.waitForTimeout(1700);
   assert.equal(await page.locator('.player').getAttribute('data-expanded'),'false');
  }

 }
 await page.evaluate(async()=>{const p=window.__verifyPlayer;p.$player.set({...p.$player.get(),phase:'buffering',playing:false,pending:true});});await page.waitForTimeout(450);await shot('loading');if(phase==='after') assert.equal(await page.getByRole('button',{name:'Cancel playback of Ehten by roam',exact:true}).count(),1);
 await page.evaluate(async()=>{const p=window.__verifyPlayer;const mix={id:'verification-mix',kind:'mix',title:'ROAM MIX 2026',artist:'roam',src:'/test-mix.mp3',duration:4214,href:'/mixes/roam-mix-2026',artwork:'',tracklist:[{at:0,artist:'Nala Sinephro',title:'Space 1'},{at:240,artist:'Floating Points',title:'Bias'}]};p.registerDevMedia(mix);await p.playTrack(mix.id);p.seek(240);p.$player.set({...p.$player.get(),phase:'playing',playing:true,pending:false,time:mix.tracklist[1]?.at??0,duration:mix.duration});});
 await page.waitForTimeout(450);await shot('mix-chapters');
 if(phase==='after') assert.equal(await page.locator('.dock-title').textContent(),'Floating Points – Bias');
 await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(400);await shot('reduced-motion');
 if(phase==='after') {
  await page.evaluate(async()=>{const p=window.__verifyPlayer;p.$player.set({...p.$player.get(),phase:'error',playing:false,error:'Media could not be loaded. Retry.'});});
  await page.getByRole('button',{name:"couldn't load · retry",exact:true}).waitFor();
  await shot('error');
 }
 const corner=await page.evaluate(()=>[...document.elementsFromPoint(2,innerHeight-2)].map(e=>({tag:e.tagName,class:e.className,bg:getComputedStyle(e).backgroundColor}))); 
 results.push({width,overlap,corner,transport:'deterministic native media-event fixture'});await page.close();
}
 await writeFile(`artifacts/player-redesign/${phase}/checks.json`,JSON.stringify(results,null,2));
}finally{await browser.close();}
