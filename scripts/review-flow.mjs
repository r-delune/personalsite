// Plan H review stop: native-time comparisons and production-shader probes.
import assert from 'node:assert/strict';
import {mkdir,writeFile,mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {loadEnv} from 'vite';
import {lookReferences,openReference} from './look-support.mjs';
import {launchVisualBrowser} from './visual-browser.mjs';
import {lookMetrics} from './look-metrics.mjs';
const exec=promisify(execFile),out='.local-tracks/flow-review';
await mkdir(out,{recursive:true});
const refs=await lookReferences();let browser=await launchVisualBrowser();
const report={method:'Real production shaders; native clock, offline score, seed 26. Clips are 15 seconds at 12 captured fps with 60 Hz simulation. Continuity uses 2000 stratified GPU particle IDs, fixed camera, 60 Hz over all of Outhere. GPU timing reports this device, not an M1 certification.',checks:[],clips:[],errors:[]};
try{Object.assign(report,JSON.parse(await readFile(`${out}/report.json`,'utf8')));}catch(e){if(e.code!=='ENOENT')throw e;}
if(process.argv.includes('--verify'))report.checks=[];
const save=()=>writeFile(`${out}/report.json`,JSON.stringify(report,null,2)+'\n');
try {
 if(process.argv.includes('--verify')){
  const ref=refs.find(r=>r.slug==='outhere');
  for(const flow of [0,1]){
   const h=await openReference(browser,ref,{look:1,flow,ember:1,fixed:true,width:1200,height:900});await h.seek(0);
   const result=await h.page.evaluate(async duration=>{
    const {detectMotion}=await import('/scripts/continuity-detector.mjs');
    const l=window.__lab,c=l.controller,flags=[],velocities=[];let chunk=[],samples=0,ringSamples=0,ringMin=Infinity,ringMax=0;
    for(let i=0;i<Math.floor(duration*60);i++){
     l.state.pos=i/60;l.writer.transport('playing',l.state.pos,duration);
     const s=c.continuityFrame({dt:1/60,render:false,uniforms:{uRingAlpha:.2}});
     const pixels=Float32Array.from(s.pixels);
     chunk.push({dt:1/60,time:l.state.pos,hit:s.hit,pixels});samples++;
     // Undo projection and ring tilt; vertical thickness is at most .0042.
     for(let j=1600;j<2000;j++)if(pixels[j*4+2]>.004){
      const x=(pixels[j*4]/1200*2-1)*(1200/900),y=1-pixels[j*4+1]/900*2;
      const dx=(x-s.camera[0])/s.camera[2],dy=(y-s.camera[1])/s.camera[2];
      const rx=Math.cos(2.32)*dx+Math.sin(2.32)*dy,ry=(-Math.sin(2.32)*dx+Math.cos(2.32)*dy)/.2;
      const r=Math.hypot(rx,ry);ringMin=Math.min(ringMin,r);ringMax=Math.max(ringMax,r);ringSamples++;
     }
     if(chunk.length===122||i===Math.floor(duration*60)-1){
      const d=detectMotion(chunk,{height:900});
      flags.push(...d.flags.slice(0,10).map(f=>({...f,time:chunk[f.frame].time})));
      velocities.push(...d.velocityFlags.slice(0,10).map(f=>({...f,time:chunk[f.frame].time})));
      chunk=chunk.slice(-2);
     }
    }
    return {samples,flags,velocityFlags:velocities,ringSamples,ringMin,ringMax};
   },ref.duration);
   report.checks.push({name:'whole-song continuity',flow,...result});report.errors.push(...h.errors);await save();
   assert.equal(result.flags.length,0,'position discontinuities');assert.equal(result.velocityFlags.length,0,'velocity discontinuities');
   assert(result.ringSamples>0&&result.ringMin>1.35&&result.ringMax<1.68,'ring remains inside its bands, including vertical thickness');
   console.log('continuity',flow,result.samples,result.flags.length,result.velocityFlags.length,'ring',result.ringMin,result.ringMax);
   await h.context.close();
  }
  for(const options of [{name:'phone',width:390,height:844},{name:'reduced motion',width:1280,height:720,reduced:true}]){
   const h=await openReference(browser,ref,{look:1,flow:1,ember:1,...options});await h.seek(60);const a=(await h.frame()).inspect.uniforms;
   await h.seek(75);const b=(await h.frame()).inspect.uniforms;
   if(options.reduced)for(const key of ['uFlow','uFlowRate','uSpin','uDrift','uTwinkle','uPulse','uLifeTime','uOrbit']){assert.equal(a[key],0,key);assert.equal(b[key],0,key);}
   else assert.equal(a.uFlowOctaves,3);
   await h.page.screenshot({path:`${out}/${options.reduced?'reduced':'phone'}.png`});
   report.checks.push({name:options.name,passed:true});report.errors.push(...h.errors);await h.context.close();await save();
  }
 }
 if(process.argv.includes('--cost')){
  const h=await openReference(browser,refs.find(r=>r.slug==='outhere'),{look:1,flow:1,ember:1,fixed:true,width:1527,height:851,dpr:2});await h.seek(65);
  const device=await h.page.evaluate(()=>{const gl=document.querySelector('#stage canvas').getContext('webgl2'),e=gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);});
  const samples=[];
  for(let round=0;round<4;round++)for(const mode of round%2?[1,0]:[0,1]){
   const result=await h.page.evaluate(async mode=>{
    const c=window.__lab.controller,raw=[];let serial=-1,start=performance.now(),last=start,stats;
    while(performance.now()-start<3000){await new Promise(requestAnimationFrame);const now=performance.now();c.continuityFrame({dt:(now-last)/1000,readback:false,uniforms:{uFlowEnabled:mode}});stats=c.inspect().probe;if(now-start>1000&&stats.serial!==serial&&stats.gpu!==null)raw.push(stats.gpu);serial=stats.serial;last=now;}
    raw.sort((a,b)=>a-b);return {median:raw.length?raw[Math.floor(raw.length/2)]:null,samples:raw.length,calls:stats.calls};
   },mode);samples.push({round,mode,...result});console.log('cost',round,mode,result.median);
  }
  const pairedDeltas=Array.from({length:4},(_,round)=>{
   const before=samples.find(s=>s.round===round&&s.mode===0),after=samples.find(s=>s.round===round&&s.mode===1);
   return before.median!==null&&after.median!==null?after.median-before.median:null;
  });
  const sorted=pairedDeltas.filter(d=>d!==null).sort((a,b)=>a-b);
  report.cost={device,samples,pairedDeltas,medianDelta:sorted.length===4?(sorted[1]+sorted[2])/2:null,withinBudget:sorted.length===4&&sorted.every(d=>d<=.6)};
  report.errors.push(...h.errors);await h.context.close();await save();
 }
 if(process.argv.includes('--clips')){
  const directory=loadEnv('development',process.cwd(),'LOCAL_TRACKS_DIR').LOCAL_TRACKS_DIR;
  for(const window of [{slug:'outhere',at:0},{slug:'outhere',at:60},{slug:'rathmore-lawn',at:30}]){
   const only=process.argv.find(a=>a.startsWith('--window='))?.slice(9);if(only&&only!==`${window.slug}:${window.at}`)continue;
   if(window.slug==='rathmore-lawn'&&report.audioIdentityReview&&report.audioIdentityReview.status!=='confirmed')throw Error('Rathmore recording identity is disputed. Confirm the intended recording before exporting another labelled comparison.');
   const ref=refs.find(r=>r.slug===window.slug),parts=[];
   for(const flow of [0,1]){
    const path=`${out}/${window.slug}-${window.at}-${flow?'flow':'baseline'}.mp4`;
    if(process.argv.includes('--reuse')||!flow&&process.argv.includes('--reuse-baseline'))try{await readFile(path);parts.push(path);continue;}catch(e){if(e.code!=='ENOENT')throw e;}
    await browser.close();browser=await launchVisualBrowser();
    const h=await openReference(browser,ref,{look:1,flow,ember:1,width:960,height:720}),cdp=await h.context.newCDPSession(h.page);
    const folder=await mkdtemp(join(tmpdir(),'flow-frames-'));
    try {
     await h.seek(window.at);
     if(ref.slug==='rathmore-lawn'){
      const state=await h.frame(),metrics=await lookMetrics(await h.page.locator('#stage canvas').screenshot(),state.disc,ref.story.palette);
      assert(metrics.regions.disc.mean>.008,'Rathmore quiet globe must remain visibly lit');
      report.checks=report.checks.filter(c=>!(c.name==='quiet-section visibility'&&c.flow===flow));
      report.checks.push({name:'quiet-section visibility',track:ref.slug,flow,time:window.at,discMean:metrics.regions.disc.mean,minimum:.008,passed:true});
     }
     for(let i=0;i<180;i++){
      if(i)await h.advance(1/12);
      const shot=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:94,fromSurface:true});
      await writeFile(join(folder,`${String(i).padStart(3,'0')}.jpg`),Buffer.from(shot.data,'base64'));
     }
     await exec('ffmpeg',['-v','error','-y','-framerate','12','-i',join(folder,'%03d.jpg'),'-t','15','-c:v','libx264','-crf','20','-preset','veryfast','-pix_fmt','yuv420p',path]);
     parts.push(path);report.errors.push(...h.errors);console.log('clip',path);
    }finally{await rm(folder,{recursive:true,force:true});await h.context.close();}
   }
   const path=`${out}/${window.slug}-${window.at}-comparison.mp4`,audio=ref.id.startsWith('local:')?join(directory,ref.audioRelativePath):ref.src;
   const graph="[0:v]drawtext=text='BASELINE':x=24:y=24:fontsize=24:fontcolor=white[a];[1:v]drawtext=text='FLOW':x=24:y=24:fontsize=24:fontcolor=white[b];[a][b]hstack=inputs=2[v]";
   await exec('ffmpeg',['-v','error','-y','-i',parts[0],'-i',parts[1],'-ss',String(window.at),'-i',audio,'-filter_complex',graph,'-map','[v]','-map','2:a:0','-t','15','-c:v','libx264','-preset','veryfast','-crf','20','-c:a','aac','-b:a','160k','-pix_fmt','yuv420p','-movflags','+faststart',path],{timeout:60000});
   report.clips=report.clips.filter(c=>c.slug!==window.slug||c.at!==window.at);
   report.clips.push({...window,seconds:15,fps:12,path,audio:'matched source'});await save();console.log('comparison',path);
  }
 }
}finally{await browser.close();await save();}
if(report.errors.length)throw Error(JSON.stringify(report.errors));
