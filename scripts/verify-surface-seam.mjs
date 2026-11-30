// Verifies surface seam.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
const label=process.argv.includes('--before')?'before':'after',out='artifacts/surface-moments';await mkdir(out,{recursive:true});
const browser=await launchVisualBrowser(),errors=[];
try {
 const page=await browser.newPage({viewport:{width:1600,height:1000},deviceScaleFactor:1});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text());});
 await page.goto(`${labUrl}/lab?mock=0&quality=1&moon=.5`);await page.waitForFunction(()=>window.__lab?.controller);
 await page.addStyleTag({content:'.lab-panel,.lab-timeline,.lab-strip,.lab-mock{visibility:hidden!important}'});
 const originalParams=await page.evaluate(()=>window.__lab.controller.params());
 await page.evaluate(()=>{const l=window.__lab;l.state.phase='playing';l.state.playing=false;l.writer.ui('storyboard');l.seek(40);l.controller.surfaceProbe('seam');for(const [key,value] of [['surfaceAlpha',0],['dustAlpha',0],['ringAlpha',0],['grain',0],['atmoIntensity',.65]])l.controller.setParam(key,value);});
 await page.waitForTimeout(2000);
 const data=await page.evaluate(()=>{const l=window.__lab;l.controller.renderNow();const gl=document.querySelector('#stage canvas').getContext('webgl2');const pixels=new Uint8Array(24*2*4);gl.readPixels(416,499,24,2,gl.RGBA,gl.UNSIGNED_BYTE,pixels);const differences=[];for(let i=0;i<24;i++)differences.push(Math.max(...[0,1,2].map(c=>Math.abs(pixels[i*4+c]-pixels[(24+i)*4+c]))));differences.sort((a,b)=>a-b);return {medianDifference:differences[12],maxDifference:differences.at(-1),pixels:Array.from(pixels)};});
 await page.locator('#stage canvas').screenshot({path:`${out}/glow-seam-${label}.png`});
 assert.deepEqual(errors,[]);await writeFile(`${out}/glow-seam-${label}.json`,JSON.stringify(data,null,2)+'\n');
 if(label==='after')assert.ok(data.medianDifference<=5,`Glow seam: ${data.medianDifference} display levels across adjacent rows`);
 if(label==='after'){await page.evaluate(p=>{const l=window.__lab;for(const [key,value] of Object.entries(p))l.controller.setParam(key,value);l.controller.surfaceProbe('glow');},originalParams);await page.waitForTimeout(500);await page.locator('#stage canvas').screenshot({path:`${out}/particles-restored.png`});}
 console.log(label,JSON.stringify({median:data.medianDifference,max:data.maxDifference}));
}finally{await browser.close();}
