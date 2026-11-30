// Verifies tempo.
import assert from 'node:assert/strict';
import {writeFile,readFile} from 'node:fs/promises';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
const tracks=JSON.parse(await readFile('src/fixtures/playable-tracks.json','utf8'));
const browser=await launchVisualBrowser();const results=[];
try {
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 await page.goto(`${labUrl}/music`);await page.waitForFunction(()=>window.__stageReady);
 for(const title of ['Lckdwnr','Said','Banana Bread']) {
  const track=tracks.find(t=>t.title===title); assert.ok(track);
  await page.evaluate(async()=>{const p=await import('/src/lib/player.ts');p.pause();});
  await page.waitForTimeout(8000);
  const inspect=()=>page.evaluate(async()=>{const {initStage}=await import('/src/components/stage/runtime.ts');return (await initStage()).inspect();});
  const idle=await inspect();
  await page.screenshot({path:`artifacts/tempo-duration/${title.replaceAll(' ','-')}-idle.png`});
  await page.evaluate(async id=>{const p=await import('/src/lib/player.ts');await p.playTrack(id,60);},track.id);
  await page.waitForTimeout(7500);
  const playing=await page.evaluate(async()=>{const p=await import('/src/lib/player.ts');return {...p.$player.get()};});
  assert.equal(playing.phase,'playing',`${title}: ${playing.error}`);assert.ok(playing.time>60);
  const mid=await inspect();assert.deepEqual(mid.palette,idle.palette);assert.ok(mid.sparkle<=1.1+1e-6);
  assert.ok(Math.abs(mid.light[0]-idle.light[0])<.001 && Math.abs(mid.light[1]-idle.light[1])<.001);
  assert.equal(mid.tempo.felt,track.bpm>140?track.bpm/2:track.bpm);
  await page.screenshot({path:`artifacts/tempo-duration/${title.replaceAll(' ','-')}-playing.png`});
  const samples=[];for(let n=0;n<24;n++) {samples.push(await inspect());await page.waitForTimeout(500);}
  results.push({title,bpm:track.bpm,playing,idle,mid,samples});
  await writeFile('artifacts/tempo-duration/tempo.json',JSON.stringify(results,null,2));
  console.log(`${title}: ${track.bpm} BPM, breath ${mid.tempo.breathSec.toFixed(3)}s, shimmer ${mid.high.toFixed(3)}`);
 }
 await writeFile('artifacts/tempo-duration/tempo.json',JSON.stringify(results,null,2));
 console.log(results.map(({title,bpm,mid})=>({title,bpm,...mid})));
} finally {await browser.close();}
