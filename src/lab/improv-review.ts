import {initStage,type StageController} from '../components/stage/runtime.ts';
import {makeImprov,type ImprovChoice} from '../components/stage/improv.ts';
import {validWorld,type World} from '../components/stage/worlds.ts';
import type {Storyboard} from '../components/stage/storyboard.ts';
import {bindPlayback,registerDevMedia,playTrack,pause,toggle,seek,$player,type MediaItem} from '../lib/player.ts';
import {stageWriter} from '../lib/stage-bridge.ts';
const el=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const tracks=(JSON.parse(el('improv-data').textContent!) as MediaItem[]).map(t=>({...t,kind:'track' as const}));
const menu=el<HTMLSelectElement>('improv-track'),picker=el<HTMLSelectElement>('improv-world'),play=el<HTMLButtonElement>('improv-play'),slider=el<HTMLInputElement>('improv-seek'),feedback=el('improv-feedback');
let selected:MediaItem|undefined,controller:StageController|null=null,base:Promise<Storyboard>|null=null,generation=0;
const time=(v:number)=>`${Math.floor(v/60)}:${String(Math.floor(v%60)).padStart(2,'0')}`;
const fail=(error:unknown)=>{feedback.textContent=error instanceof Error?error.message:String(error);};
const token=fetch('/__local-tracks/worksheet').then(r=>r.json()).then(value=>value.token as string);
async function select(id:string){
  const track=tracks.find(t=>t.id===id);if(!track)return;
  const request=++generation;selected=track;menu.value=id;picker.disabled=true;feedback.textContent='';pause();
  const url=new URL(location.href);url.searchParams.set('track',id);history.replaceState({},'',url);
  el('improv-title').textContent=track.title;slider.max=String(track.duration);
  base=fetch(`/data/storyboards/${id.replace(/[^a-zA-Z0-9_-]/g,'-')}.json`,{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Automatic storyboard is unavailable');return r.json();});
  void base.catch(error=>{if(request===generation)fail(error);});
  await playTrack(id,0,track.href,{preloadOnly:true});
  if(request!==generation)return;
  stageWriter.ui('storyboard');await controller?.refreshMusicData();
}
async function ready(event:Event){
  const detail=(event as CustomEvent<ImprovChoice&{id:string;world:World;reveal:string}>).detail;
  const id=selected?.id,request=generation;if(!id||detail.id!==id||!base)return;
  const source=await base;if(request!==generation)return;
  const story=makeImprov(source,detail.world,detail);picker.value=detail.world;picker.disabled=false;
  el('improv-summary').textContent=`${detail.world} · ${detail.reason} · one signature · ${detail.pulse?`pulse ${time(detail.pulse.start)}–${time(detail.pulse.end)}`:'no sustained kick pulse'}`;
  el('improv-metrics').textContent=JSON.stringify(detail.metrics,null,2);
  const host=el('improv-sections');host.replaceChildren();
  for(const [i,section] of story.sections.entries()){
    const button=document.createElement('button');button.textContent=`${time(section.start)} · ${section.act??'section'}`;button.dataset.section=String(i);button.onclick=()=>seek(section.start);host.append(button);
  }
}
document.addEventListener('stage:improv-ready',event=>{void ready(event).catch(fail);});
menu.onchange=()=>void select(menu.value).catch(fail);
play.onclick=()=>{if(!selected)return;const state=$player.get();if(state.id===selected.id)toggle();else void playTrack(selected.id,0,selected.href).catch(fail);};
slider.oninput=()=>{el<HTMLOutputElement>('improv-clock').value=time(Number(slider.value));};slider.onchange=()=>seek(Number(slider.value));
picker.onchange=()=>{if(validWorld(picker.value))controller?.previewImprovWorld(picker.value);};
el<HTMLButtonElement>('improv-fix').onclick=()=>{
  if(!selected||!validWorld(picker.value))return;
  const id=selected.id,world=picker.value,button=el<HTMLButtonElement>('improv-fix');button.disabled=true;
  void token.then(async key=>{
    const response=await fetch('/__local-tracks/improv',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':key},body:JSON.stringify({trackId:id,world})});
    const data=await response.json();if(!response.ok)throw Error(data.error??'Could not fix this world');
    if(selected?.id===id){feedback.textContent=`Fixed ${world} for this track.`;await controller?.refreshMusicData();}
  }).catch(fail).finally(()=>{button.disabled=false;});
};
const off=$player.subscribe(state=>{
  if(state.id!==selected?.id&&state.playing){
    const track=tracks.find(t=>t.id===state.id);
    if(track){selected=track;generation++;menu.value=track.id;picker.disabled=true;el('improv-title').textContent=track.title;slider.max=String(track.duration);
      base=fetch(`/data/storyboards/${track.id.replace(/[^a-zA-Z0-9_-]/g,'-')}.json`,{cache:'no-store'}).then(r=>r.json());void base.catch(fail);
      const url=new URL(location.href);url.searchParams.set('track',track.id);history.replaceState({},'',url);void controller?.refreshMusicData().catch(fail);
    }
  }
  if(state.id!==selected?.id)return;play.textContent=state.playing?'Pause':'Play';slider.value=String(state.time);el<HTMLOutputElement>('improv-clock').value=`${time(state.time)} / ${time(state.duration)}`;
});
window.addEventListener('pagehide',()=>{generation++;off();controller?.destroy();});
async function main(){
  bindPlayback();tracks.forEach(registerDevMedia);stageWriter.ui('storyboard');stageWriter.route('storyboard-0');
  controller=await initStage({host:el('stage'),contained:true});
  const requested=new URL(location.href).searchParams.get('track'),id=tracks.find(t=>t.id===requested)?.id??tracks[0]?.id;
  if(id)await select(id);else feedback.textContent='No published songs are available.';
}
void main().catch(fail);
