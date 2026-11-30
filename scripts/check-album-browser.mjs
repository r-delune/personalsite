// Checks album browser.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {loadAlbumBoard} from './album-storyboard.mjs';
import {privateWeatherStory} from './weather-workbench.mjs';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
import {openReference} from './look-support.mjs';
await mkdir('artifacts/handovers',{recursive:true});
const board=await loadAlbumBoard(),browser=await launchVisualBrowser(),report={errors:[],checks:[]};
try{
 const row=board.rows.find(r=>r.title==='AiMB'),story=privateWeatherStory(row),h=await openReference(browser,{id:row.selected.localId,title:row.title,duration:row.duration,story,score:row.score},{look:1,privatePayload:story,rings:''});
 try{
  const at=row.duration*.3;await h.seek(at);const a=(await h.frame()).inspect;assert.equal(a.uniforms.uParticleDirection,-1);await h.seek(row.duration*.8);await h.seek(at);const b=(await h.frame()).inspect;
  for(const k of ['uRainClock','uParticleDirection','uRadius'])assert.deepEqual(a.uniforms[k],b.uniforms[k],k+' is seek pure');assert.deepEqual(a.palette,b.palette);assert.deepEqual(a.camera,b.camera);assert.equal(a.geometries,b.geometries);report.checks.push('Embers direction -1; rain clock, palette and camera reconstruct at the same time without extra geometry.');report.errors.push(...h.errors);
 }finally{await h.context.close();}
 const reduced=await openReference(browser,{id:row.selected.localId,title:row.title,duration:row.duration,story,score:row.score},{look:1,privatePayload:story,rings:'',reduced:true});
 try{await reduced.seek(row.duration*.5);assert.equal((await reduced.frame()).inspect.uniforms['uParticleRain.x'],0);report.errors.push(...reduced.errors);report.checks.push('Reduced motion suppresses the moving ember cohort.');}finally{await reduced.context.close();}
 const page=await browser.newPage();page.on('pageerror',e=>report.errors.push(e.message));await page.routeWebSocket('**',s=>s.close());await page.goto(labUrl+'/sky',{waitUntil:'networkidle'});const tuning=page.locator('[data-album-tuning]');await tuning.waitFor();await tuning.evaluate(e=>e.open=true);assert.equal(await tuning.locator('select option').count(),9);await tuning.locator('[aria-label="Album position"]').evaluate(e=>{e.value='.48';e.dispatchEvent(new Event('input',{bubbles:true}));});assert((await tuning.innerText()).includes('wetness 1.00'));report.checks.push('Sky exposes all nine keyframes and interpolated album-position preview; supplied values retained.');await page.close();assert.deepEqual(report.errors,[]);
}finally{await browser.close();await writeFile('artifacts/handovers/runtime-check.json',JSON.stringify(report,null,2)+'\n');}
console.log(report.checks.join('\n'));
