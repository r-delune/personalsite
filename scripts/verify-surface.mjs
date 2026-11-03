// Integration checks; GPU cost evidence comes from probe-surface.mjs.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {prepareDirector} from '../src/components/stage/director.ts';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
const out='artifacts/surface-moments';await mkdir(out,{recursive:true});
const story=JSON.parse(await readFile('public/data/storyboards/188469208.json','utf8'));
const item=JSON.parse(await readFile('src/fixtures/playable-tracks.json','utf8')).find(x=>x.id==='188469208');
const mix=JSON.parse(await readFile('src/fixtures/mixes.json','utf8')).find(x=>x.id==='mix:roam-mix-2026');
const score=JSON.parse(await readFile('public'+item.scoreUrl,'utf8'));
const world=prepareDirector(story).worlds.find(w=>w.kind===3);assert.ok(world,'real Earth passage required');
const browser=await launchVisualBrowser(),report={checks:[],errors:[],network:[]};
try {
 for(const [width,quality] of [[1440,1],[390,1],[390,.25],[390,.125]]){
  const page=await browser.newPage({viewport:{width,height:900}});await page.routeWebSocket('**',s=>s.close());
  page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404')&&!m.text().startsWith('[vite] failed to connect')&&!m.text().startsWith('Failed to send error to Vite'))report.errors.push(m.text());});
  page.on('request',r=>{if(r.url().includes('earth-land'))report.network.push({width,quality,url:r.url()});});
  await page.route('**/data/storyboards/mix-roam-mix-2026.json',r=>r.fulfill({json:story}));await page.route('**'+mix.score,r=>r.fulfill({json:score}));
  await page.goto(`${labUrl}/lab?mock=0&quality=${quality}&earth-path=full`);
  await page.waitForFunction(()=>window.__lab?.controller&&window.__lab.writer.bridge.getSnapshot().scoreAvailable);
  await page.evaluate(()=>{const l=window.__lab;l.state.phase='playing';l.state.playing=false;l.writer.ui('storyboard');});
  await page.waitForFunction(()=>window.__lab.controller.inspect().earthReady===1);
  const t=Math.min(world.holdEnd-1,world.at+6);await page.evaluate(t=>window.__lab.seek(t),t);await page.waitForTimeout(2000);
  const state=await page.evaluate(()=>window.__lab.controller.inspect());
  if(quality<.25)assert.equal(state.surfaceMood[1],0);else assert.ok(state.surfaceMood[1]>.1);
  assert.equal(state.surfaceShape[2]>0,width>767&&quality>=.5,'body sampling follows explicit full path and quality');
  assert.equal(state.surfaceMood.filter((v,i)=>i<3&&v>0).length,quality<.25?0:1,'one world only');
  await page.evaluate(()=>window.__lab.state.phase='buffering');await page.waitForTimeout(250);
  const held=await page.evaluate(()=>window.__lab.controller.inspect().surfaceMood);await page.waitForTimeout(400);assert.deepEqual(await page.evaluate(()=>window.__lab.controller.inspect().surfaceMood),held);
  await page.evaluate(()=>window.__lab.state.phase='paused');await page.waitForTimeout(400);assert.deepEqual(await page.evaluate(()=>window.__lab.controller.inspect().surfaceMood),held,'pause holds passage');
  await page.evaluate(t=>{const l=window.__lab;l.state.phase='playing';l.seek(t-3);l.seek(t);},t);await page.waitForTimeout(200);
  assert.deepEqual(await page.evaluate(()=>window.__lab.controller.inspect().surfaceMood),state.surfaceMood,'seek reconstruction keeps world controls');
  await page.evaluate(()=>window.__lab.writer.motion(true,false));await page.waitForTimeout(700);
  const reduced=await page.evaluate(()=>window.__lab.controller.inspect());assert.equal(reduced.faceGlow[1],0);assert.equal(reduced.surfaceShape[2],0);
  report.checks.push({width,quality,state,reduced});await page.close();
 }
 // A legacy/no-world item must never fetch the map; a lab request may load it.
 const page=await browser.newPage();let fetched=0;page.on('request',r=>{if(r.url().includes('earth-land'))fetched++;});
 const legacy=structuredClone(story);for(const s of legacy.sections)delete s.surface;
 await page.route('**/data/storyboards/mix-roam-mix-2026.json',r=>r.fulfill({json:legacy}));
 await page.goto(`${labUrl}/lab?mock=0&quality=1`);await page.waitForFunction(()=>window.__lab?.controller);
 await page.evaluate(()=>{window.__lab.writer.ui('storyboard');window.__lab.state.phase='playing';});await page.waitForTimeout(2000);assert.equal(fetched,0,'legacy item is map-free');
 await page.evaluate(()=>window.__lab.controller.soloSurface(3));await page.waitForFunction(()=>window.__lab.controller.inspect().earthReady===1);assert.equal(fetched,1,'explicit preview loads once');
 report.checks.push({legacyMapFetches:0,previewMapFetches:fetched});
 await page.close();assert.deepEqual(report.errors,[]);
}finally{await browser.close();await writeFile(`${out}/verification.json`,JSON.stringify(report,null,2)+'\n');}
console.log(`Surface integration: ${report.checks.length} configurations passed.`);
