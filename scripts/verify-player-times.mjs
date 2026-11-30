// Verifies player times.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';

const browser=await launchVisualBrowser(), results=[];
try {
  for(const width of [1440,393]) {
    const page=await browser.newPage({viewport:{width,height:900}});
    await page.goto(`${labUrl}/music`);
    for(const duration of [4214.360775,180]) {
      await page.evaluate(async duration=>{
        const p=await import('/src/lib/player.ts');
        p.registerDevMedia({id:'time-layout',kind:'mix',title:'Time layout',artist:'Roam',src:'/__local-media/ROAM_MIX_2026.mp3',duration,artwork:'/artwork/mixes/roam-mix-2026.svg',href:'/mixes/roam-mix-2026'});
        // Layout isolation: use the native player's store without fetching audio.
        p.$player.set({...p.$player.get(),id:'time-layout',duration,time:duration>=3600?3901:61,phase:'paused',playing:false});
      },duration);
      await page.waitForTimeout(300);
      const check=await page.locator('.player-progress .t').first().evaluate(el=>{
        const s=getComputedStyle(el),r=el.getBoundingClientRect();
        const range=document.createRange();range.selectNodeContents(el);
        return {text:el.textContent,whiteSpace:s.whiteSpace,numeric:s.fontVariantNumeric,minWidth:s.minWidth,width:r.width,lines:range.getClientRects().length,visible:s.display!=='none',overflow:document.documentElement.scrollWidth>innerWidth};
      });
      assert.equal(check.whiteSpace,'nowrap');assert.equal(check.numeric,'tabular-nums');assert.equal(check.overflow,false);
      if(check.visible) assert.equal(check.lines,1);
      assert.equal(check.text,duration>=3600?'1:05:01':'1:01');
      results.push({viewport:width,duration,...check});
      await page.screenshot({path:`artifacts/tempo-duration/time-${width}-${duration>=3600?'hour':'short'}.png`});
      if(width<768) {
        await page.evaluate(async()=>{const ui=await import('/src/lib/ui-mode.ts');ui.enterPlayMode();});
        await page.waitForFunction(()=>document.documentElement.dataset.ui==='storyboard');
        await page.waitForTimeout(2600);
        await page.evaluate(async()=>{const ui=await import('/src/lib/ui-mode.ts');ui.wakeHud();});
        const hud=await page.locator('.play-hud-time').evaluate(el=>({text:el.textContent,whiteSpace:getComputedStyle(el).whiteSpace,numeric:getComputedStyle(el).fontVariantNumeric,width:el.getBoundingClientRect().width}));
        assert.equal(hud.whiteSpace,'nowrap');assert.equal(hud.numeric,'tabular-nums');assert.ok(hud.width<width);
        assert.ok(hud.text.includes(duration>=3600?'1:10:14':'3:00'));
        await page.screenshot({path:`artifacts/tempo-duration/time-${width}-${duration>=3600?'hour':'short'}-hud.png`});
        await page.evaluate(async()=>{const ui=await import('/src/lib/ui-mode.ts');ui.exitPlayMode();});
        results.at(-1).hud=hud;
      }
    }
    await page.close();
  }
  assert.ok(parseFloat(results[0].minWidth)>parseFloat(results[1].minWidth));
  await writeFile('artifacts/tempo-duration/player-times.json',JSON.stringify(results,null,2));
  console.log(results);
} finally {await browser.close();}
