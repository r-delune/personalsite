import {applyArcLight,type ArcFrame} from './arc-ladder.ts';
import type { StageUniforms } from './scene.ts';
import type { DirectorContribution } from './director-apply.ts';
import type { HitFrame } from './section-hits.ts';
import { CAPS } from './params.ts';

/** One final adapter. Families write a draft; only this adapter commits it.
 * Persistent values, exact phases and transient ceilings are separate inputs.
 * The renderer owns culling/quality lifecycle uniforms after composition. */
export const CONTROL_OWNERS = {
  palette:'section-look > reviewed/imported structure > inferred > defaults',
  displacement:'section-look paths + director bounded offsets',
  camera:'journey/route pose × bounded director/hit framing; fixed preview overrides',
  light:'base + director + hit; multiplicative shared headroom',
  background:'section-look',
  text:'inscription; calm ceiling last',
  phases:'native timeline; ambient clock only without an item',
  surface:'director world; resource-ready contribution gate',
  visibility:'renderer soft masks and quality lifecycle',
  material:'scene parameters',
  events:'native bounded hit/marker/onset envelopes; seek gates replay',
  signature:'native climax window; fixed cohort and zero-light selectors',
} as const;
export type ControlChannel=keyof typeof CONTROL_OWNERS;
export function uniformChannel(name:string):ControlChannel {
  if(/uRipple|uOnsets|uBeat/.test(name))return 'events';
  if(/uStorm/.test(name))return 'signature';
  if(/LookRoles|Accent|Moon|Complement|ParticlePalette|EarthOcean|EarthLand|Colour/.test(name))return 'palette';
  if(/Inscription/.test(name))return 'text';
  if(/SectionLook|Texture|Gesture|Weather|Storm|Journey|Marker|Instruments|Onsets|Bands|Beat/.test(name))return 'displacement';
  if(/Center|Radius|Parallax|Aspect|Viewport|Dpr|Calm/.test(name))return 'camera';
  if(/Spin|Drift|Twinkle|LifeTime|Flow|Pulse|Orbit|SeedPhase/.test(name))return 'phases';
  if(/Organic/.test(name))return 'background';
  if(/SurfaceMood|SurfaceShape|EarthMap|EarthReady/.test(name))return 'surface';
  if(/Cull|Quality|Density|Excl/.test(name))return 'visibility';
  if(/Glow|Rim|Sparkle|Light|Ripple|Atmo|Dim|Exposure|Bloom/.test(name))return 'light';
  return 'material';
}

export interface PersistentControls {authoredPalette:readonly {r:number;g:number;b:number}[]|null;fixedCamera:boolean;cx:number;cy:number;radius:number;lookCamera?:{x:number;y:number;radius:number}|null;preservePose?:boolean}
export interface ContinuousPhases {spin:number;drift:number;twinkle:number;flow:number;pulse:number;life:number;orbit:number}
export interface TransientControls {textCalm:number;hit:HitFrame;hitPresence:number;reduced:boolean;rippleStrength:number;rippleAngle:number;sparkleBase:number;surfaceLight:number}
export interface CompositionInput {lifeFloor?:boolean;arc?:ArcFrame;persistent:PersistentControls;phases:ContinuousPhases;transients:TransientControls;director:DirectorContribution}

