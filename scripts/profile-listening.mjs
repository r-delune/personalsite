// Provides profile listening tooling.
import { launchVisualBrowser,labUrl } from './visual-browser.mjs';
import { writeFile } from 'node:fs/promises';
const browser=await launchVisualBrowser(),page=await browser.newPage({viewport:{width:1440,height:900}});
await page.addInitScript(()=>{
 window.__sceneFrames=0;
 for(const Type of [window.WebGLRenderingContext,window.WebGL2RenderingContext]){
  if(!Type)continue;const clear=Type.prototype.clear;Type.prototype.clear=function(...args){window.__sceneFrames++;return clear.apply(this,args);};
 }
});
await page.goto(labUrl+'/music/anna-doni');await page.locator('.track-row').first().click();await page.waitForFunction(()=>document.documentElement.dataset.phase==='playing');await page.waitForTimeout(2000);
const measure=async()=>{const before=await page.evaluate(()=>({frames:window.__sceneFrames,time:performance.now()}));await page.waitForTimeout(4000);return page.evaluate(before=>({renderCallsPerSecond:(window.__sceneFrames-before.frames)*1000/(performance.now()-before.time)}),before);};
const browse=await measure();await page.keyboard.press('f');await page.waitForTimeout(1700);const storyboard=await measure();
await page.keyboard.press('Escape');await page.evaluate(async()=>{(await import(performance.getEntriesByType('resource').map(e=>e.name).findLast(url=>/\/src\/lib\/player\.ts(?:\?|$)/.test(url)) || '/src/lib/player.ts')).pause();});
const gpu=await page.evaluate(()=>{const gl=document.querySelector('#stage canvas')?.getContext('webgl2');const ext=gl?.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable';});
const result={browse,storyboard,gpu,note:'Headless Chrome WebGL clear calls measured over 4s with real audio; a scheduling proxy, not a sustained hardware frame-time benchmark.'};await writeFile('artifacts/listening-room/performance.json',JSON.stringify(result,null,2));console.log(result);await browser.close();
