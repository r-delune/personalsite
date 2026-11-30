// Measures particle weather continuity.
import {mkdir,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {loadAlbumBoard} from './album-storyboard.mjs';
import {privateWeatherStory} from './weather-workbench.mjs';
import {launchVisualBrowser} from './visual-browser.mjs';
import {openReference} from './look-support.mjs';
import {detectMotion} from './continuity-detector.mjs';
const out=process.env.PARTICLE_OUT||'artifacts/plan31/particles';await mkdir(out,{recursive:true});
const board=await loadAlbumBoard(),row=board.rows.find(r=>r.title==='Cloud Again'),browser=await launchVisualBrowser();
const report={method:'Production vertex-shader GPU readback, 2,000 stable IDs, fixed camera/seed/quality at 30 and 60 Hz. Plan E acceleration detector, alpha floor .004, 12 scene units/s². Native song time advances every frame; section stream held off to isolate weather ownership. Raw readbacks retained as gzip JSON.',cases:[],errors:[]};
try{
 const h=await openReference(browser,{id:row.selected.localId,title:row.title,duration:row.duration,story:privateWeatherStory(row),score:row.score},{look:1,fixed:true,rings:'off',rain:'particles',width:1280,height:900});
 for(const fps of [30,60])for(const scenario of [{name:'arrival',start:0,seconds:18},{name:'amount-change',start:30,seconds:8},{name:'leaving',start:61,seconds:18},...(process.argv.includes('--solar')?[{name:'solar-arrival',start:160,seconds:28},{name:'solar-return',start:259,seconds:18}]:[])]){
  await h.seek(scenario.start);
  const raw=await h.page.evaluate(async ({fps,start,seconds})=>{
   const l=window.__lab,frames=[];let ids;
   for(let frame=0;frame<Math.ceil(seconds*fps);frame++){
    l.state.pos=start+frame/fps;l.writer.transport('playing',l.state.pos,l.state.duration);
    const solar=seconds===28||start===259;
    const ease=n=>{n=Math.max(0,Math.min(1,n));return n*n*(3-2*n);};
    const amount=seconds===28?.85*ease((frame/fps)/16):.85*(1-ease((frame/fps-2)/12));
    const sample=l.controller.continuityFrame({dt:1/fps,render:false,uniforms:{uSectionLook:[0,0,0,0],uStorm:[0,0,0,0],...(solar?{uSolar:[amount,amount*.8,amount*.7,l.state.pos],uSolarLight:amount}:{})}});ids??=sample.ids;
    const bytes=new Uint8Array(new Float32Array(sample.pixels).buffer);
    frames.push({time:l.state.pos,dt:1/fps,hit:sample.hit,camera:sample.camera,pixels:btoa(String.fromCharCode(...bytes))});
    if(frame%90===0)await new Promise(resolve=>setTimeout(resolve,0));
   }return{ids,frames};
  },{...scenario,fps});
  const frames=raw.frames.map(f=>{const bytes=Buffer.from(f.pixels,'base64');return{...f,pixels:new Float32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4)};});
  const result=detectMotion(frames,{height:900});
  const file=`${out}/${scenario.name}-${fps}.json.gz`;await writeFile(file,gzipSync(JSON.stringify(raw)));
  report.cases.push({...scenario,fps,frames:frames.length,ids:raw.ids.length,flags:result.flags.length,velocityFlags:result.velocityFlags.length,firstFlags:result.flags.slice(0,12),file});
  console.log(scenario.name,fps,result.flags.length,result.velocityFlags.length);await writeFile(`${out}/continuity.json`,JSON.stringify(report,null,2));
 }
 report.errors.push(...h.errors);await h.context.close();
}catch(error){report.errors.push(String(error));throw error;}finally{await browser.close();await writeFile(`${out}/continuity.json`,JSON.stringify(report,null,2));}
if(report.errors.length||report.cases.some(c=>c.flags||c.velocityFlags))process.exitCode=1;
