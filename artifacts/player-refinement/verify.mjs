// CSS layout isolation: representative player markup; does not test playback.
import assert from 'node:assert/strict';
import {launchVisualBrowser} from '../../scripts/visual-browser.mjs';
const browser=await launchVisualBrowser();
try {
 for(const width of [1440,900,393]) {
 const page=await browser.newPage({viewport:{width,height:1000}});
 await page.goto('http://127.0.0.1:4360/music/anna-doni');
 await page.waitForTimeout(1200);
 await page.evaluate(()=>{
 const artwork=document.querySelector('main img')?.getAttribute('src')||'';
 document.body.insertAdjacentHTML('beforeend',`<div class="player capsule"><div class="player-meta"><a class="player-art"><img src="${artwork}"></a><a class="player-text"><span class="player-title">Caravaning</span><span class="player-artist">roam</span></a></div><div class="transport"><button class="icon-btn" aria-label="Previous track">‹</button><button class="play-btn play-toggle" aria-label="Pause">Ⅱ</button><button class="icon-btn" aria-label="Next track">›</button></div><div class="player-progress"><span class="t">1:01</span><div class="progress"><span class="progress-track"><span class="progress-fill" style="--p:35%"></span></span><input type="range" aria-label="Playback position"></div><span class="t t-end">2:52</span></div><div class="player-tools"><div class="volume-control"><button class="icon-btn">♪</button></div><button class="icon-btn focus-btn" aria-label="Play mode">⤢</button></div></div>`);
 });
 await page.waitForTimeout(1000);
 const player=page.locator('.player.capsule');
 const before=await player.boundingBox();
 await player.hover();
 await page.waitForTimeout(400);
 const after=await player.boundingBox();
 assert.equal(before.width,after.width);
 const result=await player.evaluate(el=>({radius:getComputedStyle(el).borderRadius,overflow:document.documentElement.scrollWidth>innerWidth,buttons:[...el.querySelectorAll('.play-toggle,.focus-btn')].map(b=>({label:b.getAttribute('aria-label'),width:b.getBoundingClientRect().width,height:b.getBoundingClientRect().height})),bg:getComputedStyle(el.querySelector('.play-toggle')).backgroundColor}));
 assert.equal(result.radius,'0px');assert.equal(result.overflow,false);
 assert.ok(result.buttons.every(b=>b.width>=44&&b.height>=44));
 console.log(width,result);
 await page.screenshot({path:`artifacts/player-refinement/player-${width}.png`});
 await page.close();
 }
}finally{await browser.close();}
