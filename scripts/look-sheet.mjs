// Provides look sheet tooling.
import {mkdir,writeFile} from 'node:fs/promises';
import {lookReferences,reviewTimes,openReference} from './look-support.mjs';
import {lookMetrics,contactSheet} from './look-metrics.mjs';
import {launchVisualBrowser} from './visual-browser.mjs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
export async function captureLookStill(handle, at, path) {
  await handle.seek(at);
  return handle.page.screenshot({path,timeout:60000});
}
async function main() {
const arg=(key,fallback)=>process.argv.find(x=>x.startsWith(`--${key}=`))?.slice(key.length+3)??fallback;
const label=arg('label','baseline');if(!/^[\w-]+$/.test(label))throw Error('Invalid label');
const look=Number(arg('look','0')),stamp=new Date().toISOString().replace(/[:.]/g,'-'),out=`artifacts/look/${label}-${stamp}`;await mkdir(out,{recursive:true});
const browser=await launchVisualBrowser(),report={label,look,method:'Native-time held frames after two-second presentation settle; final tonemapped canvas screenshots. Authored source untouched. CSS disc coordinates include renderer parallax.',stills:[],errors:[],source:process.env.GIT_COMMIT??null},combined=[];
try{for(const ref of await lookReferences()){
 if(arg('track','')&&!arg('track','').split(',').includes(ref.slug))continue;
 const cells=[];
 for(const view of [{name:'desktop',width:2576,height:1360,dpr:2},{name:'phone',width:390,height:844,dpr:3}]){
  const h=await openReference(browser,ref,{...view,look,rings:arg('rings','a'),composition:arg('framing','default')});
  const windows=reviewTimes(ref);
  if(process.argv.includes('--all-sections')&&ref.slug!=='outhere'&&ref.story.sections.some(s=>s.look))windows.push(...ref.story.sections.map((s,i)=>({name:`section-${i}`,at:Math.min(s.end-.01,s.start+2)})));
  for(const window of windows.filter(w=>!arg('window','')||w.name===arg('window',''))){
   await h.seek(window.at);const state=await h.frame(),file=`${ref.slug}-${view.name}-${window.name}.png`,path=`${out}/${file}`,buffer=await h.page.screenshot({path,timeout:60000});
   const section=ref.story.sections.find(s=>window.at>=s.start&&window.at<s.end),palette=section?.look?.palette??ref.story.palette;
   // screenshot pixels are device pixels; the published disc is CSS pixels.
   const meta=await (await import('./look-metrics.mjs')).sharp(buffer).metadata(),ratio=meta.width/view.width,disc=Object.fromEntries(Object.entries({x:Number(arg('moon-x',state.disc.x)),y:Number(arg('moon-y',state.disc.y)),r:Number(arg('moon-r',state.disc.r))}).map(([k,v])=>[k,v*ratio]));
   const metrics=await lookMetrics(buffer,disc,palette),origin=section?.look?'authored':'ladder';
   report.stills.push({track:ref.slug,view:view.name,requested:window.at,window:window.name,origin,file,palette,state,metrics});cells.push({path,label:`${ref.slug} ${view.name} ${window.at.toFixed(2)}s ${origin}`});
   console.log(`${label}: ${ref.slug} ${view.name} ${window.at.toFixed(2)}s`);await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2)+'\n');
  }
  report.errors.push(...h.errors);await h.context.close();
 }
 if(cells.length){await contactSheet(cells,`${out}/${ref.slug}-sheet.png`);combined.push({path:`${out}/${ref.slug}-sheet.png`,label:ref.slug});}
}
if(combined.length)await contactSheet(combined,`${out}/combined.png`,{columns:2,tileWidth:800});
}finally{await browser.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2)+'\n');console.log(out);}
if(report.errors.length)process.exitCode=1;

}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main();
