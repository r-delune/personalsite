import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';

// Exercise the real page, native player, focus handlers and dock. All image pairs
// come from one frozen render, so moving grains cannot masquerade as glyphs.
const tracks=JSON.parse(await readFile('src/fixtures/playable-tracks.json','utf8'));
const ehten=tracks.find(t=>t.title.toLowerCase()==='ehten');
const prior=tracks.find(t=>t.id!==ehten.id&&t.experience!=='av');
const scenarios=['browse-shuffle','browse-next','focus-change','idle-entry','exit-forming-key','exit-holding-esc','exit-travelling-pointer','seek-arrival'];
const root='.cache/arrivals',browser=await launchVisualBrowser(),report=[];
await mkdir(root,{recursive:true});
try {
 for(const phone of [false,true])for(const scenario of scenarios){
  if(process.env.ARRIVAL_SCENARIO&&!scenario.includes(process.env.ARRIVAL_SCENARIO))continue;
  const profile=phone?'phone':'desktop',dir=`${root}/${profile}-${scenario}`;
  await mkdir(dir,{recursive:true});
  const context=await browser.newContext({viewport:{width:phone?390:1280,height:phone?844:800},deviceScaleFactor:1,hasTouch:phone,isMobile:phone});
  const page=await context.newPage(),errors=[];
  await page.routeWebSocket('**',socket=>socket.close());
  page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(`${labUrl}/music?arrival-check=1&inscriptions=1&debug=1`,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.__arrivalStage?.arrivalProbe,{timeout:60000});
   await page.evaluate(async()=>{
    const url=performance.getEntriesByType('resource').map(e=>e.name).find(u=>new URL(u).pathname==='/src/lib/player.ts');
    window.__arrivalPlayer=await import(url);
    window.__arrivalUI=await import('/src/lib/ui-mode.ts');
   });
   await page.evaluate(async id=>{await window.__arrivalPlayer.playTrack(id);window.__arrivalPlayer.devAudioElement().muted=true;},prior.id);
   await page.waitForTimeout(700);
   if(scenario!=='browse-shuffle'&&scenario!=='browse-next'&&scenario!=='idle-entry'){
    await page.evaluate(()=>window.__arrivalUI.enterPlayMode());await page.waitForTimeout(1300);
   }
   await page.evaluate(async id=>{await window.__arrivalPlayer.playTrack(id);},ehten.id);
   if(scenario.startsWith('browse-')){
    if(scenario==='browse-shuffle')await page.getByRole('button',{name:'Shuffle: play another song'}).click();
    else {await page.locator('.dock-toggle').evaluate(el=>el.click());await page.locator('.player-dock [aria-label="Next track"]').evaluate(el=>el.click());}
   }
   if(scenario==='idle-entry'){
    // Use the idle-entry CSS path on both profiles; separately assert the phone
    // eligibility guard in the existing visuals-idle unit suite.
    await page.evaluate(()=>{document.documentElement.classList.add('visuals-drifting');window.__arrivalUI.enterPlayMode();});
   }
   if(scenario==='exit-travelling-pointer'){await page.waitForFunction(()=>document.documentElement.dataset.inscriptionPhase==='holding',{timeout:20000});await page.waitForTimeout(6500);}
   const samples=[],start=Date.now();let exited=false,seeked=false,returned=false,sawGlyphs=false;
   for(let i=0;i<=48;i++){
    const remaining=start+i*250-Date.now();if(remaining>0)await page.waitForTimeout(remaining);
    const phase=await page.evaluate(()=>document.documentElement.dataset.inscriptionPhase);
    const exitPhase=scenario.includes('forming')?'forming':scenario.includes('holding')?'holding':'travelling';
    if(scenario.startsWith('exit-')&&!exited&&phase===exitPhase&&(exitPhase!=='forming'||await page.evaluate(()=>window.__arrivalStage.inspect().inscription.age)>=.5)){
     if(scenario.endsWith('esc'))await page.keyboard.press('Escape');
     else if(scenario.endsWith('key'))await page.keyboard.press('f');
     else await page.locator('.play-hud-exit').click();
     exited=true;
    }
    if(scenario==='seek-arrival'&&i===8){await page.evaluate(()=>window.__arrivalPlayer.seek(24));seeked=true;}
    if(exited&&!returned&&i>=40){await page.evaluate(()=>window.__arrivalUI.enterPlayMode());returned=true;}
    const sample=await page.evaluate(async()=>{
     const c=window.__arrivalStage,pair=c.arrivalProbe(),inspect=c.inspect();
     const decode=async url=>{const img=new Image();img.src=url;await img.decode();const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);return{canvas,ctx,bytes:ctx.getImageData(0,0,img.width,img.height).data};};
     const a=await decode(pair.on),b=await decode(pair.off),w=a.canvas.width,h=a.canvas.height;
     const scaleX=w/innerWidth,scaleY=h/innerHeight,obstacles=[];
     for(const el of document.querySelectorAll('[data-stage-exclude],.play-hud-controls,.play-hud-exit,.play-hud-sky-title,.play-hud-time,.progress-hud,dialog[open]')){
      const style=getComputedStyle(el);if(el.closest('[inert]')||style.display==='none'||style.visibility==='hidden'||Number(style.opacity)<.1)continue;
      const r=el.getBoundingClientRect();obstacles.push({tag:el.tagName+'.'+el.className,x:r.x*scaleX,y:r.y*scaleY,w:r.width*scaleX,h:r.height*scaleY});
     }
     let glyphPixels=0,obstaclePixels=0;const box=[w,h,0,0],mask=new Uint8Array(w*h);
     for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const k=(y*w+x)*4,delta=Math.max(...[0,1,2].map(j=>Math.abs(a.bytes[k+j]-b.bytes[k+j])));
      if(delta<=2)continue;glyphPixels++;mask[y*w+x]=delta;box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],y);box[2]=Math.max(box[2],x);box[3]=Math.max(box[3],y);
      if(obstacles.some(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h))obstaclePixels++;
     }
     // Detect a sustained cut across a text block, rather than normal glyph strokes.
     let hardEdge=0;if(glyphPixels>20&&box[3]-box[1]>12&&box[2]-box[0]>12){
      for(let x=box[0]+1;x<=box[2];x++){let n=0;for(let y=box[1];y<=box[3];y++)if(Math.abs(mask[y*w+x]-mask[y*w+x-1])>32)n++;hardEdge=Math.max(hardEdge,n/(box[3]-box[1]+1));}
      for(let y=box[1]+1;y<=box[3];y++){let n=0;for(let x=box[0];x<=box[2];x++)if(Math.abs(mask[y*w+x]-mask[(y-1)*w+x])>32)n++;hardEdge=Math.max(hardEdge,n/(box[2]-box[0]+1));}
     }
     const spans=[...document.querySelectorAll('.dock-title>[data-dock-caption],.dock-title>.dock-outgoing')];
     return{ui:document.documentElement.dataset.ui,phase:document.documentElement.dataset.inscriptionPhase,alpha:inspect.uniforms.uInscriptionFade,glyphPixels,obstaclePixels,hardEdge,box,obstacles,dockVisible:spans.filter(el=>Number(getComputedStyle(el).opacity)>.15).length,outgoing:document.querySelectorAll('.dock-outgoing').length,snapshotInvariant:pair.snapshotInvariant,size:pair.size,on:pair.on,snapshot:pair.snapshot,rect:inspect.inscription.rect};
    });
    const {on,snapshot,...stats}=sample;samples.push({sample:i,at:i*.25,...stats});
    sawGlyphs ||= sample.glyphPixels>0;
    await writeFile(`${dir}/${String(i).padStart(2,'0')}-canvas.png`,Buffer.from(on.split(',')[1],'base64'));
    await page.screenshot({path:`${dir}/${String(i).padStart(2,'0')}-page.jpg`,type:'jpeg',quality:75});
    if(i===0||i===16||i===32)await writeFile(`${dir}/${String(i).padStart(2,'0')}-snapshot.png`,Buffer.from(snapshot.split(',')[1],'base64'));
    assert(sample.snapshotInvariant,'snapshot capture changed when inscriptions were disabled');
    if(sample.obstaclePixels)console.log(JSON.stringify(stats));
    assert.equal(sample.obstaclePixels,0,'glyph pixels crossed an obstacle');
    assert(sample.hardEdge<.9,'text block has a sustained hard edge');
    assert(sample.dockVisible<=1,'overlapping dock titles');
    if(sample.ui!=='storyboard')assert.equal(sample.glyphPixels,0,'glyph pixels in browse');
    if(returned&&i>=41)assert(['corner','caption'].includes(sample.phase),'focus return assembled title again');
   }
   report.push({profile,scenario,sawGlyphs,exited,returned,samples});
   assert(!scenario.startsWith('exit-')||exited,`never exercised requested exit phase`);
   assert(scenario!=='seek-arrival'||seeked);
   assert(scenario.startsWith('browse-')||scenario==='exit-forming-key'||sawGlyphs,'non-vacuous focus glyph check');
   assert.deepEqual(errors,[]);
   console.log(profile,scenario,'passed',samples.length,'samples');
  }finally{await context.close();}
 }
}finally{await browser.close();let previous=[];try{previous=JSON.parse(await readFile(`${root}/checks.json`,'utf8'));}catch{}const merged=[...previous.filter(r=>!report.some(n=>r.profile===n.profile&&r.scenario===n.scenario)),...report];await writeFile(`${root}/checks.json`,JSON.stringify(merged,null,2));}
