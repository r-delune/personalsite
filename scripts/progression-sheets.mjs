// Provides progression sheets tooling.
import {createHash} from 'node:crypto';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadAlbumBoard,atomicStoryboardWrite} from './album-storyboard.mjs';
import {privateWeatherStory} from './weather-workbench.mjs';
import {openReference} from './look-support.mjs';
import {contactSheet} from './look-metrics.mjs';
import {measureVariety} from './variety-metrics.mjs';
import {launchVisualBrowser} from './visual-browser.mjs';
export async function progressionSheets({root=process.cwd(),id,labBaseUrl,outDir='artifacts/progressions'}={}){
 const board=await loadAlbumBoard(root),out=join(root,outDir);await mkdir(join(out,'frames'),{recursive:true});
 const recipe=createHash('sha256'),sources=await Promise.allSettled(['scene.ts','runtime.ts','devices.ts','particle-evolution.ts'].map(n=>readFile(join(root,'src/components/stage',n))));for(const source of sources){if(source.status==='rejected')throw source.reason;recipe.update(source.value);}const browser=await launchVisualBrowser(),report={rendererHash:recipe.digest('hex'),tracks:[],errors:[]};
 try{for(const row of board.rows.filter(r=>!id||r.id===id)){
  const story=privateWeatherStory(row),slug=row.doc.track.slug||row.id.replace(':','-'),ref={id:row.selected.localId,title:row.title,slug,duration:row.duration,story,score:row.score};
  const h=await openReference(browser,ref,{width:1280,height:800,dpr:1,look:1,rings:'',weather:false,baseUrl:labBaseUrl,privatePayload:story});
  await h.page.evaluate(()=>window.__lab.controller.playWeatherLooks(true));
  const cells=[],sections=[];
  try{for(const [index,section] of row.story.sections.entries()){
   const at=(section.start+section.end)/2,path=join(out,'frames',`${slug}-${index}.png`);await h.seek(at);await writeFile(path,Buffer.from(await h.page.evaluate(()=>document.querySelector('#stage canvas').toDataURL('image/png').split(',')[1]),'base64'));
   cells.push({path,label:`${row.title} · ${index+1} · ${at.toFixed(2)}s`});sections.push({index,at,path});
  }report.errors.push(...h.errors);}finally{await h.context.close();}
  const sheet=join(out,`${slug}.png`);await contactSheet(cells,sheet,{columns:4,tileWidth:400});report.tracks.push({id:row.id,title:row.title,slug,sheet,sections});console.log(`Contact sheet: ${row.title} (${sections.length} sections)`);
 }}finally{await browser.close();}
 report.variety=await measureVariety(report.tracks);
 await atomicStoryboardWrite(join(out,id?`${id.replace(':','-')}-index.json`:'index.json'),report);
 if(report.errors.length)throw Error(report.errors.join('\n'));return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await progressionSheets();
