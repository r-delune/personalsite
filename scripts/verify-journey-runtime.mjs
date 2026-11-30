// Verifies journey runtime.
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const out=process.env.VISUAL_ARTIFACT_DIR || 'artifacts/minimal-home';
const browser=await launchVisualBrowser(),errors=[],samples=[];
try {
  const page=await browser.newPage({viewport:{width:2560,height:1440},deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto(labUrl+'/sky?home=1');await page.locator('#stage.is-ready').waitFor();
  assert(await page.locator('#sky-home').isChecked());assert.equal(await page.getAttribute('html','data-ui'),'listen');
  await page.getByRole('button',{name:/^Damit /}).click();
  await page.waitForFunction(()=>document.querySelector('#sky-journey').textContent.includes('peak'));
  await page.evaluate(async()=>{
    const resources=performance.getEntriesByType('resource').map(e=>e.name);
    const player=await import(resources.find(url=>/\/src\/lib\/player\.ts(?:\?|$)/.test(url)));
    player.seek(199);
  });
  await page.waitForTimeout(6500);
  for(let i=0;i<6;i++) {
    const before=await page.locator('#stage').evaluate(el=>({...el.dataset})),start=Date.now();
    await page.waitForTimeout(1000);
    const after=await page.locator('#stage').evaluate(el=>({...el.dataset}));
    samples.push({fps:(Number(after.frames)-Number(before.frames))*1000/(Date.now()-start),gpuMs:Number(after.gpuMs),quality:Number(after.quality),dpr:Number(after.dpr)});
  }
  const gpu=await page.locator('#stage canvas').evaluate(canvas=>{const gl=canvas.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable';});
  const skyJourney=await page.locator('#sky-journey').textContent();
  assert.match(skyJourney,/Journey \d+% · peak/);
  await page.mouse.move(10,20);
  await page.waitForTimeout(400);
  await page.screenshot({path:`${out}/sky-journey.jpg`,type:'jpeg',quality:90});
  await page.locator('#sky-home').uncheck();assert.equal(await page.getAttribute('html','data-ui'),'storyboard');
  await page.selectOption('select[title="Camera"]','browse');assert.equal(await page.getAttribute('html','data-ui'),'browse');
  await page.waitForTimeout(500);
  const browsePalette=await page.locator('#stage').getAttribute('data-palette');assert.equal(browsePalette,'a9c5e5,a080b5');
  await page.close();
  const retinaPage=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2});
  retinaPage.on('pageerror',e=>errors.push(e.message));
  await retinaPage.goto(labUrl+'/');await retinaPage.locator('#stage.is-ready').waitFor();
  await retinaPage.locator('.home-listen').click();
  await retinaPage.waitForFunction(()=>document.documentElement.dataset.phase==='playing');
  await retinaPage.waitForTimeout(6500);
  const retinaBefore=await retinaPage.locator('#stage').evaluate(el=>({frames:Number(el.dataset.frames),now:performance.now()}));
  await retinaPage.waitForTimeout(5000);
  const retinaAfter=await retinaPage.locator('#stage').evaluate(el=>({frames:Number(el.dataset.frames),now:performance.now(),gpuMs:Number(el.dataset.gpuMs),quality:Number(el.dataset.quality),dpr:Number(el.dataset.dpr)}));
  const retina={viewport:{width:1440,height:900,dpr:2},fps:(retinaAfter.frames-retinaBefore.frames)*1000/(retinaAfter.now-retinaBefore.now),...retinaAfter};
  await retinaPage.close();
  const reduced=await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce'}),requests=[];
  reduced.on('request',r=>requests.push(r.url()));
  await reduced.goto(labUrl+'/');await reduced.locator('.home-listen').click();
  await reduced.waitForFunction(()=>document.documentElement.dataset.phase==='playing');
  await reduced.locator('.reduced-caption.is-visible').waitFor();
  assert(!requests.some(url=>/\/stage\/(?:runtime|scene)\.ts/.test(url)));
  const poster=await reduced.locator('#stage').getAttribute('data-renderer');assert.equal(poster,'poster');
  await reduced.screenshot({path:`${out}/home-reduced.jpg`,type:'jpeg',quality:90});
  await reduced.close();
  assert.equal(errors.length,0,errors.join('\n'));
  const result={retina,gpu,viewport:{width:2560,height:1440,dpr:1},nativeAudio:true,samples,meanFps:samples.reduce((n,s)=>n+s.fps,0)/samples.length,skyJourney,browsePalette,reduced:{poster,noSceneRuntime:true},errors};
  await writeFile(`${out}/runtime-check.json`,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
  assert(result.meanFps>=55,'Native 1440p playing target');
  assert(retina.fps>=55,'Desktop Retina playing target');
  assert.equal(retina.quality,1);assert.equal(retina.dpr,2);
} finally {await browser.close();}
