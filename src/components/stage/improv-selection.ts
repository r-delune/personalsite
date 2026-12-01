import {improvWorlds} from './technique-plan.ts';
import {analyzeImprov,makeImprov,rememberImprov,selectImprov,validImprovChoice,type ImprovChoice,type ImprovHistory} from './improv.ts';
import {validWorld} from './worlds.ts';
import type {Storyboard} from './storyboard.ts';
let index:Promise<{tracks:Record<string,ImprovChoice>;techniques?:Record<string,import('./techniques.ts').TechniqueChoice>}>|null=null;
export async function improvFor(id:string,href:string,base:Storyboard,refresh=false,current=()=>true){
  if(base.albumArc)return base;
  if(refresh)index=null;
  index??=fetch('/data/improvs.json',{cache:import.meta.env.DEV?'no-store':'default'}).then(r=>r.ok?r.json():null).then(data=>data?.version===1?{tracks:data.tracks??{},techniques:data.techniques}:{tracks:{}}).catch(()=>({tracks:{}}));
  const data=await index,records=data.tracks;if(!current())return base;
  const choice=validImprovChoice(records[id])?records[id]:analyzeImprov(id,base,null);
  let history:ImprovHistory[]=[];
  try{const saved=JSON.parse(sessionStorage.getItem('improv-history-v1')??'[]');if(Array.isArray(saved))history=saved.filter(h=>typeof h?.id==='string'&&typeof h.href==='string'&&validWorld(h.world)).slice(-2);}catch{}
  const allowed=improvWorlds(data.techniques);if(!allowed.length)return base;
  const world=selectImprov(id,href,choice,history,allowed);
  try{sessionStorage.setItem('improv-history-v1',JSON.stringify(rememberImprov(history,{id,href,world})));}catch{}
  const story=makeImprov(base,world,choice,id,data.techniques);
  const reason=choice.world===world?'fixed world':choice.reason+(world!==choice.ranks[0]?' · contrast with neighbouring worlds':'');
  document.dispatchEvent(new CustomEvent('stage:improv-ready',{detail:{id,href,world,reveal:'none',metrics:choice.metrics,reason,pulse:choice.pulse,peak:choice.peak}}));
  return story;
}
