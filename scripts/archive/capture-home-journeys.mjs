import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const out='artifacts/minimal-home';await mkdir(out,{recursive:true});
const tracks=JSON.parse(await readFile('src/fixtures/playable-tracks.json','utf8'));
const items=[...tracks.filter(t=>['Enrose','Damit'].includes(t.title)),{id:'mix:roam-mix-2026',title:"26'",duration:4214.360775}];
const browser=await launchVisualBrowser(),errors=[],captures=[];
try {
 for(const item of items) {
  const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto(labUrl+'/');await page.locator('#stage.is-ready').waitFor();
  await page.evaluate(async({id})=>{
    const resources=performance.getEntriesByType('resource').map(e=>e.name);
    const player=await import(resources.find(url=>/\/src\/lib\/player\.ts(?:\?|$)/.test(url)));
    const {stageWriter:w}=await import(resources.find(url=>/\/src\/lib\/stage-bridge\.ts(?:\?|$)/.test(url)));
    window.__capture={player,w};await player.playTrack(id,0);
  },item);
  await page.waitForFunction(()=>document.documentElement.dataset.phase==='playing');
  await page.waitForTimeout(6500);
  const story=JSON.parse(await readFile(`public/data/storyboards/${item.id.replace(/[^a-zA-Z0-9_-]/g,'-')}.json`,'utf8'));
  for(const [label,position] of [['05',item.duration*.05],['35',item.duration*.35],['peak',story.peakAt],['95',item.duration*.95]]) {
    await page.evaluate(position=>{
      const {player,w}=window.__capture;player.seek(position);w.position(()=>position);w.seek(position);
    },position);
    await page.waitForFunction(()=>document.documentElement.dataset.phase==='playing');
    await page.waitForTimeout(300);
    const phase=await page.getAttribute('html','data-phase');
    const state=await page.locator('#stage').evaluate(el=>({...el.dataset}));
    const name=item.title==='Enrose'?'enrose':item.title==='Damit'?'damit':'mix';
    const path=`${out}/${name}-${label}.jpg`;
    await page.screenshot({path,type:'jpeg',quality:92});
    captures.push({id:item.id,title:item.title,label,position,path,phase,state});
    assert.equal(await page.getAttribute('html','data-ui'),'listen');
    assert(Number(state.colour)>=0);
  }
  await page.close();
 }
 assert.equal(errors.length,0,errors.join('\n'));
 for(const item of items) {
   const samples=captures.filter(c=>c.id===item.id),early=samples.find(c=>c.label==='05'),peak=samples.find(c=>c.label==='peak');
   assert(Number(peak.state.journey)>.98,`${item.title} reaches its peak`);
   assert(Number(peak.state.radius)<Number(early.state.radius)*.75,`${item.title} opens visibly`);
   assert(Number(peak.state.density)>Number(early.state.density),`${item.title} grows denser`);
 }
 await writeFile(out+'/journey-captures.json',JSON.stringify({note:'Real native playback on home; each screenshot fixes the shared bridge position at its labelled seek time. Seeks suppress peak/marker blooms, leaving the persistent state for side-by-side comparison.',captures,errors},null,2)+'\n');
 console.log(JSON.stringify({captures:captures.length,errors}));
}finally{await browser.close();}
