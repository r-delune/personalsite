// Shared deterministic native-clock look review. No audio/authoring writes.
import {readFile} from 'node:fs/promises';
import {arcReferences} from './arc-references.mjs';
import {labUrl} from './visual-browser.mjs';
const read=async p=>JSON.parse(await readFile(p,'utf8'));
export async function lookReferences(){
 const refs=(await arcReferences()).filter(t=>t.slug!=='rona-jam');
 const tracks=await read('src/fixtures/playable-tracks.json'),manifest=await read('.local-tracks/manifest.json');
 const a=await read('.local-tracks/authoring/outhere-dn2.json'),e=manifest.entries[a.track.id.slice(6)];
 const roundy=tracks.find(t=>t.id==='188666104');
 refs.push({...roundy,slug:'roundy-dn',story:await read('public/data/storyboards/188666104.json'),score:await read('public'+roundy.scoreUrl)});
 refs.push({audioRelativePath:a.source.masterRelativePath,slug:'outhere',id:a.track.id,title:'Outhere',duration:a.track.duration,story:await read(`.local-tracks/data/${e.key}/storyboard.json`),score:await read(`.local-tracks/data/${e.key}/score.json`)});
 return refs;
}
export function reviewTimes(ref){
 const s=ref.story;
 if(ref.slug==='outhere')return s.sections.map((x,i)=>({name:x.label??`section-${i}`,at:Math.min(x.end-.01,x.start+2),section:i}));
 const windows=[{name:'intro',at:Math.min(2,ref.duration/10)},{name:'major',at:(s.sections[1]?.start??0)+1},{name:'minor',at:s.arc?.minors[0]??ref.duration*.4},{name:'peak',at:(s.peakAt??s.arc?.peak??ref.duration*.7)+2},...(s.sections.some(x=>x.break)?[{name:'break',at:s.sections.find(x=>x.break).start+2}]:[]),{name:'outro',at:ref.duration-3}];
 return windows.map(w=>({...w,at:Math.max(0,Math.min(ref.duration-.01,w.at))}));
}
export async function openReference(browser,ref,{width=1280,height=720,dpr=1,look=0,life=1,opener=0,flow=0,ember=0,rings='a',composition='default',colour='default',fixed=false,reduced=false,weather=false,waveField='cached',baseUrl=labUrl,privatePayload=null,weatherVisibility=undefined,rain=undefined,solar=undefined,inscriptions=0}={}){
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,reducedMotion:reduced?'reduce':'no-preference'}),page=await context.newPage(),errors=[];
 page.setDefaultTimeout(60000);
 await page.bringToFront();
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/THREE|shader|GL_INVALID/.test(m.text()))errors.push(m.text());});
 page.on('console',m=>{if(m.type()==='warning'&&m.text().includes('static fallback'))errors.push(m.text());});
 await page.routeWebSocket('**',s=>s.close());
 if(privatePayload)await page.route('**/__lab/weather-workbench?**',route=>new URL(route.request().url()).searchParams.has('story')?route.fulfill({json:override??privatePayload}):route.continue());
 const mix=(await read('src/fixtures/mixes.json')).find(m=>m.id==='mix:roam-mix-2026');
 let override=null;
 await page.route('**/data/storyboards/mix-roam-mix-2026.json',r=>r.fulfill({json:override??ref.story}));
 await page.route('**'+mix.score,r=>r.fulfill({json:ref.score}));
 await page.goto(`${baseUrl}/lab?mock=0&quality=1&seed=26&inscriptions=${inscriptions}&debug=1&look=${look}&life=${life}&opener=${opener}&flow=${flow}&ember=${ember}&rings=${rings}&framing=${composition}&colour=${colour}${fixed?'&camera=fixed':''}${weather?'&weather-lab=1':''}&wave-field=${waveField}${weatherVisibility===undefined?'':`&weather-visibility=${weatherVisibility?1:0}`}${rain===undefined?'':`&rain=${rain}`}${solar===undefined?'':`&solar=${solar}`}`,{waitUntil:'domcontentloaded'});
 try{await page.waitForFunction(()=>window.__lab);if(!await page.evaluate(()=>!!window.__lab.controller?.continuityFrame))throw Error('Stage returned the poster fallback');}
 catch(error){throw Error(`Stage did not initialize: ${errors.join('\n')||String(error)}`);}
 await page.evaluate(({d,id,title,artist,releaseKey,scoreUrl,bpm,reduced})=>{const l=window.__lab;l.state.duration=d;l.state.playing=false;l.state.phase='playing';l.writer.item(id,'track',d,{itemKind:'track',itemId:id,durationSec:d,peaksUrl:null,scoreUrl,storyboardUrl:'/data/storyboards/mix-roam-mix-2026.json',releaseKey,boundariesSec:[],bpm,beatStartAtSec:0,inscriptionItem:{id,kind:'track',title,artist,tracklist:[]}});l.writer.transport('playing',0,d);l.writer.ui('storyboard');l.writer.motion(reduced,false);},{d:ref.duration,id:ref.id,title:ref.title??ref.story.title,artist:ref.story.artist??'',releaseKey:ref.artwork??ref.story.title,scoreUrl:mix.score,bpm:ref.story.bpm,reduced});
 await page.evaluate(()=>window.__lab.controller.refreshMusicData());
 await page.waitForFunction(t=>window.__lab.controller.directorInfo().plan?.story.title===t,ref.story.title);
 await page.evaluate(async()=>{window.__lookHUD=await import('/src/lab/look-review.ts');});
 await page.addStyleTag({content:'.lab-panel,.lab-timeline,.lab-strip,.lab-mock,.stage-caption,.story-caption,body>button,body>pre{visibility:hidden!important}.orbit,.orbit *{animation:none!important;transition:none!important}'});
 const seek=async(at,phase='playing')=>page.evaluate(({at,phase})=>{const l=window.__lab;l.state.pos=at;l.state.phase=phase;l.seek(at);l.writer.transport(phase,at,l.state.duration);for(let i=0;i<120;i++)l.controller.continuityFrame({dt:1/60,readback:false,cameraOnly:i!==119,render:i===119});},{at,phase}).then(()=>page.evaluate(({id,duration})=>window.__lookHUD.reviewPlayhead(id,window.__lab.state.pos,duration,'/data/storyboards/mix-roam-mix-2026.json'),{id:ref.id,duration:ref.duration}));
 const advance=async(seconds,render=true)=>page.evaluate(({seconds,render})=>{const l=window.__lab,n=Math.round(seconds*60);for(let i=0;i<n;i++){l.state.pos+=1/60;l.writer.transport('playing',l.state.pos,l.state.duration);l.controller.continuityFrame({dt:1/60,readback:false,cameraOnly:!render||i!==n-1,render:render&&i===n-1});}},{seconds,render}).then(()=>page.evaluate(({id,duration})=>window.__lookHUD.reviewPlayhead(id,window.__lab.state.pos,duration,'/data/storyboards/mix-roam-mix-2026.json'),{id:ref.id,duration:ref.duration}));
 const frame=()=>page.evaluate(()=>{const l=window.__lab,s=getComputedStyle(document.documentElement),stage=document.querySelector('#stage');return{time:l.state.pos,dataset:{...stage.dataset},disc:{x:parseFloat(s.getPropertyValue('--moon-x')),y:parseFloat(s.getPropertyValue('--moon-y')),r:parseFloat(s.getPropertyValue('--moon-r'))},inspect:l.controller.inspect()};});
 const forceRung=async rung=>{override=rung===null?null:structuredClone(ref.story);if(override){override.sections.forEach(s=>{s.rung=rung;delete s.break;});override.arc??={source:'inferred',shape:'rise-fall',peak:ref.duration*.7,minors:[],energy:'ff'};override.signature='none';}await page.evaluate(()=>window.__lab.controller.refreshMusicData());};
 const setStory=async story=>{override=story;await page.evaluate(()=>window.__lab.controller.refreshMusicData());};
 return{page,context,errors,seek,advance,frame,forceRung,setStory};
}