/** Mutates only the provided output. Allocation-free and deterministic. */
export function composeControls(draft:StageUniforms,out:StageUniforms,input:CompositionInput,copy:()=>void) {
  copy();
  out.uPathFade.value=draft.uPathFade.value;
  const {persistent:p,phases:t,transients:e,director:d}=input;
  // Shared channels combine contributions here, once. Adapter order cannot
  // replace camera, marker, light or text ownership implicitly.
  out.uRadius.value*=d.radius;
  out.uMarker.value.x=Math.max(out.uMarker.value.x,d.gather);out.uMarker.value.y=Math.max(out.uMarker.value.y,d.bloom);
  out.uColour.value=Math.max(out.uColour.value*d.colourFactor,d.colourFloor);
  out.uRimGain.value=Math.min(1+d.rimCap-.12*out.uBeat.value.z,out.uRimGain.value+d.rimAdd);
  out.uSparkle.value=Math.min(out.uSparkle.value*d.sparkleFactor,e.sparkleBase*(1+d.sparkleCap));
  out.uRimGain.value=Math.min(out.uRimGain.value,1+CAPS.rim-(.12+.20*out.uBeat.value.w)*out.uBeat.value.z,(1+CAPS.rim)/(1+e.surfaceLight));
  out.uSparkle.value=Math.min(out.uSparkle.value,e.sparkleBase*(1+CAPS.sparkle)/(1+e.surfaceLight));
  const h=e.hit,s=h.strike*e.hitPresence,st=h.settle*e.hitPresence,inh=h.inhale*e.hitPresence,down=h.dir<0,up=h.dir>0;
  if(!e.reduced&&(s>0||st>0||inh>0)){
    out.uMarker.value.x=Math.max(out.uMarker.value.x,inh);out.uMarker.value.y=Math.max(out.uMarker.value.y,(up?1:.5)*s);
    out.uRimGain.value=Math.min(1+CAPS.rim+.35*s,out.uRimGain.value+.35*s);
    out.uSparkle.value*=1+(up?.9:.3)*s;out.uAtmoThick.value*=1+(up?.35:.1)*s;
    out.uWeather.value.x=Math.max(out.uWeather.value.x,(up?1:down?.25:.5)*s);out.uWeather.value.w=1;
    out.uRadius.value*=1-.025*inh+.045*h.camera*st;
    if(down){out.uWeather.value.y=Math.max(out.uWeather.value.y,st);out.uColour.value*=1-.18*st;out.uRadius.value*=1-.025*st;}
    if(h.amp>=.2&&h.age>=0&&h.age<out.uRipple.value.w&&(s>0||st>0)){
      // The settle can end before the ripple's own lifetime. Spend its light
      // and displacement through the same C1 event envelope, so removing the
      // event never cuts a still-displaced grain back to its ordinary path.
      const q=Math.min(1,h.strike+h.settle),tail=q*q*(3-2*q);
      out.uRipple.value.x=h.age;out.uRipple.value.z=e.rippleStrength*(1+h.amp)*e.hitPresence*(down?.6:1.2)*tail;out.uRipple.value.y=e.rippleAngle;out.uRippleLight.value=1;
    }
  }
  if(p.authoredPalette){const a=p.authoredPalette[0],b=p.authoredPalette[1];out.uAccent.value.setRGB(a.r,a.g,a.b);out.uAccent2.value.setRGB(b.r,b.g,b.b);}
  if(input.arc?.active){applyArcLight(out,input.arc,input.lifeFloor);if(!e.reduced){if(!p.preservePose)out.uRadius.value*=input.arc.camera;out.uWeather.value.y=Math.max(out.uWeather.value.y,.8*input.arc.breakAmount);}}
  if(p.lookCamera&&!p.fixedCamera){out.uCenter.value.set(p.lookCamera.x,p.lookCamera.y);out.uRadius.value=p.lookCamera.radius*out.uRadius.value/Math.max(.001,draft.uRadius.value)/(input.arc?.active&&!e.reduced&&!p.preservePose?input.arc.camera:1);}
  if(p.fixedCamera){out.uCenter.value.set(p.cx,p.cy);out.uRadius.value=p.radius;}
  out.uSpin.value=t.spin;out.uDrift.value=t.drift;out.uTwinkle.value=t.twinkle;out.uFlow.value=t.flow;
  out.uPulse.value=t.pulse;out.uLifeTime.value=t.life;out.uOrbit.value=t.orbit;
  if(e.textCalm>0){
    const ceiling=1-.65*e.textCalm;
    out.uGesture.value.multiplyScalar(ceiling);out.uGesture.value.x*=1-e.textCalm;out.uWeather.value.x*=ceiling;
    out.uMarker.value.x*=ceiling;out.uMarker.value.y*=ceiling;
    for(let i=0;i<out.uOnsets.value.length;i++)out.uOnsets.value[i].y*=1-e.textCalm;
  }
}

/** Allocate draft and copy operations once, outside the animation loop. */
export function createControlDraft(actual:StageUniforms){
  const draft={} as StageUniforms,operations:(()=>void)[]=[],captures:(()=>void)[]=[];
  const clone=(v:any):any=>v?.isTexture?v:Array.isArray(v)?v.map(clone):v?.clone?v.clone():ArrayBuffer.isView(v)?(v as Float32Array).slice():v;
  for(const key of Object.keys(actual) as (keyof StageUniforms)[]){
    if(/^uCull|^uQualityFade$|^uColourFront$|^uColourHistory$|^uEarthMap$|^uEarthReady$|^uAspect$|^uViewport$|^uDpr$|^uBloom$/.test(key)){(draft as any)[key]=actual[key];continue;}
    const source=actual[key];(draft as any)[key]={value:clone(source.value)};
    const from=(draft as any)[key],to=(actual as any)[key];
    if((source.value as any)?.isTexture){operations.push(()=>{to.value=from.value;});captures.push(()=>{from.value=to.value;});}
    else if(Array.isArray(source.value))for(let i=0;i<source.value.length;i++){operations.push(()=>to.value[i].copy(from.value[i]));captures.push(()=>from.value[i].copy(to.value[i]));}
    else if((source.value as any)?.copy){operations.push(()=>to.value.copy(from.value));captures.push(()=>from.value.copy(to.value));}
    else if(ArrayBuffer.isView(source.value)){operations.push(()=>to.value.set(from.value));captures.push(()=>from.value.set(to.value));}
    else {operations.push(()=>{to.value=from.value;});captures.push(()=>{from.value=to.value;});}
  }
  return {draft,copy(){for(let i=0;i<operations.length;i++)operations[i]();},capture(){for(let i=0;i<captures.length;i++)captures[i]();}};
}
