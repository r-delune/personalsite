import {bindTechniqueControls} from './technique-controls';
import {bindNarrativeControls,type Narrative} from './narrative-controls';
import {THEME_SIGNATURES} from '../components/stage/themes';
import {PARTICLE_STATES} from '../components/stage/particle-states';
import {particleTuningControls} from './particle-tuning-controls';
import {initStage,type StageController} from '../components/stage/runtime';
import {bindPlayback,registerDevMedia,playTrack,pause,toggle,seek,$player,type MediaItem} from '../lib/player';
import {stageWriter} from '../lib/stage-bridge';
import {watchAlbum,watchHandovers,stopAlbumWatch} from '../lib/album-watch';
import {chooseReviewTrack,reviewSectionAt} from './storyboard-review-model.mjs';
import {bindLocatorTiming} from './locator-timing';
import {bindListeningNotes} from './listening-notes';
import {bindWorldControls} from './world-controls';
import {LINE_PRESETS,RAIN_PRESETS} from '../components/stage/weather';
interface Card {anchor:{locator?:string;fallbackT:number;orphaned?:boolean};note:string;status:string;source:string;progression?:{id:string;stage:number;role:string;override?:number|string};[key:string]:any}
interface Section {particles?:number;hints?:{word:string;source:string}[];start:number;end:number;locatorAt:number;label:string;badges:string[];stage:number;role:string;cycle:number;family:string;device:string;camera:string;colourMode:string;cardIndex:number|null}
interface ReviewTrack {techniqueRows?:[number,number[]][];narrative?:Narrative;bpm?:number|null;id:string;title:string;duration:number;short:boolean;missing:boolean;revision:string;settings:{progression:string;startStage?:number;maxStage:number;reverse:boolean;shape?:string};sections:Section[];locators:{t:number;name:string;[key:string]:any}[];minors:{t:number;name:string}[];cards:Card[];orphans:{index:number;t:number;card:Card}[];warnings:string[];media:MediaItem}
const byId=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const tracks=JSON.parse(byId('review-data').textContent!) as ReviewTrack[],menu=byId<HTMLSelectElement>('review-track'),feedback=byId('board-feedback');
const note=byId<HTMLTextAreaElement>('section-note'),override=byId<HTMLSelectElement>('section-override');
const nextMetadata=new Audio();nextMetadata.preload="metadata";
let selected:ReviewTrack|null=null,sectionIndex=0,controller:StageController|null=null,writes:Promise<unknown>=Promise.resolve(),pending:{track:ReviewTrack;index:number;value:string}|null=null,noteTimer=0,scoreRevision='';
const time=(t:number)=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
// Exact locator time for matching against Ableton: seconds, plus bar.beat at the set's tempo (4/4 from the start).
const exact=(t:number,bpm?:number|null)=>{const beats=bpm?t*bpm/60:null;return `${t.toFixed(2)} s`+(beats==null?'':` · bar ${Math.floor(beats/4)+1}.${Math.floor(beats%4)+1}`);};
const fail=(error:unknown)=>{feedback.textContent=error instanceof Error?error.message:String(error);};
let techniqueControls:{render:()=>void}|null=null;
let listening:{render:()=>void;start:()=>void}|null=null,worldControls:{render:()=>void}|null=null,narrativeControls:{render:()=>void}|null=null;
const token=fetch('/__local-tracks/worksheet').then(async r=>{if(!r.ok)throw Error('Local authoring is unavailable');return(await r.json()).token as string;});
async function request(input:Record<string,unknown>,weather=false){
 const response=await fetch(weather?'/__lab/weather-workbench':'/__local-tracks/storyboard',{method:'POST',headers:{'Content-Type':'application/json',...(!weather?{'X-Studio-Token':await token}:{})},body:JSON.stringify({album:'vu',...input})});
 const text=await response.text();let data;try{data=JSON.parse(text);}catch{throw Error(text||'Save failed');}if(!response.ok)throw Error(data.error||text);return data;
}
function queuePatch(track:ReviewTrack,index:number,patch:Record<string,unknown>){
 writes=writes.catch(()=>{}).then(async()=>{feedback.textContent='Saving…';const data=await request({action:'editCard',id:track.id,index,revision:track.revision,patch,confirmReviewed:!!patch.weather&&track.cards[index].status==='looks-right'});track.revision=data.revision;Object.assign(track.cards[index],patch);feedback.textContent='Saved on this Mac.';if(selected===track){renderCard();if(patch.particles!==undefined||patch.surfaceSeed!==undefined||patch.surfacePreset!==undefined)await controller?.refreshMusicData();}});return writes;
}
function flushNote(){clearTimeout(noteTimer);if(!pending)return writes.catch(error=>{if(pending)throw error;});const p=pending;pending=null;return queuePatch(p.track,p.index,{note:p.value}).catch(error=>{if(!pending)pending=p;throw error;});}
function activeCard(){if(!selected)return null;const i=selected.sections[sectionIndex]?.cardIndex;return i==null?null:{index:i,card:selected.cards[i]};}
function renderCard(){
 const t=selected,s=t?.sections[sectionIndex],found=activeCard();listening?.render();worldControls?.render();narrativeControls?.render();techniqueControls?.render();if(!t||!s)return;
 byId('section-title').textContent=s.label;byId('section-time').textContent=`${time(s.start)} — ${time(s.end)} · locator at ${exact(s.locatorAt,t.bpm)}`;
 byId('section-role').textContent=s.badges.includes('drop')?`Drop ${Math.max(1,s.cycle)} · ${s.label.replace(/\bDROP\b/g,'').trim()} · ${s.family}`:s.role==='break'?`Break ${Math.max(1,s.cycle)} · ${s.family}`:`${t.settings.progression} · ${s.role==='stage'?`Stage ${s.stage}`:s.role.charAt(0).toUpperCase()+s.role.slice(1)}${s.badges.length?' · '+s.badges.map(x=>x.toUpperCase()).join(' / '):''}`;
 note.disabled=!found;override.disabled=!found||found.card.status!=='draft'||found.card.source!=='progression';
 if(note!==document.activeElement||!pending)note.value=found?.card.note??'';
 override.value=String(found?.card.progression?.override??'');
 byId<HTMLSelectElement>('section-device').value=found?.card.deviceOverride??'auto';byId<HTMLSelectElement>('section-colour-mode').value=found?.card.colourMode??'auto';for(const id of ['section-device','section-colour-mode'])byId<HTMLSelectElement>(id).disabled=!found||found.card.status!=='draft';byId('section-role').textContent+=` · ${s.device==='none'?'No device':s.device} · ${s.camera}`;
 for(const [id,status] of [['looks-right','looks-right'],['redo','redo']]){const b=byId<HTMLButtonElement>(id);b.disabled=!found;b.setAttribute('aria-pressed',String(found?.card.status===status));}
 byId('section-status').textContent=found?`Status: ${found.card.status==='looks-right'?'looks right':found.card.status}`:'No card for this section. Generate drafts in Tools to add one.';
 for(const [i,b] of [...byId('review-blocks').querySelectorAll<HTMLButtonElement>('button')].entries())b.setAttribute('aria-current',String(i===sectionIndex));
 const hint=document.getElementById('particle-hints')??document.createElement('p');hint.id='particle-hints';hint.textContent=`Particles: ${PARTICLE_STATES[s.particles??0]}`+(s.hints??[]).map(h=>` · Hint: ${h.word} from '${h.source}'`).join('');(document.querySelector('.listen-notes')??byId('section-role')).after(hint); // notes stay at the top (Brian, 1 Dec)
 document.getElementById('particle-tuning')?.remove();controller?.previewParticleTuning(null);
 const track=t,card=found;
 const tuning=particleTuningControls({value:found?.card.particleTuning,disabled:!found,preview:value=>controller?.previewParticleTuning(value),save:async value=>{if(card){await queuePatch(track,card.index,{particleTuning:value});await controller?.refreshMusicData();}},fail});hint.after(tuning);
 renderAdvanced();
}
function renderAdvanced(){
 const host=byId('advanced-card'),found=activeCard();host.replaceChildren();if(!selected||!found)return;const track=selected,{card,index}=found;
 const control=(name:string,values:(string|number)[],value:unknown,save:(value:string)=>void)=>{const label=document.createElement('label');label.textContent=name;const select=document.createElement('select');for(const v of values)select.add(new Option(String(v),String(v)));select.value=String(value??values[0]);select.onchange=()=>save(select.value);label.append(select);host.append(label);};
 const patch=(value:Record<string,unknown>)=>void flushNote().then(()=>queuePatch(track,index,value)).catch(fail);
 void fetch('/__lab/surface-presets').then(r=>r.json()).then(presets=>{if(selected===track&&activeCard()?.index===index)control('Surface preset',['auto',...Object.keys(presets)],card.surfacePreset??'auto',v=>patch({surfacePreset:v}));}).catch(fail);
 const reroll=document.createElement('button');reroll.textContent='New surface seed';reroll.onclick=()=>patch({surfaceSeed:crypto.getRandomValues(new Uint32Array(1))[0]});host.append(reroll);
 control('Particles',['auto',...PARTICLE_STATES],card.particles??'auto',v=>patch({particles:v}));
 control('Rung',[1,2,3,4,5],card.rung,v=>patch({rung:Number(v),overrideReason:card.overrideReason??''}));control('Pose',[0,1,2,3,4],card.pose,v=>patch({pose:Number(v)}));control('Character',['still','flowing','driving','bright','deep'],card.character,v=>patch({character:v}));
 control('Status',['draft','looks-right','redo'],card.status,v=>patch({status:v}));control('Signature',['off','on'],card.signature?'on':'off',v=>patch({signature:v==='on'}));control('Rain mode',['auto','off'],typeof card.rain==='string'?card.rain:'auto',v=>patch({rain:v}));
 for(const key of ['key','air'])control(`${key} tone`,[0,1],card.paletteEmphasis?.[key]??(key==='key'?0:1),v=>patch({paletteEmphasis:{...card.paletteEmphasis,[key]:Number(v)}}));
 const weather=(key:string,value:unknown)=>{if(card.status==='looks-right'&&!confirm('This section is marked looks right. Replace its weather?'))return;patch({weather:{look:null,lines:'off',rain:'off',mist:false,overrides:{},...card.weather,[key]:value}});};
 control('Lines',[...LINE_PRESETS],card.weather?.lines,v=>weather('lines',v));control('Weather rain',[...RAIN_PRESETS],card.weather?.rain,v=>weather('rain',v));control('Mist',['off','on'],card.weather?.mist?'on':'off',v=>weather('mist',v==='on'));
 const label=document.createElement('label');label.textContent='Override reason';const input=document.createElement('input');input.value=card.overrideReason??'';input.onchange=()=>patch({overrideReason:input.value});label.append(input);host.append(label);
}
function renderOrphans(){
 const t=selected!,box=byId<HTMLDetailsElement>('review-orphans'),list=byId('orphan-list');box.hidden=!t.orphans.length;byId('orphan-count').textContent=String(t.orphans.length);list.replaceChildren();
 for(const orphan of t.orphans){const article=document.createElement('article'),title=document.createElement('strong'),p=document.createElement('p'),label=document.createElement('label'),select=document.createElement('select');title.textContent=orphan.card.anchor.locator||time(orphan.t);p.textContent=orphan.card.note;label.textContent='Reattach to';select.add(new Option('Choose a current locator…',''));
 for(const m of t.locators){const name=m.name||['peak','break','beauty','drop','build','fadeout'].filter(k=>m[k]).join(' ').toUpperCase();select.add(new Option(`${m.name||name} · ${time(m.t)}`,JSON.stringify({locator:name,fallbackT:m.t})));}
 select.onchange=()=>{if(select.value)void flushNote().then(()=>queuePatch(t,orphan.index,{anchor:JSON.parse(select.value)})).then(()=>location.reload()).catch(fail);};label.append(select);article.append(title,p,label);list.append(article);}
}
let scanReport:any=null;
function showScan(){const t=scanReport?.tracks.find((r:any)=>r.id===selected?.id);byId('update-checked').textContent=scanReport?`Checked ${new Date(scanReport.checkedAt).toLocaleTimeString()}${t?.warning?' · '+t.warning:''}`:'Not checked yet';for(const option of menu.options){const row=scanReport?.tracks.find((r:any)=>r.id===option.value);if(row?.warning&&!option.text.includes('●'))option.text+=' · ● SET / RENDER';}}
async function refreshScan(){const r=await fetch('/__local-tracks/vu-update');if(r.ok){scanReport=await r.json();showScan();}}
function renderTrack(){
 const t=selected!;menu.value=t.id;byId('review-flag').hidden=!(t.short||t.missing);byId('review-flag').textContent=t.missing?'Selected render is missing. Choose another track.':`Short render · ${t.title} is ${time(t.duration)}. The selected recording is retained; it may be a partial export.`;
 const blocks=byId('review-blocks');blocks.replaceChildren();for(const [i,s] of t.sections.entries()){const button=document.createElement('button');button.className='section-block '+s.badges.map(b=>`is-${b}`).join(' ');button.style.flex=String(s.end-s.start);button.style.setProperty('--stage-shade',['#273a49','#304956','#365561','#3b5e68','#466c72'][Math.min(4,Math.max(0,s.stage-1))]);button.dataset.section=String(i);button.dataset.locatorTime=String(s.locatorAt);button.title=`${s.label} · ${exact(s.locatorAt,t.bpm)} · ${s.badges.join(', ')||'stage '+s.stage}`;const name=document.createElement('span'),badges=document.createElement('span');name.className='section-name';name.textContent=s.label;badges.className='badges';badges.textContent=`${s.locatorAt.toFixed(1)}s · `+(s.badges.map(b=>b.toUpperCase()).join(' · ')||`STAGE ${s.stage}`);button.append(name,badges);// Brian (1 Dec): a click lands where you click inside the section, not only at its start. Keyboard ← → still jump to starts.
 button.onclick=event=>{const box=button.getBoundingClientRect(),section=t.sections[i],f=event.detail&&box.width>0?Math.max(0,Math.min(1,(event.clientX-box.left)/box.width)):0;void selectSection(i,true,f>.02?section.start+f*(section.end-section.start):undefined).catch(fail);};blocks.append(button);}
 const minors=byId('review-minors');minors.replaceChildren();for(const minor of t.minors){const tick=document.createElement('i');tick.style.left=`${minor.t/t.duration*100}%`;tick.title=minor.name;tick.dataset.locatorTime=String(minor.t);minors.append(tick);}
 byId<HTMLSelectElement>('progression-id').value=t.settings.progression;byId<HTMLSelectElement>('progression-start').value=String(t.settings.startStage??1);byId<HTMLSelectElement>('progression-max').value=String(t.settings.maxStage);byId<HTMLSelectElement>('progression-shape').value=t.settings.shape??'';byId<HTMLInputElement>('progression-reverse').checked=t.settings.reverse;
 byId<HTMLAnchorElement>('fine-tune').href=`/lab/weather?song=${encodeURIComponent(t.id)}`;const warnings=byId('review-warnings');warnings.replaceChildren();for(const warning of t.warnings){const li=document.createElement('li');li.textContent=warning;warnings.append(li);}const table=byId('review-progression-table');table.replaceChildren();for(const section of t.sections){const row=document.createElement('tr');for(const text of [section.label,time(section.locatorAt),section.role,String(section.stage)]){const cell=document.createElement('td');cell.textContent=text;row.append(cell);}table.append(row);}showScan();renderOrphans();renderCard();
}
async function selectTrack(id:string){
 byId('review').dataset.selected='';
 await flushNote();const t=tracks.find(t=>t.id===id);if(!t||t.missing)return;const playing=$player.get().playing;pause();selected=t;sectionIndex=0;
 try{localStorage.setItem('vu-review-track',id);}catch{}const url=new URL(location.href);url.searchParams.set('track',id);history.replaceState({},'',url);renderTrack();
 stageWriter.item(t.media.id,'track',t.duration,{experience:'audiovisual',releaseHref:t.media.href,mediaSource:t.media.src,itemKind:'track',itemId:t.media.id,durationSec:t.duration,peaksUrl:null,scoreUrl:t.media.scoreUrl??null,storyboardUrl:t.media.storyboardUrl??null,releaseKey:t.media.artwork,boundariesSec:[],bpm:null,beatStartAtSec:0});stageWriter.ui('storyboard');stageWriter.route('storyboard-0');stageWriter.transport('paused',0,t.duration);const jumps=sectionJumps;await controller?.refreshMusicData();
 // A section clicked while the track was still loading wins over the default start at 0:00.
 const untouched=()=>jumps===sectionJumps&&selected===t;if(!playing&&untouched())await playTrack(t.media.id,0,t.media.href,{preloadOnly:true});const next=tracks[tracks.indexOf(t)+1];if(next)nextMetadata.src=next.media.src;document.dispatchEvent(new CustomEvent('review:selection',{detail:{id:t.id}}));byId('review').dataset.selected=id;if(untouched()){byId('review-clock').textContent=`0:00 / ${time(t.duration)}`;byId('review-playhead').style.left='0%';}if(playing&&untouched())await playTrack(t.media.id,0,t.media.href);
}
byId<HTMLInputElement>('review-seek').onchange=()=>{const at=Number(byId<HTMLInputElement>('review-seek').value);seek(at);if(selected)void selectSection(reviewSectionAt(selected.sections,at)).catch(fail);};
let sectionJumps=0;
async function selectSection(index:number,play=false,within?:number){
 if(play)sectionJumps++;await flushNote();if(!selected)return;sectionIndex=Math.max(0,Math.min(selected.sections.length-1,index));feedback.textContent='';renderCard();if(play){const at=within??selected.sections[sectionIndex].locatorAt;await playTrack(selected.media.id,at,selected.media.href);}
}
for(const [id,offset] of [['review-prev-track',-1],['review-next-track',1]] as const)byId(id).onclick=()=>{if(!selected)return;const eligible=tracks.filter(t=>!t.missing&&!t.short),at=eligible.indexOf(selected),next=eligible[Math.max(0,Math.min(eligible.length-1,at+offset))];if(next)void selectTrack(next.id).catch(fail);};
for(const [id,album] of [['update-track',false],['update-album',true]] as const)byId(id).onclick=()=>void flushNote().then(async()=>{byId<HTMLButtonElement>(id).disabled=true;feedback.textContent='Checking Ableton sets and renders…';await request({action:'updateAbleton',...(album?{}:{id:selected?.id})});location.reload();}).catch(error=>{byId<HTMLButtonElement>(id).disabled=false;fail(error);});
byId<HTMLButtonElement>('review-play').onclick=()=>void flushNote().then(async()=>{if(!selected||selected.missing)return;if($player.get().id===selected.media.id)toggle();else await playTrack(selected.media.id,selected.sections[sectionIndex].locatorAt,selected.media.href);}).catch(fail);
menu.onchange=()=>void selectTrack(menu.value).catch(error=>{menu.value=selected?.id??'';fail(error);});
note.oninput=()=>{const found=activeCard();if(!selected||!found)return;pending={track:selected,index:found.index,value:note.value};clearTimeout(noteTimer);noteTimer=window.setTimeout(()=>void flushNote().catch(fail),500);};note.onblur=()=>void flushNote().then(()=>{const state=$player.get();if(selected&&state.playing&&state.id===selected.media.id){const i=reviewSectionAt(selected.sections,state.time);if(i!==sectionIndex)return selectSection(i);}}).catch(fail);
for(const [id,status] of [['looks-right','looks-right'],['redo','redo']])byId(id).onclick=()=>{const found=activeCard(),track=selected;if(found&&track)void flushNote().then(()=>queuePatch(track,found.index,{status})).catch(fail);};
for(const [id,key]of [['section-device','deviceOverride'],['section-colour-mode','colourMode']] as const)byId<HTMLSelectElement>(id).onchange=()=>void flushNote().then(async()=>{const found=activeCard();if(!selected||!found)return;await queuePatch(selected,found.index,{[key]:byId<HTMLSelectElement>(id).value});location.reload();}).catch(fail);
override.onchange=()=>void flushNote().then(async()=>{const found=activeCard();if(!selected||!found)return;const value=override.value;await request({action:'progressions',id:selected.id,revision:selected.revision,override:{index:found.index,value:!value?null:/^[1-5]$/.test(value)?Number(value):value}},true);location.reload();}).catch(fail);
for(const control of document.querySelectorAll<HTMLInputElement|HTMLSelectElement>('[data-progression]'))control.onchange=()=>void flushNote().then(async()=>{if(!selected)return;const settings={progression:byId<HTMLSelectElement>('progression-id').value,startStage:Number(byId<HTMLSelectElement>('progression-start').value),maxStage:Number(byId<HTMLSelectElement>('progression-max').value),reverse:byId<HTMLInputElement>('progression-reverse').checked,...(byId<HTMLSelectElement>('progression-shape').value?{shape:byId<HTMLSelectElement>('progression-shape').value}:{shape:null})};if(settings.startStage>settings.maxStage)throw Error('Start stage cannot exceed max stage.');await request({action:'progressions',id:selected.id,revision:selected.revision,settings},true);location.reload();}).catch(fail);
for(const button of document.querySelectorAll<HTMLButtonElement>('[data-action]'))button.onclick=()=>void flushNote().then(async()=>{button.disabled=true;feedback.textContent='Rebuilding…';await request({action:button.dataset.action},button.dataset.action==='progressions');location.reload();}).catch(error=>{button.disabled=false;fail(error);});
byId('contact-sheet').onclick=()=>void flushNote().then(async()=>{if(!selected)return;feedback.textContent='Rendering contact sheet…';const result=await request({action:'progression-sheet',id:selected.id},true);feedback.textContent=`Saved ${result.tracks[0].sheet}`;}).catch(fail);
byId('score-preview').onclick=()=>void flushNote().then(async()=>{const r=await request({action:'album-score'},true);scoreRevision=r.revision;byId('score-report').textContent=r.tracks.map((t:any)=>`${t.title}: ${t.changes.length} draft changes`).join('\n')+'\n'+r.warnings.map((w:any)=>w.message).join('\n');byId<HTMLDialogElement>('score-dialog').showModal();}).catch(fail);
byId('measure-living-face').onclick=()=>void controller?.measureLivingFace().then(data=>{byId('living-face-cost').textContent=JSON.stringify(data);}).catch(fail);
 byId('measure-reveal').onclick=()=>{byId('reveal-cost').textContent='';void controller?.measureReveal().then(result=>{byId('reveal-cost').textContent=JSON.stringify(result);}).catch(fail);};
