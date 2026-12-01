/** Plan 53: a world holds for a whole Vũ track. Sections change intensity inside it.
 * The world sets the particle presets and the colour ramp. Each section's own palette still
 * tints the ramp, so colour changes at locators (Brian's favourite technique) stay. */
import type {ParticleState,Ramp,Tuning} from './particles/model.ts';

export const WORLDS=['drift','rain','storm','ocean','ember','snow'] as const;
export type World=typeof WORLDS[number];
export const REVEALS=['none','veins-inside','veins-sky','frost-inside','branches-sky','fractal-inside','fractal-sky'] as const;
export type Reveal=typeof REVEALS[number];
export const validWorld=(w:unknown):w is World=>typeof w==='string'&&(WORLDS as readonly string[]).includes(w);
export const validReveal=(r:unknown):r is Reveal=>typeof r==='string'&&(REVEALS as readonly string[]).includes(r);

interface WorldDef {
  /** Preset for ordinary sections, for breaks, and for the peak. */
  base:ParticleState;quiet:ParticleState;peak:ParticleState;
  /** Low, main and highlight tones (sRGB hex). */
  ramp:readonly [string,string,string];
  tuning:Partial<Tuning>;
}
export const WORLD_DEFS:Readonly<Record<World,WorldDef>>={
  drift:{base:'halo',quiet:'still',peak:'halo',ramp:['#2a2350','#7b8fd0','#f0b89a'],tuning:{}},
  rain:{base:'rain',quiet:'rain',peak:'rain',ramp:['#0c2a2a','#7fd6bb','#9bbcf0'],tuning:{density:1.25}},
  storm:{base:'swarm',quiet:'smoke',peak:'swarm',ramp:['#2a2440','#b9b4dc','#f3eadb'],tuning:{flowSpeed:1.5}},
  ocean:{base:'ocean',quiet:'ocean',peak:'ocean',ramp:['#06122e','#2a6fd0','#9fe6ff'],tuning:{density:1.35}},
  ember:{base:'embers',quiet:'void',peak:'embers',ramp:['#3a0d08','#e0782f','#ffd98a'],tuning:{}},
  snow:{base:'snow',quiet:'snow',peak:'snow',ramp:['#1d2533','#c8d3e3','#ffe9d0'],tuning:{}},
};

/** Plan 53 F: the default spread across Vũ. Brian can change any of it in the storyboard. */
export const DEFAULT_SPREAD:Readonly<Record<string,{world:World;reveal:Reveal}>>={
  'outhere':{world:'drift',reveal:'none'},
  'kohnut charm':{world:'ember',reveal:'veins-inside'},
  'sometimes rain++':{world:'rain',reveal:'none'},
  'cloud again':{world:'snow',reveal:'frost-inside'},
  'roundy dn':{world:'ocean',reveal:'veins-sky'},
  'roundy':{world:'ocean',reveal:'veins-sky'},
  'eve':{world:'drift',reveal:'branches-sky'},
  'atlya':{world:'storm',reveal:'fractal-inside'},
  'aimb':{world:'ember',reveal:'none'},
  'sa pa':{world:'rain',reveal:'fractal-sky'},
};
export function defaultWorld(title:string|undefined):{world:World;reveal:Reveal}{
  return DEFAULT_SPREAD[(title??'').trim().toLowerCase()]??{world:'drift',reveal:'none'};
}

export type SectionRole='normal'|'break'|'peak'|'fadeout'|'build';
/** Intensity inside the world for one section (plan 53 C). */
export function worldSection(world:World,role:SectionRole):{preset:ParticleState;tuning:Partial<Tuning>}{
  const d=WORLD_DEFS[world],t={density:1,size:1,spread:.6,flowSpeed:1,curlScale:1,...d.tuning};
  const scale=(k:Partial<Record<keyof Tuning,number>>)=>Object.fromEntries(Object.entries(t).map(([key,v])=>[key,Math.round(v*(k[key as keyof Tuning]??1)*100)/100])) as Partial<Tuning>;
  if(role==='break')return {preset:d.quiet,tuning:scale({density:.45,flowSpeed:.6})};
  if(role==='fadeout')return {preset:d.quiet,tuning:scale({density:.5,flowSpeed:.5})};
  if(role==='peak')return {preset:d.peak,tuning:scale({density:1.35,flowSpeed:1.3,size:1.08})};
  if(role==='build')return {preset:d.base,tuning:scale({density:1.15,flowSpeed:1.12})};
  return {preset:d.base,tuning:scale({})};
}
/** The signature moment, once per track at its first peak: a stronger version of the peak for 8 s. */
export const SIGNATURE_SECONDS=8;
export function signatureTuning(world:World):Partial<Tuning>{
  const peak=worldSection(world,'peak').tuning;
  // Brian (1 Dec): the extra rain grains read as out-of-place dots, so the rain signature adds speed only.
  if(world==='rain')return {...peak,flowSpeed:Math.min(3,(peak.flowSpeed??1)*1.35)};
  if(world==='snow')return {...peak,density:Math.min(2.5,(peak.density??1)*1.8),flowSpeed:Math.min(3,(peak.flowSpeed??1)*2.4),curlScale:3};
  if(world==='storm')return {...peak,flowSpeed:Math.min(3,(peak.flowSpeed??1)*1.6)};
  if(world==='ocean')return {...peak,density:Math.min(2.5,(peak.density??1)*1.3),size:1.25};
  if(world==='ember')return {...peak,density:Math.min(2.5,(peak.density??1)*1.5),flowSpeed:Math.min(3,(peak.flowSpeed??1)*1.6)};
  return {...peak,density:Math.min(2.5,(peak.density??1)*1.3),size:1.2};
}

const hex=(c:string)=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255) as unknown as [number,number,number];
const linear=(v:number)=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);
const toLinear=(c:string)=>hex(c).map(linear) as unknown as [number,number,number];
const mix=(a:readonly number[],b:readonly number[],t:number)=>[0,1,2].map(i=>a[i]*(1-t)+b[i]*t) as unknown as [number,number,number];
/** The world's ramp, its main and highlight tones tinted by the section palette (linear RGB). */
export function worldRamp(world:World,palette?:readonly [string,string]|null):Ramp{
  const [low,main,high]=WORLD_DEFS[world].ramp.map(toLinear);
  const ok=(c:unknown):c is string=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
  if(!palette||!ok(palette[0])||!ok(palette[1]))return [low,main,high];
  const a=toLinear(palette[0]),b=toLinear(palette[1]);
  return [low,mix(main,a,.45),mix(high,b,.3)];
}
