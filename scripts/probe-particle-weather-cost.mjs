// Measures particle weather cost.
import {mkdir,writeFile} from 'node:fs/promises';
import {loadAlbumBoard} from './album-storyboard.mjs';
import {privateWeatherStory} from './weather-workbench.mjs';
import {launchVisualBrowser} from './visual-browser.mjs';
import {openReference} from './look-support.mjs';
const out=process.env.PARTICLE_OUT||'artifacts/plan31/particles';await mkdir(out,{recursive:true});
const median=values=>{const sorted=[...values].sort((a,b)=>a-b);return sorted.length?sorted[Math.floor(sorted.length/2)]:null;};
const board=await loadAlbumBoard(),row=board.rows.find(r=>r.title==='Cloud Again'),browser=await launchVisualBrowser();
const report={method:'Six alternating off/on GPU pairs per desktop case; three on the phone tier, same WebGL context, fixed seed/camera/quality. Twelve-second warmup per viewport. Four-second desktop blocks discard first second; two-second phone blocks discard first 500 ms. Desktop 1527×851 DPR2; phone 390×844 DPR2. Draw calls and submitted points must match. Disjoint-safe GPU timer from the production renderer.',cases:[],errors:[]};
try{
 for(const phone of (process.argv.includes('--desktop-only')?[false]:[false,true])){
  const h=await openReference(browser,{id:row.selected.localId,title:row.title,duration:row.duration,story:privateWeatherStory(row),score:row.score},{look:1,fixed:true,rings:'off',rain:'particles',width:phone?390:1527,height:phone?844:851,dpr:2});await h.seek(24);
  const device=await h.page.evaluate(()=>{const gl=document.querySelector('#stage canvas').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');return{renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),canvas:[gl.drawingBufferWidth,gl.drawingBufferHeight],dpr:devicePixelRatio};});
  await h.page.evaluate(async()=>{const c=window.__lab.controller,start=performance.now();while(performance.now()-start<12000){await new Promise(resolve=>setTimeout(resolve,20));c.continuityFrame({dt:0,readback:false,render:true,uniforms:{uParticleRain:[1,.25,24,-1],uRainClock:24,uSolar:[.85,.6,0,24],uSolarLight:.85}});}});
  const cases=phone?[{name:'phone-full',rain:1,solar:0,budget:1.2}]:[{name:'null-control',rain:0,solar:0,budget:null},{name:'opening',rain:.6,solar:0,budget:.8},{name:'full-rain',rain:1,solar:0,budget:1.2}];
  if(process.argv.includes('--solar'))cases.push({name:phone?'phone-solar':'reveal',rain:0,solar:.85,budget:.8},{name:phone?'phone-combined':'combined',rain:1,solar:.85,budget:1.2});
  for(const entry of cases.filter(c=>!process.argv.includes('--solar-only')||c.solar>0)){
   const samples=[];
   for(let pair=0;pair<(phone?3:6);pair++)for(const enabled of pair%2?[true,false]:[false,true]){
    const sample=await h.page.evaluate(async ({enabled,rain,solar,phone})=>{
     const c=window.__lab.controller,raw=[];let serial=-1;const start=performance.now();
     while(performance.now()-start<(phone?2000:4000)){await new Promise(resolve=>{requestAnimationFrame(resolve);setTimeout(resolve,50);});c.continuityFrame({dt:0,readback:false,render:true,uniforms:{uStorm:[0,0,0,0],uParticleRain:[enabled?rain:0,.25,24,-1],uRainClock:24,...(solar?{uSolar:[enabled?solar:0,enabled?.6:0,enabled&&!phone?.6:0,24],uSolarLight:enabled?solar:0}:{})}});const p=c.inspect().probe;if(performance.now()-start>=(phone?500:1000)&&p.serial!==serial&&p.gpu!==null)raw.push(p.gpu);serial=p.serial;}
     return{raw,probe:c.inspect().probe};
    },{enabled,phone,...entry});samples.push({pair,enabled,...sample});
   }
   const pairs=Array.from({length:phone?3:6},(_,pair)=>{const off=samples.find(s=>s.pair===pair&&!s.enabled),on=samples.find(s=>s.pair===pair&&s.enabled);return{off:median(off.raw),on:median(on.raw),delta:off.raw.length&&on.raw.length?median(on.raw)-median(off.raw):null,sameWork:off.probe.calls===on.probe.calls&&off.probe.submitted===on.probe.submitted};});
   const delta=pairs.every(p=>p.delta!==null)?median(pairs.map(p=>p.delta)):null;
   report.cases.push({...entry,device,pairs,delta,withinBudget:delta===null||entry.budget===null?null:delta<=entry.budget,samples});console.log(entry.name,delta);await writeFile(`${out}/${process.argv.includes('--solar-only')?'cost-final-solar.json':'cost.json'}`,JSON.stringify(report,null,2));
  }
  report.errors.push(...h.errors);await h.context.close();
 }
}catch(error){report.errors.push(String(error));throw error;}finally{await browser.close();const file=report.cases.length&&!report.errors.length?(process.argv.includes('--solar-only')?'cost-final-solar.json':'cost.json'):`cost-failed-${Date.now()}.json`;await writeFile(`${out}/${file}`,JSON.stringify(report,null,2));}
if(report.errors.length||report.cases.some(c=>c.budget!==null&&c.withinBudget!==true||c.pairs.some(p=>!p.sameWork)))process.exitCode=1;