byId('score-close').onclick=()=>byId<HTMLDialogElement>('score-dialog').close();byId('score-apply').onclick=()=>void request({action:'album-score',apply:true,revision:scoreRevision},true).then(()=>location.reload()).catch(fail);
for(const [id,watch] of [['watch-album',watchAlbum],['watch-handovers',watchHandovers]] as const)byId(id).onclick=()=>void flushNote().then(()=>watch(tracks.map(t=>t.media))).catch(fail);byId('stop-album').onclick=stopAlbumWatch;
byId('dismiss-hint').onclick=()=>{byId('review-hint').hidden=true;try{localStorage.setItem('vu-review-hint','dismissed');}catch{}};
document.addEventListener('keydown',event=>{if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||(event.target as Element).closest('input,textarea,select,[contenteditable=true],dialog[open]'))return;if(!selected)return;
 if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.code)||event.key.toLowerCase()==='n')event.stopImmediatePropagation();
 if(event.code==='Space'){event.preventDefault();event.stopImmediatePropagation();byId('review-play').click();}else if(['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();void selectSection(sectionIndex+(event.key==='ArrowRight'?1:-1),true).catch(fail);}else if(['ArrowUp','ArrowDown'].includes(event.key)){event.preventDefault();const eligible=tracks.filter(t=>!t.missing&&!t.short),i=eligible.indexOf(selected),next=eligible[Math.max(0,Math.min(eligible.length-1,i+(event.key==='ArrowDown'?1:-1)))];if(next)void selectTrack(next.id).catch(fail);}else if(event.key.toLowerCase()==='n'){event.preventDefault();listening?.start();}} ,true);
const unsubscribe=$player.subscribe(state=>{byId('review-play').textContent=selected&&state.id===selected.media.id&&state.playing?'Pause':'Play';const playingTrack=tracks.find(t=>t.media.id===state.id);if(state.playing&&playingTrack&&playingTrack!==selected){selected=playingTrack;sectionIndex=0;renderTrack();const url=new URL(location.href);url.searchParams.set('track',selected.id);history.replaceState({},'',url);}
 if(!selected||state.id!==selected.media.id)return;byId<HTMLInputElement>('review-seek').max=String(selected.duration);byId<HTMLInputElement>('review-seek').value=String(state.time);byId('review-clock').textContent=`${time(state.time)} / ${time(selected.duration)}`;byId('review-playhead').style.left=`${Math.max(0,Math.min(100,state.time/selected.duration*100))}%`;const i=reviewSectionAt(selected.sections,state.time);// While a note is being written, the card stays put so the words land on the section they are about.
 if(state.playing&&i!==sectionIndex&&document.activeElement!==note&&!pending)void selectSection(i).catch(fail);});
window.addEventListener('pagehide',()=>{nextMetadata.removeAttribute('src');nextMetadata.load();unsubscribe();controller?.destroy();});
async function main(){
 bindPlayback();tracks.forEach(t=>registerDevMedia(t.media));stageWriter.ui('storyboard');stageWriter.route('storyboard-0');controller=await initStage({host:byId('stage'),contained:true});controller?.reviewLook(true);controller?.playWeatherLooks(true);byId('picture-loading').hidden=!!controller;
 let remembered='';try{remembered=localStorage.getItem('vu-review-track')??'';byId('review-hint').hidden=localStorage.getItem('vu-review-hint')==='dismissed';}catch{}
 const initial=chooseReviewTrack(tracks,new URLSearchParams(location.search).get('track'),remembered);if(initial)await selectTrack(initial);else{byId<HTMLButtonElement>('review-play').disabled=true;feedback.textContent='No complete render is available. Choose a flagged recording explicitly to inspect it.';}
 void refreshScan().catch(()=>{byId('update-checked').textContent='Scan unavailable; use Update from Ableton to retry.';});techniqueControls=bindTechniqueControls({selected:()=>selected,section:()=>sectionIndex,controller:()=>controller,token,fail,changed:()=>controller?.refreshMusicData()});worldControls=bindWorldControls({tracks,selected:()=>selected,token,fail,changed:()=>controller?.refreshMusicData()});narrativeControls=bindNarrativeControls({selected:()=>selected,section:()=>sectionIndex,token,fail,changed:()=>controller?.refreshMusicData()});listening=bindListeningNotes({selected:()=>selected as any,sectionIndex:()=>sectionIndex,token,fail});listening.render();bindLocatorTiming();byId('review').dataset.ready='1';Object.assign(window,{__review:{controller,writer:stageWriter,player:$player,tracks,state:()=>({id:selected?.id,section:sectionIndex}),selectTrack,selectSection,flushNote}});
}
void main().catch(fail);

// Development-only native-analysis meters; throttle DOM work to four updates/s.
const busPanel=document.createElement('details');busPanel.innerHTML='<summary>Music modulation</summary>';const meters=new Map<string,HTMLMeterElement>();
for(const key of ['kick','bass','hats','pads','lead','bright','energy','depth']){const label=document.createElement('label');label.textContent=key;const meter=document.createElement('meter');meter.min=0;meter.max=1;label.append(meter);busPanel.append(label);meters.set(key,meter);}document.getElementById('locator-timing')?.after(busPanel);
let lastBus=0;document.addEventListener('stage:locator-frame',event=>{if(performance.now()-lastBus<250)return;lastBus=performance.now();const bus=(event as CustomEvent).detail.modulation;if(bus)for(const [key,meter]of meters)meter.value=bus[key]??0;});

const themeLegend=document.createElement('p');themeLegend.textContent=THEME_SIGNATURES.map(t=>`THEME${t.id}: ${t.name}`).join(' · ');document.getElementById('review-warnings')?.after(themeLegend);
