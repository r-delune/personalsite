// Provides profile visual depth native tooling.
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
import {writeFile,readFile} from 'node:fs/promises';
const browser=await launchVisualBrowser();
const result={errors:[]};
try {
 const page=await browser.newPage({viewport:{width:2560,height:1440},deviceScaleFactor:1});
 page.on('pageerror',e=>result.errors.push(String(e)));
 await page.goto(labUrl+'/sky?mode=storyboard');await page.locator('#stage.is-ready').waitFor();
 await page.getByRole('button',{name:/^Ehten /}).click();
 await page.waitForFunction(()=>document.querySelector('.sky-note')?.textContent.includes('playing'));
 await page.waitForTimeout(6000);
 const a=await page.locator('#stage').evaluate(el=>({...el.dataset})),start=Date.now();
 await page.waitForTimeout(5000);
 const b=await page.locator('#stage').evaluate(el=>({...el.dataset}));
 result.native1440p={viewport:{width:2560,height:1440},deviceScaleFactor:1,fps:(Number(b.frames)-Number(a.frames))*1000/(Date.now()-start),last:b};
 await page.close();
 const reduced=await browser.newPage({viewport:{width:375,height:812},deviceScaleFactor:2,reducedMotion:'reduce'});
 await reduced.goto(labUrl+'/sky?mode=storyboard');await reduced.locator('#stage.is-ready').waitFor();
 await reduced.getByRole('button',{name:/^Ehten /}).click();
 await reduced.locator('.story-caption.is-visible').waitFor();
 const frames=await reduced.locator('#stage').getAttribute('data-frames');
 const box=await reduced.locator('.sky-progress').boundingBox();
 await reduced.locator('.sky-progress').click({position:{x:box.width*50/162.0114,y:1}});
 await reduced.waitForTimeout(700);
 result.reducedSection={framesBefore:frames,framesAfter:await reduced.locator('#stage').getAttribute('data-frames'),caption:await reduced.locator('.story-caption').textContent()};
 await reduced.screenshot({path:'artifacts/visual-depth/reduced-section-caption.jpg',type:'jpeg',quality:85});await reduced.close();
 const hero=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2});
 await hero.goto(labUrl+'/sky?mode=storyboard');await hero.locator('#stage.is-ready').waitFor();
 await hero.getByRole('button',{name:/^Enrose /}).click();await hero.locator('.story-caption.is-visible').waitFor();
 await hero.waitForTimeout(2500);await hero.keyboard.press('h');await hero.waitForTimeout(400);
 await hero.screenshot({path:'artifacts/visual-depth/storyboard-preview.jpg',type:'jpeg',quality:85});await hero.close();
 const p=JSON.parse(await readFile('artifacts/visual-depth/performance.json','utf8'));
 p.samples.find(s=>s.label==='1440p-storyboard').label='2560x1440 CSS at DPR 2 (5K stress)';
 p.native1440p=result.native1440p;p.reducedSection=result.reducedSection;
 await writeFile('artifacts/visual-depth/performance.json',JSON.stringify(p,null,2)+'\n');
} finally {await browser.close();await writeFile('artifacts/visual-depth/native-check.json',JSON.stringify(result,null,2)+'\n');}
console.log(JSON.stringify(result,null,2));
