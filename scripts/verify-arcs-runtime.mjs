// Verifies arcs runtime.
import{readFile,writeFile,mkdir}from'node:fs/promises';
import{launchVisualBrowser,labUrl}from'./visual-browser.mjs';
const story=JSON.parse(await readFile('public/data/storyboards/188470585.json','utf8'));
story.peakAt=story.arc.peak=10;story.signature='river';story.sections[0].rung=5;
const browser=await launchVisualBrowser(),page=await browser.newPage(),errors=[];
try{
 await page.routeWebSocket('**',s=>s.close());page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/data/storyboards/mix-roam-mix-2026.json',r=>r.fulfill({json:story}));
 await page.goto(labUrl+'/lab?mock=0&quality=1&inscriptions=0&ladder=1');
 await page.waitForFunction(()=>window.__lab?.controller?.continuityFrame);
 await page.evaluate(()=>{const l=window.__lab;l.state.playing=false;l.state.phase='playing';l.writer.ui('storyboard');l.writer.transport('playing',0,l.state.duration);});
 await page.evaluate(()=>window.__lab.controller.refreshMusicData());
 await page.waitForFunction(()=>window.__lab.controller.directorInfo().plan?.story.arc?.peak===10);
 const result=await page.evaluate(()=>{
  const l=window.__lab,c=l.controller;const run=end=>{let max=0;while(l.state.pos<end){l.state.pos+=1/60;l.writer.transport('playing',l.state.pos,l.state.duration);c.continuityFrame({dt:1/60,readback:false,render:false});max=Math.max(max,c.signatureInfo().amount);}return max;};
  l.state.pos=8;l.seek(8);const before=run(9.9),first=run(11),after=run(19);l.state.pos=8;l.seek(8);const replay=run(11);
  return{before,first,after,replay,once:before===0&&first>0&&replay===0};
 });
 if(!result.once||errors.length)throw Error(JSON.stringify({result,errors}));
 await mkdir('artifacts/arcs',{recursive:true});await writeFile('artifacts/arcs/runtime.json',JSON.stringify({result,errors},null,2)+'\n');console.log(JSON.stringify(result));
}finally{await browser.close();}
