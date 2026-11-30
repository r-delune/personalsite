// Measures particle weather safety.
import {mkdir,writeFile} from 'node:fs/promises';
import {loadAlbumBoard} from './album-storyboard.mjs';
import {privateWeatherStory} from './weather-workbench.mjs';
import {launchVisualBrowser} from './visual-browser.mjs';
import {openReference} from './look-support.mjs';
const out=process.env.PARTICLE_OUT||'artifacts/plan31/particles';await mkdir(out,{recursive:true});
const board=await loadAlbumBoard(),browser=await launchVisualBrowser();
const report={method:'Final rendered 1280×720 sRGB pixels converted to linear Rec.709 luminance, 30 Hz. Each frame compared to the preceding ten frames (≤1/3 s); report maximum area changing Y>.10. Area threshold .25, matching the weather lab screen. Conservative sampled-area screen, not clinical certification or exhaustive device/seed coverage.',cases:[],errors:[]};
try{
 for(const scenario of [{title:'Cloud Again',name:'arrival',start:0,seconds:18},{title:'Cloud Again',name:'leaving',start:60,seconds:18},{title:'Kohnut Charm',name:'peak',seconds:12},{title:'Sa Pa',name:'peak',seconds:12},{title:'Sa Pa',name:'full-combination',seconds:12,force:true}]){
  const row=board.rows.find(r=>r.title===scenario.title),start=scenario.start??Math.max(0,(row.story.peakAt??row.story.arc?.peak??row.duration*.7)-3);
  const h=await openReference(browser,{id:row.selected.localId,title:row.title,duration:row.duration,story:privateWeatherStory(row),score:row.score},{look:1,rings:'off',rain:'particles',fixed:true});await h.seek(start);
  const result=await h.page.evaluate(async({start,seconds,force})=>{
   const l=window.__lab,stage=document.querySelector('#stage canvas'),canvas=document.createElement('canvas');canvas.width=stage.width;canvas.height=stage.height;const ctx=canvas.getContext('2d',{willReadFrequently:true}),history=[];
   const lut=Float32Array.from({length:256},(_,i)=>i/255<=.04045?i/255/12.92:((i/255+.055)/1.055)**2.4);let maxArea=0,worstFrame=-1;
   for(let frame=0;frame<seconds*30;frame++){
    const time=start+frame/30;l.state.pos=time;l.writer.transport('playing',time,l.state.duration);
    l.controller.continuityFrame({dt:1/30,render:true,readback:false,...(force?{uniforms:{uParticleRain:[1,1,24,-1],uRainClock:time,uRainMusic:1,uSolar:[1,1,1,time],uSolarLight:1}}:{})});
    ctx.drawImage(stage,0,0);const bytes=ctx.getImageData(0,0,canvas.width,canvas.height).data,Y=new Float32Array(bytes.length/4);
    for(let i=0;i<Y.length;i++)Y[i]=.2126*lut[bytes[i*4]]+.7152*lut[bytes[i*4+1]]+.0722*lut[bytes[i*4+2]];
    for(const previous of history){let changed=0;for(let i=0;i<Y.length;i++)if(Math.abs(Y[i]-previous[i])>.1)changed++;const area=changed/Y.length;if(area>maxArea){maxArea=area;worstFrame=frame;}}
    history.push(Y);if(history.length>10)history.shift();if(frame%30===0)await new Promise(resolve=>setTimeout(resolve,0));
   }return{maxArea,worstFrame,frames:seconds*30,width:canvas.width,height:canvas.height,passesAreaScreen:maxArea<=.25};
  },{...scenario,start});report.cases.push({...scenario,start,...result});report.errors.push(...h.errors);await h.context.close();console.log(scenario.title,scenario.name,result.maxArea);await writeFile(`${out}/safety.json`,JSON.stringify(report,null,2));
 }
}catch(error){report.errors.push(String(error));throw error;}finally{await browser.close();await writeFile(`${out}/safety.json`,JSON.stringify(report,null,2));}
if(report.errors.length||report.cases.some(c=>!c.passesAreaScreen))process.exitCode=1;
