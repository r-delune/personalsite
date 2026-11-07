// Regression check against the actual player and rendered frame, not just a sampler.
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
const label=process.argv.find(a=>a.startsWith('--label='))?.slice(8)??'seeks';if(!/^[\w-]+$/.test(label))throw Error('Invalid label');
const out=`artifacts/look/${label}-${new Date().toISOString().replace(/[:.]/g,'-')}`;await mkdir(out,{recursive:true});
const {prepareSectionLooks,sectionLookAt}=await import('../src/components/stage/section-look.ts');
const manifest=JSON.parse(await readFile('.local-tracks/manifest.json','utf8')),entry=manifest.entries.eeb750dab338fee5a8bb3da9,story=JSON.parse(await readFile(`.local-tracks/data/${entry.key}/storyboard.json`,'utf8')),plan=prepareSectionLooks(story);
const b=await launchVisualBrowser(),report={cases:[],errors:[],method:'Actual app player, bridge and renderer. Capture dataset written after built.render plus the canvas frame; assertions use final rendered uniforms and frame time.'};
try{for(const reduced of process.argv.includes('--short')?[true]:[false,true])for(const mobile of process.argv.includes('--short')?[false]:[false,true]){
 const context=await b.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:800},reducedMotion:reduced?'reduce':'no-preference'}),page=await context.newPage();
 page.on('pageerror',e=>report.errors.push(e.message));await page.routeWebSocket('**',s=>s.close());
 await page.goto(`${labUrl}/unreleased?track=local%3Aeeb750dab338fee5a8bb3da9&demo=1&debug=1&look=${process.argv.includes('--look=1')?'1':'0'}`);
 await page.evaluate(async()=>{
  const resource=path=>performance.getEntriesByType('resource').find(e=>new URL(e.name).pathname===path)?.name;
  // Match Vite's timestamped URL exactly: importing the bare path can create
  // a second player/store/renderer after HMR edits.
  const playerURL=resource('/src/lib/player.ts');if(!playerURL)throw Error('App player module was not loaded');
  window.__p=await import(playerURL);
  const loader=await(await fetch('/src/components/stage/loader.ts')).text();
  const runtimeURL=resource('/src/components/stage/runtime.ts')??loader.match(/['"]([^'"]*\/src\/components\/stage\/runtime\.ts[^'"]*)['"]/)?.[1];
  if(!runtimeURL)throw Error('Cannot resolve app stage module');
  window.__c=await(await import(runtimeURL)).initStage();
 });
 await page.waitForFunction(()=>window.__p.currentTrack()?.id==='local:eeb750dab338fee5a8bb3da9');
 await page.evaluate(()=>{if(!window.__p.$player.get().playing)window.__p.toggle();});await page.waitForTimeout(1100);await page.evaluate(()=>window.__p.pause());
 for(const phase of process.argv.includes('--short')?['paused']:['paused','playing'])for(const time of process.argv.includes('--short')?[0,4,8,16]:[0,4,8,16,39.956748,64,80,96]){
  await page.evaluate(({time,phase})=>{window.__p.pause();window.__p.seek(time);if(phase==='playing')window.__p.toggle();},{time,phase});await page.waitForTimeout(850);
  const {state,requested}=await page.evaluate(()=>({state:{...document.querySelector('#stage').dataset},requested:window.__p.$player.get().time})),file=`${mobile?'phone':'desktop'}-${reduced?'reduced':'motion'}-${phase}-${time}.png`;
  await page.locator('#stage canvas').screenshot({path:`${out}/${file}`});
  report.cases.push({mobile,reduced,phase,time,requested,state,file});
  if(phase==='paused'&&state.renderedTime!==undefined&&Math.abs(Number(state.renderedTime)-requested)>.05)report.errors.push(`stale rendered time ${time}: ${state.renderedTime} vs ${requested}`);
  if(phase==='paused'){const expected=sectionLookAt(plan,requested);if(Math.abs(Number(state.sectionLook?.split(',')[2])-expected.glow)>.003)report.errors.push(`wrong displayed glow at ${time}: ${state.sectionLook} expected ${expected.glow}`);}
  console.log(`${label} ${mobile?'phone':'desktop'} reduced=${reduced} ${phase} ${time}: ${state.sectionLook}`);
 }
 await page.evaluate(()=>window.__p.pause());await page.getByRole('button',{name:'Back to track list',exact:true}).click();await page.waitForTimeout(350);await page.getByRole('button',{name:'Visuals ↗',exact:true}).click();await page.waitForTimeout(850);
 await page.setViewportSize(mobile?{width:430,height:932}:{width:1527,height:851});await page.waitForTimeout(500);
 await page.evaluate(()=>window.__c.continuityFrame({dt:1/60,quality:.5,render:true,readback:false}));
 report.cases.push({mobile,reduced,action:'reentry-resize-quality',state:await page.locator('#stage').evaluate(e=>({...e.dataset}))});
 await context.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2)+'\n');
}}finally{await b.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2)+'\n');console.log(out);}
if(report.errors.length)process.exitCode=1;
