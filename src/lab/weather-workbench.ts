import {initStage,type StageController} from '../components/stage/runtime';
import {bindPlayback,registerDevMedia,playTrack,pause,seek,$player,type MediaItem} from '../lib/player';
import {stageWriter} from '../lib/stage-bridge';
import {weatherDefaults,weatherSettings,selectWeatherPreset,type WeatherSettings} from '../components/stage/weather';
import {cardFromWeather,settingsFromCard,weatherBadge,type WeatherCard} from '../components/stage/weather-cards';
import type {ParticleRain} from '../components/stage/particle-weather';
import type {ParticleLight} from '../components/stage/particle-light';
type Song={id:string;title:string;vu:number;available:boolean};
type Section=ParticleLight&{rain?:ParticleRain|'auto'|'off';start:number;end:number;label:string;weather:WeatherCard|null;reviewed:boolean;orchestration?:{stage:number;nextFace:string};sameAsPrevious?:boolean;source?:string;note?:string};
type View={id:string;title:string;revision:string;media:MediaItem;sections:Section[]};
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const feedback=$('feedback'),songMenu=$<HTMLSelectElement>('song');
let songs:Song[]=[],view:View|null=null,index=0,controller:StageController|null=null,watching=true,loadSerial=0;
let settings:WeatherSettings={...weatherDefaults(),drive:'track',palette:'track'},looks:{name:string;settings:WeatherSettings}[]=[];
let particleDirty=false;
function particleValues(){
 const light:ParticleLight={};
 for(const key of ['backlight','wind','rays'] as const){const auto=document.querySelector<HTMLInputElement>(`[data-particle-auto=${key}]`)!;const slider=document.querySelector<HTMLInputElement>(`[data-particle=${key}]`)!;slider.disabled=auto.checked;if(!auto.checked)light[key]=Number(slider.value);}
 return{rain:{amount:Number($<HTMLInputElement>('particle-amount').value),wind:Number($<HTMLInputElement>('particle-rain-wind').value),arrive:$<HTMLInputElement>('particle-arrive').checked},...light};
}
function particleInputs(){
 const section=view?.sections[index];particleDirty=false;
 const rain=typeof section?.rain==='object'?section.rain:{amount:0,wind:.25,arrive:true};
 $<HTMLInputElement>('particle-amount').value=String(rain.amount);$<HTMLInputElement>('particle-rain-wind').value=String(rain.wind);$<HTMLInputElement>('particle-arrive').checked=rain.arrive;
 for(const key of ['backlight','wind','rays'] as const){const value=section?.[key];const auto=document.querySelector<HTMLInputElement>(`[data-particle-auto=${key}]`)!;const slider=document.querySelector<HTMLInputElement>(`[data-particle=${key}]`)!;auto.checked=value===undefined;slider.value=String(value??.5);slider.disabled=auto.checked;}
}
for(const control of document.querySelectorAll<HTMLInputElement>('#particle-controls input'))control.addEventListener('input',()=>{if(!view)return;particleDirty=true;watching=false;controller?.previewParticles(particleValues());feedback.textContent='Particle preview. Save to a draft section to keep it.';});
const mmss=(s:number)=>`${Math.floor(Math.max(0,s)/60)}:${String(Math.floor(Math.max(0,s)%60)).padStart(2,'0')}`;
async function call(input?:unknown,id?:string){
 const response=await fetch('/__lab/weather-workbench'+(id?`?id=${encodeURIComponent(id)}`:''),input?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)}:{cache:'no-store'});
 const data=await response.json();if(!response.ok)throw Object.assign(Error(data.error||'That did not work.'),{status:response.status});return data;
}
function show(error:unknown){feedback.textContent=error instanceof Error?error.message:String(error);}
function step(n:number){
 for(const b of document.querySelectorAll<HTMLButtonElement>('[data-step]'))b.setAttribute('aria-pressed',String(Number(b.dataset.step)===n));
 for(const panel of document.querySelectorAll<HTMLElement>('[data-panel]'))panel.hidden=matchMedia('(max-width:767px)').matches&&Number(panel.dataset.panel)!==n;
}
for(const button of document.querySelectorAll<HTMLButtonElement>('[data-step]'))button.onclick=()=>step(Number(button.dataset.step));
addEventListener('resize',()=>step(Number(document.querySelector('[data-step][aria-pressed=true]')?.getAttribute('data-step')||0)));
function controls(){
 for(const group of ['line','rain'] as const)for(const b of document.querySelectorAll<HTMLButtonElement>(`[data-${group}]`))b.setAttribute('aria-pressed',String(b.dataset[group]===settings[group]));
 for(const b of document.querySelectorAll<HTMLButtonElement>('[data-mist]'))b.setAttribute('aria-pressed',String((b.dataset.mist==='on')===(settings.mist>0)));
 for(const input of document.querySelectorAll<HTMLInputElement>('[data-control]')){const k=input.dataset.control as keyof typeof settings;input.value=String(settings[k]);document.querySelector(`[data-value=${k}]`)!.textContent=input.value;}
 $<HTMLInputElement>('fake').checked=settings.drive==='fake';$<HTMLSelectElement>('palette').value=settings.palette;
}
function manual(){watching=false;controller?.playWeatherLooks(false);controller?.previewWeather(settings);controls();feedback.textContent=`Preview: ${weatherBadge(cardFromWeather(settings))}. Not saved yet.`;}
for(const group of ['line','rain'] as const)for(const button of document.querySelectorAll<HTMLButtonElement>(`[data-${group}]`))button.onclick=()=>{settings=selectWeatherPreset(settings,group,button.dataset[group]!);manual();};
for(const button of document.querySelectorAll<HTMLButtonElement>('[data-mist]'))button.onclick=()=>{settings.mist=button.dataset.mist==='on'?.5:0;manual();};
for(const input of document.querySelectorAll<HTMLInputElement>('[data-control]'))input.oninput=()=>{settings=weatherSettings({...settings,[input.dataset.control!]:Number(input.value)});manual();};
$<HTMLInputElement>('fake').onchange=()=>{settings.drive=$<HTMLInputElement>('fake').checked?'fake':'track';manual();};
$<HTMLSelectElement>('palette').onchange=()=>{settings.palette=$<HTMLSelectElement>('palette').value;manual();};
$('tap').onclick=()=>controller?.weatherBeat();
function sections(){
 particleInputs();
 const box=$('sections');box.replaceChildren();if(!view)return;
 view.sections.forEach((section,i)=>{
  const button=document.createElement('button');button.type='button';button.setAttribute('aria-pressed',String(i===index));button.textContent=`${mmss(section.start)} · ${section.label}`;
  const badge=document.createElement('small');badge.textContent=[weatherBadge(section.weather),section.orchestration?`Surface · ${section.orchestration.nextFace}`:''].filter(Boolean).join(' · ')||'No saved look';button.append(badge);if(section.sameAsPrevious){const warning=document.createElement('small');warning.textContent='Same as previous';warning.style.color='#e5b65b';button.append(warning);}button.onclick=()=>{index=i;void position(section.start+Math.min(.05,(section.end-section.start)/2));};box.append(button);
 });
 const section=view.sections[index];$('save-context').textContent=`${view.title} · ${section.label} (${mmss(section.start)})${section.reviewed?' · looks right':''}`;
 $('section-note').textContent=`Selected: ${section.label}. ${section.note||""} Section clicks and Position show its saved colour, surface and weather.`;
}
function songOptions(){
 const query=$<HTMLInputElement>('search').value.toLowerCase(),id=songMenu.value||view?.id||'';songMenu.replaceChildren();
 for(const song of songs.filter(s=>s.title.toLowerCase().includes(query))){const option=new Option(`${song.vu>=0?'Vũ · ':''}${song.title}${song.available?'':' · recording needed'}`,song.id);songMenu.add(option);}
 if([...songMenu.options].some(o=>o.value===id))songMenu.value=id;else songMenu.selectedIndex=!view&&songMenu.options.length?0:-1;
}
$<HTMLInputElement>('search').oninput=songOptions;
function lockButtons(disabled:boolean){for(const id of ['split-section','merge-section','save-section','save-remaining','clear','watch','rebuild','play','start'])$<HTMLButtonElement>(id).disabled=disabled;for(const control of document.querySelectorAll<HTMLButtonElement|HTMLInputElement|HTMLSelectElement>('[data-line],[data-rain],[data-mist],[data-control],#looks,#fake,#palette'))control.disabled=disabled;}
lockButtons(true);
async function load(id:string,keep=false){
 const serial=++loadSerial;if(!keep)view=null;lockButtons(true);feedback.textContent='Loading song…';try{
  const next=await call(undefined,id) as View;if(serial!==loadSerial)return;view=next;registerDevMedia(next.media);if(!keep){stageWriter.item(next.media.id,'track',next.media.duration,{itemKind:'track',itemId:next.media.id,durationSec:next.media.duration,peaksUrl:next.media.peaksUrl??null,scoreUrl:next.media.scoreUrl??null,storyboardUrl:next.media.storyboardUrl??null,releaseKey:next.media.artwork,boundariesSec:[],bpm:next.media.bpm??null,beatStartAtSec:0});stageWriter.transport('paused',0,next.media.duration);}
  if(!keep){index=0;settings=settingsFromCard(next.sections[0]?.weather);$<HTMLInputElement>('position').value='0';$('time').textContent=`0:00 / ${mmss(next.media.duration)}`;}
  index=Math.min(index,next.sections.length-1);$<HTMLInputElement>('position').max=String(next.media.duration);sections();controls();
  await controller?.refreshMusicData();if(serial!==loadSerial)return;
  if(!keep){watching=true;controller?.playWeatherLooks(true);}
  feedback.textContent=`${view.title} · ${view.sections.length} sections. Position previews the saved section. Look controls audition an unsaved weather edit.`;
  const url=new URL(location.href);url.searchParams.set('song',id);history.replaceState(null,'',url);
 }catch(error){show(error);}finally{if(serial===loadSerial)lockButtons(!view);}
}
songMenu.onchange=()=>{pause();void load(songMenu.value);};
$('play').onclick=()=>{if(view)void playTrack(view.media.id,$player.get().id===view.media.id?undefined:0);};
async function position(time:number){
 if(!view)return;const selectedId=view.id,media=view.media,playing=$player.get().id===media.id&&$player.get().playing;
 watching=true;controller?.playWeatherLooks(true);index=Math.max(0,view.sections.findLastIndex(s=>time>=s.start));settings=settingsFromCard(view.sections[index]?.weather);controls();sections();
 const selectedLabel=view.sections[index].label;
 if($player.get().id===media.id)seek(time);else{const loading=playTrack(media.id,time);if(!playing)pause();await loading;}
 if(view?.id!==selectedId)return;
 feedback.textContent=`Showing saved section: ${view.title} · ${selectedLabel}.`;
}
$('pause').onclick=pause;$('start').onclick=()=>void position(0);
$<HTMLInputElement>('position').oninput=()=>void position(Number($<HTMLInputElement>('position').value));
$player.subscribe(player=>{
 if(!view||player.id!==view.media.id)return;
 $('time').textContent=`${mmss(player.time)} / ${mmss(player.duration)}`;$<HTMLInputElement>('position').value=String(player.time);
 if(view&&player.id===view.media.id){const active=Math.max(0,view.sections.findLastIndex(s=>player.time>=s.start));for(const [i,b]of [...document.querySelectorAll<HTMLButtonElement>('#sections button')].entries())b.setAttribute('aria-current',String(i===active));if(watching&&active!==index){index=active;settings=settingsFromCard(view.sections[index]?.weather);controls();sections();}}
});
async function save(scope:'section'|'remaining'|'clear',confirmReviewed=false){
 if(!view)return;const id=view.id;
 try{
  const result=await call({action:'save',id,revision:view.revision,index,scope,weather:cardFromWeather(settings,$<HTMLInputElement>('look-name').value.trim()||null),confirmReviewed,...(particleDirty&&scope!=='clear'?{particles:particleValues()}:{})});
  if(result.changes.length){feedback.textContent='Saved. Updating the preview…';try{await call({action:'rebuild',id});}catch(error){await load(id,true);throw Error(`Saved, but the preview could not rebuild: ${error instanceof Error?error.message:String(error)}. Use Retry rebuild.`);}}
  await load(id,true);await controller?.refreshMusicData();if(result.changes.length&&view)await position(view.sections[index].start+.05);
  feedback.textContent=result.changes.length?`Saved and rebuilt ${result.changes.length} section${result.changes.length===1?'':'s'}. Preview is up to date.`:'No eligible sections changed.';
 }catch(error){if((error as {status?:number}).status===409&&String(error).includes('looks right')&&!confirmReviewed){if(confirm('This section is marked looks right. Replace?'))await save(scope,true);}else show(error);}
}
$('save-section').onclick=()=>void save('section');$('save-remaining').onclick=()=>void save('remaining');$('clear').onclick=()=>void save('clear');
async function loadLooks(){const response=await fetch('/__lab/weather-presets');if(!response.ok)throw Error('Could not load looks.');looks=(await response.json()).presets;$<HTMLSelectElement>('looks').replaceChildren(new Option('Choose a saved look',''),...looks.map((look,i)=>new Option(look.name,String(i))));}
$<HTMLSelectElement>('looks').onchange=()=>{const value=$<HTMLSelectElement>('looks').value;if(value==='')return;const look=looks[Number(value)];if(look){settings=weatherSettings({...look.settings,drive:'track',palette:'track'});$<HTMLInputElement>('look-name').value=look.name;manual();}};
$('save-look').onclick=async()=>{try{const name=$<HTMLInputElement>('look-name').value.trim();if(!name)throw Error('Name this look first.');const response=await fetch('/__lab/weather-presets',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,settings})});if(!response.ok)throw Error((await response.json()).error);await loadLooks();feedback.textContent=`Saved look “${name}”.`;}catch(error){show(error);}};
function hide(value:boolean){if(!value&&watching&&view){settings=settingsFromCard(view.sections[index]?.weather);controls();}document.body.classList.toggle('watching',value);$('show-controls').hidden=!value;}
$('show-controls').onclick=()=>hide(false);addEventListener('keydown',event=>{if(event.key.toLowerCase()==='h'&&!(event.target as Element).closest('input,select,textarea'))hide(!document.body.classList.contains('watching'));});
$('watch').onclick=async()=>{if(!view)return;watching=true;controller?.playWeatherLooks(true);await controller?.refreshMusicData();await playTrack(view.media.id,$<HTMLSelectElement>('watch-from').value==='section'?Math.max(0,view.sections[index].start-4):0);hide(true);};
$('rebuild').onclick=async()=>{if(!view)return;try{feedback.textContent='Rebuilding…';await call({action:'rebuild',id:view.id});await load(view.id,true);await controller?.refreshMusicData();feedback.textContent='Storyboard rebuilt. Saved looks retained.';}catch(error){show(error);}};
$('unreleased').onclick=event=>{if(!view){event.preventDefault();return;}$<HTMLAnchorElement>('unreleased').href=`/worksheet?tune=${encodeURIComponent(view.id)}`;};
$('how').onclick=()=>$<HTMLDialogElement>('guide').showModal();$('close-guide').onclick=()=>$<HTMLDialogElement>('guide').close();

