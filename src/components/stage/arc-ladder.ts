import type {Storyboard} from './storyboard.ts';
import type {StageUniforms} from './scene.ts';
import {ARC_RUNGS} from './params.ts';
import {HIT} from './section-hits.ts';
import {locatorBlend,transitionIndex} from './section-transition.ts';
export interface ArcPlan {source:'locators'|'inferred'|'reviewed';shape:string;peak:number;peakInferred?:boolean;signatureOverride?:boolean;minors:number[];minorSources?:{at:number;source:'inferred'}[];energy?:string;temperature?:string}
export function validArc(a:any,duration:number) {
  return a===undefined||!!a&&(a.minorSources===undefined||Array.isArray(a.minorSources)&&a.minorSources.length<=12&&a.minorSources.every((m:any)=>m.source==='inferred'&&a.minors?.includes(m.at)))&&['locators','inferred','reviewed'].includes(a.source)&&['rise-fall','slow-build','two-peak','plateau','fade'].includes(a.shape)&&(a.signatureOverride===undefined||typeof a.signatureOverride==='boolean')&&(a.peakInferred===undefined||typeof a.peakInferred==='boolean')&&Number.isFinite(a.peak)&&a.peak>=0&&a.peak<duration&&Array.isArray(a.minors)&&a.minors.length<=200&&a.minors.every((t:number,i:number)=>Number.isFinite(t)&&t>=0&&t<duration&&(i===0||t-a.minors[i-1]>=4-1e-6))&&['energy','temperature'].every(k=>a[k]===undefined||typeof a[k]==='string'&&/^[0-9a-f]{2,96}$/.test(a[k]));
}
export const createArcFrame=()=>({active:false,blend:1,rung:1,light:1,chroma:1,glints:1,camera:1,stream:0,temperature:.5,minor:0,breakAmount:0});
export type ArcFrame=ReturnType<typeof createArcFrame>;
const smooth=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
function sample(series:string|undefined,t:number,duration:number) {
  if(!series)return .5;const x=Math.max(0,Math.min(series.length-1,t/duration*(series.length-1))),i=Math.floor(x),f=smooth(x-i);
  return (parseInt(series[i],16)*(1-f)+parseInt(series[Math.min(i+1,series.length-1)],16)*f)/15;
}
/** Native-clock evaluation, including seeks; only majors own stream membership. */
export function arcAt(story:Storyboard|null,t:number,out:ArcFrame,enabled=true,reduced=false) {
  out.active=enabled&&!!story?.arc;if(!out.active||!story?.arc)return out;
  const i=Math.max(0,transitionIndex(story.sections,t,reduced,'start'));
  const s=story.sections[i],previous=story.sections[Math.max(0,i-1)],rung=s.rung??1,a=ARC_RUNGS[(previous.rung??1)-1],b=ARC_RUNGS[rung-1],age=t-s.start,q=i?locatorBlend(age,reduced):1;
  out.blend=q;out.rung=rung;out.breakAmount=(previous.break?1:0)*(1-q)+(s.break?1:0)*q;
  out.light=(previous.break?.22:a.light)*(1-q)+(s.break?.22:b.light)*q;
  out.chroma=(previous.break?.15:a.chroma)*(1-q)+(s.break?.15:b.chroma)*q;
  out.glints=a.glints+(b.glints-a.glints)*q;out.camera=a.camera+(b.camera-a.camera)*q;
  // Rise and release each last >= 3s: Plan E's .08 membership band crosses zero.
  out.stream=s.break?0:b.stream*smooth(age/3)*(1-smooth((age-5)/4));
  if(i&&age<3)out.stream+=(previous.break?0:a.stream*smooth((s.start-previous.start)/3)*(1-smooth((s.start-previous.start-5)/4)))*(1-q);
  out.light*=.75+.25*sample(story.arc.energy,t,story.sections.at(-1)!.end);
  out.temperature=sample(story.arc.temperature,t,story.sections.at(-1)!.end);
  out.minor=0;
  // Minor palette gestures retain their original continuous attack. The
  // locator lead/commit above belongs to major section changes.
  for(let j=0;j<story.arc.minors.length;j++){
    const at=story.arc.minors[j];if(at>t)break;
    const age=t-at,q=reduced?1:age<HIT.commitAttack?HIT.commitShare*smooth(age/HIT.commitAttack):HIT.commitShare+(1-HIT.commitShare)*smooth(age-HIT.commitAttack);
    out.minor=(j%2===0?1:-1)*q;
  }
  return out;
}
/** Light/palette-only contribution. Does not write positional phases or membership. */
export function applyArcLight(out:StageUniforms,a:ArcFrame,lifeFloor=false) {
  if(!a.active)return;
  out.uSurfaceAlpha.value*=a.light;out.uDustAlpha.value*=a.light;out.uRimAlpha.value*=a.light;
  out.uAtmoIntensity.value*=a.light;out.uSparkle.value*=lifeFloor?Math.max(.55,a.glints):a.glints;out.uColour.value*=a.chroma;
  // Rotate weights between cover tones; never invent a hue or change particle paths.
  const orientation=out.uAccent2.value.b-out.uAccent2.value.r>=out.uAccent.value.b-out.uAccent.value.r?1:-1;
  const weight=Math.max(0,Math.min(1,.5+orientation*(a.temperature-.5)*.35+a.minor*.12));
  const x=out.uAccent.value,y=out.uAccent2.value,r=x.r,g=x.g,b=x.b;
  x.lerp(y,weight*.3);y.setRGB(y.r+(r-y.r)*(1-weight)*.3,y.g+(g-y.g)*(1-weight)*.3,y.b+(b-y.b)*(1-weight)*.3);
  desaturate(x,a.chroma);desaturate(y,a.chroma);
  for(let i=0;i<out.uParticlePalette.value.length;i++)desaturate(out.uParticlePalette.value[i],a.chroma);
}

function desaturate(c:{r:number;g:number;b:number},amount:number){const l=.2126*c.r+.7152*c.g+.0722*c.b;c.r=l+(c.r-l)*amount;c.g=l+(c.g-l)*amount;c.b=l+(c.b-l)*amount;}
