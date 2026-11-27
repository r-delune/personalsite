import { $player, playTrack, pause, type MediaItem } from '../lib/player';
import { enterPlayMode } from '../lib/ui-mode';

type Track = {id:string;localId:string;title:string;duration:number;locators:{t:number;name:string}[]};
type Frame = {stable:boolean;itemId:string;time:number;at:number;blend:number;weatherBlend:number;arcBlend:number;reduced:boolean};
type Measurement = {track:string;locator:string;at:number;measured:number;deltaMs:number;blend:number;weatherBlend:number;arcBlend:number;frameMs:number};

export function bindLocatorTiming() {
  const panel=document.getElementById('locator-timing');
  if(!panel||panel.dataset.bound)return;
  panel.dataset.bound='1';
  // Focus mode makes main inert. This diagnostic remains independently usable.
  document.body.append(panel);
  const tracks=JSON.parse(document.getElementById('locator-timing-data')!.textContent!) as Track[];
  const media=JSON.parse(document.getElementById('storyboard-media')!.textContent!) as MediaItem[];
  const select=panel.querySelector<HTMLSelectElement>('select')!, strip=panel.querySelector<HTMLElement>('.timing-strip')!, playhead=panel.querySelector<HTMLElement>('.timing-playhead')!;
  const body=panel.querySelector('tbody')!, results:Measurement[]=[];
  let audio:AudioContext|undefined,previous:Frame|undefined,selected=tracks[0],armed=false;
  let nodes:OscillatorNode[]=[],scheduled=new Set<number>(),measured=new Set<number>();
  function reset(){nodes.forEach(n=>{try{n.stop();}catch{}});nodes=[];scheduled=new Set();measured=new Set();previous=undefined;}
  function showTrack(index:number){
    selected=tracks[index];select.value=String(index);reset();
    strip.querySelectorAll('.timing-tick').forEach(e=>e.remove());
    for(const locator of selected.locators){const tick=document.createElement('i');tick.className='timing-tick';tick.style.left=`${locator.t/selected.duration*100}%`;tick.title=`${locator.name} · ${locator.t.toFixed(3)}s`;strip.append(tick);}
  }
  select.addEventListener('change',()=>{armed=false;pause();showTrack(Number(select.value));});
  panel.querySelector('[data-timing-play]')!.addEventListener('click',async()=>{
    audio??=new AudioContext();await audio.resume();reset();armed=true;
    await playTrack(selected.localId,0,media.find(m=>m.id===selected.localId)?.href);
    if($player.get().playing)enterPlayMode();
  });
  panel.querySelector('[data-timing-stop]')!.addEventListener('click',()=>{armed=false;reset();pause();});
  const onFrame=(event:Event)=>{
    if(!armed)return;
    const f=(event as CustomEvent<Frame>).detail;
    if(!f.stable){previous=undefined;return;}
    const index=tracks.findIndex(t=>t.localId===f.itemId);if(index<0)return;
    if(selected!==tracks[index])showTrack(index);
    if(previous&&(f.time<previous.time||f.time-previous.time>.5))reset();
    playhead.style.left=`${f.time/selected.duration*100}%`;
    for(const locator of selected.locators){
      const age=f.time-locator.t;
      // Schedule the audible tick on Web Audio's clock, shortly ahead of the
      // locator. Cancel scheduled ticks on seeks and track switches.
      if(audio&&!scheduled.has(locator.t)&&age>=-.4&&age<.04&&$player.get().playing){
        scheduled.add(locator.t);const when=audio.currentTime+Math.max(0,-age),osc=audio.createOscillator(),gain=audio.createGain();
        osc.frequency.value=1100;gain.gain.setValueAtTime(.06,when);gain.gain.exponentialRampToValueAtTime(.001,when+.035);osc.connect(gain).connect(audio.destination);osc.start(when);osc.stop(when+.04);nodes.push(osc);
      }
      if(age>=0&&previous&&previous.time<locator.t){strip.classList.add('timing-flash');setTimeout(()=>strip.classList.remove('timing-flash'),90);}
      if(locator.t===0||Math.abs(f.at-locator.t)>.011||measured.has(locator.t)||f.blend<.7||!previous||previous.at!==f.at||previous.blend>=.7||f.time-previous.time>.5)continue;
      // Record the actual first rendered frame at/above 70%. A nonlinear
      // curve cannot be linearly interpolated without inventing precision.
      const measuredTime=f.time;
      measured.add(locator.t);
      const row={track:selected.title,locator:locator.name,at:locator.t,measured:measuredTime,deltaMs:(measuredTime-locator.t)*1000,blend:f.blend,weatherBlend:f.weatherBlend,arcBlend:f.arcBlend,frameMs:(f.time-previous.time)*1000};results.push(row);
      const tr=document.createElement('tr');for(const value of [row.track,row.locator,row.at.toFixed(3),row.measured.toFixed(3),row.deltaMs.toFixed(1),row.blend.toFixed(3)]){const td=document.createElement('td');td.textContent=value;tr.append(td);}body.prepend(tr);
      panel.dataset.results=JSON.stringify(results);console.info('Locator timing (render loop)',row);
    }
    previous=f;
  };
  document.addEventListener('stage:locator-frame',onFrame);
  showTrack(0);
  document.addEventListener('astro:before-swap',()=>{armed=false;reset();document.removeEventListener('stage:locator-frame',onFrame);void audio?.close();panel.remove();},{once:true});
}
