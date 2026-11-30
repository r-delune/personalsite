// Measures weather cost.
import {mkdir,writeFile} from 'node:fs/promises';
import {launchVisualBrowser} from './visual-browser.mjs';
import {openReference} from './look-support.mjs';
import {loadAlbumBoard} from './album-storyboard.mjs';
import {weatherDefaults,LINE_PRESETS,RAIN_PRESETS} from '../src/components/stage/weather.ts';
const out=process.env.WEATHER_OUT||`artifacts/weather/cost-${new Date().toISOString().replace(/[:.]/g,'-')}`;await mkdir(out,{recursive:true});
const report={method:'Three paired interleaved off/on rounds, same context, fixed seed/camera/quality/native time, 1527×851 CSS DPR2. Each block 2 s, first .5 s discarded. Renderer disjoint-safe GPU timer. No screenshot capture runs concurrently.',device:null,rows:[],samples:[],errors:[]};
const presets=[...LINE_PRESETS.slice(1).map(line=>({name:line,line,rain:'off',budget:.8})),...RAIN_PRESETS.slice(1).map(rain=>({name:rain,line:'off',rain,budget:.6})),{name:'veil-exhale-mist',line:'exhale',rain:'veil',mist:.5,budget:1.2},{name:'storm-interference-mist',line:'interference',rain:'storm-wall',mist:.5,budget:1.2}];
const median=a=>{const b=[...a].sort((a,b)=>a-b);return b.length?b[Math.floor(b.length/2)]:null;};
const board=await loadAlbumBoard(),row=board.rows.find(r=>r.title==='Sa Pa'),browser=await launchVisualBrowser();
try{
 const h=await openReference(browser,{id:row.selected.localId,title:row.title,duration:row.duration,story:row.story,score:row.score},{width:1527,height:851,dpr:2,look:1,weather:true,fixed:true});await h.seek(row.duration*.7);
 report.device=await h.page.evaluate(()=>{const gl=document.querySelector('#stage canvas').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');return{renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),dpr:devicePixelRatio,canvas:[gl.drawingBufferWidth,gl.drawingBufferHeight]};});
 for(const p of presets){
  const deltas=[],off=[],on=[];
  for(let pair=0;pair<3;pair++){
   const m={};
   for(const enabled of pair%2?[true,false]:[false,true]){
    const settings={...weatherDefaults(),...(enabled?p:{}),palette:'sa-pa',drive:'track'};
    const result=await h.page.evaluate(async settings=>{
     const c=window.__lab.controller;c.previewWeather(settings);const values=[];let serial=-1,start=performance.now();
     while(performance.now()-start<2000){await new Promise(requestAnimationFrame);c.continuityFrame({dt:0,readback:false});const probe=c.inspect().probe;if(performance.now()-start>500&&probe.serial!==serial&&probe.gpu!==null)values.push(probe.gpu);serial=probe.serial;}
     return{values,probe:c.inspect().probe};
    },settings);
    report.samples.push({preset:p.name,pair,enabled,...result});m[enabled?'on':'off']=median(result.values);
    (enabled?on:off).push(m[enabled?'on':'off']);
   }
   deltas.push(m.on===null||m.off===null?null:m.on-m.off);
  }
  const delta=deltas.some(x=>x===null)?null:median(deltas);report.rows.push({preset:p.name,budget:p.budget,offMedian:median(off.filter(x=>x!==null)),onMedian:median(on.filter(x=>x!==null)),pairedDeltas:deltas,delta,withinBudget:delta===null?null:delta<=p.budget});
  console.log(p.name,delta);await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2));
 }
 report.errors.push(...h.errors);await h.context.close();
}finally{await browser.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2));console.log(out);}
if(report.errors.length)process.exitCode=1;
