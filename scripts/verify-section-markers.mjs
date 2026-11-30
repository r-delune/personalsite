// Verifies section markers.
import { launchVisualBrowser, labUrl } from './visual-browser.mjs';
import { mkdir, writeFile, readdir, stat } from 'node:fs/promises';
import assert from 'node:assert/strict';
const out='artifacts/section-markers';
await mkdir(out,{recursive:true});
const browser=await launchVisualBrowser();
const errors=[];
const fixture={version:1,title:'Marker verification',artist:'Roam',bpm:120,palette:['#657585','#856575'],
  sections:[0,4,6,10,12].map((start,i)=>({start,end:[4,6,10,12,30][i],energy:.5,dominant:'low'})),
  shots:[{at:0,pose:0},{at:4,pose:0},{at:6,pose:1},{at:10,pose:1},{at:12,pose:0}],
  markers:['arrival','drop','shift','arrival'].map((kind,i)=>({time:[4,6,10,12][i],at:[4,6,10,12][i],kind,source:'manual',minor:false,strength:1,band:'high',from:'low'}))};
try {
  const page=await browser.newPage({viewport:{width:2560,height:1440},deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.route('**/data/storyboards/marker-verification.json',r=>r.fulfill({json:fixture}));
  await page.goto(labUrl+'/sky');
  await page.locator('#stage.is-ready').waitFor();
  await page.evaluate(async()=>{
    const url=performance.getEntriesByType('resource').map(e=>e.name).find(url=>/\/src\/lib\/stage-bridge\.ts(?:\?|$)/.test(url));
    const {stageWriter:w}=await import(url);
    window.__markerTest={w,base:performance.now(),offset:0};
    w.position(()=>window.__markerTest.offset+(performance.now()-window.__markerTest.base)/1000);
    w.item('marker-verification','track',30);
    w.transport('playing',0,30);
  });
  const values=()=>page.locator('#stage').evaluate(e=>({...e.dataset}));
  await page.waitForFunction(()=>Number(document.querySelector('#stage').dataset.marker?.split(',')[0])>.25);
  const anticipating=await values();
  assert.match(await page.locator('#sky-next-marker').textContent(),/arrival/);
  await page.waitForFunction(()=>Number(document.querySelector('#stage').dataset.marker?.split(',')[1])>.15);
  const arrival=await values(); assert.equal(Number(arrival.marker.split(',')[2]),1);
  await page.screenshot({path:out+'/arrival.jpg',type:'jpeg',quality:85});
  await page.waitForFunction(()=>document.querySelector('#stage').dataset.marker?.endsWith(',1.000'));
  const drop=await values(); assert.equal(Number(drop.marker.split(',')[2]),0);
  await page.waitForFunction(()=>Number(document.querySelector('#stage').dataset.bands?.split(',')[2])===1);
  const shift=await values();
  await page.evaluate(()=>{
    const t=window.__markerTest;t.offset=5;t.base=performance.now();t.w.seek(5);
  });
  await page.waitForTimeout(200);
  const seek=await values();
  assert.equal(seek.marker,'0.000,0.000,1.000,0.000');
  const before=await values(),start=Date.now();
  await page.waitForTimeout(5000);
  const after=await values();
  const fps=(Number(after.frames)-Number(before.frames))*1000/(Date.now()-start);
  const sizes=await Promise.all((await readdir('public/data/storyboards')).map(async f=>(await stat('public/data/storyboards/'+f)).size));
  assert.equal(errors.length,0,errors.join('\n'));
  const result={clock:'Synthetic native-position bridge clock; no audio or network timing dependency',anticipating,arrival,drop,shift,seek,fps,maxStoryboardBytes:Math.max(...sizes),errors};
  await writeFile(out+'/verification.json',JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({fps,maxStoryboardBytes:result.maxStoryboardBytes,errors}));
} finally {await browser.close();}
