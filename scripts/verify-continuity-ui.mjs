// Verifies continuity ui.
import{readFile,writeFile}from'node:fs/promises';
import{launchVisualBrowser,labUrl}from'./visual-browser.mjs';
let browser;const result={};
try{
 browser=await launchVisualBrowser();const page=await browser.newPage({viewport:{width:1200,height:900}});await page.routeWebSocket('**',s=>s.close());
 await page.goto(`${labUrl}/lab?mock=0&debug=1&seed=26&quality=1&camera=fixed`);await page.waitForFunction(()=>window.__lab?.controller);
 await page.waitForTimeout(100);
 await page.getByRole('button',{name:'Mark jump (J)'}).waitFor({state:'visible'});
 const download=page.waitForEvent('download');await page.keyboard.press('j');
 const file=await download,capture=JSON.parse(await readFile(await file.path(),'utf8'));
 const winnerFields=capture.journal.fields.filter(f=>f.startsWith('winner.'));
 if(winnerFields.length!==12||!capture.screenshots.before.startsWith('data:image/png')||!capture.screenshots.after.startsWith('data:image/png'))throw Error('Incomplete mark-jump capture');
 result.capture={key:'J',button:true,rows:capture.journal.rows.length,winnerFields:winnerFields.length,sourceCodes:capture.journal.sourceCodes,screenshotPair:true};
 await page.evaluate(()=>{const l=window.__lab;l.state.playing=false;l.state.phase='playing';l.state.pos=80;l.writer.transport('playing',80,l.state.duration);l.writer.ui('storyboard');});
 await page.evaluate(()=>window.__lab.controller.refreshMusicData());
 await page.evaluate(()=>window.__lab.writer.motion(true,false));await page.waitForTimeout(150);
 const reduced=await page.evaluate(()=>{
  const l=window.__lab,a=l.controller.continuityFrame({dt:0,render:true});l.state.pos+=1;
  const b=l.controller.continuityFrame({dt:0,render:true});let visible=0,maxPosition=0;
  for(let i=0;i<a.pixels.length;i+=4)if(a.pixels[i+2]>.004&&b.pixels[i+2]>.004){visible++;maxPosition=Math.max(maxPosition,Math.hypot(a.pixels[i]-b.pixels[i],a.pixels[i+1]-b.pixels[i+1]));}
  return{visible,maxPosition};
 });
 if(reduced.visible===0||reduced.maxPosition!==0)throw Error(`Reduced-motion still failed: ${JSON.stringify(reduced)}`);
 result.reducedMotion=reduced;result.errors=[];
}catch(e){result.errors=[String(e)];process.exitCode=1;}
finally{await browser?.close();await writeFile(`artifacts/continuity/ui-${Date.now()}.json`,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));}