async function sectionEdit(operation:'split'|'merge'){
 if(!view)return;try{await call({action:'section-edit',id:view.id,revision:view.revision,operation,index,time:$player.get().time});await load(view.id,true);feedback.textContent='Section timing saved. Later locator changes take precedence.';}catch(error){show(error);}
}
$('split-section').onclick=()=>void sectionEdit('split');$('merge-section').onclick=()=>void sectionEdit('merge');
let scoreRevision='';
$('score-preview').onclick=async()=>{try{const report=await call({action:'album-score'});scoreRevision=report.revision;$('score-report').textContent=report.tracks.map((t:{title:string;changes:{label:string}[]})=>`${t.title}: ${t.changes.length} draft sections`).join('\n')+'\n\n'+report.warnings.map((w:{rule:number;message:string})=>`Rule ${w.rule}: ${w.message}`).join('\n')+'\nWave ladder / fractal / surface hits: unavailable, performance gate pending.';$<HTMLDialogElement>('score-dialog').showModal();}catch(error){show(error);}};
$('score-close').onclick=()=>$<HTMLDialogElement>('score-dialog').close();
$('score-apply').onclick=async()=>{try{await call({action:'album-score',apply:true,revision:scoreRevision});$<HTMLDialogElement>('score-dialog').close();if(view)await load(view.id,true);feedback.textContent='Album score applied to draft cards. Reviewed and redo cards retained.';}catch(error){show(error);}};

async function main(){
 bindPlayback();stageWriter.ui('storyboard');stageWriter.route('home');controller=await initStage({host:$('stage')});controller?.reviewLook(new URLSearchParams(location.search).get('look')!=='0');controller?.playWeatherLooks(true);Object.assign(window,{__weatherWorkbench:{controller,writer:stageWriter,player:$player,state:()=>({view,index,settings,watching})}});
 const catalog=await call();songs=catalog.songs;songOptions();await loadLooks();const requested=new URLSearchParams(location.search).get('song');if(requested&&songs.some(s=>s.id===requested))songMenu.value=requested;if(songMenu.value)await load(songMenu.value);step(0);
}
void main().catch(show);
