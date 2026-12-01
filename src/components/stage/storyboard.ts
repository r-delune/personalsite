import {validTechniqueScore,type TechniqueScore} from './technique-plan.ts';
import {techniqueByCode} from './techniques.ts';
import {validSurfaceRecipe,type SurfaceRecipe} from './surface-synth.ts';
import {validMusicCues,type MusicCue} from './modulation.ts';
import {validParticleCues,type ParticleCue} from './particle-states.ts';
import {validParticleTuning,type ParticleTuning} from './particle-tuning.ts';
import {validWorld,validReveal,type World,type Reveal} from './worlds.ts';
import {validDevices,type DeviceRow} from './devices.ts';
import {validAlbumArc,type AlbumArc} from './album-weather.ts';
import {validParticleLight,type ParticleLight} from './particle-light.ts';
import {validPackedWeather,validWeatherCard,type WeatherCard} from './weather-cards.ts';
import {validParticleRain,type ParticleRain} from './particle-weather.ts';
import {unpackPrivateStory} from './orchestration.ts';
import {validArc, type ArcPlan} from './arc-ladder.ts';
import { isMixMood, type MixMood } from "./moods.ts";
import { isSignature, type Signature } from './signatures.ts';
import { validSectionLook, type SectionLook } from './section-look.ts';
// Data and pure selection shared by the real scene and tests.
export type Character = 'still'|'flowing'|'driving'|'bright'|'deep';
export type Act = 'intro'|'rise'|'peak'|'release'|'outro';
export type SurfaceWorld = [number,number,number,number,number];
export const validSurface = (x:unknown):x is SurfaceWorld => Array.isArray(x)&&x.length===5&&x.every(Number.isFinite)&&Number.isInteger(x[0])&&x[0]>=0&&x[0]<=3&&x[1]>=0&&x[1]<=1&&x.slice(2).every(v=>v>=0)&&x[2]<=10&&x[4]<=10;
export interface StorySection extends ParticleLight {reveal?:Reveal;snowStill?:boolean; signature?:boolean; rain?:'auto'|'off'|ParticleRain; paletteEmphasis?:{key?:number;air?:number}; rung?:number; break?:boolean; look?:SectionLook; surface?:SurfaceWorld; start:number; end:number; energy:number; dominant:string; character?:Character; texture?:number[]; act?:Act; pulse?:boolean }
export interface Marker {
  confidence?: number;
  time: number; at: number;
  source: 'manual' | 'feed' | 'score' | 'chapter' | 'suggested' | 'auto' | 'edited'; minor: boolean;
  kind: 'arrival' | 'drop' | 'shift' | 'turn' | 'peak'; strength: number;
  band: string; from: string;
  /** Detected accent inside a section (never a scene change). */
  moment?: 'entry' | 'build' | 'breakdown';
  /** Seconds of build-up before `at`; visuals swell across it. */
  lead?: number;
}
export interface Storyboard extends TechniqueScore {
  worldSignatureAt?:number;
  techniqueRows?:[number,number[]][];
  snowOnset?:[number,number];farGlobe?:boolean;
  /** Tempo map: [start seconds, bpm], each start on a downbeat. Drives the phrase clock (Brian, 1 Dec). */
  tempo?:[number,number][];
  improv?:boolean;
  improvPulse?:import('./improv.ts').ImprovPulse;
  particleTuning?:(ParticleTuning|null)[];
  /** Plan 53: one world per Vũ track and at most one late reveal. */
  worldKind?:World;reveal?:Reveal;
  colourMoments?:number[];worldView?:[number,number];
  surfaceCues?:SurfaceRecipe[];
  particleCues?:ParticleCue[];musicCues?:MusicCue[];modulationOff?:boolean;
  evolution?:{start:number;end:[string,string];m?:[number,number]};
  devices?:DeviceRow[];deviceClock?:[number,number,number?];deviceColours?:[string,string];
  /** Plan 40: HIT moments [at, strength 0-1, theme 0-3] and theme marks [at, theme 1-3]. */
  moments?:number[][];themes?:number[][];
  /** Plan 40 H/I: the track's colour world and its album intensity (0-1). */
  world?:[string,string];intensity?:number;
  albumArc?:AlbumArc;
  progressionLooks?:boolean;
  faceScore?:number[][];
  weatherPacked?:number[][];
  weather?: {at:number;value:WeatherCard|null}[];
  version: 1;
  arc?:ArcPlan;
  inscription?: string;
  mood?: MixMood;
  /** Deflated 6-bit 1 Hz samples: whole item, then one array per chapter. */
  journey?: string;
  journeyHz?: 1;
  peakAt?: number;
  signature?: Signature;
  signatureStrength?: number;
  rainTexture?: boolean;
  resolveAt?: number;
  chapterStarts?: number[];
  markers?: Marker[];
  title: string;
  artist: string;
  bpm: number | null;
  beatStartAtSec?: number;
  beatSource?: 'layers' | 'metadata';
  palette: [string,string];
  paletteShares?: number[];
  sections: StorySection[];
  shots: { at: number; pose: number }[];
  /** Section hits (D-085): [at, mag, dir -1|0|1, conf, inhale s, section 0|1]. */
  hits?: number[][];
}
export const validHits = (h: unknown, duration: number) => h===undefined || (Array.isArray(h) && h.length<=64 && h.every((x:any,i:number,a:any[])=>Array.isArray(x)&&x.length===6&&x.every(Number.isFinite)
  &&x[0]>0&&x[0]<duration&&(i===0||x[0]>a[i-1][0])&&x[1]>=0&&x[1]<=1&&[-1,0,1].includes(x[2])&&x[3]>=0&&x[3]<=1&&x[4]>=0&&x[4]<=2&&(x[5]===0||x[5]===1)));
