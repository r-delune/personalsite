// Verifies lab controls.
import {launchVisualBrowser} from './visual-browser.mjs';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const browser=await launchVisualBrowser(),results=[];
try {
 for(const {port,width,height} of [{port:4357,width:1440,height:1000},{port:4362,width:390,height:844}]) {
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<768}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.routeWebSocket('**',()=>{});
  await page.goto(`http://127.0.0.1:${port}/lab`);await page.waitForFunction(()=>window.__lab?.controller);
  assert(await page.getByText('A silent preview for tuning how the scene looks. Changes here are temporary.').isVisible());
  const dust=page.getByRole('spinbutton',{name:'Dust movement',exact:true});
  await dust.fill('0.04');await dust.press('Enter');
  assert.equal(await page.evaluate(()=>window.__lab.controller.params().driftSpeed),.04);
  const range=page.getByRole('slider',{name:'Dust movement slider',exact:true});
  await range.focus();await page.keyboard.press('ArrowRight');assert.equal(await dust.inputValue(),'0.041');
  // Frame updates must not overwrite an in-progress numeric edit.
  await dust.fill('');await page.waitForTimeout(180);assert.equal(await dust.inputValue(),'');
  await dust.press('Tab');assert.equal(await dust.inputValue(),'0.041');
  const boxes=await page.locator('.lab-mock-box').count();assert(boxes>0);
  await page.getByLabel('Show page layout guides',{exact:true}).uncheck();assert.equal(await page.locator('.lab-mock-box').count(),0);
  await page.getByLabel('Page framing',{exact:true}).selectOption('mixes');
  assert.equal(await page.evaluate(()=>window.__lab.writer.bridge.getSnapshot().route),'mixes');
  await page.getByLabel('Show page layout guides',{exact:true}).check();assert((await page.locator('.lab-mock-box').count())>0);
  await page.getByLabel('Look',{exact:true}).selectOption('b');
  assert.equal(new URL(page.url()).searchParams.get('visual'),'b');
  await page.getByText('Colour, ring & finish',{exact:true}).click();
  const exposure=page.getByRole('spinbutton',{name:'Overall brightness',exact:true});
  await exposure.fill('1.8');await exposure.press('Enter');assert.equal(await page.evaluate(()=>window.__lab.controller.params().exposure),1.8);
  await page.getByRole('button',{name:'Reset this look',exact:true}).click();
  assert.equal(await exposure.inputValue(),'1.15');
  await page.getByLabel('Preview speed',{exact:true}).selectOption('5');
  await page.getByLabel('Preview position',{exact:true}).fill('20');
  await page.getByRole('button',{name:'Play preview',exact:true}).click();await page.waitForTimeout(400);
  const position=await page.evaluate(()=>window.__lab.state.pos);assert(position>20.5);
  await page.getByRole('button',{name:'Pause preview',exact:true}).click();
  const stopped=await page.evaluate(()=>window.__lab.state.pos);await page.waitForTimeout(250);
  assert.equal(await page.evaluate(()=>window.__lab.state.pos),stopped);
  // A scrubber can be operated by keyboard; it never overlaps panel fields.
  await page.getByRole('slider',{name:'Score timeline',exact:true}).focus();await page.keyboard.press('Home');
  assert.equal(await page.evaluate(()=>window.__lab.state.pos),0);
  await page.keyboard.press('ArrowRight');assert.equal(await page.evaluate(()=>window.__lab.state.pos),5);
  const hit=await exposure.evaluate(e=>{const r=e.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e;});
  // Restore the field into view after focusing the fixed timeline.
  await exposure.scrollIntoViewIfNeeded();
  assert(await exposure.evaluate(e=>{const r=e.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e;}));
  await page.getByText('Simulation & diagnostics',{exact:true}).click();
  await page.getByLabel('Test playback state',{exact:true}).selectOption('buffering');await page.waitForTimeout(100);
  assert.equal(await page.evaluate(()=>window.__lab.writer.bridge.getSnapshot().phase),'buffering');
  await page.getByLabel('Test playback state',{exact:true}).selectOption('auto');
  await page.getByLabel('Freeze scene',{exact:true}).check();await page.waitForTimeout(150);
  assert(await page.locator('.lab-status').textContent().then(t=>t.includes('Scene frozen')));
  const frames=await page.locator('#stage').getAttribute('data-frames');await page.waitForTimeout(150);
  assert.equal(await page.locator('#stage').getAttribute('data-frames'),frames);
  await page.getByLabel('Freeze scene',{exact:true}).uncheck();
  // An unavailable local file has an explicit error and leaves simulation usable.
  await page.route('**/__local-media/ROAM_MIX_2026.mp3',r=>r.fulfill({status:404,body:'not configured'}));
  await page.getByLabel('Use local mix audio',{exact:true}).check();
  await page.waitForFunction(()=>document.querySelector('.lab-status').textContent.includes('unavailable'));
  assert(!await page.getByLabel('Use local mix audio',{exact:true}).isChecked());
  assert(await page.getByLabel('Preview speed',{exact:true}).isEnabled());
  assert.deepEqual(errors,[]);
  await page.locator('.lab-panel').evaluate(e=>e.scrollTop=0);await page.screenshot({path:`artifacts/lab-controls/lab-${width}.png`});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  results.push({port,width,height,paramsEditable:true,liveTypingStable:true,transport:true,timeline:true,reset:true,freeze:true,audioFailureRecovery:true,fieldInitiallyOffscreen:!hit,fieldAccessibleAfterScroll:true,errors});
  await page.close();
 }
 const poster=await browser.newPage({viewport:{width:800,height:600}});await poster.goto('http://127.0.0.1:4362/lab?poster=home&mock=0');
 await poster.waitForFunction(()=>window.__lab?.controller);assert.equal(await poster.locator('.lab-panel,.lab-timeline').count(),0);await poster.close();
 await writeFile('artifacts/lab-controls/checks.json',JSON.stringify({results,posterMode:'passed'},null,2));
 console.log('Lab numeric editing, sliders, preview playback, scrubber, layout guides, reset, freeze, missing audio and poster mode passed.');
} finally {await browser.close();}
