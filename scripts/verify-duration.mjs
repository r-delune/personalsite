// Verifies duration.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
const browser=await launchVisualBrowser();
try {
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 await page.goto(`${labUrl}/mixes/roam-mix-2026?bridgeDebug=1`);
 const result=await page.evaluate(async()=>{
  const p=await import('/src/lib/player.ts');
  const {stageBridge}=await import('/src/lib/stage-bridge.ts');
  p.registerDevMedia({id:'duration-check',kind:'mix',title:'Duration check',artist:'Roam',src:'/__local-media/ROAM_MIX_2026.mp3',duration:4214.360775,artwork:'/artwork/mixes/roam-mix-2026.svg',href:'/mixes/roam-mix-2026',scoreUrl:'/data/roam-mix-2026.f843b1b3.score.json'});
  await p.playTrack('duration-check');
  const checks=[];
  for(const target of [1860,3300]) {
   p.seek(target); await new Promise(r=>setTimeout(r,1800));
   checks.push({target,player:{...p.$player.get()},bridge:{...stageBridge.getSnapshot()},score:stageBridge.getScoreWindow(target,target+1)?.duration});
  }
  p.pause(); return checks;
 });
 for(const r of result){assert.ok(Math.abs(r.player.time-r.target)<3);assert.ok(Math.abs(r.player.duration-4214.360775)<.1);assert.ok(r.bridge.scoreAvailable);assert.ok(Math.abs(r.bridge.positionSec-r.player.time)<.5);assert.ok(Math.abs(r.score-r.player.duration)<2);}
 await page.screenshot({path:'artifacts/tempo-duration/duration-55m.png'});
 await writeFile('artifacts/tempo-duration/duration.json',JSON.stringify(result,null,2));
 console.log(JSON.stringify(result,null,2));
} finally {await browser.close();}
