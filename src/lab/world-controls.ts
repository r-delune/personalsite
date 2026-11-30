// Plan 53 E: choose each Vũ track's world and late reveal in the storyboard, and see the
// spread across the album at a glance. Warnings guide, never block (Brian decides).
import {WORLDS,REVEALS,defaultWorld,type World,type Reveal} from '../components/stage/worlds.ts';

interface AlbumTrack {id:string;title:string}
const NAMES:Record<string,string>={drift:'Drift',rain:'Rain',storm:'Storm',ocean:'Ocean',ember:'Ember',snow:'Snow',
 none:'None','veins-inside':'Veins, inside','veins-sky':'Veins, sky','frost-inside':'Frost, inside','branches-sky':'Branches, sky','fractal-inside':'Fractal, inside','fractal-sky':'Fractal sky'};

export function varietyWarnings(spread:{title:string;world:World;reveal:Reveal}[]):string[]{
  const out:string[]=[],counts=new Map<string,number>();
  spread.forEach((t,i)=>{
    const next=spread[i+1];
    if(next&&next.world===t.world)out.push(`${t.title} and ${next.title} share the ${NAMES[t.world]} world.`);
    if(next&&t.reveal!=='none'&&next.reveal===t.reveal)out.push(`${t.title} and ${next.title} both use ${NAMES[t.reveal]}.`);
    if(t.reveal!=='none')counts.set(t.reveal,(counts.get(t.reveal)??0)+1);
  });
  for(const [reveal,n] of counts){if(reveal==='fractal-sky'&&n>1)out.push(`The fractal sky is used ${n} times. It works best once, as the finale.`);else if(n>2)out.push(`${NAMES[reveal]} is used ${n} times. At most two keeps it a surprise.`);}
  return out;
}

export function bindWorldControls(o:{tracks:AlbumTrack[];selected:()=>AlbumTrack|null;token:Promise<string>;fail:(e:unknown)=>void;changed:()=>Promise<unknown>|void}){
  const el=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
  const worldSelect=el<HTMLSelectElement>('track-world'),revealSelect=el<HTMLSelectElement>('track-reveal'),row=el('album-worlds'),warnings=el('album-world-warnings'),note=el('track-world-note');
  worldSelect.replaceChildren(...WORLDS.map(w=>new Option(NAMES[w],w)));
  revealSelect.replaceChildren(...REVEALS.map(r=>new Option(NAMES[r],r)));
  let chosen:Record<string,{world?:World;reveal?:Reveal}>={};
  const effective=(t:AlbumTrack)=>{const d=defaultWorld(t.title),c=chosen[t.id]??{};return {world:c.world??d.world,reveal:c.reveal??d.reveal,custom:!!(c.world||c.reveal)};};
  function render(){
    const t=o.selected();
    if(t){const e=effective(t);worldSelect.value=e.world;revealSelect.value=e.reveal;note.textContent=e.custom?'Your choice. Pick the default again to clear it.':'Default spread for the album.';}
    const spread=o.tracks.map(x=>({...effective(x),title:x.title,id:x.id}));
    row.replaceChildren(...spread.map((x,i)=>{const b=document.createElement('span');b.className='world-chip'+(t&&x.id===t.id?' is-current':'')+(x.custom?' is-custom':'');b.dataset.world=x.world;b.title=`${x.title}: ${NAMES[x.world]}${x.reveal!=='none'?' · '+NAMES[x.reveal]:''}`;b.textContent=`${i+1} ${NAMES[x.world]}${x.reveal!=='none'?' +':''}`;return b;}));
    const w=varietyWarnings(spread);warnings.textContent=w.join(' ');warnings.hidden=!w.length;
  }
  async function save(patch:{world?:World|null;reveal?:Reveal|null}){
    const t=o.selected();if(!t)return;const d=defaultWorld(t.title);
    // Choosing the default value clears the override, so the default spread stays in charge.
    if(patch.world&&patch.world===d.world)patch.world=null;if(patch.reveal&&patch.reveal===d.reveal)patch.reveal=null;
    const r=await fetch('/__local-tracks/worlds',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':await o.token},body:JSON.stringify({album:'vu',trackId:t.id,...patch})});
    const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||'The world was not saved.');chosen=data.tracks;render();await o.changed();
  }
  worldSelect.onchange=()=>void save({world:worldSelect.value as World}).catch(o.fail);
  revealSelect.onchange=()=>void save({reveal:revealSelect.value as Reveal}).catch(o.fail);
  void fetch('/__local-tracks/worlds?album=vu').then(r=>r.json()).then(d=>{chosen=d.tracks??{};render();}).catch(o.fail);
  return {render};
}