export function validStoryboard(value: unknown): value is Storyboard {
  try{if((import.meta.env?.DEV !== false || import.meta.env.PUBLIC_AV_RELEASE_ENABLED))value=unpackPrivateStory(value);}catch{return false;}
  const s=value as Storyboard;
  if(!validTechniqueScore(s,s?.sections?.at(-1)?.end??0))return false;
  if(s?.worldSignatureAt!==undefined&&(!Number.isFinite(s.worldSignatureAt)||s.worldSignatureAt<0||s.worldSignatureAt>=(s.sections?.at(-1)?.end??0)))return false;
  if(s?.techniqueRows!==undefined&&(!Array.isArray(s.techniqueRows)||s.techniqueRows.length>64||s.techniqueRows.some(r=>!Array.isArray(r)||r.length!==2||!Number.isInteger(r[0])||r[0]<0||r[0]>=s.sections?.length||!Array.isArray(r[1])||r[1].length>12||r[1].some(c=>!techniqueByCode(c)))))return false;
  if(s?.improv!==undefined&&typeof s.improv!=='boolean')return false;
  if(s?.improvPulse!==undefined&&(!Number.isFinite(s.improvPulse.start)||!Number.isFinite(s.improvPulse.end)||s.improvPulse.start<0||s.improvPulse.end<=s.improvPulse.start||!Number.isFinite(s.improvPulse.bpm)||s.improvPulse.bpm<60||s.improvPulse.bpm>160||!Number.isFinite(s.improvPulse.confidence)||s.improvPulse.confidence<0||s.improvPulse.confidence>1))return false;
  if(s?.worldKind!==undefined&&!validWorld(s.worldKind))return false;
  if(s?.reveal!==undefined&&!validReveal(s.reveal))return false;
  if(s?.particleTuning!==undefined&&(!Array.isArray(s.particleTuning)||s.particleTuning.length!==s.sections?.length||s.particleTuning.some(t=>t!==null&&!validParticleTuning(t))))return false;
  if(s?.surfaceCues!==undefined&&(!Array.isArray(s.surfaceCues)||s.surfaceCues.length!==s.sections?.length||s.surfaceCues.some(r=>!validSurfaceRecipe(r))))return false;
  if(s?.musicCues!==undefined&&!validMusicCues(s.musicCues,s.sections?.length))return false;
  if(s?.modulationOff!==undefined&&typeof s.modulationOff!=='boolean')return false;
  if(s?.particleCues!==undefined&&!validParticleCues(s.particleCues,s.sections?.length))return false;
  if(s?.evolution!==undefined&&(!Number.isInteger(s.evolution.start)||s.evolution.start<0||!Array.isArray(s.evolution.end)||s.evolution.end.length!==2||s.evolution.end.some(c=>!/^#[a-f0-9]{6}$/i.test(c))||s.evolution.m!==undefined&&(!Array.isArray(s.evolution.m)||s.evolution.m.length!==2||s.evolution.m.some(n=>!Number.isInteger(n)||n<0||n>3))))return false;
  if(s?.deviceColours!==undefined&&(!Array.isArray(s.deviceColours)||s.deviceColours.length!==2||s.deviceColours.some(c=>!/^#[a-f0-9]{6}$/i.test(c))))return false;
  if(s?.world!==undefined&&(!Array.isArray(s.world)||s.world.length!==2||s.world.some(c=>!/^#[a-f0-9]{6}$/i.test(String(c)))))return false;
  if(s?.snowOnset!==undefined&&(!Array.isArray(s.snowOnset)||s.snowOnset.length!==2||!s.snowOnset.every(Number.isFinite)||s.snowOnset[0]<0||s.snowOnset[1]<12))return false;
  if(s?.farGlobe!==undefined&&typeof s.farGlobe!=='boolean')return false;
  if(s?.tempo!==undefined&&!(Array.isArray(s.tempo)&&s.tempo.length>0&&s.tempo.length<=8&&s.tempo.every((r:unknown)=>Array.isArray(r)&&r.length===2&&r.every(Number.isFinite)&&r[0]>=0&&r[1]>=40&&r[1]<=220)))return false;
  if(s?.intensity!==undefined&&(!Number.isFinite(s.intensity)||s.intensity<0||s.intensity>1))return false;
  if(s?.moments!==undefined&&(!Array.isArray(s.moments)||s.moments.length>64||s.moments.some((m:any)=>!Array.isArray(m)||m.length!==3||!m.every(Number.isFinite)||m[0]<0||m[1]<0||m[1]>1||![0,1,2,3].includes(m[2]))))return false;
  if(s?.colourMoments!==undefined&&(!Array.isArray(s.colourMoments)||s.colourMoments.length!==s.sections?.length||s.colourMoments.some(n=>![0,1,2].includes(n))))return false;
  if(s?.worldView!==undefined&&(!Array.isArray(s.worldView)||s.worldView.length!==2||s.worldView.some(n=>!Number.isFinite(n)||n<0||n>2)))return false;
  if(s?.themes!==undefined&&(!Array.isArray(s.themes)||s.themes.length>32||s.themes.some((m:any)=>!Array.isArray(m)||![2,3].includes(m.length)||m[2]!==undefined&&m[2]!==8||!Number.isFinite(m[0])||m[0]<0||![1,2,3].includes(m[1]))))return false;
  if(s?.devices!==undefined&&(!validDevices(s.devices,s.sections?.length)||s.deviceClock!==undefined&&(!Array.isArray(s.deviceClock)||s.deviceClock.length<2||s.deviceClock.length>3||s.deviceClock.some(n=>!Number.isFinite(n)))))return false;
  if(s?.albumArc!==undefined&&!validAlbumArc(s.albumArc))return false;
  if(s?.weatherPacked!==undefined&&!validPackedWeather(s.weatherPacked))return false;
  if(s?.faceScore!==undefined&&(!Array.isArray(s.faceScore)||s.faceScore.length>64||s.faceScore.some((r,i)=>r.length!==6||r.some(n=>!Number.isFinite(n))||r[0]<0||i>0&&r[0]<=s.faceScore![i-1][0]||r[1]<0||r[1]>10||r[2]<0||r[2]>10||r[3]<0||r[3]>1||![0,3,5,6,8,12].includes(r[4])||![0,1].includes(r[5]))))return false;
  if(Array.isArray(s?.sections)&&s.sections.some(section=>!validParticleLight(Object.fromEntries(['backlight','wind','rays'].filter(key=>section[key as keyof StorySection]!==undefined).map(key=>[key,section[key as keyof StorySection]])))))return false;
  if(s?.weather!==undefined&&(!Array.isArray(s.weather)||s.weather.length>64||s.weather.some((w,i)=>!Number.isFinite(w.at)||w.at<0||(i>0&&w.at<=s.weather![i-1].at)||w.value!==null&&!validWeatherCard(w.value))))return false;
  if(Array.isArray(s?.sections)&&s.sections.some(x=>x.look!==undefined&&!validSectionLook(x.look)))return false;
  if(Array.isArray(s?.sections)&&(!validArc(s.arc,s.sections.at(-1)?.end??0)||s.sections.some(x=>x.rung!==undefined&&(!Number.isInteger(x.rung)||x.rung<1||x.rung>5)||x.break!==undefined&&typeof x.break!=='boolean')))return false;
  if(s?.rainTexture!==undefined&&typeof s.rainTexture!=='boolean')return false;
  if(Array.isArray(s?.sections)&&s.sections.some(x=>x.signature!==undefined&&typeof x.signature!=='boolean'||x.rain!==undefined&&x.rain!=='auto'&&x.rain!=='off'&&!validParticleRain(x.rain)||x.paletteEmphasis!==undefined&&(!x.paletteEmphasis||typeof x.paletteEmphasis!=='object'||Array.isArray(x.paletteEmphasis)||Object.entries(x.paletteEmphasis).some(([key,tone])=>!['key','air'].includes(key)||(tone!==0&&tone!==1)))))return false;
  return s?.version===1 && (s.inscription===undefined||(typeof s.inscription==='string'&&s.inscription.length<=24)) && (s.mood===undefined||isMixMood(s.mood)) && typeof s.title==='string' && typeof s.artist==='string'
    && Array.isArray(s.palette) && s.palette.length===2 && s.palette.every(c=>/^#[a-f0-9]{6}$/i.test(c))
    && (s.paletteShares===undefined||(Array.isArray(s.paletteShares)&&s.paletteShares.length===2&&s.paletteShares.every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&Math.abs(s.paletteShares[0]+s.paletteShares[1]-1)<.02))
    && Array.isArray(s.sections) && s.sections.length>0 && s.sections.every(x=>(x.surface===undefined||validSurface(x.surface))&&Number.isFinite(x.start)&&Number.isFinite(x.end)&&x.end>x.start&&x.energy>=0&&x.energy<=1&&(x.character===undefined||['still','flowing','driving','bright','deep'].includes(x.character))&&(x.texture===undefined||(Array.isArray(x.texture)&&x.texture.length===5&&x.texture.every(v=>Number.isFinite(v)&&v>=0&&v<=1)))&&(x.act===undefined||['intro','rise','peak','release','outro'].includes(x.act))&&(x.pulse===undefined||typeof x.pulse==='boolean')&&(x.reveal===undefined||validReveal(x.reveal))&&(x.snowStill===undefined||typeof x.snowStill==='boolean'))
    && (s.markers === undefined || (Array.isArray(s.markers) && s.markers.every(m=>Number.isFinite(m.time)&&Number.isFinite(m.at)&&['manual','feed','score','chapter','suggested','auto','edited'].includes(m.source)&&['arrival','drop','shift','turn','peak'].includes(m.kind)&&m.strength>=0&&m.strength<=1&&(m.confidence===undefined||(Number.isFinite(m.confidence)&&m.confidence>=0&&m.confidence<=1))&&typeof m.minor==='boolean'&&['low','mid','high'].includes(m.band)&&['low','mid','high'].includes(m.from)&&(m.lead===undefined||(Number.isFinite(m.lead)&&m.lead>0&&m.lead<=40))&&(m.moment===undefined||['entry','build','breakdown'].includes(m.moment)))))
    && (s.journey===undefined || (typeof s.journey==='string' && s.journeyHz===1 && Number.isFinite(s.peakAt) && Number.isFinite(s.resolveAt)))
    && (s.chapterStarts===undefined || (Array.isArray(s.chapterStarts)&&s.chapterStarts.every((n,i,a)=>Number.isFinite(n)&&n>=0&&(i===0||n>a[i-1]))))
    && (s.signature===undefined||isSignature(s.signature))
    && (s.signatureStrength===undefined||(Number.isFinite(s.signatureStrength)&&s.signatureStrength>=0&&s.signatureStrength<=1))
    && validHits(s.hits, s.sections[s.sections.length-1].end)
    && Array.isArray(s.shots) && s.shots.length===s.sections.length && s.shots.every(x=>Number.isFinite(x.at)&&Number.isInteger(x.pose)&&x.pose>=0&&x.pose<5);
}
export function storyboardAt(s: Storyboard, position: number) {
  let section=0, shot=0;
  for(let i=1;i<s.sections.length;i++)if(position>=s.sections[i].start)section=i;
  for(let i=1;i<s.shots.length;i++)if(position>=s.shots[i].at)shot=i;
  return {section,pose:s.shots[shot].pose,energy:s.sections[section].energy};
}
export const storyboardTint = (mode: string, energy: number) => mode==='storyboard'?Math.min(1,Math.max(0,energy)):0;

/** Persistent state is reconstructed from the clock, including on a seek. */
export function markerState(s: Storyboard, position: number) {
  let layers=0, drop=0, band='', left='', angle=0, bandStrength=0, strength=0;
  let next: Marker | null=null;
  for(const m of s.markers || []) {
    if(m.at>position) { next=m; break; }
    angle+=m.strength*(m.minor ? .25 : 1);
    if(m.minor) continue;
    strength=m.strength;
    if(!m.strength)continue;
    // Moments lift or settle the scene gently; section markers own the big moves.
    const weight=m.moment ? .5 : 1;
    if(m.kind==='arrival') { layers=Math.min(4,layers+m.strength*weight); drop*=1-m.strength; }
    if(m.kind==='drop') { layers*=1-m.strength*weight; drop=m.strength*(m.moment ? .7 : 1); }
    if(m.kind==='peak') { layers=Math.max(layers,4*m.strength); drop*=1-m.strength; }
    if(m.kind==='shift') { band=m.band; left=m.from; bandStrength=m.strength; }
    // An instrument entering in a new register tints the scene towards it.
    if(m.moment==='entry'&&m.band!==m.from) { band=m.band; left=m.from; bandStrength=m.strength*.6; }
  }
  const last=s.sections[s.sections.length-1];
  const ending=position>=last.start && s.sections.length>1
    ? Math.max(0,(last.end-position)/(last.end-last.start)) : 1;
  return {layers:layers*ending,dropped:drop>0,drop,band,left,bandStrength,angle,next,strength};
}
/** Only uninterrupted forward playback can produce a transient. */
export function crossedMarker(s: Storyboard, previous: number, position: number, maxStep: number, seeking=false) {
  if(seeking || position<=previous || position-previous>maxStep) return null;
  return (s.markers || []).find(m=>m.at>previous&&m.at<=position) || null;
}
export function markerAnticipation(next: Marker | null, position: number, bpm: number | null, suppressed=false) {
  if(!next || suppressed) return 0;
  // A detected build-up swells across its whole length, not just two bars.
  const window=Math.max(bpm?480/bpm:4,next.lead ?? 0);
  return Math.max(0,Math.min(1,1-(next.at-position)/window))*next.strength*(next.minor ? .25 : 1);
}

/** Home listening keeps navigation while sharing the full musical scene. */
export const isListeningSurface = (ui: string, route: string) => ui==='storyboard' || (ui==='listen' && route==='home');
