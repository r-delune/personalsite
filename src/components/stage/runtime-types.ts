import type { StageBridge } from "../../lib/stage-bridge";
import {
tempoProfile
} from "./coupling.ts";
import { createDirectorFrame,type DirectorPlan } from './director.ts';
import { type MixMood } from "./moods.ts";
import { type SceneParams,type VariantId } from "./params.ts";
import { createHitFrame,type HitPlan } from './section-hits.ts';
import { type Signature } from './signatures.ts';
import { type Character,type Marker } from "./storyboard.ts";
import type { SurfaceRecipe } from './surface-synth.ts';
export interface StageOptions {
  host?: HTMLElement;
  /** Review screen: use the picture region rather than the full viewport. */
  contained?:boolean;
  bridge?: StageBridge;
  /** Lab transport speed: scales musical smoothing so ×10 replays track. */
  timeScale?: () => number;
  variant?: VariantId;
  seed?: number;
  /** Render a single still at idle (poster generation). */
  still?: boolean;
  onFrame?: (stats: StageStats) => void;
}
export interface StageStats {
  fps: number;
  frameMs: number;
  gpuMs: number | null;
  particles: number;
  quality: number;
  dpr: number;
  tier: "active" | "idle" | "still" | "frozen";
  colour: number;
  coupling: number;
  breath: number;
  scored: boolean;
  arc: number;
  rim: number;
  /** Seconds into the current ripple, or -1. */
  ripple: number;
  frames: number;
}
export interface StageController {
  soloTechnique(id:string|null):void;
  previewTechniques(section:number,codes:number[]|null):void;
  measureLivingFace():Promise<unknown>;
  measureReveal():Promise<unknown>;
  previewImprovWorld(world:import('./worlds.ts').World):void;
  previewParticleTuning(value:import('./particle-tuning.ts').ParticleTuning|null):void;
  previewParticles(value:Pick<import('./storyboard.ts').StorySection,'rain'|'backlight'|'wind'|'rays'>):void;
  previewWeather(settings:unknown):void;
  weatherBeat():void;
  playWeatherLooks(enabled:boolean):void;
  previewLife(enabled:boolean):void;
  previewFaces(settings:Record<string,string>):void;
  reviewLook(enabled:boolean):void;
  probePass(kind:'points'|'body'|'post'|'title',rain?:number,living?:boolean):Promise<number|null>;
  continuityReference(view:{width:number;height:number;cx:number;cy:number;radius:number}):number[];
  continuityVertex(source:string|null):void;
  continuityFrame(options:{cameraOnly?:boolean;dt:number;uniforms?:Record<string,number|number[]>;quality?:number;render?:boolean;readback?:boolean}):any;
  jumpCapture():void;
  inscribe(text:string,options?:{cohort?:number;assembly?:number;debug?:boolean}):Promise<void>;
  directorInfo(): {plan:DirectorPlan|null;frame:ReturnType<typeof createDirectorFrame>;preview:string|null};
  setDirector(enabled:boolean):void;
  soloDirector(gesture:number,character?:Character|null):void;
  soloSignature(kind:Signature|null):void;
  signatureInfo():{kind:Signature;preview:boolean;amount:number;at:number|null};
  /** Dev: fire a synthetic section hit (dir -1|0|1, amplitude 0..1). */
  soloHit(dir:number,amp:number):void;
  hitInfo():{plan:HitPlan|null;frame:ReturnType<typeof createHitFrame>};
  journeyInfo(): {value:number;peakAt:number|null;ending:number} | null;
  markerInfo(): { next: Marker | null; countdown: number } | null;
  setVariant(v: VariantId): void;
  setMood(value: MixMood | null): void;
  setParam<K extends keyof SceneParams>(key: K, value: SceneParams[K]): void;
  params(): SceneParams;
  /** Editor saves invalidate the optional music data without restarting audio. */
  refreshMusicData(): Promise<void>;
  setAtmosphereTechnique(technique:number|null):void;
  previewBackdrop(value:{amount:number;wind:number;size:number;snow:boolean}|null):void;
  setSurfaceRecipe(recipe:SurfaceRecipe|null):void;
  setSeed(seed: number | null): void;
  renderNow(): void;
  surfaceProbe(mode: string | null): void;
  soloSurface(kind:number,mask?:number,literal?:boolean):void;
  destroy(): void;
  /** Development-only diagnostics read from the actual uniforms and renderer. */
  inspect?: () => { palette: string[]; light: number[]; rim: number; atmosphere: number; geometries: number; textures: number; tempo: ReturnType<typeof tempoProfile>; breath: number; high: number; twinkleRate: number; sparkle: number; rippleSeconds: number; inscription:{age:number;count:number;rect:number[];active:boolean} };
}
