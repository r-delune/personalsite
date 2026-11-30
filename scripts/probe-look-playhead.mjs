// Measures look playhead.
import{mkdir,writeFile}from'node:fs/promises';import{launchVisualBrowser,labUrl}from'./visual-browser.mjs';
const out=`artifacts/look/playhead-${new Date().toISOString().replace(/[:.]/g,'-')}`;await mkdir(out,{recursive:true});const b=await launchVisualBrowser(),p=await b.newPage({viewport:{width:1280,height:720}});try{
 await p.goto(labUrl+'/unreleased?look=1&debug=1');await p.locator('[data-track-id="local:eeb750dab338fee5a8bb3da9"]').first().click();
 await p.locator('.play-hud.is-on .orbit svg').waitFor({state:'visible',timeout:30000});
 await p.evaluate(async()=>{const u=performance.getEntriesByType('resource').filter(e=>new URL(e.name).pathname==='/src/lib/player.ts').at(-1).name;window.__p=await import(u);window.__p.pause();window.__p.seek(10);});
 await p.mouse.move(640,100);await p.waitForTimeout(800);
 const target=await p.evaluate(()=>{const svg=document.querySelector('.orbit svg'),point=svg.createSVGPoint();point.x=0;point.y=49;const actual=point.matrixTransform(svg.getScreenCTM());return{x:actual.x,y:actual.y,root:document.documentElement.dataset.ui,hud:document.querySelector('.play-hud').className,tag:document.elementFromPoint(actual.x,actual.y)?.tagName};});
 await p.mouse.move(target.x,target.y);await p.mouse.down();await p.waitForTimeout(50);await p.mouse.up();await p.waitForTimeout(500);
 const state=await p.evaluate(()=>window.__p.$player.get()),ticks=await p.locator('.orbit-hit').count(),result={target,state,ticks,expected:104.01955/4,passed:Math.abs(state.time-104.01955/4)<.5&&ticks===6};await p.screenshot({path:out+'/after.png'});await writeFile(out+'/summary.json',JSON.stringify(result,null,2)+'\n');console.log(result);if(!result.passed)process.exitCode=1;
}finally{await b.close();console.log(out);}
