import {writeFile} from 'node:fs/promises';
import {Color} from 'three';
import {loadAlbumBoard} from './album-storyboard.mjs';
import {privateWeatherStory} from './weather-workbench.mjs';
import {unpackPrivateStory} from '../src/components/stage/orchestration.ts';
import {arcAt,createArcFrame,applyArcLight} from '../src/components/stage/arc-ladder.ts';
import {launchVisualBrowser} from './visual-browser.mjs';
import {openReference} from './look-support.mjs';
const board=await loadAlbumBoard(),browser=await launchVisualBrowser(),report={method:'Every section start + .01s; real runtime seek, 54 native-clock reconstruction frames (900ms). Verify the destination palette exactly against the native-time arc sampler, without waiting four song seconds. Controlled fresh private payloads; complementary to the real dock drag recordings.',rows:[],errors:[]};
try{
 for(const row of board.rows){
  const payload=privateWeatherStory(row),story=unpackPrivateStory(payload),h=await openReference(browser,{id:row.selected.localId,title:row.title,duration:row.duration,story,score:row.score},{width:1527,height:851,dpr:2,look:1,rings:'off',fixed:true,privatePayload:payload});
  const samples=[];
  for(const [section,s] of story.sections.entries()){
   const at=s.start+.01;
   const result=await h.page.evaluate(at=>{
    const l=window.__lab;l.state.pos=at;l.seek(at);l.writer.transport('paused',at,l.state.duration);
    for(let i=0;i<54;i++)l.controller.continuityFrame({dt:1/60,readback:false,render:i===53});
    return {palette:l.controller.inspect().palette,arc:l.controller.directorInfo().plan.story.arc,dataset:{...document.querySelector('#stage').dataset}};
   },at);
   const a=createArcFrame();arcAt({...story,arc:result.arc},at,a);
   const palette=s.look?.palette??story.palette,u={uSurfaceAlpha:{value:1},uDustAlpha:{value:1},uRimAlpha:{value:1},uAtmoIntensity:{value:1},uSparkle:{value:1},uColour:{value:1},uAccent:{value:new Color(palette[0])},uAccent2:{value:new Color(palette[1])},uParticlePalette:{value:palette.map(c=>new Color(c))}};
   applyArcLight(u,a,true);const expected=[u.uAccent.value.getHexString(),u.uAccent2.value.getHexString()];
   const pass=JSON.stringify(expected)===JSON.stringify(result.palette)&&Number(result.dataset.sampledSection)===section&&result.dataset.handoff.split(',')[1]==='0';
   samples.push({section,at,expected,palette:result.palette,handoff:result.dataset.handoff,pass});
  }
  report.rows.push({title:row.title,samples,pass:samples.every(s=>s.pass)});report.errors.push(...h.errors);await h.context.close();console.log(row.title,samples.filter(s=>!s.pass).length,'boundary failures');
 }
}finally{await browser.close();await writeFile('artifacts/plan29/boundary-seeks.json',JSON.stringify(report,null,2)+'\n');}
if(report.errors.length||report.rows.some(r=>!r.pass))process.exitCode=1;
