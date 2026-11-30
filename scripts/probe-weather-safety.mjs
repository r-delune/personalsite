// Measures weather safety.
import {mkdir,writeFile} from 'node:fs/promises';
import {launchVisualBrowser} from './visual-browser.mjs';
import {openReference} from './look-support.mjs';
import {loadAlbumBoard} from './album-storyboard.mjs';
import {weatherDefaults,WEATHER_CONTROLS} from '../src/components/stage/weather.ts';
const out=process.env.WEATHER_OUT||`artifacts/weather/safety-${new Date().toISOString().replace(/[:.]/g,'-')}`;await mkdir(out,{recursive:true});
const report={method:'12 s at 30 Hz; all exposed numeric controls at their maxima, except explicit per-test overrides. Final rendered sRGB converted to linear Rec.709 Y. Full-resolution 1280×720 readback via 2D canvas. Compare each frame with all preceding 10 frames (≤ 1/3 s); report maximum frame area changing Y > .10. Conservative sampled-area screening, not clinical certification or an exhaustive slider/track proof.',rows:[],errors:[]};
const b=await loadAlbumBoard(),r=b.rows.find(r=>r.title==='Sa Pa'),browser=await launchVisualBrowser();
try{
 const h=await openReference(browser,{id:r.selected.localId,title:r.title,duration:r.duration,story:r.story,score:r.score},{look:1,weather:true,fixed:true});await h.seek(r.duration*.7);
 for(const test of [{name:'storm-wall-max',rain:'storm-wall',amount:1,lightning:.4,speed:1,near:1,lit:0},{name:'line-pulses-max',line:'exhale',density:40,width:.015,flow:1,evolve:.5,glow:1,arrivalGain:1},{name:'combination-max',rain:'storm-wall',line:'interference',amount:1,lightning:.4,density:40,width:.015,flow:1,evolve:.5,glow:1,arrivalGain:1}]){
  await h.page.evaluate(s=>{window.__lab.controller.previewWeather(s);window.__lab.controller.weatherBeat();}, {...weatherDefaults(),...Object.fromEntries(Object.entries(WEATHER_CONTROLS).map(([k,v])=>[k,v[2]])),...test,palette:'sometimes-rain'});
  const result=await h.page.evaluate(async()=>{
   const stage=document.querySelector('#stage canvas'),canvas=document.createElement('canvas');canvas.width=stage.width;canvas.height=stage.height;const ctx=canvas.getContext('2d',{willReadFrequently:true}),lut=Float32Array.from({length:256},(_,i)=>i/255<=.04045?i/255/12.92:((i/255+.055)/1.055)**2.4);let maxArea=0,worstFrame=-1;const history=[];
   for(let frame=0;frame<360;frame++){
    window.__lab.controller.continuityFrame({dt:1/30,readback:false});ctx.drawImage(stage,0,0);const bytes=ctx.getImageData(0,0,canvas.width,canvas.height).data,Y=new Float32Array(bytes.length/4);
    for(let i=0;i<Y.length;i++)Y[i]=.2126*lut[bytes[i*4]]+.7152*lut[bytes[i*4+1]]+.0722*lut[bytes[i*4+2]];
    for(const previous of history){let changed=0;for(let i=0;i<Y.length;i++)if(Math.abs(Y[i]-previous[i])>.1)changed++;const area=changed/Y.length;if(area>maxArea){maxArea=area;worstFrame=frame;}}
    history.push(Y);if(history.length>10)history.shift();if(frame%30===0)await new Promise(r=>setTimeout(r,0));
   }
   return{maxArea,worstFrame,frames:360,width:canvas.width,height:canvas.height,passesAreaScreen:maxArea<=.25};
  });
  report.rows.push({preset:test.name,settings:test,...result});console.log(test.name,result.maxArea);await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2));
 }
 report.errors.push(...h.errors);await h.context.close();
}finally{await browser.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2));console.log(out);}
if(report.errors.length||report.rows.some(r=>!r.passesAreaScreen))process.exitCode=1;
