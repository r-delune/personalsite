// Checks progression flip.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {loadAlbumBoard} from './album-storyboard.mjs';
import {privateWeatherStory} from './weather-workbench.mjs';
import {openReference} from './look-support.mjs';
import {launchVisualBrowser} from './visual-browser.mjs';
const board=await loadAlbumBoard(),row=board.rows.find(r=>r.cards.some(c=>c.progression?.flip)),story=privateWeatherStory(row),importedAt=row.cards.find(c=>c.progression?.flip).anchor.fallbackT,at=row.story.sections.find(s=>Math.abs(s.start-importedAt)<.01).start;
const ref={id:row.selected.localId,title:row.title,duration:row.duration,story,score:row.score},browser=await launchVisualBrowser(),report={track:row.title,at,importedAt,errors:[],samples:[],reduced:[]};
try{
 for(const reduced of [false,true]){
  const h=await openReference(browser,ref,{look:1,reduced,privatePayload:story,weather:false,rings:''});
  try{
   await h.page.evaluate(()=>window.__lab.controller.playWeatherLooks(true));
   if(reduced){for(const t of [Math.max(0,at-.01),at,at+1]){await h.seek(t);report.reduced.push({t,flip:(await h.frame()).inspect.uniforms.uProgressionFlip});}}
   else{
    const start=Math.max(0,at-1);await h.seek(start);
    report.samples=await h.page.evaluate(({start,at})=>{
     const lab=window.__lab,canvas=document.querySelector('#stage canvas'),small=document.createElement('canvas');small.width=64;small.height=40;const ctx=small.getContext('2d',{willReadFrequently:true}),samples=[];let previous;
     const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
     for(let frame=0;frame<=600;frame++){
      const t=start+frame/60;lab.state.pos=t;lab.writer.transport('playing',t,lab.state.duration);lab.controller.continuityFrame({dt:1/60,render:frame%6===0,readback:false});if(frame%6)continue;
      ctx.drawImage(canvas,0,0,64,40);const pixels=ctx.getImageData(0,0,64,40).data,Y=new Float32Array(2560);let area=0,mean=0;
      for(let i=0;i<Y.length;i++){Y[i]=.2126*linear(pixels[i*4]/255)+.7152*linear(pixels[i*4+1]/255)+.0722*linear(pixels[i*4+2]/255);mean+=Y[i];if(previous&&Math.abs(Y[i]-previous[i])>.1)area++;}
      samples.push({t,flip:lab.controller.inspect().uniforms.uProgressionFlip,mean:mean/Y.length,areaChangingByPointOne:area/Y.length});previous=Y;
     }return samples;
    },{start,at});
    await h.page.screenshot({path:'artifacts/progressions/flip-settled.png'});
   }
   report.errors.push(...h.errors);
  }finally{await h.context.close();}
 }
 const cloud=board.rows.find(r=>r.title==='Cloud Again'),cloudStory=privateWeatherStory(cloud),rainSection=cloud.story.sections.find(s=>typeof s.rain==='object'&&s.rain.amount>0);
 const h=await openReference(browser,{id:cloud.selected.localId,title:cloud.title,duration:cloud.duration,story:cloudStory,score:cloud.score},{look:1,privatePayload:cloudStory,weather:false,rings:''});
 try{await h.seek(rainSection.start+5);report.cloudRain=(await h.frame()).inspect.uniforms['uParticleRain.x'];assert(report.cloudRain>.1,'Progression first rain bypasses the legacy Cloud Again rain-off gate');report.errors.push(...h.errors);}finally{await h.context.close();}
 report.maxLargeChangeArea=Math.max(...report.samples.map(s=>s.areaChangingByPointOne));
 report.maxBroadChangesPerSecond=Math.max(...report.samples.map(s=>report.samples.filter(x=>x.t>=s.t&&x.t<s.t+1&&x.areaChangingByPointOne>=.25).length));
 assert(report.maxBroadChangesPerSecond<=3,'No large-area luminance changes faster than 3 Hz in the sampled flip');
 assert(report.samples.every(s=>s.areaChangingByPointOne<.9),'No full-frame flash');
 assert.equal(report.reduced[0].flip,0);assert.equal(report.reduced[1].flip,1);assert.equal(report.reduced[2].flip,1);
 assert.deepEqual(report.errors,[]);console.log(`Flip: ${report.samples.length} native-time canvas samples, ${report.maxBroadChangesPerSecond} broad changes/s; reduced-motion cut verified.`);
}finally{await browser.close();await writeFile('artifacts/progressions/flip-check.json',JSON.stringify(report,null,2)+'\n');}
