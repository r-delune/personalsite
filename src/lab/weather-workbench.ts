import {initStage,type StageController} from '../components/stage/runtime';
import {bindPlayback,registerDevMedia,playTrack,pause,seek,$player,type MediaItem} from '../lib/player';
import {stageWriter} from '../lib/stage-bridge';
import {weatherDefaults,weatherSettings,selectWeatherPreset,type WeatherSettings} from '../components/stage/weather';
import {cardFromWeather,settingsFromCard,weatherBadge,type WeatherCard} from '../components/stage/weather-cards';
type Song={id:string;title:string;vu:number;available:boolean};
type Section={start:number;end:number;label:string;weather:WeatherCard|null;reviewed:boolean};
type View={id:string;title:string;revision:string;media:MediaItem;sections:Section[]};
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const feedback=$('feedback'),songMenu=$<HTMLSelectElement>('song');
let songs:Song[]=[],view:View|null=null,index=0,controller:StageController|null=null,watching=false,loadSerial=0;
let settings:WeatherSettings={...weatherDefaults(),drive:'track',palette:'track'},looks:{name:string;settings:WeatherSettings}[]=[];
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
 const box=$('sections');box.replaceChildren();if(!view)return;
 view.sections.forEach((section,i)=>{
  const button=document.createElement('button');button.type='button';button.setAttribute('aria-pressed',String(i===index));button.textContent=`${mmss(section.start)} · ${section.label}`;
  const badge=document.createElement('small');badge.textContent=weatherBadge(section.weather)||'No saved look';button.append(badge);button.onclick=()=>{index=i;void playTrack(view!.media.id,Math.max(0,section.start-4));settings=settingsFromCard(section.weather);manual();sections();};box.append(button);
 });
 const section=view.sections[index];$('save-context').textContent=`${view.title} · ${section.label} (${mmss(section.start)})${section.reviewed?' · looks right':''}`;
 $('section-note').textContent=`Selected: ${section.label}. Clicking a section seeks four seconds before it.`;
}
function songOptions(){
 const query=$<HTMLInputElement>('search').value.toLowerCase(),id=songMenu.value||view?.id||'';songMenu.replaceChildren();
 for(const song of songs.filter(s=>s.title.toLowerCase().includes(query))){const option=new Option(`${song.vu>=0?'Vũ · ':''}${song.title}${song.available?'':' · recording needed'}`,song.id);songMenu.add(option);}
 if([...songMenu.options].some(o=>o.value===id))songMenu.value=id;else songMenu.selectedIndex=!view&&songMenu.options.length?0:-1;
}
$<HTMLInputElement>('search').oninput=songOptions;
function lockButtons(disabled:boolean){for(const id of ['save-section','save-remaining','clear','watch','rebuild','play','start'])$<HTMLButtonElement>(id).disabled=disabled;for(const control of document.querySelectorAll<HTMLButtonElement|HTMLInputElement|HTMLSelectElement>('[data-line],[data-rain],[data-mist],[data-control],#looks,#fake,#palette'))control.disabled=disabled;}
lockButtons(true);
async function load(id:string,keep=false){
 const serial=++loadSerial;if(!keep)view=null;lockButtons(true);feedback.textContent='Loading song…';try{
  const next=await call(undefined,id) as View;if(serial!==loadSerial)return;view=next;registerDevMedia(next.media);if(!keep){stageWriter.item(next.media.id,'track',next.media.duration,{itemKind:'track',itemId:next.media.id,durationSec:next.media.duration,peaksUrl:next.media.peaksUrl??null,scoreUrl:next.media.scoreUrl??null,storyboardUrl:next.media.storyboardUrl??null,releaseKey:next.media.artwork,boundariesSec:[],bpm:next.media.bpm??null,beatStartAtSec:0});stageWriter.transport('paused',0,next.media.duration);}
  if(!keep){index=0;settings=settingsFromCard(next.sections[0]?.weather);}
  index=Math.min(index,next.sections.length-1);$<HTMLInputElement>('position').max=String(next.media.duration);sections();controls();
  await controller?.refreshMusicData();if(serial!==loadSerial)return;
  if(!keep)controller?.previewWeather(settings);
  feedback.textContent=`${view.title} · ${view.sections.length} sections. Choose a look, then use it on a section.`;
  const url=new URL(location.href);url.searchParams.set('song',id);history.replaceState(null,'',url);
 }catch(error){show(error);}finally{if(serial===loadSerial)lockButtons(!view);}
}
songMenu.onchange=()=>{pause();watching=false;controller?.playWeatherLooks(false);void load(songMenu.value);};
$('play').onclick=()=>{if(view)void playTrack(view.media.id,$player.get().id===view.media.id?undefined:0);};
function position(time:number){if(!view)return;if($player.get().id===view.media.id)seek(time);else void playTrack(view.media.id,time);}
$('pause').onclick=pause;$('start').onclick=()=>position(0);
$<HTMLInputElement>('position').oninput=()=>position(Number($<HTMLInputElement>('position').value));
$player.subscribe(player=>{
 $('time').textContent=`${mmss(player.time)} / ${mmss(player.duration)}`;$<HTMLInputElement>('position').value=String(player.time);
 if(view&&player.id===view.media.id){const active=Math.max(0,view.sections.findLastIndex(s=>player.time>=s.start));for(const [i,b]of [...document.querySelectorAll<HTMLButtonElement>('#sections button')].entries())b.setAttribute('aria-current',String(i===active));if(watching&&active!==index){index=active;sections();}}
});
async function save(scope:'section'|'remaining'|'clear',confirmReviewed=false){
 if(!view)return;const id=view.id;
 try{
  const result=await call({action:'save',id,revision:view.revision,index,scope,weather:cardFromWeather(settings,$<HTMLInputElement>('look-name').value.trim()||null),confirmReviewed});
  await load(id,true);feedback.textContent=result.changes.length?`Saved ${result.changes.length} section${result.changes.length===1?'':'s'}. Storyboard needs rebuilding.`:'No eligible sections changed.';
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
$('unreleased').onclick=event=>{if(!view){event.preventDefault();return;}sessionStorage.setItem('weather-open-song',JSON.stringify(view.media));$<HTMLAnchorElement>('unreleased').href=`/unreleased?weather-song=${encodeURIComponent(view.id)}`;};
$('how').onclick=()=>$<HTMLDialogElement>('guide').showModal();$('close-guide').onclick=()=>$<HTMLDialogElement>('guide').close();
async function main(){
 bindPlayback();stageWriter.ui('storyboard');stageWriter.route('home');controller=await initStage({host:$('stage')});Object.assign(window,{__weatherWorkbench:{controller,writer:stageWriter,player:$player,state:()=>({view,index,settings,watching})}});
 const catalog=await call();songs=catalog.songs;songOptions();await loadLooks();const requested=new URLSearchParams(location.search).get('song');if(requested&&songs.some(s=>s.id===requested))songMenu.value=requested;if(songMenu.value)await load(songMenu.value);step(0);
}
void main().catch(show);
