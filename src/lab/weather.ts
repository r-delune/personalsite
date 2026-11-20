import {registerDevMedia,playTrack,type MediaItem} from '../lib/player';
import {weatherDefaults,weatherSettings,selectWeatherPreset,type WeatherSettings} from '../components/stage/weather';
import type {StageController} from '../components/stage/runtime';
const select=(id:string)=>document.getElementById(id) as HTMLSelectElement;
document.title='Rain and outflow lab';
const status=document.getElementById('weather-status')!;
let savedSession:unknown=null;try{savedSession=JSON.parse(sessionStorage.getItem('weather-lab')||'null');}catch{}
let state=weatherSettings(savedSession);
const controller=()=> (window as unknown as {__sky?:{controller:StageController}}).__sky?.controller;
const form=document.getElementById('weather-controls') as HTMLFormElement;
const fields={line:select('lines'),rain:select('rain'),drive:select('drive'),palette:select('palette')};
function display(){
 for(const group of ['line','rain'] as const)for(const button of document.querySelectorAll<HTMLButtonElement>(`[data-weather-${group}]`))button.setAttribute('aria-pressed',String(button.dataset[group==='line'?'weatherLine':'weatherRain']===state[group]));
 const selected=[state.rain!=='off'?`${state.rain.replaceAll('-',' ')} rain`:null,state.line!=='off'?`${state.line} lines`:null,state.mist>0?'mist':null].filter(Boolean);
 document.getElementById('weather-preview-status')!.textContent=selected.length?`Active: ${selected.join(' + ')}. ${state.drive==='track'?'Music-driven; preset stays selected across sections.':'Continuous preview; music is optional.'}`:'Weather is off. Choose a rain or outflow preset above.';
 for(const [key,input] of Object.entries(fields))input.value=String(state[key as keyof WeatherSettings]);
 for(const input of form.querySelectorAll<HTMLInputElement>('input')){
  input.value=String(state[input.name as keyof WeatherSettings]);document.querySelector(`[data-output="${input.name}"]`)!.textContent=input.value;
 }
}
function apply(){controller()?.previewWeather(state);sessionStorage.setItem('weather-lab',JSON.stringify(state));}
function choose(group:'line'|'rain',preset:string){state=selectWeatherPreset(state,group,preset);display();apply();}
for(const group of ['line','rain'] as const)for(const button of document.querySelectorAll<HTMLButtonElement>(`[data-weather-${group}]`))button.onclick=()=>choose(group,button.dataset[group==='line'?'weatherLine':'weatherRain']!);
for(const [key,input] of Object.entries(fields))input.addEventListener('change',()=>{
 if(key==='line'||key==='rain')choose(key,input.value);
 else{state=weatherSettings({...state,[key]:input.value});display();apply();}
});
form.addEventListener('input',()=>{state=weatherSettings({...state,...Object.fromEntries([...form.querySelectorAll('input')].map(i=>[i.name,Number(i.value)]))});display();apply();});
document.getElementById('beat')!.onclick=()=>controller()?.weatherBeat();
document.getElementById('reset')!.onclick=()=>{state=weatherDefaults();display();apply();};
document.getElementById('viewport')!.onclick=()=>{
 const q=new URL(location.href);q.searchParams.set('phone',q.searchParams.get('phone')==='1'?'0':'1');location.href=q.href;
};
// The embedded viewport changes the actual renderer/mobile tier, not just its canvas CSS.
if(new URLSearchParams(location.search).get('phone')==='1'){
 const meta=document.querySelector('meta[name=viewport]');meta?.setAttribute('content','width=390, initial-scale=1');
 document.body.classList.add('weather-phone');document.getElementById('viewport')!.textContent='Desktop preview';
}
let saved:{name:string;settings:WeatherSettings}[]=[];
async function refresh(){const response=await fetch('/__lab/weather-presets');if(!response.ok)throw Error(`Load failed (${response.status})`);saved=(await response.json()).presets;select('saved').replaceChildren(new Option('Choose a saved preset',''),...saved.map((p,i)=>new Option(p.name,String(i))));}
select('saved').onchange=()=>{const item=saved[Number(select('saved').value)];if(select('saved').value!==''&&item){state=weatherSettings(item.settings);(document.getElementById('preset-name') as HTMLInputElement).value=item.name;display();apply();}};
document.getElementById('save')!.onclick=async()=>{
 try{const name=(document.getElementById('preset-name') as HTMLInputElement).value.trim();if(!name)throw Error('Enter a preset name.');
 const response=await fetch('/__lab/weather-presets',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,settings:state})});if(!response.ok)throw Error((await response.json()).error||`Save failed (${response.status})`);
 status.textContent=`Saved “${name}” to inputs/weather-presets.json.`;await refresh();}catch(error){status.textContent=String(error);}
};
display();void refresh().catch(e=>{status.textContent=String(e);});
const ready=setInterval(()=>{if(controller()){apply();clearInterval(ready);}},100);

// Read the existing catalogue; no authoring or media files are rewritten.
void fetch('/__local-tracks/catalogue').then(async response=>{
 if(!response.ok)return;const tracks=await response.json() as MediaItem[];
 const menu=select('local-track');
 for(const track of tracks){registerDevMedia(track);menu.add(new Option(track.title,track.id));}
 menu.onchange=()=>{if(menu.value){state.drive='track';display();apply();void playTrack(menu.value,0);}};
}).catch(()=>{});
