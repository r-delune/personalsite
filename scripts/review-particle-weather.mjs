// Private renderer evidence only. Uses Brian's existing server; no source saves.
import {mkdir,writeFile} from 'node:fs/promises';
import {loadAlbumBoard} from './album-storyboard.mjs';
import {privateWeatherStory} from './weather-workbench.mjs';
import {launchVisualBrowser} from './visual-browser.mjs';
import {openReference} from './look-support.mjs';
const out=process.env.PARTICLE_OUT||'artifacts/plan31/particles';
await mkdir(out,{recursive:true});
const board=await loadAlbumBoard(),row=board.rows.find(r=>r.title==='Cloud Again');
const browser=await launchVisualBrowser(),report={errors:[],stills:[],device:null};
try{
 const story=privateWeatherStory(row);
 const h=await openReference(browser,{id:row.selected.localId,title:row.title,duration:row.duration,story,score:row.score},{look:1,fixed:true,rings:'off',rain:'particles'});
 report.device=await h.page.evaluate(()=>{const gl=document.querySelector('#stage canvas').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),dpr:devicePixelRatio};});
 for(const time of [0,6,12,40,62.95,69,75,235]){
  await h.seek(time);
  const png=await h.page.evaluate(()=>document.querySelector('#stage canvas').toDataURL('image/png').split(',')[1]);
  const file=`${out}/cloud-${time}.png`;await writeFile(file,Buffer.from(png,'base64'));report.stills.push({time,file});
 }
 report.errors.push(...h.errors);await h.context.close();
}catch(error){report.errors.push(String(error));throw error;}finally{await browser.close();await writeFile(`${out}/smoke.json`,JSON.stringify(report,null,2));}
if(report.errors.length)throw Error(report.errors.join('\n'));
console.log(JSON.stringify(report));
