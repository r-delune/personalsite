import {REVEALS} from '../components/stage/worlds.ts';
export interface Narrative {sections:{pulse:boolean;reveal:string;snowStill:boolean}[];snowOnset?:[number,number];farGlobe?:boolean}
interface Track {id:string;sections:{start:number}[];narrative?:Narrative}
export function bindNarrativeControls(o:{selected:()=>Track|null;section:()=>number;token:Promise<string>;fail:(e:unknown)=>void;changed:()=>Promise<unknown>|void}){
 const el=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
 const pulse=el<HTMLSelectElement>('section-pulse'),reveal=el<HTMLSelectElement>('section-reveal'),far=el<HTMLInputElement>('snow-far'),start=el<HTMLInputElement>('snow-start'),length=el<HTMLInputElement>('snow-length'),status=el('narrative-status');
 reveal.replaceChildren(new Option('Automatic',''),...REVEALS.map(r=>new Option(r.replaceAll('-',' '),r)));
 let own:Record<string,{sections?:Record<string,{pulse?:boolean;reveal?:string}>}>={};
 function render(){const t=o.selected();if(!t)return;const i=o.section(),at=t.sections[i]?.start,key=at?.toFixed(3),patch=key?own[t.id]?.sections?.[key]:undefined,n=t.narrative;
  pulse.value=patch?.pulse===undefined?'':String(patch.pulse);reveal.value=patch?.reveal??'';
  el('narrative-automatic').textContent=`Automatic: pulse ${n?.sections[i]?.pulse?'on':'off'} · ${n?.sections[i]?.reveal??'none'}${n?.sections[i]?.snowStill?' · snow suspended':''}`;
  el('snow-settings').hidden=!n?.snowOnset;if(n?.snowOnset){start.value=String(n.snowOnset[0]);length.value=String(n.snowOnset[1]);far.checked=n.farGlobe!==false;}
 }
 async function save(patch:Record<string,unknown>){const t=o.selected();if(!t)return;status.textContent='Saving…';const r=await fetch('/__local-tracks/narrative',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':await o.token},body:JSON.stringify({trackId:t.id,...patch})});const data=await r.json();if(!r.ok)throw Error(data.error??'Could not save narrative');own=data.tracks;t.narrative=data.effective;if(o.selected()===t){render();await o.changed();status.textContent='Saved on this Mac.';}}
 pulse.onchange=()=>void save({at:o.selected()?.sections[o.section()]?.start,pulse:pulse.value===''?null:pulse.value==='true'}).catch(o.fail);
 reveal.onchange=()=>void save({at:o.selected()?.sections[o.section()]?.start,reveal:reveal.value||null}).catch(o.fail);
 el<HTMLButtonElement>('save-snow').onclick=()=>void save({snowOnset:[Number(start.value),Number(length.value)],farGlobe:far.checked}).catch(o.fail);
 void fetch('/__local-tracks/narrative').then(r=>r.json()).then(data=>{own=data.tracks??{};render();}).catch(o.fail);
 return {render};
}
