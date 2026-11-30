// Checks clean arrivals.
import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
import {exclusionFraction} from './transition-pixels.mjs';
const root='.cache/arrivals';await mkdir(root,{recursive:true});
// Optional full recording, then test the saved pictures. No snapshot renderer or
// production controller hook is needed: the lab already exposes native-clock QA.
if(process.env.ARRIVALS_CAPTURE){
 for(const [version,profile,view,filter]of [['final','desktop','focus',''],['desktop-browse','desktop','browse','-to-'],['phone-focus','phone','focus','-to-'],['phone-browse','phone','browse','-to-']]){
  const result=spawnSync(process.execPath,['--experimental-strip-types','scripts/capture-transition-review.mjs'],{stdio:'inherit',env:{...process.env,TRANSITION_VERSION:version,TRANSITION_PROFILE:profile,TRANSITION_VIEW:view,TRANSITION_CASE:filter,TRANSITION_FPS:version==='final'?'12':'4',TRANSITION_RESUME:process.env.ARRIVALS_RECAPTURE?'':'1'}});assert.equal(result.status,0,`${version} capture failed`);
 }
}
const browser=await launchVisualBrowser(),results=[];
try{for(const [width,height]of [[1280,720],[1440,900],[2560,1440],[390,844]]){
 const phone=width<768,context=await browser.newContext({viewport:{width,height},hasTouch:phone,isMobile:phone}),page=await context.newPage();
 await page.routeWebSocket('**',s=>s.close());const errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(`${labUrl}/music?debug=1&seed=26`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#stage')?.dataset.renderer==='webgl',{timeout:60000});
  await page.evaluate(async()=>{const url=performance.getEntriesByType('resource').map(e=>e.name).find(u=>new URL(u).pathname==='/src/lib/player.ts');window.__qaPlayer=await import(url);const uiURL=performance.getEntriesByType('resource').map(e=>e.name).find(u=>new URL(u).pathname==='/src/lib/ui-mode.ts');window.__qaUI=await import(uiURL);const p=window.__qaPlayer;p.setShuffle(false);await p.playTrack('188598993',0,'/music/anna-doni');p.devAudioElement().muted=true;});
  const inspectPage=()=>page.evaluate(()=>{
   const exclusions=[...document.querySelectorAll('[data-stage-exclude]')].map(el=>{const r=el.getBoundingClientRect();return{tag:el.tagName,className:el.className,left:r.left,top:r.top,right:r.right,bottom:r.bottom};});
   const title=document.querySelector('[data-dock-caption]'),secondary=document.querySelector('.dock-mobile-secondary'),a=title?.getBoundingClientRect(),b=secondary?.getBoundingClientRect(),shown=secondary&&getComputedStyle(secondary).display!=='none';
   const rail=document.querySelector('.rail'),dock=document.querySelector('.player-dock'),rr=rail?.getBoundingClientRect(),dr=dock?.getBoundingClientRect(),railVisible=rail&&getComputedStyle(rail).display!=='none'&&Number(getComputedStyle(rail).opacity)>.15;
   const style=getComputedStyle(document.documentElement),radius=parseFloat(style.getPropertyValue('--moon-r'));
   return{navDockOverlap:!!(railVisible&&rr&&dr&&rr.left<dr.right&&rr.right>dr.left&&rr.top<dr.bottom&&rr.bottom>dr.top),exclusions,radius,ui:document.documentElement.dataset.ui,phase:document.documentElement.dataset.inscriptionPhase,titleArtistOverlap:!!(shown&&a&&b&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top),dockTitles:[...document.querySelectorAll('.dock-title>[data-dock-caption],.dock-title>.dock-outgoing')].filter(el=>Number(getComputedStyle(el).opacity)>.15).length,outgoing:document.querySelectorAll('.dock-outgoing').length};
  });
  await page.waitForTimeout(900);
  for(const expanded of [false,true]){
   if(expanded)await page.locator('.dock-toggle').evaluate(el=>el.click());
   await page.waitForTimeout(400);const state=await inspectPage();
   for(const r of state.exclusions)assert(exclusionFraction(r,width,height)<=.5,`${r.tag}.${r.className} excludes more than half the viewport`);
   assert(!state.navDockOverlap,'visible INDEX overlaps the dock');
   assert(state.radius*2<=.622*Math.min(width,height),'browse planet exceeds framing cap');
   assert(!state.titleArtistOverlap,'dock title overlaps artist');assert(state.dockTitles<=1);assert.equal(state.outgoing,0);
   await page.screenshot({path:`${root}/dock-${width}-${expanded?'expanded':'collapsed'}.jpg`,type:'jpeg',quality:85});
   results.push({width,height,expanded,...state});
  }
  if(width===1280||phone){
   // Native pointer and keyboard handlers, across release contexts.
   await page.evaluate(()=>{window.__qaPlayer.setShuffle(true);window.__qaUI.enterPlayMode();});await page.waitForTimeout(2300);
   for(const action of ['pointer-next','keyboard-previous','keyboard-next','keyboard-shuffle']){
    const previous=await page.evaluate(()=>window.__qaPlayer.$player.get().id);
    await page.mouse.move(20,200);
    if(action==='pointer-next')await page.locator('.play-hud [aria-label="Next track"]').click();
    else if(action==='keyboard-previous'){await page.locator('.play-hud [aria-label="Previous track"]').focus();await page.keyboard.press('Enter');}
    else{await page.evaluate(()=>document.activeElement?.blur());await page.keyboard.press(action==='keyboard-next'?'Shift+ArrowRight':'s');}
    await page.waitForFunction(id=>window.__qaPlayer.$player.get().id!==id,previous,{timeout:15000});
    const state=await inspectPage();assert.equal(state.ui,'storyboard',`${action} left visuals`);results.push({width,action,...state});
   }
   await page.keyboard.press('Escape');await page.waitForTimeout(700);assert.equal((await inspectPage()).ui,'browse');
   await page.evaluate(()=>window.__qaUI.enterPlayMode());await page.waitForTimeout(2300);await page.locator('.play-hud-exit').click();assert.equal((await inspectPage()).ui,'browse');
  }
  if(width===1280||phone){
   const tracks=JSON.parse(await readFile('src/fixtures/playable-tracks.json','utf8')),open=tracks.find(t=>t.title==='Opensesame');
   await page.evaluate(async id=>{window.__qaPlayer.setShuffle(false);await window.__qaPlayer.playTrack(id,0);window.__qaPlayer.seek(52);},open.id);
   await page.waitForTimeout(2200);
   const sky=await page.evaluate(()=>{const source=document.querySelector('#stage canvas'),canvas=document.createElement('canvas');canvas.width=source.width;canvas.height=source.height;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0);const p=ctx.getImageData(0,0,canvas.width,canvas.height).data,s=getComputedStyle(document.documentElement),scale=canvas.width/innerWidth,cx=parseFloat(s.getPropertyValue('--moon-x'))*scale,cy=parseFloat(s.getPropertyValue('--moon-y'))*scale,r=parseFloat(s.getPropertyValue('--moon-r'))*scale;let stars=0;const light=i=>(p[i*4]+p[i*4+1]+p[i*4+2])/765;for(let y=2;y<canvas.height-2;y++)for(let x=2;x<canvas.width-2;x++){if(Math.hypot(x-cx,y-cy)<r+8)continue;const i=y*canvas.width+x,v=light(i);if(v>.12&&v>light(i-2)+.035&&v>light(i+2)+.035&&v>light(i-canvas.width*2)+.035&&v>light(i+canvas.width*2)+.035)stars++;}return{stars,handoff:document.querySelector('#stage').dataset.handoff,phase:document.documentElement.dataset.inscriptionPhase,ui:document.documentElement.dataset.ui};});
   assert.equal(sky.ui,'browse');assert(sky.stars>=4,'browse sky lost its visible stars');assert.equal(sky.handoff?.split(',')[0],'0','live handoff did not complete');
   results.push({width,scenario:'opensesame-52',...sky});await page.screenshot({path:`${root}/opensesame-52-${width}.jpg`,type:'jpeg',quality:85});
  }
  assert.deepEqual(errors,[]);console.log(width,height,'exclusions, caption rows and focus transport passed');
 }finally{await context.close();}
}}finally{await browser.close();await writeFile(root+'/page-checks.json',JSON.stringify(results,null,2));}
if(!process.env.ARRIVALS_PAGE_ONLY){const review=spawnSync(process.execPath,['scripts/review-transition-evidence.mjs'],{stdio:'inherit',env:{...process.env,REVIEW_ASSERT:'1'}});assert.equal(review.status,0,'pixel transition checks failed');

}
