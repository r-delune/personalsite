// Provides reproduce ui controls tooling.
import {launchVisualBrowser} from './visual-browser.mjs';
import {writeFile} from 'node:fs/promises';
const browser=await launchVisualBrowser();
try {
 const page=await browser.newPage({viewport:{width:465,height:890}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto('http://127.0.0.1:4362/');
 await page.getByRole('button',{name:/Listen to/}).waitFor();
 await page.getByRole('button',{name:/Listen to/}).click();
 await page.waitForFunction(()=>document.documentElement.dataset.phase==='playing');
 await page.locator('.focus-btn').click();await page.waitForTimeout(250);
 const expanded=await page.getAttribute('html','data-ui');
 await page.mouse.move(200,200);await page.waitForTimeout(250);
 const moved=await page.getAttribute('html','data-ui');
 await page.keyboard.press('Escape');
 await page.locator('.menu-trigger').click();await page.waitForTimeout(250);
 const menu=await page.locator('#mobile-menu').evaluate(e=>({open:e.open,rect:e.getBoundingClientRect().toJSON()}));
 await page.screenshot({path:'artifacts/ui-controls/menu-quick.png'});
 await writeFile('artifacts/ui-controls/quick-check.json',JSON.stringify({expanded,moved,menu,errors},null,2));
 console.log(JSON.stringify({expanded,moved,menuOpen:menu.open,errors}));
} finally {await browser.close();}
