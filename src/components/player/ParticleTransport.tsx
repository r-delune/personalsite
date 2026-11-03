import { useEffect, useRef, useState } from 'preact/hooks';
import { transportGrains, type TransportGlyph } from './particle-transport';
import { wakeHud } from '../../lib/ui-mode';

type State = { active: boolean; awake: boolean; playing: boolean; tracks: boolean };
const smooth = (n:number) => {const p=Math.max(0,Math.min(1,n));return p*p*(3-2*p);};

/** The grains are decorative. Real buttons retain touch, keyboard and OS playback semantics. */
export default function ParticleTransport(props: State & { toggle:()=>void; previous:()=>void; next:()=>void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const update = useRef<((state:State)=>void)|null>(null);
  const latest = useRef<State>(props);latest.current=props;
  const [painted,setPainted]=useState(false);
  const [focused,setFocused]=useState(false);
  const visible=props.active&&(props.awake||!props.playing||focused);
  useEffect(()=>{
    const el=canvas.current,ctx=el?.getContext('2d');if(!el||!ctx)return;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const glyphs=Object.fromEntries((['play','pause','previous','next'] as const).map(k=>[k,transportGrains(k)])) as Record<TransportGlyph,ReturnType<typeof transportGrains>>;
    const dpr=Math.min(devicePixelRatio||1,2);el.width=320*dpr;el.height=144*dpr;ctx.scale(dpr,dpr);
    let state=latest.current,frame=0,form=0,from=0,goal=0,started=0,morphAt=-Infinity,old:TransportGlyph=state.playing?'pause':'play',current=old,disposed=false;
    function render(now:number) {
      frame=0;if(disposed)return;
      const entering=goal>from,duration=entering?720:900;
      form=from+(goal-from)*smooth((now-started)/duration);
      const morph=smooth((now-morphAt)/460),burst=Math.sin(morph*Math.PI);
      ctx!.clearRect(0,0,320,144);
      for(let group=0;group<3;group++) {
        if(group!==1&&!state.tracks)continue;
        const kind:TransportGlyph=group===0?'previous':group===2?'next':current;
        const points=glyphs[kind],before=glyphs[group===1?old:kind];
        for(let i=0;i<points.length;i++) {
          const p=points[i],a=before[i],blend=group===1?morph:1;
          const x=a.x+(p.x-a.x)*blend,y=a.y+(p.y-a.y)*blend;
          const scatter=1-form,flight=scatter*scatter+(group===1?burst*.28:0),size=group===1?1.25:1;
          const px=80+group*80+x*size+p.dx*flight+Math.sin(scatter*Math.PI)*p.dy*.18;
          const py=72+y*size+p.dy*flight-Math.sin(scatter*Math.PI)*10;
          ctx!.fillStyle=`rgba(232,222,202,${p.alpha*form*(1-burst*.22)})`;
          ctx!.beginPath();ctx!.arc(px,py,p.size*(1-.12*scatter),0,Math.PI*2);ctx!.fill();
        }
      }
      el!.dataset.particleState=form<.01?'dispersed':Math.abs(form-goal)>.001?(goal?'forming':'dispersing'):'formed';
      if(Math.abs(form-goal)>.001||morph<1)frame=requestAnimationFrame(render);
    }
    function sync(next:State) {
      const now=performance.now(),nextGlyph=next.playing?'pause':'play';
      if(nextGlyph!==current){old=current;current=nextGlyph;morphAt=reduced.matches?-Infinity:now;}
      state=next;
      const nextGoal=state.active&&(state.awake||!state.playing)?1:0;
      if(nextGoal!==goal){from=form;goal=nextGoal;started=now;}
      if(reduced.matches){from=form=goal;started=now-1000;}
      if(!frame)frame=requestAnimationFrame(render);
    }
    update.current=sync;
    const preference=()=>sync(latest.current);
    reduced.addEventListener('change',preference);
    sync(state);setPainted(true);
    return()=>{disposed=true;cancelAnimationFrame(frame);reduced.removeEventListener('change',preference);update.current=null;};
  },[]);
  useEffect(()=>update.current?.({...props,awake:props.awake||focused}),[props.active,props.awake,props.playing,props.tracks,focused]);
  return <div class="play-hud-controls particle-transport" data-painted={painted} data-awake={visible}
    onFocusIn={()=>{setFocused(true);wakeHud();}} onFocusOut={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setFocused(false);}}>
    <canvas ref={canvas} class="transport-grains" aria-hidden="true"/>
    {props.tracks ? <button type="button" class="grain-button" aria-label="Previous track" onClick={e=>{wakeHud();props.previous();if(e.detail)e.currentTarget.blur();}}><span class="grain-fallback" aria-hidden="true">Ⅰ◀</span></button> : <span/>}
    <button type="button" class="grain-button grain-main" aria-label={props.playing?'Pause':'Play'} onClick={e=>{wakeHud();props.toggle();if(e.detail)e.currentTarget.blur();}}>
      <span class="grain-fallback" aria-hidden="true">{props.playing?'Ⅱ':'▶'}</span>
    </button>
    {props.tracks ? <button type="button" class="grain-button" aria-label="Next track" onClick={e=>{wakeHud();props.next();if(e.detail)e.currentTarget.blur();}}><span class="grain-fallback" aria-hidden="true">▶Ⅰ</span></button> : <span/>}
  </div>;
}
