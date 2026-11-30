// Measures review speed.
import {mkdir,writeFile} from 'node:fs/promises';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
const out='artifacts/review-screen';await mkdir(out,{recursive:true});const label=process.argv.find(a=>a.startsWith('--label='))?.slice(8)??'after',browser=await launchVisualBrowser();
try{const page=await browser.newPage({viewport:{width:1440,height:1000}});await page.routeWebSocket('**',s=>s.close());let playerURL='';page.on('request',r=>{if(/\/src\/lib\/player\.ts(?:\?|$)/.test(r.url()))playerURL=r.url();});await page.goto(labUrl+'/lab/storyboard?album=vu&track=roam%3A1073',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__review);await page.locator('#review-play').click();await page.waitForFunction(()=>window.__review.player.get().playing);await page.waitForTimeout(1200);
const report=await page.evaluate(async playerURL=>{
 const p=await import(playerURL),audio=p.devAudioElement(),samples=[];
 for(const index of [1,2,3]){
  const block=document.querySelector(`[data-section="${index}"]`),at=Number(block.dataset.locatorTime);let audioMs=null,frameMs=null;const start=performance.now();
  const onAudio=()=>{if(audioMs===null&&!audio.paused&&Math.abs(audio.currentTime-at)<.5)audioMs=performance.now()-start;};
  const onFrame=e=>{const f=e.detail;if(frameMs===null&&f.stable&&Math.abs(f.at-at)<.011&&f.blend>=.7)frameMs=performance.now()-start;};audio.addEventListener('seeked',onAudio);document.addEventListener('stage:locator-frame',onFrame);block.click();
  await new Promise(resolve=>{const poll=()=>{onAudio();if(audioMs!==null&&frameMs!==null||performance.now()-start>8000)resolve();else setTimeout(poll,5);};poll();});audio.removeEventListener('seeked',onAudio);document.removeEventListener('stage:locator-frame',onFrame);samples.push({section:index,at,audioMs,frameMs});
 }
 const t=performance.now();await window.__review.selectTrack('site:188666117');const switchMs=performance.now()-t;p.pause();return {samples,switchMs,canvases:document.querySelectorAll('#stage canvas').length};
},playerURL);await writeFile(`${out}/speed-${label}.json`,JSON.stringify(report,null,2)+'\n');console.log(report);
}finally{await browser.close();}
