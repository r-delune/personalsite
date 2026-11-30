// Provides progressions tooling.
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {Color,SRGBColorSpace} from 'three';
import {difference} from './vu-orchestration.mjs';
import {WEATHER_CONTROLS} from '../src/components/stage/weather.ts';
import {normalizeAnchor} from './shot-cards.mjs';
import {loadAlbumBoard,cardPlacements,validateCard,atomicStoryboardWrite,withStoryboardWrite,storyboardDigest} from './album-storyboard.mjs';
export const SHAPES=['rise-fall','slow-build','two-peak','dive-hold','fade'];
export const ROLES=['stage','break','beauty','peak','coda','ending'];
export const validOverride=v=>Number.isInteger(v)&&v>=1&&v<=5||['break','beauty','peak'].includes(v);
export function validateProgressions(input){
 if(input?.version!==1||!input.tracks||!input.progressions)throw Error('Invalid progressions input');
 for(const [id,p] of Object.entries(input.progressions)){
  if(!['A','B','C','D','E','F'].includes(id)||typeof p.label!=='string'||p.stages?.length!==5||!['cover','cover-held'].includes(p.palette)||p.shape!==undefined&&!SHAPES.includes(p.shape))throw Error('Invalid progression');
  for(const look of [...p.stages,p.peak,p.break,p.ending])compileLook(look,['#667788','#aabbcc'],p.palette);
  compileLook({...p.stages[0],...p.beauty},['#667788','#aabbcc'],p.palette);
 }
 for(const settings of Object.values(input.tracks))validateSettings(settings,input);
 return input;
}
function validateSettings(s,input){if(!s||!input.progressions[s.progression]||!Number.isInteger(s.maxStage)||s.maxStage<1||s.maxStage>5||typeof s.reverse!=='boolean'||s.startStage!==undefined&&(!Number.isInteger(s.startStage)||s.startStage<1||s.startStage>s.maxStage)||s.shape!==undefined&&!SHAPES.includes(s.shape)||s.palette!==undefined&&!['cover','cover-held'].includes(s.palette))throw Error('Invalid track progression settings');}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
/** Rotate only the cover's tones; never invent a separate fixed palette. */
// BEAUTY pulls both tones towards rose gold; PEAK brightens and opens the second tone away from the first.
function moment(c,h,family,i,held){
 const cap=held?.78:.9;
 if(family==='beauty'){c.lerp(new Color(i===1?'#f2c49a':'#d9825e'),.55);const w=c.getHSL({h:0,s:0,l:0},SRGBColorSpace);c.setHSL(w.h,Math.min(cap,Math.max(.45,w.s)),clamp(w.l+.04,.3,.8),SRGBColorSpace);}
 else c.setHSL((h.h+(i===1?.12:0)+1)%1,Math.min(cap,Math.max(.55,h.s*1.25)),clamp(h.l+.12,.32,.82),SRGBColorSpace);
 return '#'+c.getHexString(SRGBColorSpace);
}
export function progressionPalette(cover,family,held=false){
 return cover.map((hex,i)=>{
  if(family==='beauty'||family==='peak'){const c=new Color(hex);return moment(c,c.getHSL({h:0,s:0,l:0},SRGBColorSpace),family,i,held);}
  const c=new Color(hex),h=c.getHSL({h:0,s:0,l:0},SRGBColorSpace);
  // Plan 40 H: cycles stay inside the track's colour world (at most about ±25° of hue).
  const shift={cool:-.06,warm:.05,amber:.069,flip:.5}[family]??0;
  const chroma=family==='dark'?.4:family==='open'?.7:1;
  // Worlds stay below full saturation; only the THEME signatures may reach it.
  c.setHSL((h.h+shift+1)%1,Math.min(held?.7:.82,h.s*chroma),clamp(h.l+(family==='dark'?-.12:0),.12,.78),SRGBColorSpace);
  return '#'+c.getHexString(SRGBColorSpace);
 });
}
/** Existing card channels only; "off" is a zero-strength terrain pin. */
export function compileLook(look,cover,policy='cover'){
 const face=look.face==='off'?'terrain':look.face, nextFace=look.nextFace==='off'?'terrain':look.nextFace??face;
 const card={rung:look.rung,pose:{far:0,mid:1,close:2}[look.camera],palette:progressionPalette(cover,look.palette,policy==='cover-held'),
  orchestration:{stage:look.wave,face,nextFace,strength:look.face==='off'?0:look.strength,fold:0,lead:look.lead,fractal:'none',gesture:''},
  weather:{look:null,lines:look.lines,rain:look.rain.amount>0?'veil':'off',mist:look.mist,overrides:{density:8+look.wave*3,flow:look.flow??(.12+look.wave*.1),glow:look.glow,amount:look.rain.amount,angle:look.rain.wind,gust:look.rain.wind,speed:look.rainSpeed??.6,lightning:0,mist:look.mist?.3:0}},
  rain:{amount:look.rain.amount,wind:look.rain.wind,arrive:false},backlight:look.behind? .8:.2};
 if(look.wave===0&&look.lines!=='off')card.weather.overrides.reach=.25;
 for(const [key,value] of Object.entries(card.weather.overrides))if(value===WEATHER_CONTROLS[key][0]||look.rain.amount===0&&['amount','angle','gust','speed'].includes(key))delete card.weather.overrides[key];
 validateCard({...card,anchor:{fallbackT:0},signature:false,note:'',status:'draft',source:'progression',updatedAt:'2026-11-29T00:00:00.000Z'});
 return card;
}
/** Pure locator-relative assignment. Names and absolute times never choose a look. */
export function resolveProgression({majors=[],minors=[],duration,energy=[],progression,settings,overrides=[],cover=['#667788','#aabbcc']}){
 const warnings=[],S=5,max=clamp(settings.maxStage,1,S),reverse=settings.reverse,startStage=settings.startStage??1,shape=settings.shape??progression.shape??'rise-fall';
 const sections=majors.map(m=>({...m})).sort((a,b)=>a.t-b.t);
 if(!sections.length||sections[0].t>0)sections.unshift({t:0,name:''});
 for(const [i,s] of sections.entries())s.end=sections[i+1]?.t??duration;
 if(sections.some(s=>!Number.isFinite(s.t)||s.t<0||s.end<=s.t||s.end>duration))throw Error('Invalid progression boundaries');
 const overrideAt=i=>overrides[i];
 let peaks=sections.map((s,i)=>overrideAt(i)==='peak'||s.peak&&overrideAt(i)===undefined?i:-1).filter(i=>i>=0);
 const forcedPeaks=overrides.map((v,i)=>v==='peak'?i:-1).filter(i=>i>=0);
 if(forcedPeaks.length)peaks=forcedPeaks;
 if(peaks.length>1)throw Error('More than one PEAK (including overrides)');
 if(sections.length<2)warnings.push('Only one section: opening and peak cannot be distinct; add locators in the selected set.');
 const inferred=!peaks.length;
 let peak=peaks[0];
 if(inferred){let candidates=sections.map((s,i)=>({s,i,e:energy[i]??0})).filter(x=>x.s.t>=duration*.5&&overrideAt(x.i)===undefined);if(!candidates.length){candidates=sections.map((s,i)=>({s,i,e:energy[i]??0})).filter(x=>x.s.end>duration*.5&&overrideAt(x.i)===undefined);warnings.push('No section starts after 50%; inferred PEAK uses the section spanning the midpoint');}if(!candidates.length)throw Error('No section available for inferred PEAK; release an override or choose PEAK');peak=candidates.reduce((a,b)=>b.e>a.e?b:a,candidates[0]).i;warnings.push(`No PEAK; inferred from score at ${sections[peak].t.toFixed(2)}s`);}
 const fades=sections.map((s,i)=>s.fadeout?i:-1).filter(i=>i>=0),coda=fades[0]??peak+1;
 if(fades.length>1)warnings.push('More than one FADEOUT; using the first');
 if(coda<=peak)warnings.push('FADEOUT starts coda before PEAK; PEAK retains its single signature');
 const isBreak=i=>overrideAt(i)==='break'||overrideAt(i)===undefined&&sections[i].break;
 const pre=sections.map((s,i)=>i<peak&&i<coda&&!isBreak(i)?i:-1).filter(i=>i>=0);
 const eyeBreak=sections.findIndex((s,i)=>i<peak&&s.break&&s.t>=duration*.35),eye=shape==='two-peak'?(eyeBreak>=0?eyeBreak:pre.reduce((a,i)=>Math.abs(sections[i].t-duration*.5)<Math.abs(sections[a].t-duration*.5)?i:a,pre[0]??0)):-1;
 const colours=['cover','cool','warm','amber',...(progression.stages.some(s=>s.palette==='flip')?['flip']:[])];
 let last=reverse?max:0,cycle=0,family=null,previous=null,lastStage=null,repeats=0,flipDone=false,flipOpen=false;
 const resolved=sections.map((s,i)=>{
  const override=overrideAt(i),before=sections[i-1],drop=!isBreak(i)&&i!==peak&&(!!s.drop||i>0&&(isBreak(i-1)||!!before.build));
  if(isBreak(i)||drop&&!(i>0&&isBreak(i-1))) {cycle++;family=colours[(cycle-1)%colours.length];if(family==='flip'&&flipDone)family=colours[cycle%colours.length];}
  let stage,role,look;
  const codaIndex=sections.slice(coda,i+1).filter((_,j)=>!isBreak(coda+j)).length-1;
  const codaCount=sections.slice(coda).filter((_,j)=>!isBreak(coda+j)).length;
  if(i===peak){stage=max<5?max:6;role='peak';look=structuredClone(max<5?progression.stages[max-1]:progression.peak);look.strength=1;}
  else if(i===sections.length-1&&(i>peak||i>=coda)&&override!=='break'){stage=1;role='ending';look=structuredClone(progression.ending);}
  else if(isBreak(i)){stage=last||1;role='break';look=structuredClone(progression.break);if(cycle>1){look.face=look.nextFace=['off','ripples','night-lights'][(cycle-1)%3];look.strength=look.face==='off'?0:.4;look.mist=cycle%2===1;}}
  else if(i>=coda||i>peak){
   const start=Math.min(max,4),count=Math.max(1,codaCount-2);stage=Math.max(2,start-Math.floor(Math.max(0,codaIndex)*(start-2)/count));stage=Math.min(max,stage);role=i===sections.length-1?'ending':'coda';look=structuredClone(role==='ending'?progression.ending:progression.stages[stage-1]);
  }else{
   const j=pre.indexOf(i),q=Math.max(0,j)/Math.max(1,pre.length-1),top=max;
   let target=startStage+Math.floor(q*(top-startStage));
   if(shape==='slow-build')target=startStage+Math.floor(q**1.6*(top-startStage));
   if(shape==='dive-hold')target=j===0?startStage:Math.min(top,Math.max(startStage,3)+Math.floor(Math.max(0,j-1)*(top-Math.max(startStage,3))/Math.max(1,pre.length-2)));
   if(shape==='fade')target=top-Math.floor(q*Math.max(0,top-2));
   if(shape==='two-peak'){
    const eyeJ=pre.indexOf(eye),pivot=eyeJ>=0?eyeJ:pre.filter(n=>n<eye).length;
    target=i<eye?startStage+Math.floor(Math.min(1,j/Math.max(1,Math.min(pivot,Math.round(pre.length*.4))))*(top-startStage)):2+Math.floor(Math.max(0,j-pivot)*(top-2)/Math.max(1,pre.length-1-pivot));
   }
   stage=Math.min(max,reverse?Math.max(1,max+startStage-target):target);
   if(shape!=='fade'&&!reverse&&i!==eye)stage=Math.max(last,stage);else if(reverse)stage=Math.min(stage,last||max);
   if(drop&&i!==eye)stage=Math.min(max,reverse?Math.max(1,last-1):last+1);
   // SHIFT changes the scene, not the energy: hold the stage reached so far.
   if(s.shift&&!drop&&i!==eye)stage=Math.min(max,Math.max(1,last||startStage));
   role='stage';look=structuredClone(progression.stages[stage-1]);last=stage;
  }
  if(i===eye&&i!==peak){stage=Math.min(max,2);last=stage;look={...look,rain:{amount:0,wind:0},lines:'off',flow:0};}
  if(Number.isInteger(override)){stage=Math.min(max,override);role='stage';look=structuredClone(progression.stages[stage-1]);last=stage;}
  if(settings.palette==='cover-held'){for(const key of ['face','nextFace'])if(look[key]==='cells')look[key]='x-ray';}
  if(family&&role!=='peak'&&role!=='ending')look.palette=family;
  repeats=stage===lastStage?repeats+1:0;
  if(repeats&&role==='stage'){look.palette=repeats%2?'warm':'cool';look.lead=repeats%2?'key':'air';look.camera=['far','mid','close'][(repeats%2?1:0)+ (look.camera==='close'?1:0)];look.mist=repeats%2===1;}
  // The break determines the cycle colour even if a repeated-stage variant is used.
  if(family&&role==='stage')look.palette=family;
  if(s.beauty||override==='beauty'){
   const camera=look.camera;Object.assign(look,progression.beauty);look.camera=['far','mid','close'][Math.min(2,['far','mid','close'].indexOf(camera)+(progression.beauty.cameraStep??0))];if(role==='stage'||override==='beauty')role='beauty';
  }
  // The colour flip happens in one run of sections per track at most.
  if(role==='beauty'||s.beauty||override==='beauty')look.palette='beauty';else if(role==='peak')look.palette='peak';
  if(look.palette==='flip'){if(flipDone&&!flipOpen)look.palette='cool';else flipOpen=true;}else if(flipOpen){flipOpen=false;flipDone=true;}
  const card=compileLook(look,cover,settings.palette??progression.palette);
  if(previous&&difference(previous,card)<2){card.orchestration.lead=previous.orchestration.lead==='key'?'air':'key';card.weather.mist=!previous.weather.mist;card.weather.overrides.mist=card.weather.mist?.3:0;}
  if(s.build){card.weather.overrides.buildGain=.6;card.weather.overrides.highFine=.6;}
  previous=card;lastStage=stage;
  return {section:s.name,t:s.t,end:s.end,role,stage,cycle,family:family??'cover',inferred:i===peak&&inferred,drop,shift:!!s.shift,theme:s.theme||0,moment:!!s.hit,hit:i===peak&&settings.progression==='F'?.8:drop?(i>peak||i>=coda?.15:Math.min(.65,.15+.2*Math.max(0,cycle-1))):0,build:!!s.build,eye:i===eye,rising:settings.progression==='F'||!!look.rising,daylight:look.daylight??.5,flip:look.palette==='flip',signature:role==='peak'?look.signature:'none',...card};
 });
 return {sections:resolved,peak:sections[peak].t,inferred,warnings,minors:structuredClone(minors)};
}
/** Plan 40 H/I: the track's own colour world and its album position's ceiling. */
export const trackWorld=(row,input)=>input.worlds?.[row.id]??null;
export function escalationAt(input,index){const list=input.album?.escalation;if(!list?.length||!Number.isInteger(index))return null;return list[Math.max(0,Math.min(list.length-1,index))];}
export function introducedBy(input,index){const list=input.album?.escalation;if(!list?.length||!Number.isInteger(index))return null;const out=new Set();for(const e of list.slice(0,index+1))for(const n of e.introduces)out.add(n);return out;}
export function planProgression(row,input){
 const settings=input.tracks[row.id];validateSettings(settings,input);
 const world=trackWorld(row,input),esc=escalationAt(input,row.albumArc?.index),cap=esc?.ceiling??5;
 if(row.locatorReport?.errors?.length)throw Error(`${row.title}: invalid locators: ${row.locatorReport.errors.join('; ')}`);
 const placements=cardPlacements(row.cards,row.majors,row.duration),boundaries=row.story.sections.map(s=>({...row.majors.find(m=>Math.abs(m.t-s.start)<.01),t:s.start,name:row.majors.find(m=>Math.abs(m.t-s.start)<.01)?.name??''}));
 // Standalone legacy PEAK times and the score-derived peak use the same section mapping.
 if(row.structure?.peak!=null&&!boundaries.some(s=>s.peak)){const p=boundaries.findLast(s=>s.t<=row.structure.peak);if(p)p.peak=true;}
 const placed=boundaries.map(s=>placements.find(p=>p.active&&Math.abs(p.t-s.t)<.01));
 const result=resolveProgression({majors:boundaries,minors:row.structure?.minors,duration:row.duration,energy:row.story.sections.map(s=>s.energy),progression:input.progressions[settings.progression],settings,overrides:placed.map(p=>p?.card.progression?.override),cover:world?[world.body,world.light]:row.doc.palette??row.palette});
 const cards=structuredClone(row.cards),changes=[],protectedSections=[];
 for(const [i,s] of result.sections.entries()){
  const old=placed[i]?.card,index=old?row.cards.indexOf(old):-1;
  if(old&&(old.status!=='draft'||['manual','edited'].includes(old.source))){protectedSections.push(s.t);continue;}
  // The album's ceiling for this position: the PEAK reaches it, nothing else exceeds it.
  const {pose,palette,orchestration,weather,rain,backlight}=s,rung=s.role==='peak'?cap:Math.min(s.rung,cap);
  const next={...old,anchor:placed[i]?.anchor??{fallbackT:s.t,...(s.section&&normalizeAnchor(s.section)?{locator:normalizeAnchor(s.section)}:{})},rung,pose,palette,orchestration,weather,rain,backlight,signature:s.role==='peak',note:old?.note??'',status:'draft',source:'progression',updatedAt:old?.updatedAt??'2026-11-29T00:00:00.000Z',progression:{id:settings.progression,stage:s.stage,role:s.role,...(old?.progression?.override!==undefined?{override:old.progression.override}:{}),flip:s.flip,build:s.build,hit:s.hit,signature:s.signature,rising:s.rising,daylight:s.daylight,eye:s.eye}};
  delete next.surface;delete next.texture;
  // Orphans are never reused or deleted. Notes are copied byte-for-byte.
  validateCard(next);if(index>=0)cards[index]=next;else cards.push(next);
  if(JSON.stringify(old)!==JSON.stringify(next))changes.push({t:s.t,index:index>=0?index:cards.length-1});
 }
 return {...result,settings,protectedSections,changes,doc:{...row.doc,shotCards:cards,sectionPlan:row.sectionPlan??row.doc.sectionPlan,weatherStale:changes.length?true:row.doc.weatherStale}};
}
export function overrideProgressionCard(row,{index,value}){
 const card=row.cards[index];
 if(!Number.isInteger(index)||!card||card.status!=='draft'||card.source!=='progression'||!card.progression||!cardPlacements(row.cards,row.majors,row.duration).some(p=>p.card===card&&p.active))throw Error('Only active generated draft cards can be overridden');
 if(value!==null&&!validOverride(value))throw Error('Invalid progression override');
 const next=structuredClone(card);if(value===null)delete next.progression.override;else next.progression.override=value;validateCard(next);
 return {...row,cards:row.cards.map((c,i)=>i===index?next:c)};
}
export async function rebuildProgressions({root=process.cwd(),write=false,id,settings,override,revision}={}){
 return withStoryboardWrite(root,async()=>{
  const file=join(root,'inputs/vu-progressions.json'),input=validateProgressions(JSON.parse(await readFile(file,'utf8'))),board=await loadAlbumBoard(root);
  if(id&&!board.rows.some(r=>r.id===id))throw Error('Unknown progression track');
  if(settings){const merged={...input.tracks[id],...settings};if(settings.shape===null||settings.shape==='')delete merged.shape;validateSettings(merged,input);input.tracks[id]=merged;}
  let rows=board.rows.filter(r=>!id||r.id===id);
  if(revision&&rows.some(r=>storyboardDigest(r.doc)!==revision))throw Object.assign(Error('Track changed. Reload before saving.'),{status:409});
  if(override){if(rows.length!==1)throw Error('Choose a track for the override');rows=rows.map(row=>overrideProgressionCard(row,override));}
  const tracks=rows.map(row=>({row,plan:planProgression(row,input)}));
  // Validate all private projections before any write.
  const {privateWeatherStory,PRIVATE_STORY_BYTES}=await import('./weather-workbench.mjs');const {validStoryboard}=await import('../src/components/stage/storyboard.ts');
  for(const {row,plan} of tracks){const story=privateWeatherStory({...row,cards:plan.doc.shotCards});{const bytes=Buffer.byteLength(JSON.stringify(story)),valid=validStoryboard(story);if(!valid||bytes>PRIVATE_STORY_BYTES)throw Error(`${valid?"Oversized":"Invalid"} progression story for ${row.title} (${bytes} bytes, ${plan.doc.shotCards.length} cards)`);}}
  if(write){
   for(const {row,plan} of tracks)if(plan.changes.length||override)await atomicStoryboardWrite(row.file,plan.doc);
   if(settings)await atomicStoryboardWrite(file,input);
   const {readLibrary}=await import('./studio-library.mjs'),library=await readLibrary(root);
   const mf=join(root,'.local-tracks/manifest.json'),manifest=JSON.parse(await readFile(mf,'utf8'));
   for(const {row,plan} of tracks){const tune=library.tracks.find(t=>t.id===row.id);if(tune&&(plan.changes.length||override)){tune.shotCards=plan.doc.shotCards;tune.storyboardStale=true;const entry=manifest.entries[row.selected.localId.slice(6)];if(entry)entry.storyboardStale=true;}}
   if(tracks.some(({plan})=>plan.changes.length)||override){library.revision++;library.updatedAt=new Date().toISOString();await atomicStoryboardWrite(join(root,'.local-tracks/studio/library.json'),library);await atomicStoryboardWrite(mf,manifest);}
  }
  return {write,tracks:tracks.map(({row,plan})=>({id:row.id,title:row.title,slug:row.doc.track.slug,selected:row.selected.title,duration:row.duration,album:row.albumArc,...plan,warnings:[...row.locatorReport.warnings,...plan.warnings,...(row.title==='Outhere'?['Selected Outhere_DN2x_SAFECM261 is a 56 s partial export; selection retained.']:[]),...(plan.protectedSections.length?[`Protected cards retained at ${plan.protectedSections.join(', ')}s`]:[])]}))};
 });
}
export function progressionTable(track){return track.sections.map(s=>({section:s.section||'(opening)',time:s.t.toFixed(2),role:s.role,stage:s.stage,faces:`${s.orchestration.face} → ${s.orchestration.nextFace}`,lines:`${s.weather.lines} W${s.orchestration.stage}`,rain:s.rain.amount,palette:s.palette.join(' / ')}));}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const report=await rebuildProgressions({write:process.argv.includes('--write')});
 for(const track of report.tracks){console.log(`\n${track.title} · ${track.settings.progression} · ${report.write?'written':'dry run'}`);console.table(progressionTable(track));if(track.album)console.log('Album p:',track.album.range,'Entry:',track.album.entry,'Exit:',track.album.exit);for(const warning of track.warnings)console.log('Warning:',warning);}
 if(process.argv.includes('--json'))console.log(JSON.stringify(report,null,2));
}
