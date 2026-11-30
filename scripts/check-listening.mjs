// Checks listening.
import { launchVisualBrowser, labUrl } from './visual-browser.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
const out='artifacts/listening-room';await mkdir(out,{recursive:true});
const browser=await launchVisualBrowser();const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(labUrl+'/music/anna-doni');await page.waitForTimeout(1800);
console.log('layout', await page.evaluate(()=>({title:document.title,tracks:document.querySelectorAll('.track-row').length,last:document.querySelector('.track-row:last-child')?.getBoundingClientRect().bottom,overflow:document.documentElement.scrollWidth>innerWidth})));
await page.locator('.track-row').first().click();await page.waitForTimeout(2000);
console.log('player',await page.evaluate(()=>({phase:document.documentElement.dataset.phase,mode:document.documentElement.dataset.ui,box:document.querySelector('.capsule')?.getBoundingClientRect().toJSON()})));
await page.screenshot({path:out+'/initial-desktop.jpg'});
await page.keyboard.press('f');await page.waitForTimeout(1700);await page.screenshot({path:out+'/initial-focus.jpg'});
console.log('focus',await page.evaluate(()=>({mode:document.documentElement.dataset.ui,inert:document.querySelector('main').inert})));
await page.keyboard.press('Escape');await page.waitForTimeout(400);
await page.mouse.click(1400,300);await page.waitForTimeout(1200);console.log('sky',page.url());
await page.setViewportSize({width:393,height:852});await page.goto(labUrl+'/music/anna-doni');await page.waitForTimeout(900);await page.locator('.track-row').first().click();await page.waitForTimeout(1000);await page.locator('.player-text').click();await page.waitForTimeout(300);console.log('sheet',await page.locator('.now-sheet').evaluate(e=>e.open));await page.screenshot({path:out+'/initial-phone-sheet.jpg'});
console.log('errors',errors);await writeFile(out+'/smoke.json',JSON.stringify({errors},null,2));await browser.close();
