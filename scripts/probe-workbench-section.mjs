// Measures workbench section.
import {mkdir,writeFile} from 'node:fs/promises';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
const phase=process.argv[2]??'before',out=`artifacts/plan29/workbench-regression/${phase}`;await mkdir(out,{recursive:true});
const browser=await launchVisualBrowser(),report={phase,server:labUrl,errors:[],samples:[]};
try{
 const context=await browser.newContext({viewport:{width:1527,height:851},deviceScaleFactor:2}),page=await context.newPage();
 page.on('pageerror',e=>report.errors.push(e.message));await page.routeWebSocket('**',s=>s.close());
 await page.goto(`${labUrl}/lab/weather?song=site%3A188666117&debug=1`,{waitUntil:'networkidle'});
 await page.waitForFunction(()=>window.__weatherWorkbench?.state().view?.title==='Cloud Again'&&!document.querySelector('#play').disabled);
 for(const at of [20,198,45]){
  await page.locator('#position').evaluate((input,at)=>{input.value=String(at);input.dispatchEvent(new Event('input',{bubbles:true}));},at);
  await page.waitForTimeout(900);
  const snapshot=await page.evaluate(()=>{
   const w=window.__weatherWorkbench,s=w.state(),c=w.controller,info=c.directorInfo();
   return {time:w.player.get().time,phase:w.player.get().phase,watching:s.watching,index:s.index,settings:s.settings,dataset:{...document.querySelector('#stage').dataset},inspect:c.inspect(),story:info.plan?.story?.title};
  });report.samples.push({requested:at,...snapshot});await page.screenshot({path:`${out}/${at}.png`});
 }
 console.log(JSON.stringify(report.samples.map(s=>({requested:s.requested,time:s.time,watching:s.watching,index:s.index,story:s.story,palette:s.inspect.palette,face:s.inspect.uniforms?.uFace,look:s.inspect.look.enabled,rendered:s.dataset.renderedTime,sampledSection:s.dataset.sampledSection,phase:s.phase})),null,2));
 await context.close();
}finally{await browser.close();await writeFile(`${out}/report.json`,JSON.stringify(report,null,2)+'\n');}
if(report.errors.length)process.exitCode=1;
