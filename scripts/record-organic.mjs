// Provides record organic tooling.
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const label=process.argv[2]||'after',out='artifacts/organic';
await mkdir(out+'/raw',{recursive:true});
const browser=await launchVisualBrowser(),results=[];
try {
 for(const scenario of ['quality','arrival']) {
  const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,recordVideo:{dir:out+'/raw',size:{width:1440,height:900}}});
  const created=Date.now(),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto(labUrl+'/sky');await page.locator('#stage.is-ready').waitFor();
  await page.addStyleTag({content:'.sky-panel,.sky-hint,.story-caption{display:none!important} #organic-label{position:fixed;left:24px;top:20px;color:#cbd0da;font:12px monospace;z-index:100;white-space:pre-line}'});
  await page.evaluate(async({scenario,label})=>{
    const urls=performance.getEntriesByType('resource').map(e=>e.name);
    const runtime=await import(urls.find(u=>/\/stage\/runtime\.ts(?:\?|$)/.test(u)));
    (await runtime.initStage())?.destroy();
    const T=await import(urls.find(u=>/\/three\.js(?:\?|$)/.test(u)));
    const {buildScene}=await import(urls.find(u=>/\/stage\/scene\.ts(?:\?|$)/.test(u)));
    const renderer=new T.WebGLRenderer({canvas:document.querySelector('#stage canvas'),antialias:false,preserveDrawingBuffer:true});
    renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.autoClear=false;
    const scene=buildScene(renderer,{mobile:false,seed:19}),u=scene.uniforms;
    scene.setSize(innerWidth,innerHeight,1);scene.setBloom(true);
    u.uCenter.value.set(0,-.08);u.uRadius.value=.74;u.uCalm.value=1;
    u.uSurfaceAlpha.value=.26;u.uRimAlpha.value=.62;u.uRimGain.value=1.3;u.uDustAlpha.value=.32;
    u.uAtmoIntensity.value=.3;u.uAtmoThick.value=.043;u.uDim.value=1;
    u.uAccent.value.set('#8c72c0');u.uAccent2.value.set('#d19061');
    if(u.uParticlePalette) {
      const hsl={h:0,s:0,l:0},sources=[u.uAccent.value,u.uAccent2.value];
      for(let i=0;i<4;i++) {
        sources[Math.floor(i/2)].getHSL(hsl,T.SRGBColorSpace);
        u.uParticlePalette.value[i].setHSL(hsl.h,Math.min(.55,hsl.s),Math.max(.2,Math.min(.75,hsl.l+(i%2?-.18:.08))),T.SRGBColorSpace);
      }
      u.uParticlePalette.value[4].copy(u.uMoon.value);
    }
    if(u.uParticleMode)u.uParticleMode.value=1;
    const title=document.createElement('div');title.id='organic-label';document.body.append(title);
    await scene.compile();
    if(scenario==='quality')scene.snapColour?.();
    const start=performance.now();let previous=start,frames=0,stats=[];
    function tick(now){
      const t=(now-start)/1000,dt=Math.min(.1,(now-previous)/1000);previous=now;
      const q=scenario==='quality'?(t<2?1:t<6?.5:1):1;
      const x=Math.max(0,Math.min(1,(t-2)/3)),colour=scenario==='quality'?.7:x*x*(3-2*x);
      u.uColour.value=colour;u.uDensity.value=.85;
      u.uSpin.value=t*.009;u.uDrift.value=t*.03;u.uTwinkle.value=t*1.1;u.uFlow.value=t;u.uPulse.value=t/5.2;
      u.uBands.value.set(.5,.5,.5,1);u.uJourney.value.set(.5,0,.65,1);
      u.uMarker.value.set(0,scenario==='arrival'&&t>2&&t<8?Math.sin((t-2)/6*Math.PI):0,0,0);
      if(u.uLifeTime)u.uLifeTime.value=t;
      scene.setQuality(q);scene.render(dt);
      const fade=u.uQualityFade?.value.toArray()??null;
      if(frames++%6===0)stats.push({t,q,draw:scene.drawQuality?.()??q,fade,gpu:scene.gpuMs()});
      title.textContent=`${label} · ${scenario==='quality'?'quality down at 2s, up at 6s':'colour arrival at 2s'}\n${t.toFixed(1)} s · requested quality ${q}`;
      if(t<10)requestAnimationFrame(tick);else {window.__organicDone={frames,stats};}
    }
    requestAnimationFrame(tick);
  },{scenario,label});
  const offset=(Date.now()-created)/1000;
  await page.waitForFunction(()=>window.__organicDone,null,{timeout:20000});
  const stats=await page.evaluate(()=>window.__organicDone);
  await page.screenshot({path:`${out}/${label}-${scenario}.jpg`,type:'jpeg',quality:90});
  if(errors.length)throw new Error(errors.join("\n"));
  const video=page.video();await page.close();await context.close();
  const raw=await video.path(),path=`${out}/${label}-${scenario}.mp4`;
  const converted=spawnSync('/usr/local/bin/ffmpeg',['-y','-loglevel','error','-ss',String(Math.max(0,offset-.15)),'-i',raw,'-t','10','-an','-c:v','libx264','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',path],{encoding:'utf8'});
  if(converted.status)throw new Error(converted.stderr);
  results.push({scenario,path,errors,...stats});
  console.log(JSON.stringify({label,scenario,errors,frames:stats.frames}));
 }
 await writeFile(`${out}/${label}-recordings.json`,JSON.stringify({note:'Controlled scene clock, identical seed, camera, palette and requests. Quality down at 2s, up at 6s; arrival advances the colour request from 2–5s. No audio is required for visual comparison.',results},null,2)+'\n');
}finally{await browser.close();}
