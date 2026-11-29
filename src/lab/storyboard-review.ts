import {initStage,type StageController} from '../components/stage/runtime';
import {bindPlayback,registerDevMedia,playTrack,pause,toggle,seek,$player,type MediaItem} from '../lib/player';
import {stageWriter} from '../lib/stage-bridge';
import {watchAlbum,watchHandovers,stopAlbumWatch} from '../lib/album-watch';
import {chooseReviewTrack,reviewSectionAt} from './storyboard-review-model.mjs';
import {bindLocatorTiming} from './locator-timing';
import {LINE_PRESETS,RAIN_PRESETS} from '../components/stage/weather';
interface Card {anchor:{locator?:string;fallbackT:number;orphaned?:boolean};note:string;status:string;source:string;progression?:{id:string;stage:number;role:string;override?:number|string};[key:string]:any}
interface Section {start:number;end:number;locatorAt:number;label:string;badges:string[];stage:number;role:string;cycle:number;family:string;cardIndex:number|null}
interface ReviewTrack {id:string;title:string;duration:number;short:boolean;missing:boolean;revision:string;settings:{progression:string;startStage?:number;maxStage:number;reverse:boolean;shape?:string};sections:Section[];locators:{t:number;name:string;[key:string]:any}[];minors:{t:number;name:string}[];cards:Card[];orphans:{index:number;t:number;card:Card}[];warnings:string[];media:MediaItem}
const byId=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const tracks=JSON.parse(byId('review-data').textContent!) as ReviewTrack[],menu=byId<HTMLSelectElement>('review-track'),feedback=byId('board-feedback');
const note=byId<HTMLTextAreaElement>('section-note'),override=byId<HTMLSelectElement>('section-override');
let selected:ReviewTrack|null=null,sectionIndex=0,controller:StageController|null=null,writes:Promise<unknown>=Promise.resolve(),pending:{track:ReviewTrack;index:number;value:string}|null=null,noteTimer=0,scoreRevision='';
const time=(t:number)=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
const fail=(error:unknown)=>{feedback.textContent=error instanceof Error?error.message:String(error);};
const token=fetch('/__local-tracks/worksheet').then(async r=>{if(!r.ok)throw Error('Local authoring is unavailable');return(await r.json()).token as string;});
async function request(input:Record<string,unknown>,weather=false){
 const response=await fetch(weather?'/__lab/weather-workbench':'/__local-tracks/storyboard',{method:'POST',headers:{'Content-Type':'application/json',...(!weather?{'X-Studio-Token':await token}:{})},body:JSON.stringify({album:'vu',...input})});
 const text=await response.text();let data;try{data=JSON.parse(text);}catch{throw Error(text||'Save failed');}if(!response.ok)throw Error(data.error||text);return data;
}
function queuePatch(track:ReviewTrack,index:number,patch:Record<string,unknown>){
 writes=writes.catch(()=>{}).then(async()=>{feedback.textContent='Saving…';const data=await request({action:'editCard',id:track.id,index,revision:track.revision,patch,confirmReviewed:!!patch.weather&&track.cards[index].status==='looks-right'});track.revision=data.revision;Object.assign(track.cards[index],patch);feedback.textContent='Saved on this Mac.';if(selected===track)renderCard();});return writes;
}
function flushNote(){clearTimeout(noteTimer);if(!pending)return writes.catch(error=>{if(pending)throw error;});const p=pending;pending=null;return queuePatch(p.track,p.index,{note:p.value}).catch(error=>{if(!pending)pending=p;throw error;});}
function activeCard(){if(!selected)return null;const i=selected.sections[sectionIndex]?.cardIndex;return i==null?null:{index:i,card:selected.cards[i]};}
function renderCard(){
 const t=selected,s=t?.sections[sectionIndex],found=activeCard();if(!t||!s)return;
 byId('section-title').textContent=s.label;byId('section-time').textContent=`${time(s.start)} — ${time(s.end)}`;
 byId('section-role').textContent=s.role==='break'?`Break ${Math.max(1,s.cycle)} · ${s.family}`:`${t.settings.progression} · ${s.role==='stage'?`Stage ${s.stage}`:s.role.charAt(0).toUpperCase()+s.role.slice(1)}${s.badges.length?' · '+s.badges.map(x=>x.toUpperCase()).join(' / '):''}`;
 note.disabled=!found;override.disabled=!found||found.card.status!=='draft'||found.card.source!=='progression';
 if(note!==document.activeElement||!pending)note.value=found?.card.note??'';
 override.value=String(found?.card.progression?.override??'');
 for(const [id,status] of [['looks-right','looks-right'],['redo','redo']]){const b=byId<HTMLButtonElement>(id);b.disabled=!found;b.setAttribute('aria-pressed',String(found?.card.status===status));}
 byId('section-status').textContent=found?`Status: ${found.card.status==='looks-right'?'looks right':found.card.status}`:'No card for this section. Generate drafts in Tools to add one.';
 for(const [i,b] of [...byId('review-blocks').querySelectorAll<HTMLButtonElement>('button')].entries())b.setAttribute('aria-current',String(i===sectionIndex));
 renderAdvanced();
}
function renderAdvanced(){
 const host=byId('advanced-card'),found=activeCard();host.replaceChildren();if(!selected||!found)return;const track=selected,{card,index}=found;
 const control=(name:string,values:(string|number)[],value:unknown,save:(value:string)=>void)=>{const label=document.createElement('label');label.textContent=name;const select=document.createElement('select');for(const v of values)select.add(new Option(String(v),String(v)));select.value=String(value??values[0]);select.onchange=()=>save(select.value);label.append(select);host.append(label);};
 const patch=(value:Record<string,unknown>)=>void flushNote().then(()=>queuePatch(track,index,value)).catch(fail);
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
function renderTrack(){
 const t=selected!;menu.value=t.id;byId('review-flag').hidden=!(t.short||t.missing);byId('review-flag').textContent=t.missing?'Selected render is missing. Choose another track.':`Short render · ${t.title} is ${time(t.duration)}. The selected recording is retained; it may be a partial export.`;
 const blocks=byId('review-blocks');blocks.replaceChildren();for(const [i,s] of t.sections.entries()){const button=document.createElement('button');button.className='section-block '+s.badges.map(b=>`is-${b}`).join(' ');button.style.flex=String(s.end-s.start);button.style.setProperty('--stage-shade',['#273a49','#304956','#365561','#3b5e68','#466c72'][Math.min(4,Math.max(0,s.stage-1))]);button.dataset.section=String(i);button.dataset.locatorTime=String(s.locatorAt);button.title=`${s.label} · ${time(s.start)} · ${s.badges.join(', ')||'stage '+s.stage}`;const name=document.createElement('span'),badges=document.createElement('span');name.className='section-name';name.textContent=s.label;badges.className='badges';badges.textContent=s.badges.map(b=>b.toUpperCase()).join(' · ')||`STAGE ${s.stage}`;button.append(name,badges);button.onclick=()=>void selectSection(i,true).catch(fail);blocks.append(button);}
 const minors=byId('review-minors');minors.replaceChildren();for(const minor of t.minors){const tick=document.createElement('i');tick.style.left=`${minor.t/t.duration*100}%`;tick.title=minor.name;minors.append(tick);}
 byId<HTMLSelectElement>('progression-id').value=t.settings.progression;byId<HTMLSelectElement>('progression-start').value=String(t.settings.startStage??1);byId<HTMLSelectElement>('progression-max').value=String(t.settings.maxStage);byId<HTMLSelectElement>('progression-shape').value=t.settings.shape??'';byId<HTMLInputElement>('progression-reverse').checked=t.settings.reverse;
 byId<HTMLAnchorElement>('fine-tune').href=`/lab/weather?song=${encodeURIComponent(t.id)}`;const warnings=byId('review-warnings');warnings.replaceChildren();for(const warning of t.warnings){const li=document.createElement('li');li.textContent=warning;warnings.append(li);}renderOrphans();renderCard();
}
async function selectTrack(id:string){
 await flushNote();const t=tracks.find(t=>t.id===id);if(!t||t.missing)return;const playing=$player.get().playing;pause();selected=t;sectionIndex=0;
 try{localStorage.setItem('vu-review-track',id);}catch{}const url=new URL(location.href);url.searchParams.set('track',id);history.replaceState({},'',url);renderTrack();
 stageWriter.item(t.media.id,'track',t.duration,{itemKind:'track',itemId:t.media.id,durationSec:t.duration,peaksUrl:null,scoreUrl:t.media.scoreUrl??null,storyboardUrl:t.media.storyboardUrl??null,releaseKey:t.media.artwork,boundariesSec:[],bpm:null,beatStartAtSec:0});stageWriter.ui('storyboard');stageWriter.route('storyboard-0');stageWriter.transport('paused',0,t.duration);await controller?.refreshMusicData();document.dispatchEvent(new CustomEvent('review:selection',{detail:{id:t.id}}));byId('review').dataset.selected=id;byId('review-clock').textContent=`0:00 / ${time(t.duration)}`;byId('review-playhead').style.left='0%';if(playing)await playTrack(t.media.id,0,t.media.href);
}
async function selectSection(index:number,play=false){
 await flushNote();if(!selected)return;sectionIndex=Math.max(0,Math.min(selected.sections.length-1,index));feedback.textContent='';renderCard();if(play){const at=selected.sections[sectionIndex].locatorAt;await playTrack(selected.media.id,at,selected.media.href);if($player.get().id===selected.media.id)seek(at);}
}
byId<HTMLButtonElement>('review-play').onclick=()=>void flushNote().then(async()=>{if(!selected||selected.missing)return;if($player.get().id===selected.media.id)toggle();else await playTrack(selected.media.id,selected.sections[sectionIndex].locatorAt,selected.media.href);}).catch(fail);
menu.onchange=()=>void selectTrack(menu.value).catch(error=>{menu.value=selected?.id??'';fail(error);});
note.oninput=()=>{const found=activeCard();if(!selected||!found)return;pending={track:selected,index:found.index,value:note.value};clearTimeout(noteTimer);noteTimer=window.setTimeout(()=>void flushNote().catch(fail),500);};note.onblur=()=>void flushNote().catch(fail);
for(const [id,status] of [['looks-right','looks-right'],['redo','redo']])byId(id).onclick=()=>{const found=activeCard(),track=selected;if(found&&track)void flushNote().then(()=>queuePatch(track,found.index,{status})).catch(fail);};
override.onchange=()=>void flushNote().then(async()=>{const found=activeCard();if(!selected||!found)return;const value=override.value;await request({action:'progressions',id:selected.id,revision:selected.revision,override:{index:found.index,value:!value?null:/^[1-5]$/.test(value)?Number(value):value}},true);location.reload();}).catch(fail);
for(const control of document.querySelectorAll<HTMLInputElement|HTMLSelectElement>('[data-progression]'))control.onchange=()=>void flushNote().then(async()=>{if(!selected)return;const settings={progression:byId<HTMLSelectElement>('progression-id').value,startStage:Number(byId<HTMLSelectElement>('progression-start').value),maxStage:Number(byId<HTMLSelectElement>('progression-max').value),reverse:byId<HTMLInputElement>('progression-reverse').checked,...(byId<HTMLSelectElement>('progression-shape').value?{shape:byId<HTMLSelectElement>('progression-shape').value}:{shape:null})};if(settings.startStage>settings.maxStage)throw Error('Start stage cannot exceed max stage.');await request({action:'progressions',id:selected.id,revision:selected.revision,settings},true);location.reload();}).catch(fail);
for(const button of document.querySelectorAll<HTMLButtonElement>('[data-action]'))button.onclick=()=>void flushNote().then(async()=>{button.disabled=true;feedback.textContent='Rebuilding…';await request({action:button.dataset.action},button.dataset.action==='progressions');location.reload();}).catch(error=>{button.disabled=false;fail(error);});
byId('contact-sheet').onclick=()=>void flushNote().then(async()=>{if(!selected)return;feedback.textContent='Rendering contact sheet…';const result=await request({action:'progression-sheet',id:selected.id},true);feedback.textContent=`Saved ${result.tracks[0].sheet}`;}).catch(fail);
byId('score-preview').onclick=()=>void flushNote().then(async()=>{const r=await request({action:'album-score'},true);scoreRevision=r.revision;byId('score-report').textContent=r.tracks.map((t:any)=>`${t.title}: ${t.changes.length} draft changes`).join('\n')+'\n'+r.warnings.map((w:any)=>w.message).join('\n');byId<HTMLDialogElement>('score-dialog').showModal();}).catch(fail);
byId('score-close').onclick=()=>byId<HTMLDialogElement>('score-dialog').close();byId('score-apply').onclick=()=>void request({action:'album-score',apply:true,revision:scoreRevision},true).then(()=>location.reload()).catch(fail);
for(const [id,watch] of [['watch-album',watchAlbum],['watch-handovers',watchHandovers]] as const)byId(id).onclick=()=>void flushNote().then(()=>watch(tracks.map(t=>t.media))).catch(fail);byId('stop-album').onclick=stopAlbumWatch;
byId('dismiss-hint').onclick=()=>{byId('review-hint').hidden=true;try{localStorage.setItem('vu-review-hint','dismissed');}catch{}};
document.addEventListener('keydown',event=>{if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||(event.target as Element).closest('input,textarea,select,[contenteditable=true],dialog[open]'))return;if(!selected)return;
 if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.code)||event.key.toLowerCase()==='n')event.stopImmediatePropagation();
 if(event.code==='Space'){event.preventDefault();event.stopImmediatePropagation();byId('review-play').click();}else if(['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();void selectSection(sectionIndex+(event.key==='ArrowRight'?1:-1),true).catch(fail);}else if(['ArrowUp','ArrowDown'].includes(event.key)){event.preventDefault();const eligible=tracks.filter(t=>!t.missing&&!t.short),i=eligible.indexOf(selected),next=eligible[Math.max(0,Math.min(eligible.length-1,i+(event.key==='ArrowDown'?1:-1)))];if(next)void selectTrack(next.id).catch(fail);}else if(event.key.toLowerCase()==='n'){event.preventDefault();note.focus();}} ,true);
const unsubscribe=$player.subscribe(state=>{byId('review-play').textContent=selected&&state.id===selected.media.id&&state.playing?'Pause':'Play';const playingTrack=tracks.find(t=>t.media.id===state.id);if(state.playing&&playingTrack&&playingTrack!==selected){selected=playingTrack;sectionIndex=0;renderTrack();const url=new URL(location.href);url.searchParams.set('track',selected.id);history.replaceState({},'',url);}
 if(!selected||state.id!==selected.media.id)return;byId('review-clock').textContent=`${time(state.time)} / ${time(selected.duration)}`;byId('review-playhead').style.left=`${Math.max(0,Math.min(100,state.time/selected.duration*100))}%`;const i=reviewSectionAt(selected.sections,state.time);if(i!==sectionIndex)void selectSection(i).catch(fail);});
window.addEventListener('pagehide',()=>{unsubscribe();controller?.destroy();});
async function main(){
 bindPlayback();tracks.forEach(t=>registerDevMedia(t.media));stageWriter.ui('storyboard');stageWriter.route('storyboard-0');controller=await initStage({host:byId('stage'),contained:true});controller?.reviewLook(true);controller?.playWeatherLooks(true);byId('picture-loading').hidden=!!controller;
 let remembered='';try{remembered=localStorage.getItem('vu-review-track')??'';byId('review-hint').hidden=localStorage.getItem('vu-review-hint')==='dismissed';}catch{}
 const initial=chooseReviewTrack(tracks,new URLSearchParams(location.search).get('track'),remembered);if(initial)await selectTrack(initial);else{byId<HTMLButtonElement>('review-play').disabled=true;feedback.textContent='No complete render is available. Choose a flagged recording explicitly to inspect it.';}
 bindLocatorTiming();byId('review').dataset.ready='1';Object.assign(window,{__review:{controller,writer:stageWriter,player:$player,tracks,state:()=>({id:selected?.id,section:sectionIndex}),selectTrack,selectSection,flushNote}});
}
void main().catch(fail);
