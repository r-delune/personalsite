// Verifies inscription routes.
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
const browser=await launchVisualBrowser(),results=[];
await mkdir('artifacts/inscriptions/routes',{recursive:true});
try {
 for(const width of [1440,465,375]) {
  const page=await browser.newPage({viewport:{width,height:850}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(labUrl+'/');await page.waitForFunction(()=>window.__stageReady);
  await page.evaluate(async()=>{
   const {initStage}=await import('/src/components/stage/runtime.ts');const {stageWriter}=await import('/src/lib/stage-bridge.ts');
   window.__routeStage={controller:await initStage(),writer:stageWriter};
   const ui=await import('/src/lib/ui-mode.ts');window.__routeStage.ui=ui;
   let t=0;stageWriter.position(()=>t);window.__routeStage.timer=setInterval(()=>{t+=.05;stageWriter.transport('playing',t,180);},50);
   stageWriter.item('inscription-route-check','track',180);stageWriter.ui('listen');stageWriter.route('home');document.documentElement.dataset.ui='listen';
  });
  await page.waitForTimeout(1800);
  await page.evaluate(()=>window.__routeStage.controller.inscribe('Ehten',{debug:true}));await page.waitForTimeout(2600);
  const home=await page.evaluate(()=>window.__routeStage.controller.inspect().inscription);
  await page.screenshot({path:`artifacts/inscriptions/routes/home-${width}.png`});
  assert.ok(home.active,`home${width} must find free sky`);
  await page.evaluate(()=>window.__routeStage.ui.enterPlayMode());await page.waitForTimeout(2400);
  await page.evaluate(()=>window.__routeStage.controller.inscribe('Ehten',{debug:true}));await page.waitForTimeout(2600);
  const fullscreen=await page.evaluate(()=>window.__routeStage.controller.inspect().inscription);
  await page.screenshot({path:`artifacts/inscriptions/routes/fullscreen-${width}.png`});
  assert.ok(fullscreen.active,`fullscreen${width} must find free sky`);
  await page.evaluate(()=>window.__routeStage.ui.exitPlayMode());await page.waitForTimeout(2000);
  await page.evaluate(()=>window.__routeStage.controller.inscribe('Ehten'));await page.waitForTimeout(2300);
  await page.evaluate(()=>document.querySelector('#mobile-menu').showModal());await page.waitForTimeout(150);
  const menu=await page.evaluate(()=>window.__routeStage.controller.inspect().inscription);
  await page.screenshot({path:`artifacts/inscriptions/routes/menu-${width}.png`});
  assert.equal(menu.active,false,'opening a menu immediately clears the word');
  results.push({width,home,fullscreen,menu,errors});await page.close();
 }
}finally{await browser.close();await writeFile('artifacts/inscriptions/routes/verification.json',JSON.stringify(results,null,2));}
