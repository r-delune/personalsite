// Reviews weather visibility.
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {launchVisualBrowser} from './visual-browser.mjs';
import {openReference} from './look-support.mjs';
import {contactSheet} from './look-metrics.mjs';
import {loadAlbumBoard} from './album-storyboard.mjs';
import {privateWeatherStory} from './weather-workbench.mjs';
import {unpackPrivateStory} from '../src/components/stage/orchestration.ts';
import {weatherDefaults,LINE_PRESETS,RAIN_PRESETS} from '../src/components/stage/weather.ts';
const phase=process.argv[2]??'before',out=`artifacts/plan29/weather-visibility/${phase}`;await mkdir(out,{recursive:true});
const row=(await loadAlbumBoard()).rows.find(r=>r.title==='Cloud Again'),story=unpackPrivateStory(privateWeatherStory(row)),browser=await launchVisualBrowser();
const presets=[...LINE_PRESETS.map(line=>({name:`line-${line}`,line,rain:'off',budget:line==='off'?0:.8})),...RAIN_PRESETS.map(rain=>({name:`rain-${rain}`,line:'off',rain,budget:rain==='off'?0:.6}))];
const median=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)]??null;
const report={phase,method:'Cloud Again 20s and authored peak; 1527×851 CSS DPR2, fixed seed26/camera/native clock. Full-resolution linear Rec.709 Y of weather-on minus weather-off, split by the globe disc. Exhale lighting held identical in its off reference. Both signed and absolute delta mean and p95 absolute delta reported. Less than 1% means both mean absolute delta and p95 absolute delta < .01; off is an intentional control. GPU measured separately from capture.',shaderHash:createHash('sha256').update(await readFile('src/components/stage/weather-glsl.ts')).digest('hex'),device:null,rows:[],gpu:[],errors:[]};
try{
 const h=await openReference(browser,{id:row.selected.localId,title:row.title,duration:row.duration,story,score:row.score},{width:1527,height:851,dpr:2,look:1,weather:true,fixed:true,weatherVisibility:phase==='after',privatePayload:privateWeatherStory(row)});
 await h.page.evaluate(()=>window.__lab.controller.playWeatherLooks(false));
 report.device=await h.page.evaluate(()=>{const gl=document.querySelector('#stage canvas').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),dpr:devicePixelRatio,framebuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight]};});
 for(const at of [20,story.peakAt??story.arc.peak]){
  const cells=[];
  for(const preset of presets){
   await h.seek(at);const settings={...weatherDefaults(),...preset,drive:'track',palette:'track',mist:0};
   await h.page.evaluate(settings=>{const c=window.__lab.controller;c.previewWeather(settings);for(let i=0;i<2;i++)c.continuityFrame({dt:0,readback:false});},settings);
   const path=`${out}/${at}-${preset.name}.png`;await h.page.screenshot({path});cells.push({path,label:`${preset.name} · ${at}s`});
   const metrics=await h.page.evaluate(settings=>{
    const c=window.__lab.controller,stage=document.querySelector('#stage canvas'),copy=document.createElement('canvas');copy.width=stage.width;copy.height=stage.height;const ctx=copy.getContext('2d',{willReadFrequently:true});ctx.drawImage(stage,0,0);const on=ctx.getImageData(0,0,copy.width,copy.height).data;
    const inspected=c.inspect(),light=inspected.light;
    c.previewWeather({...settings,line:'off',rain:'off',mist:0});c.continuityFrame({dt:0,uniforms:{uLightDir:light,...(settings.line==='exhale'?{uEclipse:[1,0]}:{})},readback:false});ctx.drawImage(stage,0,0);const off=ctx.getImageData(0,0,copy.width,copy.height).data;
    const css=getComputedStyle(document.documentElement),dpr=copy.width/innerWidth,cx=parseFloat(css.getPropertyValue('--moon-x'))*dpr,cy=parseFloat(css.getPropertyValue('--moon-y'))*dpr,r=parseFloat(css.getPropertyValue('--moon-r'))*dpr;
    const lut=Float64Array.from({length:256},(_,i)=>i/255<=.04045?i/255/12.92:((i/255+.055)/1.055)**2.4),regions=Array.from({length:2},()=>({n:0,sum:0,absolute:0,positive:0,hist:new Uint32Array(4097)}));
    for(let i=0;i<on.length;i+=4){const pixel=i/4,x=pixel%copy.width,y=Math.floor(pixel/copy.width),a=regions[(x-cx)**2+(y-cy)**2<=r*r?0:1],delta=.2126*(lut[on[i]]-lut[off[i]])+.7152*(lut[on[i+1]]-lut[off[i+1]])+.0722*(lut[on[i+2]]-lut[off[i+2]]);a.n++;a.sum+=delta;a.absolute+=Math.abs(delta);a.positive+=Math.max(0,delta);a.hist[Math.min(4096,Math.floor(Math.abs(delta)*4096))]++;}
    return Object.fromEntries(regions.map((a,i)=>{let count=0,p95=0;for(let j=0;j<a.hist.length;j++){count+=a.hist[j];if(count>=a.n*.95){p95=j/4096;break;}}const meanAbs=a.absolute/a.n;return [i?'outside':'inside',{pixels:a.n,meanDelta:a.sum/a.n,meanAbsDelta:meanAbs,meanPositiveDelta:a.positive/a.n,p95AbsDelta:p95,belowOnePercent:meanAbs<.01&&p95<.01}];}));
   },settings);
   report.rows.push({at,preset:preset.name,settings,metrics,path});await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2)+'\n');
  }
  await contactSheet(cells,`${out}/presets-${at}.png`,{columns:7,tileWidth:360});console.log(phase,'captured',at);
 }
 const at=story.peakAt??story.arc.peak;await h.seek(at);
 for(const p of presets.filter(p=>p.name!=='line-off'&&p.name!=='rain-off')){
  const result=await h.page.evaluate(async settings=>{const c=window.__lab.controller;c.previewWeather(settings);const values=[];let serial=-1;const start=performance.now();while(performance.now()-start<800){await new Promise(requestAnimationFrame);c.continuityFrame({dt:0,readback:false});const p=c.inspect().probe;if(performance.now()-start>250&&p.gpu!==null&&p.serial!==serial)values.push(p.gpu);serial=p.serial;}return values;},{...weatherDefaults(),...p,drive:'track',palette:'track'});
  report.gpu.push({preset:p.name,samples:result,median:median(result),budget:p.budget});
 }
 const heaviest=report.gpu.reduce((a,b)=>(b.median??0)>(a.median??0)?b:a),p=presets.find(p=>p.name===heaviest.preset),pairs=[];
 for(let pair=0;pair<3;pair++){
  const values={};for(const enabled of pair%2?[true,false]:[false,true]){
   const samples=await h.page.evaluate(async settings=>{const c=window.__lab.controller;c.previewWeather(settings);const samples=[];let serial=-1;const start=performance.now();while(performance.now()-start<2000){await new Promise(requestAnimationFrame);c.continuityFrame({dt:0,readback:false});const p=c.inspect().probe;if(performance.now()-start>500&&p.gpu!==null&&p.serial!==serial)samples.push(p.gpu);serial=p.serial;}return samples;},{...weatherDefaults(),...(enabled?p:{}),drive:'track',palette:'track'});
   values[enabled?'on':'off']={samples,median:median(samples)};
  }pairs.push({...values,delta:values.on.median-values.off.median});
 }
 report.heaviest={preset:p.name,budget:p.budget,pairs,delta:median(pairs.map(p=>p.delta))};report.heaviest.withinBudget=report.heaviest.delta<=p.budget;
 report.errors.push(...h.errors);await h.context.close();console.log(JSON.stringify(report.heaviest,null,2));
}finally{await browser.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2)+'\n');}
if(report.errors.length)process.exitCode=1;
