// Local behavioral QA, including native-clock samples for CODEX-LOCATORS.md.
// LAB_URL=http://127.0.0.1:<dev-port> node scripts/check-locator-browser.mjs
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { launchVisualBrowser,labUrl } from './visual-browser.mjs';
const browser=await launchVisualBrowser(), errors=[],failures=[];
try {
  const page=await browser.newPage({viewport:{width:960,height:640}});
  page.setDefaultTimeout(20000);
  // Freeze HMR during clock measurements; a reload loses the native player and results.
  await page.routeWebSocket('**',socket=>socket.close());
  page.on('pageerror',error=>errors.push(error.message));
  // Vite adds HMR timestamps. Import the modules actually used by the page,
  // otherwise a bare URL creates a second, empty player store in this test.
  let playerURL='',uiURL='';
  page.on('request',request=>{const url=request.url();if(/\/src\/lib\/player\.ts(?:\?|$)/.test(url))playerURL=url;if(/\/src\/lib\/ui-mode\.ts(?:\?|$)/.test(url))uiURL=url;});
  async function goto(path){await page.goto(`${labUrl}${path}`,{waitUntil:path.startsWith('/lab/storyboard')?'domcontentloaded':'networkidle'});if(path.startsWith('/lab/storyboard'))await page.waitForFunction(()=>window.__review);await page.evaluate(({playerURL,uiURL})=>{window.__qaPlayerURL=playerURL;window.__qaUiURL=uiURL;},{playerURL,uiURL});}

  await goto('/music');
  const cover=page.locator('[data-av-cover]').first(),first=await cover.getAttribute('data-av-cover');
  assert(first,'AV album has a playable cover');await cover.click();
  await page.waitForFunction(()=>document.documentElement.dataset.ui==='storyboard');
  const initial=await page.evaluate(async()=>{const p=await import(window.__qaPlayerURL);return {state:p.$player.get(),href:p.currentTrack()?.href};});
  assert.equal(initial.state.id,first);assert(initial.state.playing);assert(initial.state.time<8);
  await page.evaluate(async()=>(await import(window.__qaUiURL)).exitPlayMode());
  // Vũ is currently the only listed album. Reuse its playable source in an
  // ephemeral audio-only context to exercise an uninterrupted album switch.
  await page.evaluate(async()=>{const p=await import(window.__qaPlayerURL);const item=p.currentTrack();p.registerDevMedia({...item,id:'qa-audio-only',href:'/music/qa-audio',experience:'audio',albums:[]});await p.playTrack('qa-audio-only',0,'/music/qa-audio');});
  await page.waitForFunction(async()=>{const p=await import(window.__qaPlayerURL);return p.$player.get().playing&&p.currentTrack()?.experience==='audio';});
  await page.locator('.release-card:has([data-av-cover]) .art-play').first().click();
  await page.waitForFunction(()=>document.documentElement.dataset.ui==='storyboard');
  await page.evaluate(async()=>(await import(window.__qaUiURL)).exitPlayMode());
  const tracks=page.locator('.release-card:has([data-av-cover]) .release-tracks').first();
  const href=await tracks.getAttribute('href');await tracks.click();await page.waitForURL(`${labUrl}${href}`);
  assert(await page.locator('.album-page').count());
  console.log('AV cover starts track 1; mid-playback AV switch and Tracks link passed. Audio cover branching is covered by the unit suite (only Vũ is currently listed).');

  await goto('/lab/storyboard?album=vu&timing=1');
  const catalogue=await page.locator('#locator-timing-data').evaluate(e=>JSON.parse(e.textContent));
  await page.waitForFunction(()=>document.getElementById('locator-timing')?.dataset.bound==='1');
  await page.locator('#review-ticks').check();
  const results=[];
  for(let index=0;index<catalogue.length;index++){
    const track=catalogue[index];
    if(process.env.TIMING_TRACK && track.id!==process.env.TIMING_TRACK)continue;
    await page.evaluate(async id=>window.__review.selectTrack(id),track.id);
    await page.locator('#review-play').click();
    await page.waitForFunction(async id=>{const p=await import(window.__qaPlayerURL);return p.$player.get().id===id&&p.$player.get().playing;},track.localId);
    await page.waitForFunction(id=>{const stage=document.getElementById('stage');return stage?.dataset.storyItem===id&&Number(stage.dataset.arcRung)>=1;},track.localId);
    await page.waitForTimeout(1000);
    for(const locator of track.locators){
      if(locator.t<1)continue; // At 0 there is no preceding visual to measure.
      const before=await page.locator('#locator-timing').getAttribute('data-results')||'[]';
      await page.evaluate(async at=>{const {devAudioElement}=await import(window.__qaPlayerURL);const a=devAudioElement();a.currentTime=Math.max(at<2?.1:0,at-2);await a.play();},locator.t);
      try{
        await page.waitForFunction(({title,at,before})=>{
          const current=JSON.parse(document.getElementById('locator-timing').dataset.results||'[]');return current.length>before&&current.some(r=>r.track===title&&r.at===at);
        },{title:track.title,at:locator.t,before:JSON.parse(before).length},{timeout:5000});
      }catch{const failure=`${track.title}: no stable 70% crossing measured at ${locator.t.toFixed(3)} s`;failures.push(failure);console.log(failure);}
    }
    console.log(`${track.title}: ${track.locators.filter(l=>l.t>=1).length} locator crossings checked.`);
    await page.evaluate(async()=>{const p=await import(window.__qaPlayerURL);p.pause();});
  }
  results.push(...await page.locator('#locator-timing').evaluate(e=>JSON.parse(e.dataset.results||'[]')));
  await writeFile('.local-tracks/locator-timing-vu.json',JSON.stringify(results,null,2)+'\n');
  await writeFile('.local-tracks/locator-browser-check.json',JSON.stringify({errors,failures,count:results.length},null,2)+'\n');
  await page.screenshot({path:'/tmp/plan33-timing.png'});
  assert.equal(errors.length,0,errors.join('\n'));assert.equal(failures.length,0,failures.join('\n'));
  assert(results.length>0);assert(results.every(r=>r.deltaMs>=-12&&r.deltaMs<=r.frameMs+12),'70% commit appears on the first frame crossing the imported locator (allowing 10 ms story rounding)');
  console.log(`${results.length} render-loop timing measurements passed.`);
} finally {await browser.close();}
