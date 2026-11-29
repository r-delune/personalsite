import {$player} from '../lib/player';
type Track={id:string;localId:string;title:string;duration:number;locators:{t:number;name:string}[];minors?:{t:number;name:string}[]};
type Frame={stable:boolean;itemId:string;time:number;at:number;blend:number;weatherBlend:number;arcBlend:number;reduced:boolean};
export function bindLocatorTiming(){
 const panel=document.getElementById('locator-timing');if(!panel||panel.dataset.bound)return;panel.dataset.bound='1';
 const tracks=JSON.parse(document.getElementById('locator-timing-data')!.textContent!) as Track[],ticks=document.getElementById('review-ticks') as HTMLInputElement,body=panel.querySelector('tbody')!;
 const allLocators=new Map(tracks.map(t=>[t.localId,[...t.locators,...(t.minors??[])]]));
 let audio:AudioContext|undefined,previous:Frame|undefined;let nodes:OscillatorNode[]=[],scheduled=new Set<number>(),measured=new Set<number>();const results:unknown[]=[];
 function reset(){for(const n of nodes)try{n.stop();}catch{}nodes=[];scheduled.clear();measured.clear();previous=undefined;}
 ticks.onchange=()=>{reset();if(ticks.checked){audio??=new AudioContext();void audio.resume();}};
 document.addEventListener('review:selection',reset);
 const onFrame=(event:Event)=>{
  const f=(event as CustomEvent<Frame>).detail,track=tracks.find(t=>t.localId===f.itemId);if(!track||!$player.get().playing||!f.stable){previous=undefined;return;}
  if(previous&&(f.itemId!==previous.itemId||f.time<previous.time||f.time-previous.time>.5))reset();
  for(const locator of allLocators.get(track.localId)!){const age=f.time-locator.t;
   if(ticks.checked&&audio&&!scheduled.has(locator.t)&&age>=-.4&&age<.04){scheduled.add(locator.t);const when=audio.currentTime+Math.max(0,-age),osc=audio.createOscillator(),gain=audio.createGain();osc.frequency.value=1100;gain.gain.setValueAtTime(.035,when);gain.gain.exponentialRampToValueAtTime(.001,when+.035);osc.connect(gain).connect(audio.destination);osc.start(when);osc.stop(when+.04);nodes.push(osc);}
   if(ticks.checked&&age>=0&&previous&&previous.time<locator.t){for(const block of document.querySelectorAll<HTMLElement>('[data-locator-time]'))if(Math.abs(Number(block.dataset.locatorTime)-locator.t)<.011){block.classList.add('boundary-tick');setTimeout(()=>block.classList.remove('boundary-tick'),120);}}
   if(locator.t===0||Math.abs(f.at-locator.t)>.011||measured.has(locator.t)||f.blend<.7||!previous||previous.at!==f.at||previous.blend>=.7||f.time-previous.time>.5)continue;
   measured.add(locator.t);const row={track:track.title,locator:locator.name,at:locator.t,measured:f.time,deltaMs:(f.time-locator.t)*1000,blend:f.blend,weatherBlend:f.weatherBlend,arcBlend:f.arcBlend,frameMs:(f.time-previous.time)*1000};results.push(row);const tr=document.createElement('tr');for(const v of [row.track,row.locator,row.at.toFixed(3),row.measured.toFixed(3),row.deltaMs.toFixed(1),row.blend.toFixed(3)]){const td=document.createElement('td');td.textContent=v;tr.append(td);}body.prepend(tr);panel.dataset.results=JSON.stringify(results);console.info('Locator timing (render loop)',row);
  }previous=f;
 };
 document.addEventListener('stage:locator-frame',onFrame);addEventListener('pagehide',()=>{reset();document.removeEventListener('stage:locator-frame',onFrame);document.removeEventListener('review:selection',reset);void audio?.close();},{once:true});
}
