// Measures wave field cost.
import {mkdir,writeFile} from 'node:fs/promises';
import {launchVisualBrowser} from './visual-browser.mjs';
import {openReference} from './look-support.mjs';
import {loadAlbumBoard} from './album-storyboard.mjs';
import {weatherDefaults,LINE_PRESETS} from '../src/components/stage/weather.ts';
const out=process.env.WEATHER_OUT||`artifacts/weather/field-cost-${new Date().toISOString().replace(/[:.]/g,'-')}`;await mkdir(out,{recursive:true});
const report={method:'Three interleaved analytic/cached rounds, each with paired off/on windows alternating order. Fixed native time, camera, seed, quality, 1527×851 DPR2. Each window 2.5 s, first .75 s discarded. Disjoint-safe raw GPU timers include the field pass, updated every frame. No concurrent captures.',device:null,samples:[],rows:[],errors:[]};
const presets=[...LINE_PRESETS.slice(1).map(line=>({name:line,line,rain:'off',budget:.8})),{name:'interference-prism-max',line:'interference',rain:'off',density:40,width:.015,warp:2,glow:1,budget:1.2},{name:'storm-interference-mist',line:'interference',rain:'storm-wall',mist:.5,budget:1.2}];
const median=a=>{const b=[...a].sort((a,b)=>a-b);return b.length?b[Math.floor(b.length/2)]:null;};
const board=await loadAlbumBoard(),row=board.rows.find(r=>r.title==='Sa Pa'),browser=await launchVisualBrowser();
try{
 for(let round=0;round<3;round++)for(const path of round%2?['cached','analytic']:['analytic','cached']){
  const h=await openReference(browser,{id:row.selected.localId,title:row.title,duration:row.duration,story:row.story,score:row.score},{width:1527,height:851,dpr:2,look:1,weather:true,fixed:true,waveField:path});await h.seek(row.duration*.7);
  report.device=await h.page.evaluate(()=>{const gl=document.querySelector('#stage canvas').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');return{renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),dpr:devicePixelRatio,canvas:[gl.drawingBufferWidth,gl.drawingBufferHeight]};});
  for(const p of presets)for(const enabled of round%2?[true,false]:[false,true]){
   const settings={...weatherDefaults(),...(enabled?p:{}),palette:'sa-pa',drive:'track'};
   const result=await h.page.evaluate(async settings=>{
    const c=window.__lab.controller;c.previewWeather(settings);const values=[];let serial=-1,start=performance.now();
    while(performance.now()-start<2500){await new Promise(requestAnimationFrame);c.continuityFrame({dt:0,readback:false});const probe=c.inspect().probe;if(performance.now()-start>750&&probe.serial!==serial&&probe.gpu!==null)values.push(probe.gpu);serial=probe.serial;}
    return{values,probe:c.inspect().probe,uniforms:c.inspect().uniforms};
   },settings);
   report.samples.push({preset:p.name,path,round,enabled,...result});await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2));
  }
  report.errors.push(...h.errors);await h.context.close();console.log(round,path);
 }
 for(const p of presets)for(const path of ['analytic','cached']){
  const samples=report.samples.filter(s=>s.preset===p.name&&s.path===path),deltas=[0,1,2].map(round=>{const pair=samples.filter(s=>s.round===round),on=median(pair.find(s=>s.enabled).values),off=median(pair.find(s=>!s.enabled).values);return on===null||off===null?null:on-off;});
  const delta=deltas.includes(null)?null:median(deltas);report.rows.push({preset:p.name,path,budget:p.budget,pairedDeltas:deltas,delta,withinBudget:delta===null?null:delta<=p.budget});
 }
}finally{await browser.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2));console.log(out,report.rows);}
if(report.errors.length||report.rows.some(r=>r.delta===null))process.exitCode=1;
