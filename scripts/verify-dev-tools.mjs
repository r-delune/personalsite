// Read-only UI regression: no authoring, album or publication POST is allowed.
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
const out='artifacts/plan31/particles';await mkdir(out,{recursive:true});
const browser=await launchVisualBrowser(),report={checks:[],errors:[],posts:[]};
try{
 const page=await browser.newPage({viewport:{width:1280,height:850}});page.setDefaultTimeout(60000);
 page.on('pageerror',error=>report.errors.push(error.message));
 await page.route('**/*',route=>{if(route.request().method()==='POST'){report.posts.push(route.request().url());return route.abort();}return route.continue();});
 await page.goto(`${labUrl}/worksheet?album=vu`);await page.waitForFunction(()=>document.querySelector('#album-head h2')?.textContent==='Vũ');
 assert.equal(await page.locator('.dev-bar [aria-current=page]').innerText(),'Worksheet');report.checks.push('album=vu opens Vũ and highlights Worksheet');
 const tune=await page.locator('#rows li.tune').first().getAttribute('data-id');assert(tune);
 await page.goto(`${labUrl}/worksheet?tune=${encodeURIComponent(tune)}`);await page.locator('#rows li.is-open .checklist').waitFor({state:'visible'});
 assert.equal(await page.locator('#rows li.is-open').getAttribute('data-id'),tune);report.checks.push('tune link opens its checklist');
 for(const path of ['/albums?album=vu','/unreleased?album=vu']){await page.goto(labUrl+path);assert.equal(new URL(page.url()).pathname,'/worksheet');assert.equal(new URL(page.url()).searchParams.get('album'),'vu');report.checks.push(`${path} redirects to worksheet with album`);}
 await page.goto(`${labUrl}/lab/weather?song=site%3A188666117&rain=particles`);
 await page.waitForFunction(()=>document.querySelector('#save-context')?.textContent?.includes('Cloud Again'));
 assert.equal(await page.locator('#particle-amount').inputValue(),'0.6');
 await page.locator('#particle-amount').evaluate(input=>{input.value='.7';input.dispatchEvent(new Event('input',{bubbles:true}));});
 assert.match(await page.locator('#feedback').innerText(),/Particle preview/);
 report.checks.push('particle controls load authored rain and preview without saving');
 await page.locator('[data-particle-auto=backlight]').uncheck();assert.equal(await page.locator('[data-particle=backlight]').isEnabled(),true);
 await page.screenshot({path:`${out}/workbench-desktop.png`});
 await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'2 · Look',exact:true}).click();
 await page.locator('#particle-controls').scrollIntoViewIfNeeded();assert.equal(await page.locator('#particle-amount').isVisible(),true);
 await page.screenshot({path:`${out}/workbench-phone.png`});report.checks.push('particle controls remain reachable at 390 px');
 assert.deepEqual(report.posts,[]);assert.deepEqual(report.errors,[]);
}catch(error){report.errors.push(String(error));throw error;}finally{await browser.close();await writeFile(`${out}/dev-tools.json`,JSON.stringify(report,null,2));}
console.log(JSON.stringify(report));
