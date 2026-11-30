// Caption-only path for visitors whose motion preference prevents the entire
// Three.js runtime from loading. Native audio remains the clock.
import { stageBridge } from './stage-bridge';
import { validStoryboard, storyboardAt, isListeningSurface, type Storyboard } from '../components/stage/storyboard';
import '../components/stage/storyboard.css';
let bound=false;
export function bindReducedStoryCaptions() {
  if(bound)return;bound=true;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let item:string|null=null, story:Storyboard|null=null, key='', until=0;
  let caption:HTMLDivElement|null=null;
  const cache=new Map<string,Storyboard|null>();
  async function load(id:string) {
    let data=cache.get(id);
    if(data===undefined) {
      try {const r=await fetch(`/data/storyboards/${id.replace(/[^a-zA-Z0-9_-]/g,'-')}.json`);
        const json:unknown=r.ok?await r.json():null;data=validStoryboard(json)?json:null;
      } catch {data=null;}
      cache.set(id,data);
    }
    if(item!==id)return;
    story=data;tick();
  }
  function tick() {
    const snap=stageBridge.getSnapshot();
    // A loaded scene already owns captions (e.g. a preference changed later).
    if(!reduced.matches || !isListeningSurface(snap.ui,snap.route) || !snap.itemId || document.querySelector('.story-caption:not(.reduced-caption)')) {
      caption?.classList.remove('is-visible');key='';return;
    }
    if(item!==snap.itemId) {item=snap.itemId;story=null;key='';void load(item);}
    if(!story)return;
    if(!caption) {caption=document.createElement('div');caption.className='story-caption reduced-caption';caption.setAttribute('aria-hidden','true');}
    if(!caption.isConnected)document.body.append(caption);
    const section=storyboardAt(story,snap.positionSec).section, next=`${item}:${section}`;
    if(key!==next) {
      const entering=!key;
      caption.replaceChildren();
      if(entering) {const title=document.createElement('strong');title.textContent=story.title;caption.append(title,document.createTextNode(story.artist));}
      else caption.textContent=import.meta.env.DEV?`${String(section+1).padStart(2,'0')} / ${String(story.sections.length).padStart(2,'0')}`:"";
      key=next;until=performance.now()+4000;
    }
    caption.classList.toggle('is-visible',performance.now()<until);
  }
  for(const event of ['ui','itemchange','seek','phase'] as const)stageBridge.subscribe(event,tick);
  document.addEventListener('astro:page-load',tick);
  reduced.addEventListener('change',tick);
  window.setInterval(()=>{if(!document.hidden)tick();},500);
  tick();
}
