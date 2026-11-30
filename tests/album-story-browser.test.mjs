// @ts-nocheck
// Opt-in real-media QA: no private data or media is copied into this checkout.
// ALBUM_STORY_BROWSER_URL=http://127.0.0.1:4364 ALBUM_STORY_SOURCE_ROOT=/path/to/source node --test tests/album-story-browser.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const url=process.env.ALBUM_STORY_BROWSER_URL;
const root=process.env.ALBUM_STORY_SOURCE_ROOT;
test('real Vũ playback: focus transport, native seek, segment activation, preload and narrow layouts', {skip:!url||!root,timeout:120000}, async()=>{
 const {chromium}=await import('playwright');
 const {vuPreviewTracks}=await import('../scripts/vu-preview.mjs');
 const library=JSON.parse(await readFile(join(root,'.local-tracks/studio/library.json'),'utf8'));
 const manifest=JSON.parse(await readFile(join(root,'.local-tracks/manifest.json'),'utf8'));
 const source=new Map(library.tracks.filter(t=>t.selectedVersion?.localId).map(t=>[t.selectedVersion.localId,t.selectedVersion.sourcePath]));
 const membership={title:'Vũ',artist:'Roam',artwork:'/artwork/optimized/vu.webp',href:'/music/vu',experience:'audiovisual',trackIds:vuPreviewTracks(root).map(t=>t.id)};
 const tracks=vuPreviewTracks(root).map(t=>({...t,kind:'track',artist:membership.artist,album:membership.title,artwork:membership.artwork,href:membership.href,experience:'audiovisual',albums:[membership]}));
 assert.equal(tracks.length,9);
 const browser=await chromium.launch({channel:process.env.ALBUM_STORY_BROWSER_CHANNEL || 'chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
 const context=await browser.newContext({viewport:{width:1280,height:800}}),page=await context.newPage();
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 const evidence=[];
 await page.addInitScript(()=>{
  const Native=window.Audio;window.__albumAudios=[];window.__albumPlays=[];window.__albumPrepared=[];
  document.addEventListener('album-story:prepared',event=>window.__albumPrepared.push(event.detail));
  window.Audio=function(...args){const a=new Native(...args);window.__albumAudios.push(a);const play=a.play.bind(a);a.play=()=>{window.__albumPlays.push(a);return play();};return a;};window.Audio.prototype=Native.prototype;
 });
 await page.route('**/__local-tracks/audio/*',async route=>{
  const id='local:'+new URL(route.request().url()).pathname.split('/').pop();
  const body=await readFile(source.get(id));
  const range=route.request().headers().range?.match(/bytes=(\d+)-(\d*)/);
  const start=range?Number(range[1]):0,end=range&&range[2]?Math.min(body.length-1,Number(range[2])):body.length-1;
  await route.fulfill({status:range?206:200,body:body.subarray(start,end+1),headers:{'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Length':String(end-start+1),...(range?{'Content-Range':`bytes ${start}-${end}/${body.length}`}:{})}});
 });
 await page.route('**/__local-tracks/data/*/storyboard.json',async route=>{
  const id=new URL(route.request().url()).pathname.split('/').at(-2);
  try {await route.fulfill({status:200,contentType:'application/json',body:await readFile(join(root,'.local-tracks/data',manifest.entries[id].key,'storyboard.json'),'utf8')});}
  catch {await route.fulfill({status:404,body:''});}
 });
 try {
  await page.goto(url);await page.locator('astro-island[component-url*="Player.tsx"]:not([ssr])').waitFor();
  await page.evaluate(async tracks=>{
   const player=await import('/src/lib/player.ts'),ui=await import('/src/lib/ui-mode.ts');
   window.__albumTest={player,ui};tracks.forEach(player.registerDevMedia);
   const host=document.createElement('div');host.dataset.releaseHref='/music/vu';
   const button=document.createElement('button');button.textContent='Watch the album (QA)';button.dataset.trackId=tracks[0].id;button.dataset.watchAlbum='';host.append(button);document.body.append(host);
  },tracks);
  await page.getByRole('button',{name:'Watch the album (QA)'}).click();
  const state=()=>page.evaluate(()=>window.__albumTest.player.$player.get());
  const waitTrack=async index=>page.waitForFunction(id=>{const s=window.__albumTest.player.$player.get();return s.id===id&&s.playing&&s.time>.1;},tracks[index].id);
  await waitTrack(0);
  await page.evaluate(()=>document.querySelector('[data-watch-album]')?.parentElement?.remove());
  const clock=await page.evaluate(()=>({time:window.__albumTest.player.devAudioElement().currentTime,wall:performance.now()}));
  await page.waitForTimeout(1200);
  const elapsed=await page.evaluate(start=>({audio:window.__albumTest.player.devAudioElement().currentTime-start.time,wall:(performance.now()-start.wall)/1000}),clock);
  assert.ok(Math.abs(elapsed.audio/elapsed.wall-1)<.05);
  evidence.push({nativeClock:elapsed});
  await page.locator('.album-segment').nth(8).waitFor();
  assert.equal(await page.locator('.album-segment').count(),9);
  assert.match(await page.locator('.visual-track-caption').innerText(),/Vũ · 1 of 9/);
  assert.match(await page.locator('.album-next').innerText(),new RegExp(tracks[1].title.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
  await page.locator('.play-hud').focus();await page.keyboard.press('ArrowRight');await waitTrack(1);assert.ok((await state()).time<3);
  await page.keyboard.press('ArrowLeft');await waitTrack(0);
  await page.keyboard.press('Space');assert.equal((await state()).phase,'paused');
  await page.keyboard.press('Space');await waitTrack(0);
  const slider=page.getByRole('slider',{name:'Seek in current track'});await slider.focus();await page.keyboard.press('ArrowRight');assert.equal((await state()).id,tracks[0].id);
  await page.locator('.album-segment').nth(3).click();await waitTrack(3);assert.ok((await state()).time<3);
  await page.evaluate(()=>window.__albumTest.player.seek(20));await page.keyboard.press('Enter');await waitTrack(3);assert.ok((await state()).time<3);
  await page.locator('.album-segment').nth(4).focus();assert.equal(await page.locator('.album-segment-tip').innerText(),tracks[4].title);
  // Native current-track seeking must not be interpreted as album navigation.
  await slider.focus();await page.keyboard.press('End');assert.equal((await state()).id,tracks[3].id);
  await page.evaluate(()=>window.__albumTest.player.seek(40));
  await page.locator('.album-segment').nth(0).click();await waitTrack(0);
  const before=await page.evaluate(()=>window.__albumAudios.length);
  await page.evaluate(()=>{const p=window.__albumTest.player;p.seek(p.$player.get().duration*.79);});
  assert.equal(await page.evaluate(()=>window.__albumAudios.length),before);
  await page.evaluate(()=>{const p=window.__albumTest.player;p.seek(p.$player.get().duration*.81);});
  await page.waitForFunction(count=>window.__albumAudios.length>count,before);
  assert.equal(await page.evaluate(()=>window.__albumAudios.at(-1).paused),true);
  assert.equal(await page.evaluate(()=>window.__albumPlays.includes(window.__albumAudios.at(-1))),false);
  await page.waitForFunction(id=>window.__albumTest.player.preparedAlbumStory()?.track.id===id,tracks[1].id);
  assert.equal(await page.evaluate(()=>window.__albumPrepared.at(-1).track.href),membership.href);
  await page.evaluate(()=>window.__albumTest.player.seek(30));
  assert.equal(await page.evaluate(()=>window.__albumAudios.at(-1).getAttribute('src')),null);
  await page.evaluate(()=>{const p=window.__albumTest.player;p.seek(p.$player.get().duration*.81);p.pause();});
  assert.equal(await page.evaluate(()=>window.__albumAudios.at(-1).getAttribute('src')),null);
  await page.locator('.play-hud').focus();await page.keyboard.press('Space');await waitTrack(0);
  await page.keyboard.press('ArrowRight');await waitTrack(1);
  await page.evaluate(async tracks=>{const p=window.__albumTest.player;await p.playTrack(tracks[0].id,0,tracks[0].href);p.seek(p.$player.get().duration-.3);},tracks);
  await waitTrack(1); // Actual native ended event, one sampled ordered handover.
  evidence.push({viewport:'1280x800',state:await state()});
  // Wake and inspect actual hit-area rectangles at narrow viewport widths.
  for(const width of [390,320]){
   await page.setViewportSize({width,height:844});await page.locator('.album-segment').nth(1).focus();
   await page.mouse.move(width-2,100);assert.equal(await page.locator('.album-segment-tip').innerText(),tracks[1].title);
   const geometry=await page.evaluate(()=>{
    const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
    return {segments:rect('.album-segments'),slider:rect('.album-track-seek input'),caption:rect('.visual-track-caption'),transport:rect('.particle-transport'),overflow:document.documentElement.scrollWidth>innerWidth};
   });
   assert.ok(geometry.segments.bottom<=geometry.slider.y);assert.ok(geometry.segments.x>=0&&geometry.segments.right<=width);assert.ok(!geometry.overflow);
   assert.ok(geometry.transport.bottom<=geometry.caption.y);
   const output=process.env.ALBUM_STORY_QA_OUTPUT||'/private/tmp/album-story-qa';await mkdir(output,{recursive:true});await page.screenshot({path:join(output,`focus-${width}.png`)});
   evidence.push({viewport:`${width}x844`,geometry});
  }
  await page.locator('.album-segment').nth(1).focus();await page.keyboard.press('Escape');
  await page.waitForFunction(()=>!window.__albumTest.ui.$playMode.get());
  // Ordinary audio stays in browse mode and retains the existing seek keys.
  await page.evaluate(async()=>{const p=window.__albumTest.player;const t=p.getMedia('188598993');await p.playTrack(t.id,0,t.href);});
  await page.waitForFunction(()=>window.__albumTest.player.$player.get().playing);
  await page.locator('body').click({position:{x:1,y:1}});await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(()=>window.__albumTest.ui.$playMode.get()),false);
  assert.ok((await state()).time>=9);
  assert.equal(await page.evaluate(()=>window.__albumAudios.every(a=>a.playbackRate===1&&a.defaultPlaybackRate===1)),true);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({evidence,realMedia:'actual selected Vũ MP3s; isolated browser queue registration',errors},null,2));
 } finally {await context.close();await browser.close();}
});
