// Verifies inscriptions.
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
const out='artifacts/inscriptions';await mkdir(out,{recursive:true});
const report={date:new Date().toISOString(),mode:'silent transport, real stage renderer',assertions:[],errors:[],captures:[]};
const browser=await launchVisualBrowser();
try {
 for(const [width,height,text,label] of [[1440,900,'Ehten','short-title'],[1440,900,'A long title that needs\ntwo lines in the sky','two-lines'],[1440,900,'Roam – Ehten','chapter'],[465,850,'Ehten','phone-465'],[375,812,'Ehten','phone-375']].filter(c=>!process.env.INSCRIPTION_CASES||process.env.INSCRIPTION_CASES.split(',').includes(c[3]))) {
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
  page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))report.errors.push(m.text());});
  await page.goto(`${labUrl}/lab?mock=0&score=0&phase=playing&play=1`);
  await page.waitForFunction(()=>window.__lab?.controller?.inspect&&window.__stageReady);
  await page.evaluate(()=>{window.__lab.writer.ui('storyboard');document.documentElement.dataset.ui='storyboard';document.querySelector('.lab-panel').style.visibility='hidden';document.querySelector('.lab-timeline').style.visibility='hidden';});
  await page.waitForTimeout(1800);
  await page.evaluate(async text=>{await window.__lab.controller.inscribe(text,{debug:true});},text);
  await page.waitForTimeout(2900);
  const active=await page.evaluate(()=>window.__lab.controller.inspect().inscription);
  report.assertions.push({label,...active});
  await page.screenshot({path:`${out}/${label}.png`});
  report.captures.push(`${label}.png`);
  assert.ok(active.active,`${label} must find free sky`);
  // Pause freezes word age; ordinary resume continues it.
  await page.evaluate(()=>{window.__lab.state.phase='paused';window.__lab.state.playing=false;});
  await page.waitForTimeout(100);const before=await page.evaluate(()=>window.__lab.controller.inspect().inscription.age);
  await page.waitForTimeout(500);const after=await page.evaluate(()=>window.__lab.controller.inspect().inscription.age);
  assert.equal(after,before,'pause freezes inscription');
  await page.evaluate(()=>{window.__lab.state.phase='playing';window.__lab.state.playing=true;});
  await page.waitForTimeout(300);assert.ok(await page.evaluate(()=>window.__lab.controller.inspect().inscription.age)>after);
  await page.evaluate(()=>window.__lab.seek(30));await page.waitForTimeout(900);
  assert.equal(await page.evaluate(()=>window.__lab.controller.inspect().inscription.active),false,'seek cancels without replay');
  // Record assembly through dissolve from the actual canvas.
  await page.evaluate(async text=>{
    const canvas=document.querySelector('#stage canvas'),chunks=[];
    const recorder=new MediaRecorder(canvas.captureStream(30),{mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:2000000});
    window.__inscriptionRecording={recorder,chunks};recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.start();
    await window.__lab.controller.inscribe(text,{debug:false});
  },text);
  await page.waitForTimeout(7900);
  const base64=await page.evaluate(()=>new Promise(resolve=>{const r=window.__inscriptionRecording;r.recorder.onstop=()=>{const f=new FileReader();f.onload=()=>resolve(f.result.split(',')[1]);f.readAsDataURL(new Blob(r.chunks,{type:'video/webm'}));};r.recorder.stop();}));
  await writeFile(`${out}/${label}.webm`,Buffer.from(base64,'base64'));report.captures.push(`${label}.webm`);
  await page.evaluate(()=>window.__lab.writer.motion(true,false));
  await page.evaluate(()=>window.__lab.controller.inscribe('Reduced motion'));
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(()=>window.__lab.controller.inspect().inscription.active),false,'reduced-motion fallback');
  await page.close();
 }
 report.assertions.push({test:'pause/resume, seek cancellation and reduced-motion fallback across all viewport captures',passed:true});
}finally{await browser.close();await writeFile(`${out}/verification.json`,JSON.stringify(report,null,2));}
if(report.errors.length)throw new Error(report.errors.join('\n'));
