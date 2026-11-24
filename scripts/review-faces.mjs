// Local, deterministic visual evidence. Never writes authoring or source audio.
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {launchVisualBrowser} from './visual-browser.mjs';
import {lookReferences,openReference} from './look-support.mjs';
import {contactSheet} from './look-metrics.mjs';
import {FACES} from '../src/components/stage/faces.ts';
const out=`artifacts/faces/${new Date().toISOString().replace(/[:.]/g,'-')}`;
await mkdir(out,{recursive:true});
const refs=await lookReferences(),tracks=JSON.parse(await readFile('src/fixtures/playable-tracks.json','utf8'));
const rain=tracks.find(t=>t.title==='Sometimes Rain++');
refs.push({...rain,slug:'sometimes-rain',story:JSON.parse(await readFile(`public/data/storyboards/${rain.id}.json`,'utf8')),score:JSON.parse(await readFile('public'+rain.scoreUrl,'utf8'))});
const browser=await launchVisualBrowser(),report={stills:[],errors:[],limitations:['3 fps review clips are not continuity or photosensitivity evidence.','GPU budget and full phase-one acceptance remain pending.']};
try{
 for(const ref of refs.filter(r=>['outhere','roundy-dn','sometimes-rain'].includes(r.slug)))
 for(const view of [{name:'desktop',width:1280,height:720},{name:'phone',width:390,height:844}]){
  const h=await openReference(browser,ref,{...view,look:1,fixed:true});const cells=[];
  for(const [id,face] of FACES.entries())for(const strength of [.4,1]){
   const stem=`${ref.slug}-${view.name}-${face}-${strength}`,at=Math.min(ref.duration*.5,90);
   await h.page.evaluate(({face,strength})=>window.__lab.controller.previewFaces({face,'face-b':face,'face-mix':'0',strength:String(strength),warp:'.4',glow:'.4'}),{face,strength});
   await h.seek(at);
   const settings={uFaceEnabled:1,uFace:[id,id,0,strength],uFaceMod:[0,.4,0,.4],uFaceParams:[2,1,.6,.6]};
   await h.page.evaluate(settings=>window.__lab.controller.continuityFrame({dt:0,uniforms:settings,render:true,readback:false}),settings);
   const path=`${out}/${stem}.png`;await h.page.locator('#stage canvas').screenshot({path});cells.push({path,label:`${face} · ${strength}`});report.stills.push({track:ref.slug,view:view.name,face,strength,path});
   if(process.argv.includes('--clips')){
    const dir=`${out}/${stem}`;await mkdir(dir,{recursive:true});
    for(let frame=0;frame<24;frame++){
     await h.advance(1/3,false);
     await h.page.evaluate(({settings,frame})=>window.__lab.controller.continuityFrame({dt:1/3,uniforms:{...settings,uFaceClock:frame/3},render:true,readback:false}),{settings,frame});
     await h.page.locator('#stage canvas').screenshot({path:`${dir}/${String(frame).padStart(3,'0')}.png`});
    }
    const encoded=spawnSync('/usr/local/bin/ffmpeg',['-y','-loglevel','error','-framerate','3','-i',`${dir}/%03d.png`,'-c:v','libx264','-pix_fmt','yuv420p',`${out}/${stem}.mp4`]);if(encoded.status!==0)throw Error(encoded.stderr.toString());
   }
   console.log(stem);
  }
  await contactSheet(cells,`${out}/${ref.slug}-${view.name}-sheet.png`,{columns:4,tileWidth:320});report.errors.push(...h.errors);await h.context.close();
 }
}finally{await browser.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2));console.log(out);}
if(report.errors.length)process.exitCode=1;
