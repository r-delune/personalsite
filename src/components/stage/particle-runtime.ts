import {Color} from 'three';
import {albumOpening,albumEnding,albumIntensity} from './album-narrative.ts';
import {snowFrame,sectionPulse} from './snow-story.ts';
import {createParticleCore,type ParticleCore,type Frame,type Ramp} from './particles/index.ts';
import {PARTICLE_STATES} from './particle-states.ts';
import {createModulationBus,modulationAt} from './modulation.ts';
import {isListeningSurface,storyboardAt,type Storyboard} from './storyboard.ts';
import type {RuntimeContext} from './runtime-context.ts';
import {PARTICLE_TUNING_DEFAULTS,type ParticleTuning} from './particle-tuning.ts';
import {worldSection,worldRamp,signatureTuning,SIGNATURE_SECONDS,type SectionRole} from './worlds.ts';

/** Owns only the optional Vũ simulation. Unsupported devices retain the stateless scene. */
export function createParticleRuntime(input:RuntimeContext){
  let core:ParticleCore|null=null,story:Storyboard|null=null,item:string|null=null,last=-1,failed=false;
  let size='',tier='';
  let overrideSource:Storyboard|null=null,overrideKind:string|undefined,overrideStory:Storyboard|null=null;
  let previewing=false;
  const music=createModulationBus();
  let frame:Frame={time:0,planet:{x:0,y:0,radius:.62},audiovisual:true};
  function dispose(){core?.dispose();core=null;story=null;last=-1;previewing=false;input.built.setParticleLayer(null);}
  function fallback(error:unknown){
    core?.dispose();core=null;failed=true;input.built.setParticleLayer(null);
    input.host.dataset.particleCore='fallback-error';
    console.warn('Vũ particles retained the stateless fallback.',error);
  }
  function prepare(){
    if(!core)return;
    try{
      if(last<0||frame.time<last||frame.time-last>.25)core.seek(frame,sample);
      else core.update(frame);
      last=frame.time;
    }catch(error){fallback(error);}
  }
  function sample(time:number):Frame{
    const index=story?storyboardAt(story,time).section:0,section=story?.sections[index];
    modulationAt(input.modulationPlan,time,story?.particleCues?.[index]?.[4]??0,section?(time-section.start)/(section.end-section.start):0,music,false);
    // Historical music is sampled at every reconstruction step. The short reconstruction
    // window uses the reconstructed target disc; it does not replay spring/gesture history.
    const snow=story?.worldKind==='snow'?{...snowFrame(story,time,core?.outputs().capacity??65536),pulse:sectionPulse(story,time),onset:story.snowOnset??[4,27] as const}:undefined;
    return {time,snow,assembly:frame.assembly,planet:frame.planet,exclusions:frame.exclusions,audiovisual:true,music:{kick:snow?snow.pulse*.35:music.kick,bass:music.bass,pads:music.pads,hats:music.hats}};
  }
  function ramp(a:string,b:string):Ramp{
    const low=new Color(a).multiplyScalar(.16),main=new Color(a).multiplyScalar(.65),high=new Color(b);
    return [[low.r,low.g,low.b],[main.r,main.g,main.b],[high.r,high.g,high.b]];
  }
  function update(){
    const snap=input.bridge.getSnapshot();
    if(overrideSource!==input.story||overrideKind!==input.techniqueWorld){overrideSource=input.story;overrideKind=input.techniqueWorld;overrideStory=input.techniqueWorld&&input.story?{...input.story,worldKind:input.techniqueWorld}:input.story;}
    const candidate=overrideStory,enabled=!input.techniqueLegacy&&!!(input.story?.albumArc||input.story?.improv&&snap.ui==='storyboard')&&isListeningSurface(snap.ui,snap.route)&&!input.reduced()&&!input.cameraProbeOnly;
    if(!enabled){if(!input.story&&core&&input.bridge.getItemMeta()?.experience==='audiovisual')return;if(core)dispose();input.host.dataset.particleCore='off';return;}
    const nextTier=input.mobile||input.governor.quality<.5?'phone':'desktop';
    if(story!==candidate||item!==snap.itemId||tier!==nextTier){
      const next=candidate!,carry=core&&story?.albumArc&&next.albumArc&&Math.abs(story.albumArc.range[1]-next.albumArc.range[0])<1e-6&&last>=story.sections.at(-1)!.end-albumEnding(story)&&snap.positionSec<1&&tier===nextTier;
      if(carry){core!.carry(0);story=next;item=snap.itemId;last=0;scheduleSections(core!,next);input.host.dataset.particleCarry='yes';}
      else{dispose();story=next;item=snap.itemId;tier=nextTier;failed=false;input.host.dataset.particleCarry='no';
      try{
        core=createParticleCore(input.renderer,{quality:nextTier,width:input.width,height:input.height,pixelRatio:input.dpr,seed:19});
        if(core&&story)scheduleSections(core,story);
      }catch(error){core?.dispose();core=null;failed=true;console.warn('Vũ particles retained the stateless fallback.',error);}}
    }
    if(!core){input.host.dataset.particleCore=failed?'fallback-error':'fallback-unsupported';return;}
    const u=input.renderU,parallax=u.uParallax.value;
    frame={time:snap.positionSec,assembly:Number(input.host.dataset.albumAssembly??-1),planet:{x:u.uCenter.value.x+parallax.x*.25,y:u.uCenter.value.y+parallax.y*.25,radius:u.uRadius.value},exclusions:u.uExcl.value.slice(0,u.uExclCount.value).map(r=>[r.x,r.y,r.z,r.w] as const),audiovisual:true};
    frame=sample(snap.positionSec);
    if(frame.snow){input.host.dataset.snowCount=String(frame.snow.count);input.host.dataset.snowStill=frame.snow.still.toFixed(3);}
    const nextSize=`${input.width}|${input.height}|${input.dpr}`;
    if(size!==nextSize){core.setSize(input.width,input.height,input.dpr);size=nextSize;}
    input.built.setParticleLayer({prepare,draw:pass=>{try{core?.draw(pass);}catch(error){fallback(error);}}});
    input.host.dataset.particleCore=`gpu-${nextTier}`;
    input.host.dataset.simulatedParticles=String(core.outputs().capacity);
  }
  input.canvas.addEventListener('webglcontextlost',dispose);
  /** Plan 53: the track's world sets presets and ramp; each section's role sets intensity inside it.
   * Per-section tuning saved in the storyboard always wins. Events are applied in time order. */
  function scheduleSections(target:ParticleCore,s:Storyboard){
    const world=s.worldKind,events:{t:number;order:number;apply:()=>void}[]=[];
    let signatureAt=-1;
    for(let i=0;i<s.sections.length;i++){
      const section=s.sections[i],cue=s.particleCues?.[i],own=s.particleTuning?.[i]??null;
      const peak=cue?.[4]===1||section.act==='peak',role:SectionRole=section.break?'break':section.act==='outro'?'fadeout':peak?'peak':section.act==='rise'?'build':'normal';
      const palette=section.look?.palette??s.palette;
      const shape=world?worldSection(world,role):null;
      const preset=shape?shape.preset:PARTICLE_STATES[cue?.[0]??0];
      const tuning={...PARTICLE_TUNING_DEFAULTS,...shape?.tuning,...own};
      if(s.albumArc&&!own){const intensity=albumIntensity(s);tuning.density*=.65+.35*intensity;tuning.flowSpeed*=.6+.4*intensity;}
      const colour=own?.ramp?hexRamp(own.ramp):world?worldRamp(world,palette?[palette[0],palette[1]]:null):ramp(palette[0],palette[1]);
      events.push({t:section.start,order:0,apply:()=>{// Brian (1 Dec): never sudden. Presets and colours ease over 6 s, tuning over 4 s.
        target.setPreset(preset,section.start,i===0&&s.albumArc?albumOpening(s):6);target.setTuning(tuning,section.start,i===0&&s.albumArc?albumOpening(s):4);target.setRamp(colour,section.start,i===0&&s.albumArc?albumOpening(s):6);}});
      // The signature moment: once per track, at the first peak, unless Brian tuned that section himself.
      if(world&&(s.worldSignatureAt!==undefined?s.worldSignatureAt>=section.start&&s.worldSignatureAt<section.end:peak)&&signatureAt<0&&!own){
        signatureAt=s.worldSignatureAt??section.start;const end=Math.min(section.end,signatureAt+SIGNATURE_SECONDS),back={...tuning};
        events.push({t:signatureAt+.01,order:1,apply:()=>target.setTuning(signatureTuning(world),signatureAt+.01,4)});
        events.push({t:end,order:1,apply:()=>target.setTuning(back,end,6)});
      }
    }
    if(s.albumArc){const end=s.sections.at(-1)!.end,seconds=albumEnding(s),at=end-seconds;
      const lastOwn=s.particleTuning?.at(-1)??{},base=worldSection(world??'drift','fadeout').tuning;
      events.push({t:at,order:2,apply:()=>target.setTuning({...base,...lastOwn,density:(lastOwn.density??base.density??1)*.65,flowSpeed:(lastOwn.flowSpeed??base.flowSpeed??1)*.5},at,seconds)});
    }
    events.sort((a,b)=>a.t-b.t||a.order-b.order);
    for(const e of events)e.apply();
    input.host.dataset.world=world??'none';
  }
  function hexRamp(hex:readonly [string,string,string]):Ramp{
    const rgb=(c:string)=>{const colour=new Color(c);return [colour.r,colour.g,colour.b] as const;};
    return [rgb(hex[0]),rgb(hex[1]),rgb(hex[2])];
  }
  return {update,preview(value:ParticleTuning|null){
    if(!core||value===null&&!previewing)return;previewing=value!==null;
    core.preview(value?{...PARTICLE_TUNING_DEFAULTS,...value}:null,value?.ramp?hexRamp(value.ramp):undefined);
    frame=sample(input.bridge.getSnapshot().positionSec);core.seek(frame,sample);last=frame.time;
    input.reduced()?input.renderNow():input.schedule();
  },dispose(){input.canvas.removeEventListener('webglcontextlost',dispose);dispose();}};
}
