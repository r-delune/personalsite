import {mkdir,writeFile} from 'node:fs/promises';
import {loadAlbumBoard} from './album-storyboard.mjs';
import {privateWeatherStory} from './weather-workbench.mjs';
import {unpackPrivateStory} from '../src/components/stage/orchestration.ts';
import {launchVisualBrowser} from './visual-browser.mjs';
import {openReference} from './look-support.mjs';
const out='artifacts/plan28/after';await mkdir(out,{recursive:true});
const board=await loadAlbumBoard(),browser=await launchVisualBrowser();
const report={method:'12 seconds around each peak at 30 Hz, 1280×720 DPR 1, seed 26, fixed camera, private weather. Compare linear Rec.709 pixels against preceding ten frames; count ΔY > .10 in whole frame and globe disc. Sampled screen, not exhaustive certification.',peaks:[],rungs:[],errors:[]};
try{
 for(const title of ['Roundy DN','Sa Pa']){
  const row=board.rows.find(r=>r.title===title),story=unpackPrivateStory(privateWeatherStory(row));
  const h=await openReference(browser,{id:row.selected.localId,title,duration:row.duration,story,score:row.score},{look:1,rings:'off',fixed:true});
  await h.page.evaluate(()=>window.__lab.controller.playWeatherLooks(true));
  const peak=story.peakAt??story.arc.peak,start=Math.max(0,Math.min(row.duration-12,peak-6));
  await h.seek(start);
  const result=await h.page.evaluate(async()=>{
   const l=window.__lab,stage=document.querySelector('#stage canvas'),canvas=document.createElement('canvas');
   canvas.width=stage.width;canvas.height=stage.height;const ctx=canvas.getContext('2d',{willReadFrequently:true});
   const lut=Float32Array.from({length:256},(_,i)=>i/255<=.04045?i/255/12.92:((i/255+.055)/1.055)**2.4),history=[];
   let maxDiscArea=0,maxFrameArea=0,discPixels=0;
   for(let frame=0;frame<360;frame++){
    l.state.pos+=1/30;l.writer.transport('playing',l.state.pos,l.state.duration);l.controller.continuityFrame({dt:1/30,readback:false});
    ctx.drawImage(stage,0,0);const bytes=ctx.getImageData(0,0,canvas.width,canvas.height).data,Y=new Float32Array(bytes.length/4),mask=new Uint8Array(Y.length);
    const css=getComputedStyle(document.documentElement),dpr=canvas.width/innerWidth,cx=parseFloat(css.getPropertyValue('--moon-x'))*dpr,cy=parseFloat(css.getPropertyValue('--moon-y'))*dpr,r=parseFloat(css.getPropertyValue('--moon-r'))*dpr;
    if(!Number.isFinite(cx+cy+r)||r<=0)throw Error('Missing disc geometry');
    discPixels=0;
    for(let i=0;i<Y.length;i++){
     Y[i]=.2126*lut[bytes[i*4]]+.7152*lut[bytes[i*4+1]]+.0722*lut[bytes[i*4+2]];
     if((i%canvas.width-cx)**2+(Math.floor(i/canvas.width)-cy)**2<=r*r){mask[i]=1;discPixels++;}
    }
    for(const old of history){let changed=0,disc=0;for(let i=0;i<Y.length;i++)if(Math.abs(Y[i]-old[i])>.1){changed++;disc+=mask[i];}maxFrameArea=Math.max(maxFrameArea,changed/Y.length);maxDiscArea=Math.max(maxDiscArea,disc/Math.max(1,discPixels));}
    history.push(Y);if(history.length>10)history.shift();
    if(frame%30===0)await new Promise(r=>setTimeout(r,0));
   }
   return {frames:360,maxFrameArea,maxDiscArea,discPixels,pass:maxDiscArea<=.25&&maxFrameArea<=.25};
  });
  report.peaks.push({title,peak,start,...result});report.errors.push(...h.errors);await h.context.close();
  await writeFile(`${out}/safety.json`,JSON.stringify(report,null,2)+'\n');console.log(title,result);
 }
 const row=board.rows.find(r=>r.title==='Atlya'),story=unpackPrivateStory(privateWeatherStory(row));
 const h=await openReference(browser,{id:row.selected.localId,title:row.title,duration:row.duration,story,score:row.score},{width:1527,height:851,dpr:2,look:1,rings:'off',fixed:true});
 let override=story;
 await h.page.route('**/__lab/weather-workbench?**',route=>route.fulfill({json:override}));
 for(const rung of [2,5]){
  override=structuredClone(story);override.sections.forEach(s=>{s.rung=rung;delete s.break;});override.signature='none';
  await h.setStory(override);await h.seek(64);
  const mean=await h.page.evaluate(()=>{
   const stage=document.querySelector('#stage canvas'),c=document.createElement('canvas');c.width=stage.width;c.height=stage.height;const ctx=c.getContext('2d');ctx.drawImage(stage,0,0);const bytes=ctx.getImageData(0,0,c.width,c.height).data;
   const lut=Float64Array.from({length:256},(_,i)=>i/255<=.04045?i/255/12.92:((i/255+.055)/1.055)**2.4);let sum=0;for(let i=0;i<bytes.length;i+=4)sum+=.2126*lut[bytes[i]]+.7152*lut[bytes[i+1]]+.0722*lut[bytes[i+2]];return sum/(bytes.length/4);
  });
  await h.page.screenshot({path:`${out}/atlya-64-rung-${rung}.png`});report.rungs.push({rung,mean});
 }
 report.rung5To2=report.rungs[1].mean/report.rungs[0].mean;
 report.errors.push(...h.errors);await h.context.close();
}finally{await browser.close();await writeFile(`${out}/safety.json`,JSON.stringify(report,null,2)+'\n');}
if(report.errors.length||report.peaks.some(r=>!r.pass))process.exitCode=1;
