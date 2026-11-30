import {SoftChoice} from './soft-choice.ts';
import {boundedFraming} from './framing.ts';
import {CameraRig,type CameraTarget,type CameraContext} from './camera.ts';
import {THEME_SIGNATURES,themeAt} from './themes.ts';
import {publicVisualCue,validSurfaceRecipe,type SurfaceRecipe} from './surface-synth.ts';
import {prepareModulation,modulationAt,createModulationBus,type ModulationPlan} from './modulation.ts';
import {particleStateAt,createParticleFrame} from './particle-states.ts';
import {prepareEvolution,evolutionAt,createEvolutionFrame} from './particle-evolution.ts';
import {prepareShocks,shockAt,type ShockPlan} from './shockwave.ts';
import {prepareDevices,devicesAt,createDeviceFrame,deviceBlend,wetDeviceGain} from './devices.ts';
import {albumRainFloor,prepareAlbumCurve,sampleAlbumCurve,albumBoundaryAt} from './album-weather.ts';
import {unpackWeather} from './weather-cards.ts';
import {createRainFrame,particleRainAt} from './particle-weather.ts';
import {createSolarFrame,particleLightAt} from './particle-light.ts';
import {unpackPrivateStory,sampleFaces,type FaceTimeline} from './orchestration.ts';
import {prepareWeatherTimeline,sampleWeatherTimeline,type WeatherTimeline} from './weather-timeline.ts';
import {inferMinors} from '../../../scripts/infer-minors.mjs';
import {prepareLife,sampleLife,openerStory,openerLight,type LifePlan} from './first-impression.ts';
import { createWeatherDrive } from "./weather-drive.ts";
import { faceId } from "./faces.ts";
import {LOOK_RINGS,prepareLookRoles,sampleLookRoles,lookFraming} from './look-pass.ts';
import {arcAt,createArcFrame} from './arc-ladder.ts';
import {prepareEmber,emberAt,emberColour,createEmberFrame,type EmberPlan} from './ember.ts';
import {prepareFlow,flowAt,type FlowPlan} from './flow.ts';
import {prepareEclipse,eclipseAt,createEclipseFrame,type EclipsePlan} from './eclipse.ts';
import {prepareFlares,flaresAt,tripAt,type FlarePlan,type FlareStory} from './flares.ts';
import {companions,earthTones} from './surface-colour.ts';
import {EarthLoadGate} from './surface-loading.ts';
import { RhythmResponse } from './rhythm.ts';
import { sectionGlow } from './moon-glow.ts';
import { prepareDirector, directorAt, directorStructure, createDirectorFrame, previewSurface, previewDirector, previewSeconds, GESTURES, TEXTURES, type DirectorPlan } from './director.ts';
import { applyDirector, createDirectorContribution } from './director-apply.ts';
import { prepareSignature, signatureAt, rainTextureAt, createSignatureFrame, isSignature, type Signature, type SignaturePlan } from './signatures.ts';
import { prepareHits, hitAt, hitMotion, createHitFrame, MEDIUM_TIER, type HitPlan } from './section-hits.ts';
import { createInscriptionPlayer } from "./inscription-player.ts";
import { MOODS, isMixMood, moodJourney, chapterPaletteStep, type MixMood } from "./moods.ts";
// Hosts the one background scene. Reads the app only through the stage
// bridge (D-042). Owns frame tiers, the quality governor, route poses,
// exclusion zones, motion settings, context loss and the poster swap.
import type { StageBridge, StageSnapshot } from "../../lib/stage-bridge";
import {
  ARC_LOOKAHEAD_SEC,
  PlayingPresence, beatGrid,
  DEFAULT_SEED,
  PhaseEnvelopes,
  poseSecondsFor,
  QualityGovernor,
  activeBoundaries,
  approach,
  crossedBoundary,
  easeInOut,
  hashString,
  lunarPhase,
  moonLightZ,
  DEFAULT_LIGHT_Z,
  macroEnvelope,
  mixPose,
  musicalGains,
  poseFor,
  rippleBudget,
  sampleEnvelope,
  scoreMatchesDuration,
  seeded,
  tempoProfile,
  tempoBreath,
  type Phase,
  type Pose,
} from "./coupling.ts";
import { CAPS, MAX_EXCLUSIONS, PALETTE, VARIANTS, variantFromString, type SceneParams, type VariantId } from "./params.ts";
import type { BuiltScene } from "./scene.ts";
import { validStoryboard, storyboardAt, storyboardTint, isListeningSurface, markerState, crossedMarker, markerAnticipation, type Marker, type Character, type Storyboard } from "./storyboard.ts";
import { LayerEnvelopes, validLayers, type InstrumentLayers } from "./layers.ts";
import {prepareJourney,journeyAt,journeyPose,crossedPeak} from "./journey.ts";
import {prepareSectionLooks,sectionLookAt} from './section-look.ts';
import {lateLineFrame} from './quiet-skies.ts';
import "./storyboard.css";
import { VisualSmoother } from "./smoothing.ts";
import { JumpJournal, JUMP_EVENTS, uniformReaders } from './jump-journal.ts';
import { createControlDraft, composeControls, CONTROL_OWNERS, type CompositionInput } from './compositor.ts';
import { prepareMotionTimeline, sampleMotionTimeline, sampleNativeFeatures, type MotionTimeline } from './motion-timeline.ts';
import { PathHandoff } from './path-handoff.ts';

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
  arrivalProbe?:()=>ReturnType<BuiltScene["arrivalProbe"]>;
  inspect?: () => { palette: string[]; light: number[]; rim: number; atmosphere: number; geometries: number; textures: number; tempo: ReturnType<typeof tempoProfile>; breath: number; high: number; twinkleRate: number; sparkle: number; rippleSeconds: number; inscription:{age:number;count:number;rect:number[];active:boolean} };
}

let active: Promise<StageController | null> | null = null;

export function initStage(options: StageOptions = {}) {
  active ||= start(options);
  return active;
}

async function start(options: StageOptions): Promise<StageController | null> {
  const host = options.host || document.querySelector<HTMLElement>("#stage");
  const canvas = host?.querySelector<HTMLCanvasElement>("canvas");
  if (!host || !canvas) return null;
  const bridge = options.bridge || (await import("../../lib/stage-bridge")).stageBridge;
  const query = new URLSearchParams(location.search);
  let variant: VariantId =
    options.variant ||
    (import.meta.env.DEV ? variantFromString(query.get("visual")) : "a");
  let params: SceneParams = { ...VARIANTS[variant].params };
  const timeScale = options.timeScale || (() => 1);

  let built: BuiltScene;
  let renderer: import("three").WebGLRenderer;
  const weatherLab=import.meta.env.DEV && (location.pathname==='/lab/weather'||location.pathname==='/lab'&&query.get('weather-lab')==='1');
  const weatherDrive=import.meta.env.DEV?createWeatherDrive():null;
  let savedWeather:WeatherTimeline=[],savedFaces:FaceTimeline=[],watchWeather=!weatherLab;
  const weatherPhone=weatherLab&&query.get('phone')==='1';
  const mobile = weatherPhone||matchMedia("(max-width: 767px)").matches;
  try {
    const three = await import("three");
    const { buildScene } = await import("./scene.ts");
    renderer = new three.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: !!options.still || import.meta.env.DEV && query.get('debug')==='1',
    });
    renderer.outputColorSpace = three.SRGBColorSpace;
    renderer.toneMapping = three.ACESFilmicToneMapping;
    renderer.autoClear = false;
    built = buildScene(renderer, { mobile, seed: DEFAULT_SEED, flow: query.get('flow')==='1', weather:import.meta.env.DEV,weatherField:query.get('wave-field')!=='analytic',weatherVisibility:query.get('weather-visibility')!=='0' });
  } catch (error) {
    host.dataset.renderer = "poster";
    console.warn("Ambient scene using static fallback.", error);
    return null;
  }
  const renderU=built.uniforms;
  const cameraRig=new CameraRig(renderU.uCenter.value.x,renderU.uCenter.value.y,Math.min(renderU.uRadius.value,.62*Math.min(1,innerWidth/innerHeight)));
  const cameraTarget:CameraTarget={x:0,y:0,r:1,focus:0},cameraContext:CameraContext={item:null,section:'',critical:false,reduced:false,interactive:false,aspect:1};
  const faceChoice=new SoftChoice(),heldFace=renderU.uFace.value.clone();let heldFaceEnabled=renderU.uFaceEnabled.value,faceStrength=0,faceBlend=0;
  const surfaceChoice=new SoftChoice(),atmosphereChoice=new SoftChoice(),heldSynth=renderU.uSynth.value.clone(),heldSynthParams=renderU.uSynthParams.value.clone();let heldAtmosphere=0,backdropRain=0,rainAt=-1,rainItem:string|null=null;
  let livingClock=0;
  let sectionRoles:number[]=[];let rimPlan:import("three").Color[][]=[];const rimHSL={h:0,s:0,l:0},previousRimHSL={h:0,s:0,l:0};
  const springPose:Pose={cx:0,cy:0,r:1,calm:1};
  const weatherSecond={...renderU,uOutflow:renderU.uOutflowB,uRainLab:renderU.uRainLabB,uMistLab:renderU.uMistLabB,uLightDir:{value:renderU.uLightDir.value.clone()},uEclipse:{value:renderU.uEclipse.value.clone()}};
  const weatherLightA=renderU.uLightDir.value.clone(),weatherEclipseA=renderU.uEclipse.value.clone();
  const controlsDraft=createControlDraft(renderU),u=controlsDraft.draft;
  const outgoing=createControlDraft(renderU),handoff=new PathHandoff();
  let lookEnabled=query.get('look')==='1';
  // Plan H technique 1 (review only): warm ember light inside the globe, ?look=1&ember=1.
  const eclipseEnabled=query.get('eclipse')==='1',eclipseOverride=Number(query.get('eclipse-at'))||null,eclipseFrame=createEclipseFrame();let eclipsePlan:EclipsePlan=null;
  const emberEnabled=query.get('ember')==='1',emberPull=query.get('ember-hue')==='palette'?0:.75,emberFrame=createEmberFrame();let emberPlan:EmberPlan=null;
  const flowEnabled=query.get('flow')==='1',flowFrame={clock:0,rate:0};let flowPlan:FlowPlan|null=null;
  // Plan H technique 3 (review only): ?look=1&flares=1, with &trip-max=<0..1> or &trip=<0..1>.
  const flaresEnabled=query.get('flares')==='1',flareTripMax=query.has('trip-max')?Number(query.get('trip-max')):null,flareTrip=query.has('trip')?Number(query.get('trip')):null;
  let flarePlan:FlarePlan=null;const flareA=new Float32Array(48),flareB=new Float32Array(48);
  const ringVariant=query.get('rings')==='a'?1:query.get('rings')==='b'?2:query.get('rings')==='c'?3:0;
  const lookTarget={x:0,y:0,radius:1},lookCamera={scale:1,x:0},lookBasePose={cx:0,cy:0,r:1,calm:1};
  let lifeEnabled=query.get('life')!=='0';const lifeFrame={angle:0,spin:0};let lifePlan:LifePlan|null=null;
  let rolePlan:ReturnType<typeof prepareLookRoles>|null=null,releaseLight=DEFAULT_LIGHT_Z,releaseAzimuth=.94,releaseSide=.5;
  host.dataset.look=lookEnabled?'1':'0';
  document.documentElement.dataset.look=lookEnabled?'1':'0';
  const arcFrame=createArcFrame(),ladderEnabled=query.get('ladder')!=='0';
  const composition:CompositionInput={arc:arcFrame,persistent:{authoredPalette:null,fixedCamera:false,cx:0,cy:0,radius:1},phases:{spin:0,drift:0,twinkle:0,flow:0,pulse:0,life:0,orbit:0},transients:{textCalm:0,hit:createHitFrame(),hitPresence:0,reduced:false,rippleStrength:0,rippleAngle:0,sparkleBase:params.sparkle,surfaceLight:0},director:createDirectorContribution()};
  const nativePhases={spin:0,drift:0,twinkle:0,flow:0,pulse:0,life:0,orbit:0};
  let atmospherePreview:number|null=null,backdropPreview:{amount:number;wind:number;size:number;snow:boolean}|null=null;
  const emptyThemeSections:readonly {start:number;end:number}[]=[];
  let publicParticleKey='',publicParticleRows:import('./particle-states.ts').ParticleCue[]=[];const publicParticleFrame=createParticleFrame();
  let surfacePreview:SurfaceRecipe|null=null,publicReroll=0,publicCueItem='',publicCueIndex=-1,publicCueRoll=-1,publicCueCache=publicVisualCue('',0);
  const themeFrame={id:0,amount:0};
  const modulationBus=createModulationBus();let modulationPlan:ModulationPlan|null=null;
  let motionTimeline:MotionTimeline|null=null;
  let outgoingPlanVersion=0, outgoingTime=0, renderedTime=0;
  const nativeFeatures={energy:0,low:0,mid:0,high:0,playing:1};
  let reconstruct=false,seekLookSection=-1;
  const presentationClock=()=>isListeningSurface(bridge.getSnapshot().ui,bridge.getSnapshot().route)&&bridge.getSnapshot().itemId?bridge.getSnapshot().positionSec*1000:performance.now();
  function requestHandoff(){outgoing.capture();outgoingTime=renderedTime;outgoingPlanVersion=planVersion;handoff.request();}
  function prepareMotion(){
    const s=bridge.getSnapshot(),candidate=bridge.getScoreWindow(0,s.durationSec??0);
    const score=candidate&&scoreMatchesDuration(candidate.duration,s.durationSec)?candidate:null;
    modulationPlan=s.durationSec?prepareModulation(s.durationSec,score?.data??null,score?.rateHz??4,story?.bpm??120,instrumentLayers as unknown as Record<string,readonly number[]>|null,story?.beatStartAtSec??0):null;
    motionTimeline=s.durationSec?prepareMotionTimeline(s.durationSec,score?.data.energy??null,score?.rateHz??4,params,directorPlan,hitPlan,score?.data):null;
    if(lifeEnabled&&story?.arc&&story.arc.source!=='reviewed'&&score){const minors=inferMinors(story,score);if(minors.length){story.arc.minors=[...story.arc.minors,...minors].sort((a,b)=>a-b);story.arc.minorSources=[...(story.arc.minorSources??[]),...minors.map(at=>({at,source:'inferred' as const}))].slice(0,12);}}
    emberPlan=prepareEmber(score?.data.energy,score?.rateHz??4,score?.data.low);
    flowPlan=flowEnabled?prepareFlow(emberPlan,s.durationSec??0,ladderEnabled?story:null):null;
    flarePlan=flaresEnabled?prepareFlares(story as FlareStory,s.durationSec??0,{level:emberPlan?.level??null,rateHz:emberPlan?.rateHz,tripMax:flareTripMax,tripOverride:flareTrip,bpm:story?.bpm??bridge.getItemMeta()?.bpm,beatStart:story?.beatStartAtSec??bridge.getItemMeta()?.beatStartAtSec}):null;
    if(flaresEnabled)host!.dataset.flareLaunches=String(flarePlan?.launches??0);
    eclipsePlan=prepareEclipse({override:eclipseOverride,arcPeak:story?.arc?.peak??null,peakAt:story?.peakAt??null,level:emberPlan?.level??null,rateHz:emberPlan?.rateHz,duration:s.durationSec??0,bpm:story?.bpm??bridge.getItemMeta()?.bpm});
    if(eclipseEnabled)host!.dataset.eclipsePeak=eclipsePlan?eclipsePlan.peak.toFixed(2):'none';
    planVersion++;
  }
  let manualContinuity=false,manualNow=0,planVersion=0,journalDelta=0;
  const winnerNames=['defaults/route','inferred analysis/layers','native plan/journey','reviewed section look','fixed preview','authored hit','inscription','renderer lifecycle','signature','surface world','outgoing plan handoff','interruption camera glide','opt-in look framing'];
  function winnerCode(channel:string){
    if(handoff.holdOld&&channel!=='camera'&&channel!=='visibility'&&channel!=='material')return 10;
    if(handoff.active&&channel==='camera'&&!fixedCamera)return 11;
    switch(channel){
      case 'palette':return composition.persistent.authoredPalette?3:story?1:0;
      case 'displacement':return sectionLooks?3:directorEnabled&&directorPlan?1:0;
      case 'camera':return composition.persistent.lookCamera?12:fixedCamera?4:cameraMode?2:0;
      case 'light':return hitFrame.strike>0||hitFrame.settle>0?5:directorFrame.surface[0]>0?9:1;
      case 'background':return sectionLooks?3:0;
      case 'text':return inscriptions.active?6:0;
      case 'phases':return bridge.getSnapshot().itemId?2:0;
      case 'surface':return renderU.uSurfaceMood.value.x+renderU.uSurfaceMood.value.y+renderU.uSurfaceMood.value.z>0?9:0;
      case 'visibility':return 7;
      case 'events':return hitFrame.strike>0||hitFrame.settle>0?5:1;
      case 'signature':return signatureFrame.amount>0?8:0;
      default:return 0;
    }
  }
  const debugReaders=import.meta.env.DEV?uniformReaders(built.composite.uniforms):null;
  const winnerReaders=Object.fromEntries(Object.keys(CONTROL_OWNERS).map(channel=>[`winner.${channel}`,()=>winnerCode(channel)]));
  const diagnostic=import.meta.env.DEV&&(query.get('debug')==='1'||location.pathname==='/sky');
  const journal=diagnostic?new JumpJournal({nativeTime:()=>bridge.getSnapshot().positionSec,frameDelta:()=>journalDelta,planVersion:()=>planVersion,
    renderedPlanVersion:()=>handoff.holdOld?outgoingPlanVersion:planVersion,handoffAlpha:()=>handoff.alpha,handoffHeldOld:()=>handoff.holdOld?1:0,
    requestedSection:()=>sectionLookFrame.index,requestedBuild:()=>sectionLookFrame.build,renderedTime:()=>renderedTime,pausedHold:()=>env.hold?1:0,
    section:()=>directorFrame.section,quality:()=>built.drawQuality(),phase:()=>['idle','loading','playing','buffering','paused','ended','error'].indexOf(bridge.getSnapshot().phase),
    cue:()=>hitFrame.index,hitInhale:()=>hitFrame.inhale,hitStrike:()=>hitFrame.strike,hitSettle:()=>hitFrame.settle,signatureAge:()=>signatureFrame.age,
    ...winnerReaders,
    ...uniformReaders(built.composite.uniforms)}):null;
  const screenshots=diagnostic?[document.createElement('canvas'),document.createElement('canvas')]:null;
  let screenshotIndex=0,capturePending=false,captureBefore='',captureJournal:unknown=null;
  let captureNativeTime=0,captureItem:string|null=null;
  const captureButton=diagnostic?document.createElement('button'):null;
  function jumpCapture(){
    if(!journal||!screenshots||capturePending)return;
    captureJournal={...journal.snapshot(),owners:CONTROL_OWNERS,sourceCodes:winnerNames};captureBefore=screenshots[1-screenshotIndex].toDataURL('image/png');capturePending=true;
    captureNativeTime=bridge.getSnapshot().positionSec;captureItem=bridge.getSnapshot().itemId;
    if(frozen()||reduced())requestAnimationFrame(()=>draw());else schedule();
  }
  const onMarkJump=(event:KeyboardEvent)=>{
    if(event.code!=='KeyJ'||event.repeat||event.metaKey||event.ctrlKey||event.altKey||(event.target as HTMLElement)?.closest('input,textarea,select,[contenteditable]'))return;
    jumpCapture();
  };
  if(captureButton){captureButton.type='button';captureButton.textContent='Mark jump (J)';captureButton.setAttribute('data-stage-exclude','');captureButton.style.cssText='position:fixed;right:12px;bottom:90px;z-index:10000;min-height:44px;padding:8px 12px;background:#0b0c0eee;color:#a9c5e5;border:1px solid #2d3947;border-radius:6px;font:12px monospace';captureButton.onclick=jumpCapture;document.body.append(captureButton);addEventListener('keydown',onMarkJump);}
  const ownersOverlay=diagnostic&&location.pathname==='/sky'?document.createElement('pre'):null;
  if(ownersOverlay){ownersOverlay.style.cssText='position:fixed;left:12px;bottom:110px;max-width:560px;white-space:pre-wrap;font:10px monospace;background:#0b0c0edd;color:#a9c5e5;z-index:9999;pointer-events:none';document.body.append(ownersOverlay);}
  const arcStrip=diagnostic&&location.pathname==='/sky'?document.createElement('div'):null;
  if(arcStrip){arcStrip.style.cssText='position:fixed;left:12px;right:12px;bottom:80px;z-index:9998;display:flex;height:20px;font:11px monospace;color:white;pointer-events:none';document.body.append(arcStrip);}
  const ownersTimer=ownersOverlay?setInterval(()=>{ownersOverlay.textContent=`Ladder ${ladderEnabled?'on':'off'} · rung ${arcFrame.rung} · ${story?.arc?.source??'legacy'} ${story?.arc?.shape??''}\nControl owners (plan ${planVersion})\n`+Object.entries(CONTROL_OWNERS).map(([k,v])=>`${k}: ${winnerNames[winnerCode(k)]}\n  ${v}`).join('\n');},500):null;
  let probeMode: string | null = null;
  const earthGate=new EarthLoadGate();
  let surfaceSoloKind=0,surfaceSoloAt=-1,surfaceMask=2,literalEarth=import.meta.env.DEV&&query.get('earth-palette')==='literal';
  let surfaceClock=performance.now()/1000;
  let surfaceFadeAt=-1,surfaceExit=0,surfaceFlourish=0,surfaceWaiting=false,surfaceResumeAt=-1;
  const surfaceExitMood=u.uSurfaceMood.value.clone(),surfaceExitShape=u.uSurfaceShape.value.clone();
  function startSurfaceExit(){
    const mood=renderU.uSurfaceMood.value;
    if(mood.x+mood.y+mood.z<=0)return 0;
    surfaceExitMood.copy(mood);surfaceExitShape.copy(renderU.uSurfaceShape.value);surfaceExit=.8;return .8;
  }
  const surfaceEnabled=query.get('surface')!=='0';
  // Full-body Earth remains a lab path until paired costs are qualified.
  const fullEarth=import.meta.env.DEV&&query.get('earth-path')==='full';
  let complementAvailable=1;

  const smooth = new VisualSmoother();
  const { Color, SRGBColorSpace } = await import("three");
  const themeColours=THEME_SIGNATURES.map(t=>t.palette.map(c=>new Color(c)));
  const fixedPalette = [new Color(PALETTE.accent),new Color(PALETTE.accent2)];
  // Plan 40 H: each track's colour world sets the space behind the planet and the particle accent.
  const defaultSpace=new Color(PALETTE.bg),spaceTarget=new Color(PALETTE.bg),worldAccent=new Color(PALETTE.accent);let worldStory:unknown=null;
  const storyPalette = fixedPalette.map(c=>c.clone());
  let evolutionPlan:ReturnType<typeof prepareEvolution>|null=null;const evolutionFrame=createEvolutionFrame(),evolutionExit=fixedPalette.map(c=>c.clone());
  let devicePlan:ReturnType<typeof prepareDevices>|null=null;
  const beautyColours=fixedPalette.map(c=>c.clone()),beautyMix=fixedPalette[0].clone(),beautyTemp=fixedPalette[0].clone();
  let deviceCameraFrom:{cx:number;cy:number;r:number}[]=[],deviceCameraTo:{cx:number;cy:number;r:number}[]=[];
  const deviceFrame=createDeviceFrame(),devicePoses=Array.from({length:5},()=>({cx:0,cy:0,r:.7}));
  function deviceCameras(){const aspect=width/Math.max(1,height),radii=[.68,.95,1.4,.22,2.4];for(let i=0;i<5;i++){devicePoses[i].cx=i===2?.18:i===4?-.45:0;devicePoses[i].cy=i===4?-1.4:-.04;devicePoses[i].r=radii[i]*(mobile?Math.min(1,aspect/.8):1);}if(devicePlan){deviceCameraTo=devicePlan.map(s=>{const target={...devicePoses[s.row[2]]};if(s.row[1]<1&&(s.row[0]===9||s.row[0]===10)){const preset=devicePoses[s.row[0]===9?4:3];target.cx+=(preset.cx-target.cx)*s.row[1];target.cy+=(preset.cy-target.cy)*s.row[1];target.r+=(preset.r-target.r)*s.row[1];}return target;});deviceCameraFrom=[];devicePlan.forEach((s,i)=>{if(!i){deviceCameraFrom.push({...deviceCameraTo[0]});return;}const p=devicePlan![i-1],q=deviceBlend(s.start-s.ease-p.start,p.ease),a=deviceCameraFrom[i-1],b=deviceCameraTo[i-1];deviceCameraFrom.push({cx:a.cx+(b.cx-a.cx)*q,cy:a.cy+(b.cy-a.cy)*q,r:a.r+(b.r-a.r)*q});});}}
  let albumPlan:ReturnType<typeof prepareAlbumCurve>|null=null;
  const albumVars={wetness:0,haze:0,warmth:0,daylight:.5},albumBoundary={opening:0,closing:0};
  const albumEntryColours=fixedPalette.map(c=>c.clone()),albumExitColours=fixedPalette.map(c=>c.clone()),albumMixColours=fixedPalette.map(c=>c.clone());
  const albumEntryPose={cx:0,cy:0,r:1,calm:1},albumExitPose={cx:0,cy:0,r:1,calm:1},albumPoseA={cx:0,cy:0,r:1,calm:1},albumPoseB={cx:0,cy:0,r:1,calm:1};
  function albumCameras(){if(!story?.albumArc)return;for(const [value,out] of [[story.albumArc.entry[3],albumEntryPose],[story.albumArc.exit[3],albumExitPose]] as const){poseFor(`storyboard-${Math.floor(value)}`,width/Math.max(1,height),albumPoseA);poseFor(`storyboard-${Math.ceil(value)}`,width/Math.max(1,height),albumPoseB);mixPose(albumPoseA,albumPoseB,value-Math.floor(value),out);}}
  const albumRoleTemp=u.uLookRoles.value[2].clone();

  let sectionLooks:ReturnType<typeof prepareSectionLooks>=null;
  const sectionLookFrame={index:0,blend:0,phase:0,stream:0,glow:0,background:0,density:1,build:-1,flip:0,paletteBlend:0};
  let sectionLookColours:{previous:InstanceType<typeof Color>[];current:InstanceType<typeof Color>[]}[]=[];
  const particlePalette = u.uParticlePalette.value.map(c=>c.clone());
  let moodOverride: MixMood | null = import.meta.env.DEV&&isMixMood(query.get("mood"))?query.get("mood") as MixMood:null;
  const activeMood=()=>storyItem?.startsWith("mix:") ? MOODS[moodOverride ?? story?.mood ?? "dusk"] : null;
  let story: Storyboard | null = null, storyItem: string | null = null, storyRequest = 0;
  let directorEnabled=!(import.meta.env.DEV&&query.get('director')==='0');
  const gestureBudget=import.meta.env.DEV&&query.get('gesture-budget')==='1';
  let directorPlan:DirectorPlan|null=null,directorSuppressedAt=-Infinity,directorPresence=0;
  const directorFrame=createDirectorFrame();
  const directorState={layers:0,drop:0,dropped:false,band:'',left:'',bandStrength:0,angle:0,strength:0};
  let soloKind=-1,soloAt=-1,soloCharacter:Character|null=null;
  let signaturePlan:SignaturePlan|null=null,signatureBuild=true;
  const signatureFrame=createSignatureFrame();
  const particleStateFrame=createParticleFrame();
  const particleRainFrame=createRainFrame();
  const solarFrame=createSolarFrame();
  let particlePreview:Storyboard|null=null;
  let signatureSolo:Signature|null=import.meta.env.DEV&&isSignature(query.get('signature'))?query.get('signature') as Signature:null;
  let signatureSoloAt=performance.now();
  const signaturePreview:SignaturePlan={kind:'rain',strength:1,at:4,lead:4};
  // Section hits (D-085). `?hits=0` (dev) compares against the plain crossfade;
  // `?ticks=1` flashes and `?ticks=click` also clicks on every hit/marker.
  const hitsEnabled=!(import.meta.env.DEV&&query.get('hits')==='0');
  const fixedCamera=import.meta.env.DEV&&query.get('camera')==='fixed';
  const ticks=import.meta.env.DEV?query.get('ticks'):null;
  let hitPlan:HitPlan|null=null,soloHitPlan:HitPlan|null=null,soloHitAt=-1,poseEaseOut=false,tickPos=-1,tickFlash=0;
  let tickAudio:AudioContext|null=null;
  const hitFrame=createHitFrame();
  let markerHit: Marker | null = null, suppressUntil = -1;
  let instrumentLayers: InstrumentLayers | null = null;
  const layerEnvelopes = new LayerEnvelopes();
  // Plan 40 D: kick and HIT shockwaves, rebuilt when the story or its layers change.
  let shockPlan:ShockPlan|null=null,shockStory:unknown=null,shockLayers:unknown=null;const shockFrame={age:-1,strength:0};
  let visualLayers=0, visualDrop=0, anticipationEnvelope=0, shiftEnvelope=0, cameraStrength=0, bloomEnvelope=0, peakEnvelope=0;
  const layerCache = new Map<string, InstrumentLayers | null>();
  let peakFired=false, peakEventAt=-1, cameraJourney=0, cameraDrop=0;
  const homePose:Pose={cx:0,cy:0,r:1,calm:1},musicalPose:Pose={cx:0,cy:0,r:1,calm:1},shotPose:Pose={cx:0,cy:0,r:1,calm:1};
  const cameraFrom: Pose = {cx:0,cy:0,r:1,calm:1}, cameraBlend: Pose = {...cameraFrom};
  let cameraMode = false, cameraTransition = -1;
  let snapStoryPose = false, markerAngle = 0, markerScale = 1;
  let captionKey = "", captionUntil = 0, colourMix = 0;
  const caption = document.createElement("div");
  caption.className = "story-caption";
  caption.setAttribute("aria-hidden", "true");
  document.body.append(caption);
  const storyCache = new Map<string, Storyboard | null>();
  const loadStory = async (id: string | null, refresh = false, presentTitle = false) => {
    const request = ++storyRequest;
    const sameItem=storyItem===id;
    if(!sameItem)particlePreview=null;
    storyItem = id;
    if(!sameItem){story=null;directorPlan=null;signaturePlan=null;hitPlan=null;seekLookSection=-1;}
    captionKey = ""; markerHit=null; suppressUntil=-1;
    instrumentLayers=null;
    if (!id) return;
    if(refresh) {storyCache.delete(id);layerCache.delete(id);}
    const itemDuration=bridge.getSnapshot().durationSec ?? undefined;
    const loadLayers = async () => {
      if(layerCache.has(id))return layerCache.get(id)!;
      let data: InstrumentLayers | null=null;
      try {
        const layerURL = import.meta.env.DEV && id.startsWith('local:') ? `/__local-tracks/data/${id.slice(6)}/layers.json` : `/data/layers/${id.replace(/[^a-zA-Z0-9_-]/g,'-')}.json`;
        const r=await fetch(layerURL,{cache:import.meta.env.DEV?'no-store':'default'});
        const json:unknown=r.ok?await r.json():null;
        if(validLayers(json,itemDuration))data=json;
      } catch {}
      layerCache.set(id,data);return data;
    };
    const pendingLayers=loadLayers();
    let data = storyCache.get(id);
    if (data === undefined) {
      try {
        const storyURL = bridge.getItemMeta()?.storyboardUrl || (import.meta.env.DEV && id.startsWith("local:")
          ? `/__local-tracks/data/${id.slice(6)}/storyboard.json`
          : `/data/storyboards/${id.replace(/[^a-zA-Z0-9_-]/g,'-')}.json`);
        const r = await fetch(storyURL,{cache:import.meta.env.DEV?'no-store':'default'});
        const json: unknown = r.ok ? (import.meta.env.DEV || import.meta.env.PUBLIC_AV_RELEASE_ENABLED ? unpackPrivateStory(await r.json()) : await r.json()) : null;
        data = validStoryboard(json) ? json : null;
      } catch { data = null; }
      storyCache.set(id, data);
    }
    if(data&&lifeEnabled)data=structuredClone(data);
    if(import.meta.env.DEV&&weatherDrive&&!id.startsWith('mix:')){
      try{const r=await fetch(`/__lab/weather-workbench?id=${encodeURIComponent(id)}&story=1`,{cache:'no-store'});const json=r.ok?unpackPrivateStory(await r.json()):null;if(request===storyRequest){const valid=validStoryboard(json)&&(!itemDuration||Math.abs(json.sections.at(-1)!.end-itemDuration)<.05);savedWeather=prepareWeatherTimeline(valid?(json.weatherPacked?unpackWeather(json.weatherPacked):json.weather??[]):[]);savedFaces=valid?json.faceScore??[]:[];if(valid)data=json;}}catch{if(request===storyRequest){savedWeather=[];savedFaces=[];}}
    }
    data=openerStory(data,query.get('opener')==='1');
    if(data) { try { await prepareJourney(data); } catch { data=null; } }
    const layers=await pendingLayers;
    if (destroyed || request !== storyRequest) return;
    instrumentLayers=layers;
    if(bridge.getSnapshot().positionSec>0){if(data?.albumArc)handoff.cut();else requestHandoff();}
    layerEnvelopes.seek(bridge.getSnapshot().positionSec);
    story = data;
    const desiredDpr=story?.particleCues&&!mobile?Math.min(baseDpr,.65):governor.dpr(baseDpr);if(desiredDpr!==dpr){dpr=desiredDpr;built.setSize(width,height,dpr);}
    // Saved development looks must play on the normal home URL too.
    // Keep explicit comparison overrides and production review gating intact.
    if(import.meta.env.DEV&&!query.has('look')){
      lookEnabled=!!story?.sections.some(section=>section.look);
      host.dataset.look=document.documentElement.dataset.look=lookEnabled?'1':'0';
    }
    if(story&&bridge.getSnapshot().positionSec>0)seekLookSection=storyboardAt(story,bridge.getSnapshot().positionSec).section;
    reconstruct=true;
    planVersion++;journal?.event(JUMP_EVENTS.load);
    if(arcStrip){
      arcStrip.replaceChildren();
      if(story?.arc){const duration=story.sections.at(-1)!.end;
        for(const section of story.sections){const el=document.createElement('span');el.textContent=String(section.rung);el.style.cssText=`width:${100*(section.end-section.start)/duration}%;background:${['#253140','#43556a','#647c8a','#9c8c76','#d0b38a'][(section.rung??1)-1]};border-right:1px solid #111;`;if(section.break)el.style.backgroundImage='repeating-linear-gradient(45deg,transparent,transparent 3px,#1118 3px,#1118 6px)';arcStrip.append(el);}
        for(const t of [story.arc.peak,...story.arc.minors]){const el=document.createElement('span');el.textContent=t===story.arc.peak?'◆':'│';el.style.cssText=`position:absolute;left:${100*t/duration}%;top:0`;arcStrip.append(el);}
      }
    }
    evolutionPlan=story?.devices?prepareEvolution(story.sections,story.evolution?.start):null;if(story?.evolution)for(let i=0;i<2;i++)evolutionExit[i].set(story.evolution.end[i]);
    devicePlan=story?.devices?prepareDevices(story.sections,story.devices,story.deviceClock):null;if(story?.deviceColours)for(let i=0;i<2;i++)beautyColours[i].set(story.deviceColours[i]);deviceCameras();
    applySeed(story?.albumArc?'album:vu':id);albumCameras();
    albumPlan=story?.albumArc?prepareAlbumCurve(story.albumArc.curve):null;
    if(story?.albumArc){for(let i=0;i<2;i++){albumEntryColours[i].set(story.albumArc.entry[i+5] as string);albumExitColours[i].set(story.albumArc.exit[i+5] as string);}}
    sectionLooks=story?prepareSectionLooks(story,ladderEnabled):null;
    lifePlan=prepareLife(story);
    rolePlan=story?prepareLookRoles(story,query.get('colour')==='alternate'):null;
    const releaseSeed=hashString(bridge.getItemMeta()?.releaseKey??story?.title??id??'idle')/4294967295;
    releaseSide=releaseSeed;
    releaseAzimuth=.65+releaseSeed*1.85;
    releaseLight=Math.cos((20+30*releaseSeed)*Math.PI/180);
    sectionLookColours=sectionLooks?.map(s=>({previous:s.previous.palette.map(c=>new Color(c)),current:s.look.palette.map(c=>new Color(c))}))??[];
    sectionRoles=story?.sections.map((section,i)=>story!.particleCues?.[i]?.[4]??(section.act==='peak'||story!.markers?.some(m=>!m.minor&&Math.abs(m.at-section.start)<.5&&(m.kind==='drop'||m.kind==='peak'))?1:0))??[];
    rimPlan=[];for(const [i,row]of sectionLookColours.entries()){const a=row.current[0].clone().lerp(row.current[1],.25),b=row.current[1].clone();a.getHSL(rimHSL);if(i&&!story?.colourMoments?.[i]){rimPlan[i-1][0].getHSL(previousRimHSL);const delta=((rimHSL.h-previousRimHSL.h+1.5)%1)-.5;if(Math.abs(delta)<25/360)a.setHSL((previousRimHSL.h+(i%2?1:-1)*30/360+1)%1,Math.max(.28,Math.min(.55,rimHSL.s)),rimHSL.l);}rimPlan.push([a,b]);}
    signaturePlan=story?prepareSignature(story,ladderEnabled):null;
    signatureBuild=!!story&&!!signaturePlan&&(journeyAt(story,signaturePlan.at-signaturePlan.lead)?.amount??1)>=.5;
    if(!sameItem||refresh)inscriptions.load(story,bridge.getSnapshot().positionSec,presentTitle&&inscriptionsEnabled);
    else if(presentTitle&&inscriptionsEnabled)void inscriptions.showTitle();
    const directedStory=story?.arc&&ladderEnabled?{...story,markers:story.markers?.filter(m=>!m.moment&&!m.minor),hits:story.hits?.filter(h=>h[5]===1)}:story;
    directorPlan=directedStory?prepareDirector(hitsEnabled?directedStory:{...directedStory,hits:undefined}):null;
    const lateWorld=directorPlan?.worlds.find(w=>bridge.getSnapshot().positionSec>w.start&&bridge.getSnapshot().positionSec<w.end);
    const continuing=sameItem&&(lateWorld?.kind??0)===directorFrame.surface[0];
    if(!continuing){
      if(u.uSurfaceMood.value.x+u.uSurfaceMood.value.y+u.uSurfaceMood.value.z>0){surfaceExitMood.copy(u.uSurfaceMood.value);surfaceExitShape.copy(u.uSurfaceShape.value);surfaceExit=.8;}
      earthGate.reset(lateWorld?.kind===3?lateWorld.section:-1);
      surfaceFadeAt=surfaceClock+surfaceExit;
    }
    if(directorPlan?.worlds.some(w=>w.kind===3))built.ensureEarth(()=>{if(!destroyed&&!contextLost){if(reduced())renderNow();else schedule();}});
    hitPlan=directedStory&&hitsEnabled?prepareHits(directedStory):null;
    prepareMotion();
    directorSuppressedAt=bridge.getSnapshot().positionSec>2?bridge.getSnapshot().positionSec:-Infinity;
    if(refresh)peakFired=story?.peakAt!==undefined&&bridge.getSnapshot().positionSec>=story.peakAt;
    tempo=tempoProfile(story?.bpm ?? bridge.getItemMeta()?.bpm);
    u.uRipple.value.w=params.rippleSeconds*tempo.rippleScale;
    if (story && bridge.getSnapshot().positionSec>2) {
      suppressUntil=refresh ? -1 : markerState(story,bridge.getSnapshot().positionSec).next?.at ?? -1;
      if(!refresh)snapStoryPose=true;
      if(story.peakAt!==undefined && bridge.getSnapshot().positionSec>=story.peakAt)peakFired=true;
    }
    if (story) {
      story.palette.forEach((c,i)=>storyPalette[i].set(c));
      const hsl={h:0,s:0,l:0};
      for(let i=0;i<4;i++) {
        storyPalette[Math.floor(i/2)].getHSL(hsl,SRGBColorSpace);
        particlePalette[i].setHSL(hsl.h,Math.min(.55,hsl.s),Math.max(.2,Math.min(.75,hsl.l+(i%2?-.18:.08))),SRGBColorSpace);
      }
      particlePalette[4].copy(u.uMoon.value);
      const colours=companions(story.palette);
      complementAvailable=colours.some(Boolean)?1:0;
      u.uComplement.value.set(colours[0]??story.palette[0]);
      u.uComplement2.value.set(colours[1]??story.palette[1]);
      u.uComplementShare.value=story.paletteShares?.[0]??.5;
      const tones=earthTones(story.palette);u.uEarthOcean.value.set(tones[0]);u.uEarthLand.value.set(tones[1]);
    }
    if (reduced()) { updateCaption(bridge.getSnapshot(),performance.now()); renderNow(); }
    schedule();
  };
  const baseDpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2);
  const governor = new QualityGovernor();
  // Development-only fixed tier makes paired GPU probes comparable.
  const requestedQuality=Number(query.get("quality"));
  const fixedQuality=import.meta.env.DEV&&query.has("quality")&&[1,.75,.5,.25,.125].includes(requestedQuality)?requestedQuality:null;
  if(fixedQuality!==null)governor.quality=fixedQuality;
  const inscriptions=createInscriptionPlayer(bridge,u,mobile,host);
  const inscriptionsEnabled=!(import.meta.env.DEV&&query.get("inscriptions")==="0");
  const env = new PhaseEnvelopes(params.idleColour);
  const presence = new PlayingPresence();
  const rhythm = new RhythmResponse();

  // ---- state
  let width = 0,
    height = 0,
    dpr = baseDpr;
  let frame = 0,
    previous = 0,
    lastRender = 0,
    frames = 0,
    destroyed = false;
  let contextLost = false, inView = true;
  let life=0;
  let spin = 0,
    drift = 0,
    twinkle = 0,
    disturb = 0;
  let breath = 0,
    arc = 0,
    high = 0,
    low = 0,
    mid = 0,
    seekBoost = 0;
  let macro: Float32Array | null = null;
  let macroFor: string | null = null;
  let boundaryItem: string | null | undefined;
  let boundaries: number[] = [];
  let lastPos = 0;
  let tempo = tempoProfile(bridge.getItemMeta()?.bpm);
  let rippleAge = -1,rippleOrigin=-1;
  let rippleSeed = 0;
  let rippleStrength = 1;
  // Ambient texture clocks (integrated so tempo/state changes never jump).
  let flow = 0,
    pulse = 0;
  const REST_PULSE_SEC = 5.2;
  let orbit = 0;
  let seedOverride: number | null = import.meta.env.DEV && query.has("seed") ? Number(query.get("seed")) || 0 : options.seed ?? null;
  const seedPhase = { x: 0, y: 0, z: 0 };
  const seedTarget = { x: 0, y: 0, z: 0 };
  const poseFrom: Pose = { cx: 0, cy: 0, r: 1, calm: 1 };
  const poseTo: Pose = { cx: 0, cy: 0, r: 1, calm: 1 };
  const pose: Pose = { cx: 0, cy: 0, r: 1, calm: 1 };
  let poseStart = -1;
  let poseSeconds = 0.9;
  let poseRoute = bridge.getSnapshot().route;
  // Tonight's moon eases in after the poster swap (lab: ?moon=0..1).
  const moonOverride = import.meta.env.DEV && query.has("moon") ? Number(query.get("moon")) : null;
  const moonTarget = moonLightZ(moonOverride ?? lunarPhase(new Date()));
  let lightZ = DEFAULT_LIGHT_Z;
  // Pointer parallax: desktop with a fine pointer only, never when frozen
  // or in reduced motion.
  const fine = matchMedia("(pointer: fine)");
  const parallax = { x: 0, y: 0, tx: 0, ty: 0 };
  let dragId=-1,dragX=0,dragY=0;
  const focusSteering=()=>bridge.getSnapshot().ui==='storyboard'&&!options.still&&!frozen()&&!reduced();
  const onDragStart=(event:PointerEvent)=>{if(event.pointerType==='touch'&&focusSteering()&&!(event.target instanceof Element&&event.target.closest('button,a,input,[role="slider"],.focus-progress'))){dragId=event.pointerId;dragX=event.clientX;dragY=event.clientY;}};
  const onDragEnd=()=>{dragId=-1;};
  const onPointer = (event: PointerEvent) => {
    if(options.still||frozen()||reduced())return;
    const touch=event.pointerType==='touch';if(touch&&(dragId!==event.pointerId||Math.hypot(event.clientX-dragX,event.clientY-dragY)<8))return;
    if(!touch&&!fine.matches)return;
    const rect=host.getBoundingClientRect(),x=(event.clientX-rect.left)/Math.max(1,rect.width)*2-1,y=(event.clientY-rect.top)/Math.max(1,rect.height)*2-1;
    if(focusSteering())cameraRig.steer(x,y);
    else if(!touch){parallax.tx=x;parallax.ty=y;}
    schedule();
  };
  const onPointerLeave=()=>{cameraRig.leave();schedule();};
  addEventListener("pointermove",onPointer,{passive:true});
  addEventListener("pointerdown",onDragStart,{passive:true});addEventListener("pointerup",onDragEnd,{passive:true});addEventListener("pointercancel",onDragEnd,{passive:true});
  document.documentElement.addEventListener("pointerleave",onPointerLeave);addEventListener("blur",onPointerLeave);
  // Plan 40 E: phones tilt the scene. Motion permission is only ever asked from a tap.
  let tiltAsked=false;
  const onTilt=(event:DeviceOrientationEvent)=>{
    if(fine.matches||options.still||frozen()||reduced()||event.gamma==null||event.beta==null)return;
    const x=Math.max(-1,Math.min(1,event.gamma/30)),y=Math.max(-1,Math.min(1,(event.beta-45)/30));if(focusSteering())cameraRig.steer(x,y);else{parallax.tx=x;parallax.ty=y;}schedule();
  };
  const onFirstTap=()=>{
    if(tiltAsked||fine.matches||reduced())return;tiltAsked=true;
    const request=(globalThis.DeviceOrientationEvent as unknown as {requestPermission?:()=>Promise<string>})?.requestPermission;
    if(request)request().then(state=>{if(state==='granted')addEventListener("deviceorientation",onTilt,{passive:true});}).catch(()=>{});
    else if('DeviceOrientationEvent' in globalThis)addEventListener("deviceorientation",onTilt,{passive:true});
  };
  addEventListener("pointerdown", onFirstTap, { passive: true });
  let fpsEma = 0,
    msEma = 0;

  const applySeed = (id: string | null) => {
    const seed = seedOverride ?? (id ? hashString(id) : DEFAULT_SEED);
    seedTarget.x = (seeded(seed, 1) - 0.5) * 6;
    seedTarget.y = (seeded(seed, 2) - 0.5) * 6;
    seedTarget.z = (seeded(seed, 3) - 0.5) * 6;
    rippleSeed = seed;
  };
  applySeed(bridge.getSnapshot().itemId);
  Object.assign(seedPhase, seedTarget);

  const applyParams = () => {
    u.uSurfaceAlpha.value = params.surfaceAlpha;
    u.uRimAlpha.value = params.rimAlpha;
    u.uAtmoIntensity.value = params.atmoIntensity;
    u.uDustAlpha.value = params.dustAlpha;
    u.uRingAlpha.value = ringVariant ? params.ringAlpha : 0;
    u.uRipple.value.w = params.rippleSeconds * tempo.rippleScale;
    built.composite.uniforms.uGrain.value = params.grain;
    built.composite.uniforms.uVignette.value = params.vignette;
    built.composite.uniforms.uExposure.value = params.exposure;
    env.setIdleColour(params.idleColour);
  };
  applyParams();

  const snapPose = (route: string) => {
    poseFor(route, width / Math.max(1, height), poseTo);
    Object.assign(pose, poseTo);
    Object.assign(poseFrom, poseTo);
    poseStart = -1;
    poseRoute = route as StageSnapshot["route"];
  };
  const glideTo = (route: string, now: number) => {
    Object.assign(poseFrom, pose);
    poseSeconds = route.startsWith("storyboard-")&&activeMood()?Math.min(activeMood()!.shotSeconds,activeMood()!.transitionSeconds):poseSecondsFor(poseRoute, route);
    poseFor(route, width / Math.max(1, height), poseTo);
    poseStart = now;
    poseRoute = route as StageSnapshot["route"];
  };

  const resize = () => {
    journal?.event(JUMP_EVENTS.resize);
    requestHandoff();
    width = weatherPhone?390:Math.max(1, options.contained?host.clientWidth:innerWidth);
    height = Math.max(1, options.contained?host.clientHeight:innerHeight);
    if (bridge.getSnapshot().phase !== "playing") dpr = story?.particleCues&&!mobile?Math.min(baseDpr,.65):governor.dpr(baseDpr);
    built.setSize(width, height, dpr);albumCameras();deviceCameras();
    if (!frozen()) glideTo(poseRoute, presentationClock());
    updateExclusions();
    if (frozen()) draw(); // same uniforms, resized framebuffer
    else renderNow();
  };

  const updateExclusions = () => {
    // A contained stage (the storyboard review) sits inside page UI whose window
    // rectangles don't map to its canvas; text-safe dimming is for the full-screen view.
    const rects = options.contained ? [] : bridge.getExclusionRects();
    const slots = u.uExcl.value;
    let n = 0;
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      if (n < MAX_EXCLUSIONS - 1 || rects.length <= MAX_EXCLUSIONS) {
        slots[n++].set(r.left, r.top, r.right, r.bottom);
      } else {
        // Merge the overflow into one bounding box in the last slot.
        const last = slots[MAX_EXCLUSIONS - 1];
        if (n === MAX_EXCLUSIONS - 1) {
          last.set(r.left, r.top, r.right, r.bottom);
          n++;
        } else
          last.set(
            Math.min(last.x, r.left),
            Math.min(last.y, r.top),
            Math.max(last.z, r.right),
            Math.max(last.w, r.bottom),
          );
      }
    }
    u.uExclCount.value = n;
  };

  const ensureMacro = (snap: StageSnapshot) => {
    if (!snap.scoreAvailable || !snap.itemId) {
      macro = null;
      macroFor = null;
      if (boundaryItem !== snap.itemId) {
        boundaries = activeBoundaries(bridge.getItemMeta()?.boundariesSec, null);
        boundaryItem = snap.itemId;
      }
      return;
    }
    const window = bridge.getScoreWindow(0, 1);
    if (!window) return;
    if (!scoreMatchesDuration(window.duration, snap.durationSec)) {
      if (macro || boundaryItem !== snap.itemId) {
        boundaries = activeBoundaries(bridge.getItemMeta()?.boundariesSec, null);
        boundaryItem = snap.itemId;
        rippleAge = -1;
      }
      macro = null;
      macroFor = null;
      return;
    }
    if (macroFor === snap.itemId) return;
    macro = macroEnvelope(window.data.energy, window.rateHz);
    macroFor = snap.itemId;
    requestHandoff();prepareMotion();journal?.event(JUMP_EVENTS.load);
    boundaries = activeBoundaries(bridge.getItemMeta()?.boundariesSec, window.boundaries);
    boundaryItem = snap.itemId;
  };

  const frozen = () => bridge.getSnapshot().userPausedAnimation;
  const reduced = () => bridge.getSnapshot().reducedMotion || !!options.still;

  function updateCaption(snap: StageSnapshot, now: number) {
    const storyMode=isListeningSurface(snap.ui,snap.route);
    const currentSection=story?storyboardAt(story,snap.positionSec):null;
    if (storyMode && story && currentSection) {
      if (!caption.isConnected) document.body.append(caption);
      const key = `${snap.itemId}:${currentSection.section}`;
      if (captionKey !== key) {
        const entering = !captionKey || captionKey.split(":").slice(0,-1).join(":") !== snap.itemId;
        caption.replaceChildren();
        if (entering) {
          const title=document.createElement("strong"); title.textContent=story.title;
          caption.append(title, document.createTextNode(story.artist));
        } else caption.textContent = import.meta.env.DEV?`${String(currentSection.section+1).padStart(2,"0")} / ${String(story.sections.length).padStart(2,"0")}`:"";
        captionKey=key; captionUntil=now+4000;
        setTimeout(()=>{ if(captionKey===key) caption.classList.remove("is-visible"); }, 4000);
      }
    } else { captionKey=""; captionUntil=0; }
    const inscriptionFallback=inscriptions.caption(snap.positionSec);
    if(inscriptionFallback)caption.textContent=inscriptionFallback;
    const titleInDust=!reduced()&&governor.quality>.25&&(inscriptions.active||(inscriptions.titleReady&&snap.positionSec<2));
    caption.classList.toggle("is-visible", storyMode && (!!inscriptionFallback || now < captionUntil) && !titleInDust);
  }

  /** Section hits act after the final smoothing filter so the strike lands
   * crisply (D-085). Values are recomputed from scratch every frame. */
  function applyHit(dt: number) {
    const f=hitFrame,p=import.meta.env.DEV&&soloHitPlan&&performance.now()-soloHitAt<7000?1:directorPresence,r=reduced();
    const s=f.strike*p,st=f.settle*p,inh=f.inhale*p,up=f.dir>0,down=f.dir<0;
    tickFlash=Math.max(0,tickFlash-dt*4);
    built.composite.uniforms.uExposure.value=params.exposure*(1-.08*inh+(up?.16:down?.04:.08)*s-(down?.12*st:0)+.35*tickFlash)*(arcFrame.active?.85+.15*arcFrame.light:1);
    const contribution=composition.transients;
    contribution.hit=f;contribution.hitPresence=p;contribution.reduced=r;
    contribution.rippleStrength=params.rippleStrength;contribution.rippleAngle=Math.atan2(-pose.cy,-pose.cx)-1.1;
    contribution.sparkleBase=params.sparkle;contribution.surfaceLight=.35*Math.min(1,u.uSurfaceMood.value.w);
  }
  function tick(story: Storyboard, pos: number, playing: boolean) {
    if(playing&&tickPos>=0&&pos>tickPos&&pos-tickPos<.5) {
      let crossed=false;
      for(const h of story.hits??[])if(h[0]>tickPos&&h[0]<=pos)crossed=true;
      for(const m of story.markers??[])if(!m.minor&&m.at>tickPos&&m.at<=pos)crossed=true;
      if(crossed) {
        tickFlash=1;
        if(ticks==='click')try {
          tickAudio??=new AudioContext();
          const o=tickAudio.createOscillator(),g=tickAudio.createGain(),t0=tickAudio.currentTime;
          o.frequency.value=1800;g.gain.setValueAtTime(.25,t0);g.gain.exponentialRampToValueAtTime(.001,t0+.03);
          o.connect(g).connect(tickAudio.destination);o.start(t0);o.stop(t0+.04);
        } catch {}
      }
    }
    tickPos=pos;
  }
  function step(now: number, dt: number) {
    const snap = bridge.getSnapshot();
    const bridgeFeatures = bridge.getFeatures();
    const features=motionTimeline?.hasAnalysis?sampleNativeFeatures(motionTimeline,snap.positionSec,nativeFeatures):bridgeFeatures;
    const phase = snap.phase as Phase;
    const sim = dt * (seekBoost > 0 ? 1 : Math.max(1, timeScale()));
    ensureMacro(snap);
    const storyMode = isListeningSurface(snap.ui,snap.route);
    if (storyMode && snap.itemId !== storyItem) void loadStory(snap.itemId,false,snap.ui==='storyboard');
    arcAt(storyMode?story:null,snap.positionSec,arcFrame,ladderEnabled,reduced());
    const settledSection=story?storyboardAt(story,snap.positionSec).section:-1;
    if(story?.albumArc&&albumPlan){const arc=story.albumArc,duration=story.sections.at(-1)!.end;sampleAlbumCurve(albumPlan,arc.range[0]+(arc.range[1]-arc.range[0])*(reduced()?story.sections[settledSection].start:snap.positionSec)/duration,albumVars);albumBoundaryAt(arc,snap.positionSec,duration,reduced(),albumBoundary);}else albumBoundary.opening=albumBoundary.closing=0;
    if(evolutionPlan)evolutionAt(evolutionPlan,snap.positionSec,reduced(),evolutionFrame);
    if(devicePlan&&story)devicesAt(devicePlan,reduced()?story.sections[settledSection].start:snap.positionSec,reduced(),deviceFrame);
    if(seekLookSection!==settledSection)seekLookSection=-1;
    const sectionLook=storyMode&&story&&storyItem===snap.itemId&&sectionLooks?sectionLookAt(sectionLooks,snap.positionSec,sectionLookFrame,reduced()||seekLookSection===settledSection):null;
    const directing=directorEnabled&&storyMode&&!!directorPlan;
    if(directing)directorAt(directorPlan!,snap.positionSec,reduced(),directorFrame,directorSuppressedAt);
    else {directorFrame.surface.fill(0);directorFrame.texture.fill(0);directorFrame.channels.fill(0);directorFrame.hero=-1;directorFrame.budget=0;}
    const soloActive=import.meta.env.DEV&&soloAt>=0&&now-soloAt<(previewSeconds(soloKind)+.7)*1000&&soloKind>=0;
    const signatureSoloActive=import.meta.env.DEV&&signatureSolo!==null&&signatureSolo!=='none'&&now-signatureSoloAt<12000;
    if(signatureSoloActive){
      signaturePreview.kind=signatureSolo!;
      signatureAt(signaturePreview,(now-signatureSoloAt)/1000,signatureFrame,reduced());
      directorFrame.channels.fill(0);directorFrame.hero=-1;directorFrame.budget=0;
    }else signatureAt(directing&&signatureSolo!=='none'?signaturePlan:null,snap.positionSec,signatureFrame,reduced(),directorSuppressedAt,signatureBuild);
    if(arcFrame.active&&!signatureSoloActive&&peakFired&&peakEventAt<0)signatureFrame.amount=0;
    if(!signatureSoloActive&&directing)rainTextureAt(story,snap.positionSec,signatureFrame,reduced(),governor.quality,query.get('rain')!=='0');
    particleRainAt(storyMode?(particlePreview??story):null,snap.positionSec,particleRainFrame,reduced(),import.meta.env.DEV&&query.get('rain')!=='0'&&(!!particlePreview||story?.progressionLooks||story?.title.toLowerCase()!=='cloud again'||query.get('rain')==='particles'));
    if(story?.albumArc&&!reduced()&&query.get('rain')!=='0'){const section=story.sections[sectionLookFrame.index],arc=story.albumArc,protectedRain=section?.break||section?.look?.eye||section?.signature&&snap.positionSec-section.start<8;
      if(!protectedRain&&!arc.rising){particleRainFrame.amount=albumRainFloor(particleRainFrame.amount,albumVars.wetness,false,arc.rising);particleRainFrame.amount+=(arc.entry[0]-particleRainFrame.amount)*albumBoundary.opening;particleRainFrame.amount+=(arc.exit[0]-particleRainFrame.amount)*albumBoundary.closing;}
      if(section?.break||section?.look?.eye)particleRainFrame.amount=0;
    }
    particleLightAt(storyMode?(particlePreview??story):null,snap.positionSec,solarFrame,reduced(),Number(query.get('intensity')??.5),features.energy,import.meta.env.DEV&&query.get('solar')!=='0');
    if(soloActive)previewDirector(soloKind,(now-soloAt)/1000,directorFrame);
    if(import.meta.env.DEV&&soloCharacter)for(let i=0;i<5;i++)directorFrame.texture[i]=TEXTURES[soloCharacter][i];
    if(import.meta.env.DEV&&soloHitPlan&&now-soloHitAt<7000)hitAt(soloHitPlan,(now-soloHitAt)/1000,reduced(),hitFrame);
    else if(!soloActive&&!signatureSoloActive&&directing&&hitsEnabled&&hitPlan)hitAt(hitPlan,snap.positionSec,reduced(),hitFrame,directorSuppressedAt);
    else {hitFrame.inhale=hitFrame.strike=hitFrame.settle=hitFrame.amp=hitFrame.camera=0;hitFrame.age=-1;hitFrame.index=-1;}
    directorPresence=approach(directorPresence,phase==='playing'||soloActive||signatureSoloActive||!!soloCharacter?1:0,dt,.35);
    if(directing&&directorFrame.channels[7]>0&&!soloActive) {
      if(peakFired&&peakEventAt<0)directorFrame.channels[7]=0;
      else if(!peakFired){peakFired=true;peakEventAt=story!.peakAt!;}
    }
    if(import.meta.env.DEV&&ticks&&story)tick(story,snap.positionSec,phase==='playing');
    const structure = directing ? directorStructure(directorPlan!,snap.positionSec,directorState) : storyMode && story ? markerState(story,snap.positionSec) : null;
    if(reconstruct){
      smooth.reset();visualLayers=structure?.layers??0;visualDrop=structure?.drop??0;shiftEnvelope=structure?.bandStrength??0;
      markerAngle=structure?.angle??0;markerScale=1+.15*visualDrop-.045*visualLayers;
      anticipationEnvelope=bloomEnvelope=peakEnvelope=0;
      if(phase==='playing'){env.coupling=env.colour=env.dim=1;env.inhale=0;directorPresence=1;}
      breath=features.energy;high=features.high;low=features.low;mid=features.mid;
      arc=macro?sampleEnvelope(macro,snap.positionSec+ARC_LOOKAHEAD_SEC):0;
    }
    const journey=storyMode&&story?journeyAt(story,snap.positionSec):null;
    const mood=storyMode?activeMood():null;
    const journeyAmount=journey?(mood?moodJourney(journey.amount,mood):journey.amount):0;
    if(reconstruct){cameraJourney=journeyAmount;cameraDrop=structure?.drop??0;cameraStrength=structure?.strength??0;}
    const amount=journey ? journeyAmount*(1-visualDrop)+Math.min(.06,journeyAmount)*visualDrop : null;
    if(!directing&&storyMode&&story&&phase==='playing'&&crossedPeak(story,lastPos,snap.positionSec,.75+sim*1.5,peakFired,seekBoost>0)) {
      peakFired=true;peakEventAt=story.peakAt!;
    }
    const peakAge=peakEventAt<0?-1:snap.positionSec-peakEventAt;
    const peakStrength=story?.markers?.find(m=>m.kind==='peak')?.strength ?? 1;
    const peakTarget=peakAge>=0&&peakAge<8&&!reduced()&&phase==='playing'?Math.sin(peakAge/8*Math.PI)*peakStrength:0;
    const legacyNext = !directing&&story ? markerState(story,snap.positionSec).next : null;
    const anticipationTarget = !directing && structure && phase==='playing' ? markerAnticipation(legacyNext,snap.positionSec,story!.bpm,
      reduced() || legacyNext?.at===suppressUntil) : 0;
    const hit = !directing && storyMode && story && phase==='playing'
      ? crossedMarker(story,lastPos,snap.positionSec,.75+sim*1.5,seekBoost>0) : null;
    if(hit) markerHit=hit;
    anticipationEnvelope=approach(anticipationEnvelope,anticipationTarget,dt,anticipationTarget>anticipationEnvelope ? .35 : .8);
    const anticipation=reduced()?0:anticipationEnvelope;
    visualLayers=approach(visualLayers,structure?.layers ?? 0,dt,.9);
    visualDrop=approach(visualDrop,structure?.drop ?? 0,dt,1.2);
    shiftEnvelope=approach(shiftEnvelope,structure?.bandStrength ?? 0,dt,.8);
    const age=markerHit?snap.positionSec-markerHit.at:-1;
    const bloomTarget=markerHit?.kind==='arrival' && age>=0 && age<6 && !reduced() && phase==='playing'
      ? Math.sin(age/6*Math.PI)*markerHit.strength*(markerHit.minor ? .25 : 1) : 0;

    bloomEnvelope=approach(bloomEnvelope,bloomTarget,dt,bloomTarget>bloomEnvelope ? .12 : .7);
    peakEnvelope=approach(peakEnvelope,peakTarget,dt,peakTarget>peakEnvelope ? .12 : .9);
    const bloom=reduced()?0:bloomEnvelope, peakBloom=reduced()?0:directing||soloActive?directorFrame.channels[7]*directorPresence:peakEnvelope;

    env.step(dt, phase, Math.max(0, (now - snap.phaseSince) / 1000));
    if(phase!=='buffering'&&(phase!=='paused'||surfaceSoloKind>0&&now-surfaceSoloAt<12000))surfaceClock+=dt;

    // Everyday relief follows the existing score energy and section-hit envelope.
    if (!env.hold || reduced()) {
      const character=story?.sections[directorFrame.section]?.character;
      const quiet=character==='still'||character==='deep';
      const act=storyMode?directorFrame.act:1;
      const level=Math.max(0,Math.min(1,features.energy))*act*(quiet?.4:1);
      u.uFaceGlow.value.set(reduced()?0:smooth.scalar('faceLevel',level,dt,.3),reduced()?0:sectionGlow(hitFrame));
    }

    if (!reduced()) presence.step(dt, phase);

    // ---- musical inputs (score-driven; identical on every device)
    if (!env.hold) {
      const scored = snap.scoreAvailable && !!macro;
      const pos = snap.positionSec;
      const tau = seekBoost > 0 ? 0.4 : 1;
      breath = approach(breath, scored ? features.energy : !snap.scoreAvailable ? tempoBreath(tempo, pos) : 0, sim, 1.5 * tau);
      arc = approach(arc, scored && macro ? sampleEnvelope(macro, pos + ARC_LOOKAHEAD_SEC) : 0, sim, 1.5 * tau);
      high = approach(high, scored ? features.high : !snap.scoreAvailable ? tempo.shimmer : 0, sim, 0.8);
      low = approach(low, scored ? features.low : tempo.breathDepth, sim, 1.2);
      mid = approach(mid, scored ? features.mid : tempo.shimmer, sim, .8);
      if (phase === "playing") {
        const hit = storyMode && story?.markers ? null : crossedBoundary(boundaries, lastPos, pos, 0.75 + sim * 1.5);
        if (hit !== null) {
          rippleAge = 0;rippleOrigin=hit;
          const w = bridge.getScoreWindow(Math.max(0, hit - 2), hit + 2);
          if (w) {
            const a = w.data.energy[Math.max(0, Math.floor((hit - 1) * w.rateHz))] ?? 0;
            const b = w.data.energy[Math.min(w.data.energy.length - 1, Math.floor((hit + 1) * w.rateHz))] ?? a;
            rippleStrength = .45 + .55 * Math.abs(b - a) / 255;
          } else rippleStrength = .6;
          // Start where the limb is on screen and travel across it.
          const toScreen = Math.atan2(-pose.cy, -pose.cx);
          u.uRipple.value.y = toScreen - 1.1 + (seeded(rippleSeed, Math.round(hit)) - 0.5) * 0.4;
        }
      }
      // variant B: ring orbit follows progress through the item
      const progress = snap.durationSec ? Math.min(1, pos / snap.durationSec) : 0;
      orbit = approach(orbit, progress * params.ringTurnsPerItem * Math.PI * 2, sim, seekBoost > 0 ? 0.45 : 1.2);
      lastPos = pos;
    }
    seekBoost = Math.max(0, seekBoost - dt);

    layerEnvelopes.step(instrumentLayers,snap.positionSec,sim,phase==='playing',env.hold,mood?.layerProfile);
    const layer=layerEnvelopes.values, layerMix=storyMode ? layerEnvelopes.mix : 0;
    const c = env.coupling;
    const gains = musicalGains(
      params,
      { breath: breath * c, arc: arc * c, high: high * c, low: (low*(1-layerMix)+layer.bass*layerMix) * c, playing: c, ...(amount===null?{}:{journey:amount}) },
      VARIANTS[variant].atmosphereCap,
    );

    // Instrument layers share the existing D-070 budget, rather than adding
    // a second gain on top of it. Quiet instruments return to the idle limb.
    gains.rim=1+(gains.rim-1)*(1-layerMix+layerMix*layer.bass);
    gains.atmosphere=1+(gains.atmosphere-1)*(1-layerMix+layerMix*layer.pads);
    gains.sparkle=1+(gains.sparkle-1)*(1-layerMix+layerMix*layer.air);

    if(mood) {
      gains.drift=1+(gains.drift-1)*mood.dust;
      gains.atmosphere=1+(gains.atmosphere-1)*mood.aurora;
      gains.density=.72+(gains.density-.72)*mood.dust;
      gains.sparkle=1+(gains.sparkle-1)*mood.dust;
      built.composite.uniforms.uGrain.value=Math.min(.05,params.grain*mood.grain);
    }else built.composite.uniforms.uGrain.value=params.grain;

    // The native audio clock owns shots; /sky and the site share this path.
    let route = snap.route;
    const currentSection = story ? storyboardAt(story, snap.positionSec) : null;
    if (storyMode && !reduced()) {
      const poseIndex=mood?mood.poses[(currentSection?.section??0)%5]:currentSection?.pose??0;
      route=`storyboard-${poseIndex}`;
    }
    // Reduced motion keeps the current framing while still showing captions.
    if (reduced() && storyMode) route = poseRoute;
    const targetTint = journey ? Math.min(1,(amount ?? 0)+visualLayers*.06*(1-journey.ending)) : reduced() ? 0 : storyboardTint(storyMode ? "storyboard" : snap.ui, structure?.dropped ? .04 : (currentSection?.energy ?? 0)+.1*(structure?.layers ?? 0));
    if(reconstruct){colourMix=targetTint;lightZ=moonTarget;}
    const committing=hitFrame.age>=0&&hitFrame.age<.6&&!!hitPlan?.section[hitFrame.index];
    colourMix = storyMode ? (approach(colourMix,targetTint,dt,committing?.15:2)) : 0;
    const tint = (journey && storyMode ? 1 : colourMix)*(mood?.palette ?? 1);
    if(sectionLook){const colours=sectionLookColours[sectionLook.index];for(let i=0;i<2;i++)storyPalette[i].copy(colours.previous[i]).lerp(colours.current[i],sectionLook.paletteBlend);}
    u.uAccent.value.copy(fixedPalette[0]).lerp(storyPalette[0], tint);
    u.uAccent2.value.copy(fixedPalette[1]).lerp(storyPalette[1], tint);
    const colourMoment=story?.colourMoments?.[sectionLook?.index??0]??0;
    if(story?.albumArc&&sectionLook){const cap=colourMoment?.15:1;for(let i=0;i<2;i++){storyPalette[i].lerp(albumEntryColours[i],albumBoundary.opening*cap).lerp(albumExitColours[i],albumBoundary.closing*cap);albumMixColours[i].copy(storyPalette[i]);}storyPalette[0].lerp(albumMixColours[1],Math.max(0,-albumVars.warmth)*(colourMoment?.03:.2));storyPalette[1].lerp(albumMixColours[0],Math.max(0,albumVars.warmth)*(colourMoment?.03:.2));}
    if(sectionLook){u.uAccent.value.copy(storyPalette[0]);u.uAccent2.value.copy(storyPalette[1]);for(let i=0;i<4;i++)particlePalette[i].copy(storyPalette[Math.floor(i/2)]);}
    {const world=storyMode&&story?.world&&storyItem===snap.itemId?story.world:null;
     if(world&&worldStory!==story){worldStory=story;spaceTarget.set(world[0]);worldAccent.set(world[1]);}else if(!world){worldStory=null;spaceTarget.copy(defaultSpace);}
     if(world&&sectionLook)particlePalette[3].lerp(worldAccent,colourMoment?.1:.6);
     const k=reconstruct||reduced()?1:Math.min(1,dt/1.2);u.uSpace.value.lerp(spaceTarget,k);}
    if(mood&&!colourMoment) {
      const nudge=story?.sections[directorFrame.section]?.surface?.[0]?0:chapterPaletteStep(story?.chapterStarts,snap.positionSec);
      const firstWarm=storyPalette[0].r-storyPalette[0].b>storyPalette[1].r-storyPalette[1].b;
      const warm=storyPalette[firstWarm?0:1];
      u.uAccent.value.lerp(storyPalette[1],Math.max(0,nudge)).lerp(warm,mood.warmth);
      u.uAccent2.value.lerp(storyPalette[0],Math.max(0,-nudge)).lerp(warm,mood.warmth);
    }
    updateCaption(snap,now);
    // Plan 40 G2: a quiet "best with headphones" card as the album's first track begins, once per visit.
    if(storyMode&&story?.albumArc?.range?.[0]===0&&!options.contained&&snap.phase==='playing'&&snap.positionSec<2.5&&host){
      let seen=false;try{seen=sessionStorage.getItem('av-headphones')==='1';sessionStorage.setItem('av-headphones','1');}catch{}
      if(!seen){const card=document.createElement('div');card.className='av-headphones';card.textContent='Best with headphones';card.setAttribute('aria-hidden','true');
        Object.assign(card.style,{position:'absolute',left:'0',right:'0',bottom:'22%',textAlign:'center',font:'400 14px/1.4 inherit',letterSpacing:'.12em',textTransform:'uppercase',color:'rgba(235,238,242,.78)',pointerEvents:'none',opacity:'0',transition:reduced()?'none':'opacity 1.2s ease',zIndex:'2'});
        (host.parentElement??host).appendChild(card);requestAnimationFrame(()=>{card.style.opacity='1';});
        setTimeout(()=>{card.style.opacity='0';setTimeout(()=>card.remove(),1400);},reduced()?2000:3000);}
    }
    // ---- pose (route camera move, ease-in-out)
    const chapterStrength=mood ? (story?.chapterStarts?.length ? .65 : .45) : 0;
    cameraStrength=approach(cameraStrength,Math.max(chapterStrength,structure?.strength ?? 0),dt,1.2);
    cameraJourney=approach(cameraJourney,amount ?? 0,dt,mood?mood.shotSeconds/9:2);
    cameraDrop=approach(cameraDrop,structure?.drop ?? 0,dt,2);
    const scaleTarget=1+.15*visualDrop-.045*visualLayers;
    markerScale=approach(markerScale,scaleTarget,dt,2);
    markerAngle=approach(markerAngle,structure?.angle ?? 0,dt,2);
    const cameraNow=storyMode&&snap.itemId?snap.positionSec*1000:now;
    if(reconstruct&&storyMode&&phase==='paused'&&!reduced())snapPose(route);
    if(snapStoryPose && !reduced()) { if(reconstruct)snapPose(route);else glideTo(route,cameraNow); snapStoryPose=false; }
    if (route !== poseRoute) {
      // A pose change on a section hit starts moving on the beat (ease-out),
      // rather than waiting through an eleven-second ease-in.
      poseEaseOut=storyMode&&hitFrame.age>=0&&hitFrame.age<.6&&hitFrame.amp>=MEDIUM_TIER;
      glideTo(route, cameraNow);
    }
    if (poseStart >= 0) {
      const t = (cameraNow - poseStart) / 1000 / poseSeconds;
      mixPose(poseFrom, poseTo, poseEaseOut ? 1 - (1 - Math.min(1, Math.max(0, t))) ** 3 : easeInOut(t), pose);
      if (t >= 1) poseStart = -1;
    }

    life+=dt;
    // ---- integrated phases: speed changes never jump
    const motion = (1 - 0.15 * env.inhale) * (0.72 + 0.28 * pose.calm) * (1 - (1 - hitMotion(hitFrame)) * directorPresence);
    drift += dt * (1-.7*visualDrop) * params.driftSpeed * (env.hold ? 1 : gains.drift) * motion;
    spin += dt * params.spinSpeed * motion;
    twinkle += dt * (1.1 + (tempo.twinkleRate - 1.1) * c) * (journey?1+CAPS.sparkle*(1/3+2/3*(amount ?? 0))*c:1);
    flow += dt * (env.hold ? 1 : gains.drift) * motion;
    pulse += (dt * motion) / (REST_PULSE_SEC + (tempo.breathSec - REST_PULSE_SEC) * c);
    disturb = approach(disturb, 0, dt, 0.6);
    if (rippleAge >= 0 && !env.hold) {
      rippleAge = snap.itemId?snap.positionSec-rippleOrigin:rippleAge+dt;
      if (rippleAge > params.rippleSeconds * tempo.rippleScale) rippleAge = -1;
    }
    if(snap.itemId){seedPhase.x=seedTarget.x;seedPhase.y=seedTarget.y;seedPhase.z=seedTarget.z;}
    else {seedPhase.x=approach(seedPhase.x,seedTarget.x,dt,1);seedPhase.y=approach(seedPhase.y,seedTarget.y,dt,1);seedPhase.z=approach(seedPhase.z,seedTarget.z,dt,1);}
    // A selected recording owns every positional phase. Idle alone keeps
    // ambient integration. Paused/buffering native position holds these.
    if(snap.itemId&&!reduced()){
      sampleMotionTimeline(motionTimeline,snap.positionSec,params,story?.bpm??bridge.getItemMeta()?.bpm??120,nativePhases);
      spin=nativePhases.spin;drift=nativePhases.drift;twinkle=nativePhases.twinkle;
      flow=nativePhases.flow;pulse=nativePhases.pulse;life=nativePhases.life;
      orbit=(snap.durationSec?snap.positionSec/snap.durationSec:0)*params.ringTurnsPerItem*Math.PI*2;
    }
    if(flowEnabled&&lookEnabled){
      flowAt(flowPlan,snap.positionSec,!isListeningSurface(snap.ui,snap.route),reduced(),flowFrame);
      flow=flowFrame.clock;spin=flow*params.spinSpeed;drift=flow*params.driftSpeed;twinkle=flow*1.1;
      orbit=(snap.durationSec?flow/snap.durationSec:0)*params.ringTurnsPerItem*Math.PI*2;
      if(reduced()){pulse=0;life=0;}
    }

    // ---- uniforms
    // The compositor also uses this pose for idle home, without a journey.
    // Refresh it every frame so first paint and viewport changes use the
    // responsive home radius rather than the scratch pose's default of 1.
    poseFor('home',width/Math.max(1,height),homePose);
    let framing=pose;
    if(journey&&!reduced()) {
      framing=journeyPose(homePose,cameraJourney,cameraDrop,journey.ending,musicalPose);
      // Preserve the long journey reveal while allowing each section's
      // selected view to steer it; a whisper barely moves the camera.
      mixPose(framing,pose,.28*cameraStrength*(1-journey.ending)*c,shotPose);
      framing=shotPose;
    }
    const nextCameraMode = !!journey && !reduced();
    if (nextCameraMode !== cameraMode) {
      cameraMode = nextCameraMode;
      cameraFrom.cx = u.uCenter.value.x; cameraFrom.cy = u.uCenter.value.y;
      cameraFrom.r = u.uRadius.value; cameraFrom.calm = u.uCalm.value;
      cameraTransition = cameraNow;
    }
    if (cameraTransition >= 0) {
      const elapsed = (cameraNow-cameraTransition)/500;
      mixPose(cameraFrom,framing,easeInOut(elapsed),cameraBlend);
      framing = cameraBlend;
      if (elapsed >= 1) cameraTransition = -1;
    }
    if(fixedCamera)framing=homePose;
    u.uCenter.value.set(framing.cx + (!fixedCamera && !reduced() && structure ? Math.sin(markerAngle*.7)*.07*(1-(journey?.ending ?? 0)) : 0), framing.cy);
    u.uRadius.value = framing.r * (fixedCamera || reduced() || journey ? 1 : markerScale);
    u.uJourney.value.set(amount ?? 0,peakBloom,amount===null?0:(1/3+2/3*amount)*c,journey?1:0);
    u.uProgressionFlip.value=sectionLook?.flip??0;
    u.uSectionLook.value.set(sectionLook&&!reduced()?sectionLook.phase:0,!reduced()?(arcFrame.active?arcFrame.stream:sectionLook?.stream??0):0,sectionLook?.glow??0,sectionLook?1:0);
    if(sectionLook&&sectionLook.build>=0&&!reduced()){u.uSparkle.value*=1+.1*sectionLook.build;built.composite.uniforms.uExposure.value*=1-.1*sectionLook.build;}
    u.uOrganic.value.set(sectionLook?.background??0,reduced()?0:snap.positionSec);
    let lookRung=5;
    if(arcFrame.active&&story){const i=sectionLook?.index??0,section=story.sections[i],previous=story.sections[Math.max(0,i-1)],q=i?(sectionLook?.blend??arcFrame.blend):1;lookRung=(previous.rung??1)*(1-q)+(section.rung??1)*q;}
    u.uLook.value.set(lookEnabled?1:0,ringVariant,arcFrame.active?arcFrame.light:1,lookRung);
    u.uFlowEnabled.value=flowEnabled&&lookEnabled?1:0;
    u.uFlowRate.value=flowEnabled&&lookEnabled?flowFrame.rate:0;
    u.uFlowOctaves.value=mobile||governor.quality<.5?3:5;
    {
      // Ember strength opens with the rung (authored tracks without an arc sit at rung 5) and
      // is quieter on browse pages. Native time only, so seeks and pauses reconstruct it.
      const eg=beatGrid(story?.bpm ?? bridge.getItemMeta()?.bpm, story?.beatStartAtSec ?? bridge.getItemMeta()?.beatStartAtSec, snap.positionSec);
      const rungOpen=Math.max(0,Math.min(1,(lookRung-1)/4)),listening=isListeningSurface(snap.ui,snap.route)?1:.4;
      emberAt(emberEnabled&&lookEnabled?emberPlan:null,snap.positionSec,eg.bar,eg.barIndex,(.45+.55*rungOpen)*listening,reduced(),emberFrame);
      u.uEmber.value.set(emberFrame.amount,emberFrame.level,emberFrame.breath,emberFrame.warmth);
      if(emberFrame.amount>0)emberColour(u.uLookRoles.value[2],emberPull,emberFrame.warmth,u.uEmberColour.value);
      // Flares: burst slots and trip are pure functions of native time; reduced motion keeps the hot spots only.
      const flaring=flaresEnabled&&lookEnabled&&!!flarePlan;
      flaresAt(flaring?flarePlan:null,snap.positionSec,flareA,flareB);
      for(let i=0;i<12;i++){u.uFlareA.value[i].fromArray(flareA,i*4);u.uFlareB.value[i].fromArray(flareB,i*4);}
      u.uFlare.value.set(flaring&&!reduced()?1:0,flaring?tripAt(flarePlan,snap.positionSec):0,listening,flaring?1:0);
    }
    if(lookEnabled&&rolePlan){
      const i=sectionLook?.index??0,blend=sectionLook?.blend??1;
      sampleLookRoles(rolePlan,i,sectionLook?.paletteBlend??blend,u.uLookRoles.value,arcFrame.minor);
    }
    lookFraming(lookEnabled&&query.get('framing')!=='centre'?story:null,snap.positionSec,releaseSide,mobile,reduced(),lookCamera);
    const authoredPose=!!story?.sections[sectionLookFrame.index]?.look||story?.arc?.source==='reviewed'||story?.arc?.source==='locators';
    composition.persistent.preservePose=lookEnabled&&storyMode&&authoredPose;
    composition.persistent.lookCamera=null;
    if(lookEnabled&&storyMode&&!fixedCamera&&!authoredPose){
      poseFor('storyboard-0',width/Math.max(1,height),lookBasePose);
      lookTarget.radius=lookBasePose.r*lookCamera.scale;
      lookTarget.x=lookBasePose.cx+lookCamera.x/.20*(width/Math.max(1,height))/3;lookTarget.y=lookBasePose.cy;
      composition.persistent.lookCamera=lookTarget;
    }
    u.uMarker.value.set(anticipation,Math.max(bloom,peakBloom),visualLayers,visualDrop);
    u.uInstruments.value.set(layer.bass,layer.drums,layer.pads,layer.lead);
    u.uLayerTexture.value.set(layer.air,layer.brightness,reduced()?0:layerMix*c,0);
    layerEnvelopes.events.forEach((event,i)=>u.uOnsets.value[i].set(event.age,event.strength*(reduced()?0:layerMix*c),event.seed,0));
    if(story?.devices&&storyMode&&storyItem===snap.itemId){
      if(shockStory!==story||shockLayers!==instrumentLayers){shockStory=story;shockLayers=instrumentLayers;shockPlan=prepareShocks(instrumentLayers,story.sections,story.moments??[],{scale:story.intensity??1});}
      shockAt(shockPlan,snap.positionSec,reduced(),shockFrame);u.uShock.value.set(shockFrame.age,shockFrame.strength,0,0);
    }else u.uShock.value.set(-1,0,0,0);
    u.uCalm.value = pose.calm;
    u.uMotion.value = pose.calm;
    u.uLifeTime.value=life;
    u.uParticleMode.value=storyMode?1:0;
    const enteringBand=visualDrop>.99?0:structure?.band==='low'?1:structure?.band==='mid'?2:structure?.band==='high'?3:0;
    if(reconstruct)u.uBandTint.value.x=enteringBand;
    const tintStrength = smooth.scalar("bandStrength", enteringBand === u.uBandTint.value.x ? 1 : 0, dt, .18);
    if (tintStrength < .03) u.uBandTint.value.x = enteringBand;
    u.uBandTint.value.set(u.uBandTint.value.x, tintStrength * (enteringBand ? .65*shiftEnvelope*(1-visualDrop)*env.colour*(journey?Math.min(1,(amount ?? 0)*4):1) : 0),0,0);
    sampleLife(lifeEnabled?lifePlan:null,snap.positionSec,reduced(),lifeFrame);
    u.uSpin.value = spin+lifeFrame.spin;
    u.uDrift.value = drift;
    u.uTwinkle.value = twinkle;
    u.uDisturb.value = disturb;
    u.uRimGain.value = Math.min(1 + CAPS.rim - .12 * presence.pulse, gains.rim * (1 + 0.04 * env.inhale) + anticipation*.04);
    u.uDensity.value = gains.density * (reduced()?1:sectionLook?.density??1);
    u.uSparkle.value = params.sparkle * gains.sparkle;
    u.uAtmoThick.value = params.atmoThickness * gains.atmosphere;
    u.uEdge.value = gains.edge;
    u.uColour.value = journey ? env.colour*colourMix : env.colour * (structure ? (.06*visualDrop+Math.min(1,.65+.09*visualLayers)*(1-visualDrop)) : 1);
    u.uDim.value = env.dim;
    u.uOrbit.value = orbit;
    u.uFlow.value = flow;
    u.uPulse.value = pulse % 1024;
    u.uWave.value = 1 + CAPS.texture * Math.min(1, Math.max(0, breath*(1-layerMix)+layer.bass*layerMix)) * c;
    u.uRipple.value.x = rippleAge;
    u.uRipple.value.z = rippleAge >= 0 ? params.rippleStrength * rippleStrength * (journey?1/3+2/3*(amount ?? 0):1) : 0;
    const grid = beatGrid(story?.bpm ?? bridge.getItemMeta()?.bpm, story?.beatStartAtSec ?? bridge.getItemMeta()?.beatStartAtSec, snap.positionSec);
    const rhythmScore = macro ? bridge.getScoreWindow(Math.max(0, snap.positionSec - 1), snap.positionSec) : null;
    const detectedOnset = layerEnvelopes.events.reduce((v, e) => Math.max(v, e.age >= 0 ? e.strength * Math.exp(-e.age / .16) : 0), 0);
    const beatBpm = instrumentLayers?.beat.bpm ?? story?.bpm ?? bridge.getItemMeta()?.bpm;
    const beatStart = instrumentLayers?.beat.startSec ?? story?.beatStartAtSec ?? bridge.getItemMeta()?.beatStartAtSec;
    const accent = env.hold ? rhythm.accent : rhythm.step(rhythmScore, snap.positionSec, dt, phase === 'playing', beatBpm, beatStart, detectedOnset);
    u.uBeat.value.set(grid.bar, grid.beat, reduced() ? 0 : presence.pulse, accent);
    const bandLevel=(name:string,value:number)=>structure?.band===name?value+(1-value)*shiftEnvelope:structure?.left===name?value*(1-.85*shiftEnvelope):value;
    u.uBands.value.set(bandLevel('low',low)*(1-layerMix)+layer.bass*layerMix, bandLevel('mid',mid), bandLevel('high',high), reduced() ? 0 : presence.orbits*(journey?1/3+2/3*(amount ?? 0):1));
    if(mood) { u.uBands.value.w*=mood.orbit; u.uColour.value*=mood.palette; }
    if(hit && (hit.kind==='turn' || hit.minor) && !reduced()) {
      rippleAge=0;rippleOrigin=hit.at; rippleStrength=hit.strength*(hit.minor ? .25 : .45);
      u.uRipple.value.x=0; u.uRipple.value.z=params.rippleStrength*rippleStrength*(journey?1/3+2/3*(amount ?? 0):1);
      u.uRipple.value.y=Math.atan2(-pose.cy,-pose.cx)-1.1;
    }
    // Ripple brightness only spends what is left of the +15% rim cap.
    u.uRippleLight.value = Math.min(1, rippleBudget(u.uRimGain.value) / 0.12);
    u.uSeedPhase.value.set(seedPhase.x, seedPhase.y, seedPhase.z);
    // Sun upper right, slightly behind: a terminator crosses the visible limb
    // and the side nearest the content stays dark.
    const la = (lookEnabled?releaseAzimuth:Math.atan2(0.68, 0.5))+lifeFrame.angle*.35;
    if (!reduced()) lightZ = approach(lightZ, moonTarget, dt, 2);
    eclipseAt(eclipseEnabled&&lookEnabled?eclipsePlan:null,snap.positionSec,reduced(),eclipseFrame);
    u.uEclipse.value.set(eclipseFrame.amount,eclipseFrame.bead);
    // Eclipse swings the key light behind the globe (z → -.93) along the same azimuth.
    const z0=lookEnabled?releaseLight:lightZ,ez=eclipseFrame.amount*eclipseFrame.amount*(3-2*eclipseFrame.amount);
    const movingZ=Math.cos(Math.acos(Math.max(-1,Math.min(1,z0)))+lifeFrame.angle);
    const zBase=movingZ+(-.93-movingZ)*ez;
    const z=query.get('opener')==='1'&&story?.title.trim().toLowerCase()==='outhere'?openerLight(snap.positionSec,zBase):zBase,xy = Math.sqrt(Math.max(0,1 - z * z));
    u.uLightDir.value.set(Math.cos(la) * xy, Math.sin(la) * xy, z);
    // ~8 px of depth at the near layer, ~2 px on the planet
    parallax.x = approach(parallax.x, parallax.tx, dt, 0.9);
    parallax.y = approach(parallax.y, parallax.ty, dt, 0.9);
    const unit = 2 / Math.max(1, height);
    u.uParallax.value.set(-parallax.x * 6 * unit * pose.calm, parallax.y * 6 * unit * pose.calm);
    built.composite.uniforms.uTime.value = snap.itemId?snap.positionSec:built.composite.uniforms.uTime.value+dt;

    if(directing||(import.meta.env.DEV&&(soloAt>=0||soloCharacter))) {
      applyDirector(directorFrame,u,CAPS,directorPresence,governor.quality,reduced(),gestureBudget,params.sparkle,composition.director);
      let gestureDucking=0;
      for(let i=1;i<8;i++)gestureDucking=Math.max(gestureDucking,directorFrame.channels[i]);
      for(const onset of u.uOnsets.value)onset.y*=1-.65*gestureDucking;
      if(mobile&&!storyMode)u.uTexture.value.z=0;
      built.composite.uniforms.uGrain.value=Math.min(.05,params.grain*(.85+.3*directorFrame.texture[4])*(mood?.grain??1));
    } else {u.uTexture.value.set(0,0,0,0);u.uGesture.value.set(0,0,0,0);u.uWeather.value.set(0,0,0,0);
      const d=composition.director;d.radius=d.sparkleFactor=d.colourFactor=1;d.rimAdd=d.colourFloor=d.gather=d.bloom=0;d.rimCap=CAPS.rim;d.sparkleCap=CAPS.sparkle;
    }

    const surfaceSoloActive=import.meta.env.DEV&&surfaceSoloKind>0&&now-surfaceSoloAt<12000;
    const stillPreview=import.meta.env.DEV?query.get('surface-preview'):null;
    if(surfaceSoloActive)previewSurface(surfaceSoloKind,(now-surfaceSoloAt)/1000,directorFrame);
    else if(stillPreview&&stillPreview!=='particles')previewSurface(stillPreview==='earth'?3:stillPreview==='amber'?2:1,6,directorFrame);
    const inscriptionActive=inscriptions.frame(snap,probeMode==='earth+inscription'?0:dt,governor.quality,storyMode,reduced()||!inscriptionsEnabled);
    const textAge=u.uInscription.value.x,textEnd=u.uInscription.value.y+u.uInscription.value.z+2.5;
    const textEdge=Math.max(0,Math.min(1,textAge/.6,(textEnd-textAge)/.6));
    composition.transients.textCalm=inscriptionActive?textEdge*textEdge*(3-2*textEdge)*u.uInscriptionFade.value:0;
    composition.persistent.authoredPalette=sectionLook?storyPalette:null;
    // Home keeps its menu framing while the full music-driven effects run.
    composition.persistent.fixedCamera=fixedCamera||(snap.route==='home'&&snap.ui!=='storyboard');
    composition.persistent.cx=homePose.cx;composition.persistent.cy=homePose.cy;composition.persistent.radius=homePose.r;
    if(!env.hold||reduced()) {
      const f=directorFrame.surface;
      const kind=f[0];let world;
      if(directorPlan)for(const w of directorPlan.worlds)if(w.section===f[5]&&w.kind===kind){world=w;break;}
      // A forming inscription admits no new entrance. Planned chapter delays
      // are clock-pure; this guard also protects manually requested words.
      const assembling=inscriptionActive&&inscriptions.assembling;
      const entering=world?snap.positionSec<=world.at+1.6:surfaceSoloActive&&(now-surfaceSoloAt)<3600;
      if(assembling&&entering){surfaceWaiting=true;surfaceResumeAt=-1;}
      else if(surfaceWaiting&&!assembling){surfaceWaiting=false;surfaceResumeAt=surfaceClock;}
      const allowed=surfaceEnabled&&!surfaceWaiting;
      const resumed=surfaceResumeAt<0?1:Math.max(0,Math.min(1,(surfaceClock-surfaceResumeAt)/1.5));
      const late=reduced()||surfaceFadeAt<0?1:Math.max(0,Math.min(1,(surfaceClock-surfaceFadeAt)/1.5));
      const browse=storyMode?1:.4;
      const presence=(phase==='playing'||phase==='paused'||reduced()||surfaceSoloActive||!!stillPreview)?1:0;
      let amount=allowed?f[1]*late*resumed*browse*presence:0;
      if(kind===3) {
        if(surfaceSoloActive||stillPreview==='earth')built.ensureEarth();
        amount*=governor.quality<.25?0:reduced()?(u.uEarthReady.value>0?1:0):earthGate.sample(f[5],world?.start??Infinity,snap.positionSec,u.uEarthReady.value>0,surfaceClock);
      }
      const paused=phase==='paused'?0:1;
      // World light spends the same .35 continuous gain ceiling as base glow.
      // Optional extra entrance light is a proposal and defaults off.
      const extra=import.meta.env.DEV&&query.get('surface-budget')==='1'&&!reduced()?f[2]*paused:0;
      surfaceFlourish=reduced()?0:approach(surfaceFlourish,!allowed?0:f[2]*paused,dt,.18);
      u.uFaceGlow.value.y=Math.max(u.uFaceGlow.value.y,surfaceFlourish*(.2+extra*.3));
      u.uSurfaceMood.value.set(kind===2?amount:0,kind===3?amount:0,kind===1?amount*complementAvailable:0,browse*presence);
      u.uSurfaceShape.value.set(surfaceMask,reduced()?1:f[3],(!mobile&&governor.quality>=.5&&fullEarth?f[4]:0),literalEarth?1:0);
      if(fullEarth&&!mobile&&governor.quality>=.5&&query.get('earth-reveal')==='simultaneous')u.uSurfaceShape.value.z=f[1];
      if(surfaceExit>0){const everyday=u.uSurfaceMood.value.w;surfaceExit=Math.max(0,surfaceExit-dt);u.uSurfaceMood.value.copy(surfaceExitMood).multiplyScalar(surfaceExit/.8);u.uSurfaceMood.value.w=everyday;u.uSurfaceShape.value.copy(surfaceExitShape);}
    }
    const signatureAmount=reduced()?0:signatureFrame.amount*directorPresence*(inscriptionActive&&inscriptions.assembling?.35:1);
    u.uStorm.value.set(signatureAmount,signatureFrame.spread,signatureFrame.direction,signatureFrame.age);
    if(reduced())u.uStorm.value.x=0;
    // Flares is the peak signature when on: the same dust cohort can't also be the storm.
    if(flaresEnabled&&lookEnabled&&flarePlan)u.uStorm.value.x=0;
    u.uStormTempo.value=story?.bpm&&story.bpm>0?story.bpm:120;
    u.uParticleDirection.value=story?.albumArc?.rising?-1:1;
    u.uParticleRain.value.set(particleRainFrame.amount,particleRainFrame.wind,particleRainFrame.age,particleRainFrame.leaving);
    u.uRainClock.value=particleRainFrame.clock+(story?.albumArc?(story.sections.at(-1)!.end*story.albumArc.range[0]/(story.albumArc.range[1]-story.albumArc.range[0])):0);
    u.uRainMusic.value=particleRainFrame.music*(.4+.6*features.energy)*(1+.15*Math.max(0,sectionLookFrame.build));
    u.uSolar.value.set(solarFrame.amount,solarFrame.wind,mobile?0:solarFrame.rays,solarFrame.clock);
    u.uSolarLight.value=solarFrame.light;

    // Filter the complete continuous output, including transitions between
    // journey/browse branches and data that arrives after playback starts.
    for (const key of ["uRadius", "uCalm", "uMotion", "uParticleMode", "uRimGain", "uDensity", "uSparkle", "uAtmoThick", "uEdge", "uColour", "uDim", "uWave", "uRippleLight"] as const)
      u[key].value = smooth.scalar(key, u[key].value, dt, key === "uRadius" ? .22 : .35);
    for (const key of ["uCenter", "uJourney", "uMarker", "uInstruments", "uLayerTexture", "uBands", "uAccent", "uAccent2"] as const)
      smooth.vector(key, u[key].value, dt, key === "uCenter" ? .22 : .4);
    // Section texture already has its native-clock locator envelope. Applying
    // another low-pass filter would delay its 70% commit. Filter gestures before the
    // deliberate section strike, which keeps its original attack timing.
    for(const key of ["uGesture","uWeather"] as const)
      smooth.vector(key,u[key].value,dt,.18);
    if(arcFrame.active){composition.director.gather=u.uGesture.value.w;composition.director.bloom=Math.max(u.uWeather.value.x,u.uJourney.value.y);}
    // Reserve the fast accent's rim budget after smoothing and director output.
    // It must not be delayed by the continuous-channel low-pass filter.
    applyHit(dt);
    if(signatureFrame.direction<0)built.composite.uniforms.uExposure.value*=1-.05*u.uStorm.value.x;
    for (let i=0;i<particlePalette.length;i++) {
      u.uParticlePalette.value[i].copy(particlePalette[i]);
      smooth.vector(`palette-${i}`,u.uParticlePalette.value[i],dt,1.2);
    }

    stats.colour = env.colour;
    stats.coupling = c;
    stats.breath = breath;
    stats.scored = !!macro;
    stats.arc = arc;
    stats.rim = gains.rim;
    stats.ripple = rippleAge;
    reconstruct=false;
    return (
      phase === "playing" ||
      soloActive || signatureSoloActive || surfaceSoloActive || surfaceExit>0 ||
      poseStart >= 0 ||
      (rippleAge >= 0 && !env.hold) ||
      disturb > 0.01 ||
      Math.abs(lightZ - moonTarget) > 0.002 ||
      Math.abs(parallax.x - parallax.tx) + Math.abs(parallax.y - parallax.ty) > 0.004 ||
      env.settling(phase) ||
      seekBoost > 0
      || handoff.active
    );
  }

  const stats: StageStats = {
    fps: 0,
    frameMs: 0,
    gpuMs: null,
    particles: 0,
    quality: 1,
    dpr,
    tier: "idle",
    colour: 0,
    coupling: 0,
    breath: 0,
    scored: false,
    arc: 0,
    rim: 1,
    ripple: -1,
    frames: 0,
  };

  // Publish the moon's screen disc for the focus-mode orbit playhead (CSS px).
  // Written only when it moves by more than half a pixel.
  let moonX=-1,moonY=-1,moonR=-1;
  const rootStyle=document.documentElement.style;
  function commitControls(dt:number){
    const scoreFace=import.meta.env.DEV&&(watchWeather||weatherLab)?sampleFaces(savedFaces,bridge.getSnapshot().positionSec,reduced()):null;
    const enabled=import.meta.env.DEV && query.has('face') && query.get('face')!=='off';
    u.uFaceEnabled.value=enabled?1:0;
    u.uFaceNoise.value=import.meta.env.DEV&&query.get('noise')==='1'?1:0;
    u.uCurlEnabled.value=import.meta.env.DEV&&query.get('curl')==='1'?1:0;
    if(enabled){
      u.uFace.value.set(faceId(query.get('face')),faceId(query.get('face-b')??query.get('face')),Math.max(0,Math.min(1,Number(query.get('face-mix')??0))),Math.max(0,Math.min(1,Number(query.get('strength')??.7))));
      u.uFaceMod.value.set(Number(query.get('fold'))||0,Math.max(0,Math.min(1,Number(query.get('warp')??.3))),0,Math.max(0,Math.min(1,Number(query.get('glow')??.3))));
      u.uFaceParams.value.set(Math.max(.3,Math.min(5,Number(query.get('scale')??2))),Math.max(0,Math.min(2,Number(query.get('speed')??1))),Math.max(0,Math.min(1,Number(query.get('depth')??.5))),Math.max(0,Math.min(1,Number(query.get('intensity')??.5))));
      u.uFaceClock.value=reduced()?0:u.uFlow.value;
    }
    if(scoreFace&&!query.has('face')){
      u.uFaceEnabled.value=1;u.uFace.value.set(scoreFace.a,scoreFace.b,reduced()?1:scoreFace.mix,scoreFace.strength);
      u.uFaceMod.value.set(scoreFace.fold,.3,scoreFace.lead===1?.35:-.35,.3);u.uFaceParams.value.set(2,1,.5,.5);u.uFaceClock.value=reduced()?0:bridge.getSnapshot().positionSec*.12;
    }
    if(story?.albumArc){const arc=story.albumArc;u.uFace.value.w+=(arc.entry[4]-u.uFace.value.w)*albumBoundary.opening;u.uFace.value.w+=(arc.exit[4]-u.uFace.value.w)*albumBoundary.closing;u.uFaceMod.value.w=Math.min(1,u.uFaceMod.value.w+.06*albumVars.wetness);}
    const p=composition.phases;
    p.spin=u.uSpin.value;p.drift=u.uDrift.value;p.twinkle=u.uTwinkle.value;p.flow=u.uFlow.value;p.pulse=u.uPulse.value;p.life=u.uLifeTime.value;p.orbit=u.uOrbit.value;
    composition.lifeFloor=lifeEnabled&&!reduced();
    composeControls(u,renderU,composition,controlsDraft.copy);
    if(weatherLab&&!document.body.classList.contains('watching')&&!fixedCamera){renderU.uCenter.value.set(mobile?0:.45,mobile?.4:.06);renderU.uRadius.value=mobile?Math.min(.65,renderU.uAspect.value*.72):.65;}
    if(weatherLab&&!bridge.getSnapshot().itemId)renderU.uLook.value.set(1,1,1,3);
    const cx=renderU.uCenter.value.x,cy=renderU.uCenter.value.y,radius=renderU.uRadius.value,px=renderU.uParallax.value.x,py=renderU.uParallax.value.y;
    const held=handoff.holdOld;handoff.step(dt);if(handoff.holdOld)outgoing.copy();renderU.uPathFade.value=handoff.alpha;
    // Retain the opaque globe through an interruption; its known camera
    // transform glides while the relocating grains pass through zero light.
    if(handoff.active){
      const old=outgoing.draft,t=handoff.progress;
      renderU.uCenter.value.set(old.uCenter.value.x+(cx-old.uCenter.value.x)*t,old.uCenter.value.y+(cy-old.uCenter.value.y)*t);
      renderU.uRadius.value=old.uRadius.value+(radius-old.uRadius.value)*t;
      renderU.uParallax.value.set(old.uParallax.value.x+(px-old.uParallax.value.x)*t,old.uParallax.value.y+(py-old.uParallax.value.y)*t);
    }
    if(held&&!handoff.holdOld)built.snapColour();
    if(weatherDrive){
      const snap=bridge.getSnapshot(),f=motionTimeline?.hasAnalysis?sampleNativeFeatures(motionTimeline,snap.positionSec,nativeFeatures):bridge.getFeatures();
      const weatherMusic={time:snap.positionSec,playing:snap.phase==='playing',energy:f.energy,low:f.low,mid:f.mid,high:f.high,build:sectionLookFrame.build,breakdown:!!story?.sections[sectionLookFrame.index]?.break,marker:renderU.uMarker.value.y>.1?1:0,beat:renderU.uBeat.value.w};
      renderU.uWeatherMix.value=0;
      if(watchWeather){
        const sample=sampleWeatherTimeline(savedWeather,snap.positionSec,reduced());
        // Analytic streaks and lens effects are workbench-only. Migrated song
        // rain is a separate particle state, never a full-screen overlay.
        if(!weatherLab){sample.from={...sample.from,rain:'off'};sample.to={...sample.to,rain:'off'};}
        if(story?.albumArc){const arc=story.albumArc;let mist=Math.max(sample.to.mist,albumVars.haze*.3);mist+=(arc.entry[1]-mist)*albumBoundary.opening;mist+=(arc.exit[1]-mist)*albumBoundary.closing;sample.from={...sample.from,mist};sample.to={...sample.to,mist};}
        weatherSecond.uLightDir.value.copy(renderU.uLightDir.value);weatherSecond.uEclipse.value.copy(renderU.uEclipse.value);
        weatherDrive.configure(reduced()?sample.to:sample.from);weatherDrive.frame(renderU,dt,reduced(),mobile,weatherMusic);
        weatherLightA.copy(renderU.uLightDir.value);weatherEclipseA.copy(renderU.uEclipse.value);
        weatherDrive.configure(sample.to);weatherDrive.frame(weatherSecond,0,reduced(),mobile,weatherMusic);
        if(!story?.progressionLooks){
        const growth=lateLineFrame((story?.sections??[]).map(s=>{const w=savedWeather.findLast(w=>w.at<=s.start);return {at:s.start,on:!!w?.value&&w.value.lines!=='off'};}),snap.positionSec,story?.sections.at(-1)?.end??snap.durationSec??0);
        for(const layer of [renderU.uOutflow.value,renderU.uOutflowB.value]){
          layer[0].y=growth.density;layer[1].y*=growth.speed;layer[1].z*=growth.speed;
          layer[2].y=growth.reach;
          layer[3].set(layer[3].x,1,growth.gain,0);
        }
        }
        const blend=reduced()?1:sample.mix;renderU.uWeatherMix.value=blend;
        renderU.uLightDir.value.copy(weatherLightA).lerp(weatherSecond.uLightDir.value,blend).normalize();renderU.uEclipse.value.copy(weatherEclipseA).lerp(weatherSecond.uEclipse.value,blend);
      }else weatherDrive.frame(renderU,dt,reduced(),mobile,weatherMusic);
    }
  }
  function currentDeviceLevel(id:number){const f=renderU.uDevice.value;return (f.x===id?f.y:0)+(f.z===id?f.w:0);}
  function applyDevices(){
    const snap=bridge.getSnapshot(),active=devicePlan&&isListeningSurface(snap.ui,snap.route);renderU.uDeviceEnabled.value=active?1:0;if(!active){renderU.uStarDensity.value=1;renderU.uSynth.value.w=0;renderU.uModulation.value.set(0,0,0,0);renderU.uMusicDetail.value.set(0,0,0,0);renderU.uMusicScene.value.set(0,0,0,0);renderU.uPrivateStage.value=0;renderU.uBackdrop.value.set(0,0,0,0);renderU.uAtmosphere.value.set(0,0,0,0);renderU.uDevice.value.set(0,0,0,0);renderU.uBeauty.value.w=0;renderU.uBeautyBody.value=0;renderU.uEvolution.value.set(1,0,0,0);renderU.uDeviceRain.value.set(1,1,1,0);return;}
    const f=deviceFrame,config=devicePlan![f.index],fromFlags=config.previous[5]??0,toFlags=config.row[5]??0;renderU.uDevice.value.set(f.from,f.fromGain*(f.from===2?wetDeviceGain(albumVars.wetness,!!(fromFlags&1),!!(fromFlags&2)):1),f.to,f.toGain*(f.to===2?wetDeviceGain(albumVars.wetness,!!(toFlags&1),!!(toFlags&2)):1));
    // The plan can outlive its story for a frame while tracks change; skip rather than throw.
    if(evolutionPlan&&story?.devices){const e=evolutionFrame,cols=sectionLookColours[e.index],next=sectionLookColours[Math.min(sectionLookColours.length-1,e.index+1)],last=e.index===evolutionPlan.length-1;for(let i=0;i<2;i++){renderU.uEvolutionOld.value[i].copy(e.index===0&&story?.albumArc?albumEntryColours[i]:cols.previous[i]);renderU.uEvolutionNew.value[i].copy(cols.current[i]);if(last&&story?.albumArc)renderU.uEvolutionNew.value[i].lerp(albumExitColours[i],albumBoundary.closing);renderU.uEvolutionNext.value[i].copy(last&&story?.evolution?evolutionExit[i]:next.current[i]);}renderU.uEvolution.value.set(e.progress,e.drift,e.source,0);renderU.uEvolutionPhase.value.set(e.oldPhase,e.phase,e.nextPhase);renderU.uEvolutionTime.value=e.time;const rows=story!.devices!;renderU.uEvolutionModes.value.set(e.index===0?(story!.evolution?.m?.[0]??rows[0][4]):rows[e.index-1][4],rows[e.index][4],last?(story!.evolution?.m?.[1]??rows[e.index][4]):rows[e.index+1][4]);}

    const beauty=f.beauty+f.beautyPrevious;beautyMix.copy(beautyColours[Math.max(0,f.beautyPreviousTone)]).multiplyScalar(f.beautyPrevious);beautyMix.add(beautyTemp.copy(beautyColours[Math.max(0,f.beautyTone)]).multiplyScalar(f.beauty));if(beauty>0)beautyMix.multiplyScalar(1/beauty);renderU.uBeauty.value.set(beautyMix.r,beautyMix.g,beautyMix.b,beauty);renderU.uBeautyBody.value=beauty*(1-Math.min(1,currentDeviceLevel(3)+currentDeviceLevel(10)));

    // Plan 40 B: the digital surface is revealed by the face mix's scan line.
    {const digital=currentDeviceLevel(11);if(digital>.001){const face=renderU.uFace.value;if(renderU.uFaceEnabled.value<.5){face.set(0,10,0,0);renderU.uFaceParams.value.set(2,1,.5,.5);renderU.uFaceMod.value.set(0,.3,0,.3);renderU.uFaceClock.value=reduced()?0:bridge.getSnapshot().positionSec*.12;}renderU.uFaceEnabled.value=1;face.y=10;face.z=Math.max(face.z,digital);face.w=Math.max(face.w,.85*digital);}}
    const rise=currentDeviceLevel(1),down=currentDeviceLevel(2),snow=currentDeviceLevel(4),rain=Math.min(1,rise+down+snow),orbit=currentDeviceLevel(5),vortex=currentDeviceLevel(6),back=currentDeviceLevel(7),flip=currentDeviceLevel(8);
    renderU.uParticleRain.value.x=Math.max(renderU.uParticleRain.value.x,rain);if(rain>0){renderU.uParticleRain.value.y=.3;renderU.uParticleRain.value.z=100;renderU.uParticleRain.value.w=-1;renderU.uRainMusic.value=1;}
    renderU.uRainClock.value=f.clock;renderU.uDeviceRain.value.set(f.rate,1+down*2.5-snow*.94,1+down*.5+snow*2.5,snow);
    if(orbit+vortex>0){renderU.uStorm.value.x=Math.max(renderU.uStorm.value.x,orbit*.75+vortex);renderU.uStorm.value.y=vortex*.8;renderU.uStorm.value.z=0;renderU.uStorm.value.w=f.clock;}
    renderU.uEclipse.value.x=Math.max(renderU.uEclipse.value.x,back);renderU.uProgressionFlip.value=Math.max(renderU.uProgressionFlip.value,flip);
    const a=deviceCameraFrom[f.index],b=deviceCameraTo[f.index];renderU.uCenter.value.set(a.cx+(b.cx-a.cx)*f.blend,a.cy+(b.cy-a.cy)*f.blend);renderU.uRadius.value=a.r+(b.r-a.r)*f.blend;
    if(story?.particleCues){
      const t=snap.positionSec,frame=particleStateAt(story.sections,story.particleCues,t,particleStateFrame,reduced()||seekLookSection===sectionLookFrame.index);
      const section=story.sections[frame.index],cue=story.musicCues?.[frame.index]??[0,.5,0];
      modulationAt(modulationPlan,t,story.particleCues[frame.index][4],(t-section.start)/(section.end-section.start),modulationBus,reduced());
      if(story.modulationOff)modulationBus.depth=0;
      const depth=modulationBus.depth*cue[1];
      renderU.uModulation.value.set(modulationBus.kick*depth,modulationBus.bass*depth,modulationBus.pads*depth,modulationBus.hats*depth);
      renderU.uMusicDetail.value.set(modulationBus.lead*depth,modulationBus.bright*depth,modulationBus.energy*depth,depth);
      const recipe=story.surfaceCues?.[frame.index];if(recipe){renderU.uSynth.value.set(recipe[0],recipe[1],recipe[5],1);renderU.uSynthParams.value.set(recipe[2],recipe[3],recipe[4],0);}else renderU.uSynth.value.w=0;
      const oldCue=story.musicCues?.[Math.max(0,frame.index-1)]??cue,sceneMix=reduced()?1:Math.min(1,Math.max(0,t-section.start)/6);
      renderU.uMusicScene.value.set(oldCue[2],cue[2],sceneMix,cue[0]);
      renderU.uRimGain.value*=1+.045*modulationBus.kick*depth;renderU.uAtmoThick.value*=1+.08*modulationBus.energy*depth;
      if(cue[2]===4)renderU.uRadius.value*=1-.65*sceneMix;
      if(cue[2]===3){renderU.uCenter.value.y-=1.4*sceneMix;renderU.uRadius.value*=1+.6*sceneMix;}
      renderU.uPrivateStage.value=1;renderU.uParticleState.value.set(frame.from,frame.to,frame.mix,frame.age);

      renderU.uBackdrop.value.set(Math.min(1,frame.rain*(.925+.15*Math.min(1,nativeFeatures.energy))),frame.wind,0,reduced()?1:0);
      const forcedVoid=(config.row[5]??0)&1?currentDeviceLevel(3):0;
      // Device void already fades through device/atmosphere gain; never replace a state ID at nonzero light.
      renderU.uAtmosphere.value.set(frame.texture,nativeFeatures.energy,Math.max(frame.void,forcedVoid),t);
      renderU.uParticleRain.value.x=0;renderU.uStorm.value.x=0;renderU.uSolar.value.set(0,0,0,0);
      // Legacy overrides remain aliases; no duplicate rain/void particle paths.
      if(currentDeviceLevel(2)>0)renderU.uBackdrop.value.x=Math.max(frame.rain,currentDeviceLevel(2));
      if(currentDeviceLevel(4)>0)renderU.uBackdrop.value.z=1;
      renderU.uDevice.value.set(f.from===3?0:f.from,f.fromGain,f.to===3?0:f.to,f.toGain);
    }else{renderU.uSynth.value.w=0;renderU.uModulation.value.set(0,0,0,0);renderU.uMusicDetail.value.set(0,0,0,0);renderU.uMusicScene.value.set(0,0,0,0);renderU.uPrivateStage.value=0;renderU.uBackdrop.value.set(0,0,0,0);renderU.uAtmosphere.value.set(0,0,0,0);}
    if(story?.particleCues){renderU.uOutflow.value[0].x=0;renderU.uOutflowB.value[0].x=0;}
    if(story?.worldView){renderU.uRadius.value*=story.worldView[0];renderU.uStarDensity.value=story.worldView[1];}else renderU.uStarDensity.value=1;
    const oldSign=(f.index-1)%2===0?-1:1,newSign=f.index%2===0?-1:1,variation=oldSign+(newSign-oldSign)*f.blend;renderU.uRimGain.value*=1+variation*.06;renderU.uAtmoThick.value*=1+variation*.08;
  }
  function applyAlbumLight(){
    if(!story?.albumArc)return;
    const section=story.sections[sectionLookFrame.index];let own=section?.look?.daylight??.5;own+=(story.albumArc.entry[7]-own)*albumBoundary.opening;own+=(story.albumArc.exit[7]-own)*albumBoundary.closing;const day=(albumVars.daylight-.5)*.25+(own-.5),angle=day*.25;
    const x=renderU.uLightDir.value.x,z=renderU.uLightDir.value.z;renderU.uLightDir.value.x=x*Math.cos(angle)-z*Math.sin(angle);renderU.uLightDir.value.z=z*Math.cos(angle)+x*Math.sin(angle)+(own-.5);renderU.uLightDir.value.normalize();
    renderU.uLook.value.z*=Math.max(.75,Math.min(1.25,1+(albumVars.daylight-.5)*.5));
    albumRoleTemp.copy(renderU.uLookRoles.value[2]);if(albumVars.warmth>0)renderU.uLookRoles.value[3].lerp(albumRoleTemp,albumVars.warmth*.2);else renderU.uLookRoles.value[2].lerp(renderU.uLookRoles.value[3],-albumVars.warmth*.2);
    renderU.uCenter.value.x+=(albumEntryPose.cx-renderU.uCenter.value.x)*albumBoundary.opening;renderU.uCenter.value.y+=(albumEntryPose.cy-renderU.uCenter.value.y)*albumBoundary.opening;renderU.uRadius.value+=(albumEntryPose.r-renderU.uRadius.value)*albumBoundary.opening;renderU.uCenter.value.x+=(albumExitPose.cx-renderU.uCenter.value.x)*albumBoundary.closing;renderU.uCenter.value.y+=(albumExitPose.cy-renderU.uCenter.value.y)*albumBoundary.closing;renderU.uRadius.value+=(albumExitPose.r-renderU.uRadius.value)*albumBoundary.closing;
  }
  function publishMoon() {
    const u=renderU;
    const w=u.uViewport.value.x,h=u.uViewport.value.y;
    const x=((u.uCenter.value.x+u.uParallax.value.x*.25)/u.uAspect.value+1)*w/2,y=(1-u.uCenter.value.y-u.uParallax.value.y*.25)*h/2,r=u.uRadius.value*h/2;
    if(Math.abs(x-moonX)+Math.abs(y-moonY)+Math.abs(r-moonR)<.5)return;
    moonX=x;moonY=y;moonR=r;
    rootStyle.setProperty('--moon-x',`${x.toFixed(1)}px`);rootStyle.setProperty('--moon-y',`${y.toFixed(1)}px`);rootStyle.setProperty('--moon-r',`${r.toFixed(1)}px`);
    rootStyle.setProperty('--orbit-scale',String(lookEnabled?LOOK_RINGS.playhead:1.18));
    rootStyle.setProperty('--orbit-squash',String(lookEnabled?LOOK_RINGS.squash:1));
    rootStyle.setProperty('--orbit-tilt',`${lookEnabled?-LOOK_RINGS.tilt:0}rad`);
  }
  function applyCamera(dt:number){
    if(fixedCamera)return; // Explicit development-only calibration, not a playback view.
    const snap=bridge.getSnapshot(),listening=isListeningSurface(snap.ui,snap.route);
    let index=0;if(story)while(index+1<story.sections.length&&snap.positionSec>=story.sections[index+1].start)index++;
    cameraTarget.x=renderU.uCenter.value.x;cameraTarget.y=renderU.uCenter.value.y;cameraTarget.r=renderU.uRadius.value;cameraTarget.focus=renderU.uBeauty.value.w;
    if(listening&&story){
      const device=deviceCameraTo[index];if(device&&devicePlan){cameraTarget.x=device.cx;cameraTarget.y=device.cy;cameraTarget.r=device.r;}
      else{poseFor(`storyboard-${story.shots[index]?.pose??0}`,renderU.uAspect.value,springPose);cameraTarget.x=springPose.cx;cameraTarget.y=springPose.cy;cameraTarget.r=springPose.r;}
      const scene=story.musicCues?.[index]?.[2]??0;if(scene===4)cameraTarget.r*=.35;if(scene===3){cameraTarget.y-=1.4;cameraTarget.r*=1.6;}
      if(story.worldView)cameraTarget.r*=story.worldView[0];
      if(story.albumArc){cameraTarget.x+=(albumEntryPose.cx-cameraTarget.x)*albumBoundary.opening;cameraTarget.y+=(albumEntryPose.cy-cameraTarget.y)*albumBoundary.opening;cameraTarget.r+=(albumEntryPose.r-cameraTarget.r)*albumBoundary.opening;cameraTarget.x+=(albumExitPose.cx-cameraTarget.x)*albumBoundary.closing;cameraTarget.y+=(albumExitPose.cy-cameraTarget.y)*albumBoundary.closing;cameraTarget.r+=(albumExitPose.r-cameraTarget.r)*albumBoundary.closing;}
    }
    const rim=rimPlan[index],oldRim=rimPlan[Math.max(0,index-1)];if(listening&&rim&&oldRim){const seconds=sectionRoles[index]===1?.6:3,age=snap.positionSec-(story?.sections[index]?.start??0),q=reduced()?1:easeInOut(Math.max(0,Math.min(1,age/seconds)));renderU.uRimColour.value.copy(oldRim[0]).lerp(rim[0],q);renderU.uRimColour2.value.copy(oldRim[1]).lerp(rim[1],q);}else{renderU.uRimColour.value.copy(renderU.uAccent.value);renderU.uRimColour2.value.copy(renderU.uAccent2.value);}
    const bounded=boundedFraming(cameraTarget.r,cameraTarget.x,cameraTarget.y,renderU.uAspect.value,listening);cameraTarget.r=bounded.r;cameraTarget.x=bounded.x;cameraTarget.y=bounded.y;
    cameraContext.item=listening?snap.itemId:null;cameraContext.section=listening&&story?index:snap.route;cameraContext.critical=!!(listening&&story&&(sectionRoles[index]===1||story.sections[index]?.act==='peak'));
    cameraContext.interactive=focusSteering();cameraContext.reduced=reduced();cameraContext.aspect=renderU.uAspect.value;
    const c=cameraRig.step(cameraTarget,dt,cameraContext);renderU.uCenter.value.set(c.x,c.y);renderU.uRadius.value=c.r;renderU.uFocus.value=c.focus;
    renderU.uCameraOrbit.value.set(c.orbitX,c.orbitY);
    if(cameraContext.interactive)renderU.uParallax.value.set(c.parallaxX,c.parallaxY);
    renderU.uCursor.value.set(c.steerX*renderU.uAspect.value,-c.steerY,.24,cameraContext.interactive?Math.min(1,Math.hypot(c.steerX,c.steerY)*3):0);
  }
  const rerollPublic=()=>{publicReroll++;requestHandoff();schedule();};document.addEventListener('stage:reroll-public',rerollPublic);
  let cameraProbeOnly=false;
  function draw(dt=0) {
    built.setBloom(!mobile && !reduced());
    if(import.meta.env.DEV && probeMode!==null) {
      const m=probeMode;
      u.uCenter.value.set(0,0);u.uRadius.value=.72;u.uSpin.value=.4;
      u.uFlow.value=2;u.uTwinkle.value=2;u.uLifeTime.value=2;
      u.uFaceGlow.value.set(m==='base'?0:.7,0);
      u.uSurfaceMood.value.set(m==='amber'?1:0,m.startsWith('earth')?1:0,m.startsWith('complement')?1:0,m==='base'?0:1);
      u.uWeather.value.x=m==='earth+hit'?1:0;
      u.uMarker.value.y=m==='earth+hit'?1:0;
      u.uStorm.value.set(m==='storm+glow'?1:0,1,0,4);
      if(m==='seam'){u.uMarker.value.z=1.37;u.uWave.value=1;}
      u.uSurfaceShape.value.set(m.includes('seed')?0:m.includes('band')?1:2,1,mobile||m==='earth-points'?0:1,m==='earth-literal'?1:0);
      if(m==='earth+hit'){u.uRimGain.value=1.65;u.uSparkle.value=params.sparkle*1.95;}
      if(m==='earth+inscription'){u.uInscription.value.x=1;u.uInscription.value.w=Math.max(1,u.uInscription.value.w);}
    }
    commitControls(dt);applyDevices();applyAlbumLight();
    const snap=bridge.getSnapshot();
    const moment=story?.colourMoments?.[sectionLookFrame.index]??0;renderU.uColourMoment.value=moment;
    themeAt(story?.albumArc?story.themes:undefined,story?.sections??emptyThemeSections,snap.positionSec,themeFrame);
    renderU.uTheme.value.set(themeFrame.id,reduced()?0:themeFrame.amount*(.6+.4*(story?.intensity??1)),reduced()?0:snap.positionSec,story?.intensity??1);
    if(themeFrame.id&&themeFrame.amount){const signature=THEME_SIGNATURES[themeFrame.id-1],colours=themeColours[themeFrame.id-1],amount=signature.mix*themeFrame.amount*(.6+.4*(story?.intensity??1));renderU.uAccent.value.lerp(colours[0],amount);renderU.uAccent2.value.lerp(colours[1],amount);for(let i=0;i<4;i++)renderU.uParticlePalette.value[i].lerp(colours[Math.floor(i/2)],amount);renderU.uColourMoment.value=1;}
    if(host?.dataset.publicVisuals==='shuffle'&&!story?.albumArc&&isListeningSurface(snap.ui,snap.route)&&snap.itemId){
      const index=story?storyboardAt(story,snap.positionSec).section:Math.floor(snap.positionSec/45);if(snap.itemId!==publicCueItem)publicReroll=0;if(snap.itemId!==publicCueItem||index!==publicCueIndex||publicReroll!==publicCueRoll){publicCueItem=snap.itemId;publicCueIndex=index;publicCueRoll=publicReroll;publicCueCache=publicVisualCue(snap.itemId,index,publicReroll);}const cue=publicCueCache,r=cue.surface;
      renderU.uSynth.value.set(r[0],r[1],r[5],1);renderU.uSynthParams.value.set(r[2],r[3],r[4],0);if(story){const key=`${snap.itemId}:${publicReroll}`;if(publicParticleKey!==key){publicParticleKey=key;publicParticleRows=story.sections.map((_,i)=>{const c=publicVisualCue(snap.itemId!,i,publicReroll);return[c.state,c.rain,.1,1,sectionRoles[i]??0];});}const f=particleStateAt(story.sections,publicParticleRows,snap.positionSec,publicParticleFrame,reduced());renderU.uParticleState.value.set(f.from,f.to,f.mix,f.age);renderU.uBackdrop.value.set(f.rain,.1,0,reduced()?1:0);}else{renderU.uParticleState.value.set(cue.state,cue.state,1,6);renderU.uBackdrop.value.set(cue.rain,.1,0,reduced()?1:0);}
      // Public subset has no themes, void, embers, rising or off-planet scenes.
      renderU.uPrivateStage.value=1;renderU.uMusicScene.value.set(0,0,0,0);renderU.uAtmosphere.value.set(1,nativeFeatures.energy,0,snap.positionSec);
      modulationAt(modulationPlan,snap.positionSec,0,0,modulationBus,reduced());renderU.uModulation.value.set(modulationBus.kick*.2,modulationBus.bass*.2,modulationBus.pads*.2,modulationBus.hats*.2);
    }
    if(surfacePreview){const r=surfacePreview;renderU.uSynth.value.set(r[0],r[1],r[5],1);renderU.uSynthParams.value.set(r[2],r[3],r[4],0);renderU.uPrivateStage.value=1;renderU.uAtmosphere.value.set(5,.3,0,performance.now()/1000);}

    if(import.meta.env.DEV&&atmospherePreview!==null){renderU.uPrivateStage.value=1;renderU.uAtmosphere.value.x=atmospherePreview;}
    renderU.uRainDropSize.value=1;
    if(import.meta.env.DEV&&backdropPreview){renderU.uBackdrop.value.set(backdropPreview.amount,backdropPreview.wind,backdropPreview.snow?1:0,reduced()?1:0);renderU.uRainDropSize.value=backdropPreview.size;renderU.uRainLab.value[0].x=0;renderU.uRainLabB.value[0].x=0;}
    {const s=bridge.getSnapshot(),target=renderU.uBackdrop.value.x,next=approach(backdropRain,target,dt,3),continuous=s.itemId===rainItem&&s.positionSec>=rainAt&&s.positionSec-rainAt<.5;backdropRain=story?.albumArc?.rising&&continuous?Math.max(backdropRain,next):next;renderU.uBackdrop.value.x=backdropRain;rainAt=s.positionSec;rainItem=s.itemId;built.composite.uniforms.uArrivalRunning.value=s.phase==='playing'?1:0;}
    if(!reduced()){
      const face=renderU.uFace.value,faceEnabled=renderU.uFaceEnabled.value,faceKey=`${face.x}:${face.y}:${faceEnabled}`;faceChoice.step(faceKey,dt);
      if(faceChoice.key===faceKey){heldFace.copy(face);heldFaceEnabled=faceEnabled;}else{face.copy(heldFace);renderU.uFaceEnabled.value=heldFaceEnabled;}faceStrength=approach(faceStrength,face.w,dt,3);faceBlend=approach(faceBlend,face.z,dt,3);face.w=faceStrength*faceChoice.gain;face.z=faceBlend;
      const synth=renderU.uSynth.value,params=renderU.uSynthParams.value,key=`${synth.x}:${synth.y}`;surfaceChoice.step(key,dt);
      if(surfaceChoice.key===key){heldSynth.copy(synth);heldSynthParams.copy(params);}else{synth.copy(heldSynth);params.copy(heldSynthParams);}synth.z*=surfaceChoice.gain;
      const technique=renderU.uAtmosphere.value.x;atmosphereChoice.step(String(technique),dt);if(atmosphereChoice.key===String(technique))heldAtmosphere=technique;renderU.uAtmosphere.value.x=heldAtmosphere;renderU.uAtmosphereGain.value=atmosphereChoice.gain;
    }
    {const snap=bridge.getSnapshot(),i=story?storyboardAt(story,snap.positionSec).section:0,section=story?.sections[i],role=sectionRoles[i]??0,quiet=!!section?.break;
      modulationAt(modulationPlan,snap.positionSec,role,0,modulationBus,reduced()||quiet);
      const depth=reduced()?0:quiet?.12:role===1?.8:.4,speed=quiet?.12:role===1?1.4:.45;
      if(snap.phase==='playing'&&!reduced())livingClock+=dt*speed;
      renderU.uLiving.value.set(reduced()?0:1,livingClock,role===1?1:0,depth);
      renderU.uLivingPulse.value.set(modulationBus.kick,modulationBus.bass,modulationBus.hats,modulationBus.pads);renderU.uLivingDetail.value.set(modulationBus.lead,hitFrame.age,hitFrame.amp,modulationBus.energy);
    }
    applyCamera(dt);
    if(story?.particleCues&&!mobile)built.setQuality(Math.min(governor.quality,.24));
    if(cameraProbeOnly)built.update(dt);else built.render(dt);
    if(import.meta.env.DEV&&document.getElementById('locator-timing')){
      const native=bridge.getSnapshot();
      const section=story?.sections[sectionLookFrame.index];
      document.dispatchEvent(new CustomEvent('stage:locator-frame',{detail:{itemId:native.itemId,time:native.positionSec,at:section?.start??0,modulation:modulationBus,blend:sectionLookFrame.blend,stable:!handoff.active,weatherBlend:renderU.uWeatherMix.value,arcBlend:arcFrame.blend,reduced:reduced()}}));
    }
    renderedTime=handoff.holdOld?outgoingTime:bridge.getSnapshot().positionSec;
    if(journal&&screenshots){
      journalDelta=dt;journal.record();
      const shot=screenshots[screenshotIndex];
      if(shot.width!==canvas!.width||shot.height!==canvas!.height){shot.width=canvas!.width;shot.height=canvas!.height;}
      shot.getContext('2d')!.drawImage(canvas!,0,0);
      if(capturePending){
        const blob=new Blob([JSON.stringify({journal:captureJournal,itemId:captureItem,markedAt:captureNativeTime,afterAt:bridge.getSnapshot().positionSec,afterItemId:bridge.getSnapshot().itemId,screenshots:{before:captureBefore,after:shot.toDataURL('image/png')}})],{type:'application/json'});
        const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`jump-${Date.now()}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);capturePending=false;
      }
      screenshotIndex=1-screenshotIndex;
    }
    publishMoon();
    stats.gpuMs=built.gpuMs();
    stats.particles=Math.round((built.counts.surface+built.counts.dust+built.counts.ring)*built.drawQuality());
    if(import.meta.env.DEV) {
      const u=renderU;
      host!.dataset.fps=stats.fps.toFixed(1);
      host!.dataset.gpuMs=stats.gpuMs?.toFixed(2)||"unavailable";
      host!.dataset.quality=String(governor.quality);
      host!.dataset.drawQuality=String(built.drawQuality());
      host!.dataset.qualityFade=u.uQualityFade.value.toArray().map(n=>n.toFixed(3)).join(",");
      host!.dataset.colourFront=u.uColourFront.value.toFixed(3);
      host!.dataset.cullDensity=u.uCullDensity.value.toFixed(3);
      host!.dataset.dpr=String(dpr);
      host!.dataset.particles=String(stats.particles);
      host!.dataset.pose=poseRoute;
      host!.dataset.palette=u.uAccent.value.getHexString()+","+u.uAccent2.value.getHexString();
      host!.dataset.journey=u.uJourney.value.x.toFixed(3);
      host!.dataset.colour=u.uColour.value.toFixed(3);
      host!.dataset.radius=renderU.uRadius.value.toFixed(3);
      host!.dataset.density=u.uDensity.value.toFixed(3);
      host!.dataset.marker=u.uMarker.value.toArray().map(n=>n.toFixed(3)).join(",");
      host!.dataset.storyItem=storyItem??'';
      host!.dataset.cueCount=String(story?.markers?.length??0);
      host!.dataset.arcRung=arcFrame.active?String(arcFrame.rung):'off';
      host!.dataset.renderedTime=renderedTime.toFixed(6);
      host!.dataset.requestedTime=bridge.getSnapshot().positionSec.toFixed(6);
      host!.dataset.sampledSection=String(sectionLookFrame.index);
      host!.dataset.handoff=`${handoff.active?1:0},${handoff.holdOld?1:0},${handoff.alpha.toFixed(3)}`;
      host!.dataset.pausedHold=String(env.hold);
      host!.dataset.sectionLook=u.uSectionLook.value.toArray().map(n=>n.toFixed(3)).join(',');
      host!.dataset.buildProgress=(sectionLooks?sectionLookFrame.build:-1).toFixed(3);
      host!.dataset.organic=u.uOrganic.value.toArray().map(n=>n.toFixed(3)).join(',');
      host!.dataset.inscriptionRect=u.uInscriptionRect.value.toArray().map(n=>n.toFixed(1)).join(',');
      host!.dataset.inscription=u.uInscription.value.toArray().map(n=>n.toFixed(2)).join(',');
      host!.dataset.hitStrike=hitFrame.strike.toFixed(3);
      host!.dataset.gesture=u.uGesture.value.toArray().map(n=>n.toFixed(3)).join(',');
      host!.dataset.exposure=built.composite.uniforms.uExposure.value.toFixed(3);
      host!.dataset.mood=activeMood() ? moodOverride ?? story?.mood ?? "dusk" : "none";
      host!.dataset.instrumentSource=instrumentLayers?.source ?? 'score';
      host!.dataset.instruments=u.uInstruments.value.toArray().map(n=>n.toFixed(3)).join(',');
      host!.dataset.layerMix=u.uLayerTexture.value.z.toFixed(3);
      host!.dataset.rim=u.uRimGain.value.toFixed(4);
      host!.dataset.atmosphere=u.uAtmoThick.value.toFixed(4);
      host!.dataset.peak=u.uJourney.value.y.toFixed(4);
      host!.dataset.beatSource=instrumentLayers ? 'layers' : (bridge.getScoreWindow(0,0)?.onsets ? 'onsets' : story?.bpm ? 'metadata' : 'score');
      host!.dataset.rhythm=u.uBeat.value.toArray().map(n=>n.toFixed(3)).join(',');
      host!.dataset.onsets=u.uOnsets.value.map(e=>e.toArray().map(n=>n.toFixed(3)).join(',')).join(';');
      host!.dataset.face=renderU.uFace.value.toArray().map(n=>n.toFixed(2)).join(',')+'|'+renderU.uFaceEnabled.value;host!.dataset.device=renderU.uDevice.value.toArray().map(n=>n.toFixed(2)).join(',');host!.dataset.shock=renderU.uShock.value.toArray().slice(0,2).map(n=>n.toFixed(2)).join(',');
      host!.dataset.bands=u.uBands.value.toArray().map(n=>n.toFixed(3)).join(",");
    }
    frames++;
    host!.dataset.frames = String(frames);
    stats.frames = frames;
  }

  /** Still frame: idle state, current route pose, no coupling. */
  let stillGeneration=0;
  function renderNow() {
    const generation=++stillGeneration;
    if (destroyed || contextLost) return;
    if (frozen() && frames > 0) return;
    if (reduced()) {
      parallax.x = parallax.y = parallax.tx = parallax.ty = 0;
      env.rest();
      breath = arc = high = low = 0;
      rippleAge = -1;
      if (!isListeningSurface(bridge.getSnapshot().ui,bridge.getSnapshot().route)) snapPose(bridge.getSnapshot().route);
      step(performance.now(), 0);
      stats.tier = "still";
      if(handoff.active){
        // Reduced motion uses two stills: an exact zero-contribution sample,
        // then the reconstructed static state. No animation loop is started.
        handoff.request();handoff.step(.25);draw();
        requestAnimationFrame(()=>{if(generation===stillGeneration&&!destroyed&&!contextLost){handoff.step(.25);draw();options.onFrame?.(stats);}});
        return;
      }
    }
    draw();
    options.onFrame?.(stats);
  }

  function loop(now: number) {
    frame = 0;
    if(manualContinuity)return;
    if (destroyed || document.hidden || contextLost || !inView) {
      previous = 0;
      return;
    }
    if (frozen() || reduced()) {
      stats.tier = frozen() ? "frozen" : "still";
      previous = 0;
      return;
    }
    // Clamp dt after tab restore.
    const dt = previous ? Math.min((now - previous) / 1000, 0.1) : 0;
    previous = now;
    const isActive = step(now, dt);
    // Active: at most 60 fps (no 120 Hz burn on ProMotion; the UI shares the
    // GPU). Idle: 20 fps. Frames that skip rendering teach the governor the
    // browser's real frame cadence.
    // Idle carries ambient motion now: 30 fps on desktop keeps it fluid.
    const due = now - lastRender >= (isActive ? 1000 / 60 : mobile ? 1000 / 20 : 1000 / 30) - 2;
    if (dt > 0) governor.observeCadence(dt * 1000);
    if (due) {
      const frameMs = lastRender ? now - lastRender : 16.7;
      lastRender = now;
      if (isActive && bridge.getSnapshot().phase === "playing") {
        const previousQuality=governor.quality;
        if(fixedQuality===null)governor.sample(frameMs, Math.min(frameMs / 1000, 0.25), built.gpuMs());
        if(governor.quality!==previousQuality)journal?.event(JUMP_EVENTS.quality);
        built.setQuality(governor.quality);
      }
      if (bridge.getSnapshot().phase !== "playing") {
        const next = story?.particleCues&&!mobile?Math.min(baseDpr,.65):governor.dpr(baseDpr);
        if (next !== dpr) { dpr = next; built.setSize(width, height, dpr); }
      }
      msEma = msEma ? msEma + (frameMs - msEma) * 0.08 : frameMs;
      fpsEma = 1000 / Math.max(1, msEma);
      stats.fps = fpsEma;
      stats.frameMs = msEma;
      stats.quality = governor.quality;
      stats.dpr = dpr;
      stats.tier = isActive ? "active" : "idle";
      draw(frameMs/1000);
      options.onFrame?.(stats);
    }
    frame = requestAnimationFrame(loop);
  }

  function schedule() {
    if(manualContinuity)return;
    if (!frame && !document.hidden && !destroyed && !contextLost && inView && !frozen() && !reduced()) {
      previous = 0;
      lastRender = 0;
      frame = requestAnimationFrame(loop);
    }
  }

  let reducedSectionKey='';
  const captionTimer=window.setInterval(()=>{
    if(reduced() && !document.hidden && !frozen()) {
      const snap=bridge.getSnapshot();updateCaption(snap,performance.now());
      const key=story&&isListeningSurface(snap.ui,snap.route)?`${storyItem}:${storyboardAt(story,snap.positionSec).section}`:'';
      if(key!==reducedSectionKey){reducedSectionKey=key;if(key)renderNow();}
    }
  },500);

  // ---- bridge events
  const unsubscribe = [
    bridge.subscribe("phase", () => {journal?.event(JUMP_EVENTS.phase);if(options.contained)handoff.cut();else requestHandoff();if(reduced())renderNow();schedule();}),
    bridge.subscribe("seek", (s) => {
      cameraRig.seek();
      journal?.event(JUMP_EVENTS.seek);
      if(options.contained||story?.albumArc)handoff.cut();else requestHandoff();
      reconstruct=true;
      seekLookSection=story?storyboardAt(story,s.positionSec).section:-1;
      cameraTransition=-1;
      inscriptions.seek(s.positionSec);
      presence.seek();
      rhythm.reset(s.positionSec);
      directorSuppressedAt=s.positionSec;surfaceWaiting=false;surfaceResumeAt=-1;
      layerEnvelopes.seek(s.positionSec);
      markerHit=null; peakEventAt=-1; snapStoryPose=true;
      if(story?.peakAt!==undefined && s.positionSec>=story.peakAt)peakFired=true;
      suppressUntil=story?markerState(story,s.positionSec).next?.at ?? -1:-1;
      rippleAge = -1;
      seekBoost = 1.3;
      disturb = 0;
      lastPos = s.positionSec;
      if (reduced() && !frozen()) {updateCaption(s,performance.now());renderNow();}
      schedule();
    }),
    bridge.subscribe("itemchange", (s) => {
      journal?.event(JUMP_EVENTS.item);
      if(!reduced())built.captureArrival();handoff.cut();motionTimeline=null;savedWeather=[];savedFaces=[];storyRequest++;
      surfaceExitMood.copy(u.uSurfaceMood.value);surfaceExitShape.copy(u.uSurfaceShape.value);surfaceExit=.8;surfaceWaiting=false;surfaceResumeAt=-1;
      inscriptions.cancel();
      presence.reset();
      rhythm.reset(s.positionSec);
      layerEnvelopes.seek(s.positionSec);
      instrumentLayers=null;
      tempo = tempoProfile(bridge.getItemMeta()?.bpm);
      u.uRipple.value.w = params.rippleSeconds * tempo.rippleScale;
      applySeed(s.itemId);
      macroFor = null;
      markerHit=null; snapStoryPose=true; peakFired=false;peakEventAt=-1;
      lastPos = s.positionSec;
      rippleAge = -1;
      if (isListeningSurface(bridge.getSnapshot().ui,bridge.getSnapshot().route)) void loadStory(s.itemId);
      schedule();
    }),
    bridge.subscribe("ui", () => {
      requestHandoff();reconstruct=true;
      if (isListeningSurface(bridge.getSnapshot().ui,bridge.getSnapshot().route)) void loadStory(bridge.getSnapshot().itemId,false,bridge.getSnapshot().ui==='storyboard');
      else { caption.classList.remove("is-visible"); captionKey=""; }
      if (reduced()) {reconstruct=true;updateCaption(bridge.getSnapshot(),performance.now());renderNow();}
      schedule();
    }),
    bridge.subscribe("route", (s) => {
      // Paused animation: never move the scene; apply the pose on resume.
      if (frozen()) return;
      if (reduced()) { if (!isListeningSurface(s.ui,s.route)) snapPose(s.route); }
      else glideTo(s.route, presentationClock());
      if (reduced()) {reconstruct=true;renderNow();}
      schedule();
    }),
    bridge.subscribe("motionprefs", (s) => {
      requestHandoff();
      controls();
      if (s.userPausedAnimation) {
        cancelAnimationFrame(frame);
        frame = 0;
        previous = 0;
        stats.tier = "frozen";
      } else if (poseStart >= 0) {
        glideTo(s.route, presentationClock());
      }
      if (!s.userPausedAnimation && !s.reducedMotion && s.route !== poseRoute)
        glideTo(s.route, presentationClock());
      if (s.reducedMotion && !s.userPausedAnimation) renderNow();
      schedule();
    }),
    bridge.subscribe("exclusions", () => {
      updateExclusions();
      if (reduced() && !frozen()) renderNow();
    }),
  ];

  const refreshMusicData=async () => {await loadStory(bridge.getSnapshot().itemId,true);};
  const onMusicData=(event:Event) => {
    const id=(event as CustomEvent<{id:string}>).detail?.id;
    if(id) {storyCache.delete(id);layerCache.delete(id);}
    if(id===bridge.getSnapshot().itemId)void refreshMusicData();
  };
  if(import.meta.env.DEV)addEventListener('stage:musicdata',onMusicData);
  const onShowTitle=()=>{
    if(inscriptionsEnabled&&bridge.getSnapshot().ui==='storyboard')void inscriptions.showTitle().then(()=>schedule());
  };
  document.addEventListener('stage:inscribe-title',onShowTitle);

  // Footer/menu toggle labels (the bridge owns the persisted preference).
  const controls = () => {
    const s = bridge.getSnapshot();
    document.querySelectorAll<HTMLButtonElement>(".motion-toggle").forEach((button) => {
      button.setAttribute("aria-pressed", String(s.userPausedAnimation));
      const label = button.querySelector(".motion-label");
      const text = s.reducedMotion
        ? "Reduced motion"
        : s.userPausedAnimation
          ? "Resume background motion"
          : "Pause background motion";
      if (label) label.textContent = text;
      else button.textContent = text;
      button.disabled = s.reducedMotion;
    });
  };
  const onToggle = (event: Event) => {
    if (!(event.target as Element).closest?.(".motion-toggle")) return;
    if (bridge.getSnapshot().reducedMotion) return;
    try {
      const next = localStorage.getItem("scene-paused") !== "true";
      localStorage.setItem("scene-paused", String(next));
    } catch {}
    // The bridge reads the preference in a microtask and emits motionprefs.
  };
  document.addEventListener("click", onToggle, true);
  document.addEventListener("astro:page-load", controls);
  controls();

  const onVisibility = () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
    } else {
      governor.reset();
      schedule();
    }
  };
  document.addEventListener("visibilitychange", onVisibility);
  addEventListener("resize", resize);
  const onLost = (event: Event) => {
    journal?.event(JUMP_EVENTS.context);
    event.preventDefault();
    contextLost = true;
    built.releaseEarth();
    host.classList.remove("is-ready");
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const onRestored = () => {
    contextLost = false;
    if(directorPlan?.worlds.some(w=>w.kind===3)){earthGate.reset(directorFrame.surface[5]);built.ensureEarth(()=>{if(reduced())renderNow();else schedule();});}
    resize();
    if (frozen()) draw();
    host.classList.add("is-ready");
    schedule();
  };
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView) schedule();
    else { cancelAnimationFrame(frame); frame = 0; previous = 0; }
  });
  observer.observe(host);
  const sizeObserver=options.contained?new ResizeObserver(resize):null;sizeObserver?.observe(host);
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  // ---- first frame: warm shaders, render, then swap the poster
  width = weatherPhone?390:Math.max(1, options.contained?host.clientWidth:innerWidth);
  height = Math.max(1, options.contained?host.clientHeight:innerHeight);
  built.setSize(width, height, dpr);
  snapPose(bridge.getSnapshot().route);
  updateExclusions();
  built.setQuality(governor.quality);
  try {
    await built.compile();
  } catch {}
  step(performance.now(), 0);
  if (reduced()) renderNow();
  else draw();
  requestAnimationFrame(() => {
    host.classList.add("is-ready");
    host.dataset.renderer = "webgl";
    host.dataset.variant = variant;
    (window as unknown as { __stageReady?: boolean }).__stageReady = true;
  });
  schedule();

  return {
    previewWeather(settings){if(weatherDrive){weatherDrive.configure(settings);if(reduced())renderNow();else schedule();}},
    previewParticles(value){if(import.meta.env.DEV&&story){requestHandoff();const time=bridge.getSnapshot().positionSec;particlePreview={...story,sections:story.sections.map(s=>time>=s.start&&time<s.end?{...s,...value}:s)};if(reduced())renderNow();else schedule();}},
    playWeatherLooks(enabled){if(import.meta.env.DEV){const previewChanged=enabled&&!!particlePreview;if(enabled)particlePreview=null;if(watchWeather===enabled&&!previewChanged)return;requestHandoff();watchWeather=enabled;if(reduced())renderNow();else schedule();}},
    weatherBeat(){weatherDrive?.tap();if(reduced())renderNow();else schedule();},
    previewLife(enabled){if(import.meta.env.DEV){lifeEnabled=enabled;requestHandoff();if(reduced())renderNow();else schedule();}},
    previewFaces(settings){
      if(!import.meta.env.DEV)return;
      for(const key of ['face','face-b','face-mix','strength','scale','speed','depth','intensity','fold','warp','glow','noise','curl']){
        if(settings[key]!==undefined)query.set(key,settings[key]);
      }
      if(reduced())renderNow();else schedule();
    },
    reviewLook(enabled){
      if(!import.meta.env.DEV)throw Error('Development-only look comparison');
      lookEnabled=enabled;host.dataset.look=document.documentElement.dataset.look=enabled?'1':'0';
      moonX=-1;requestHandoff();reconstruct=true;schedule();
    },
    continuityReference(view){
      if(!import.meta.env.DEV)throw Error('Development-only camera compensation');
      const width=renderU.uViewport.value.x,height=renderU.uViewport.value.y,aspect=renderU.uAspect.value,cx=renderU.uCenter.value.x,cy=renderU.uCenter.value.y,radius=renderU.uRadius.value,px=renderU.uParallax.value.x,py=renderU.uParallax.value.y;
      try{renderU.uViewport.value.set(view.width,view.height);renderU.uAspect.value=view.width/view.height;renderU.uCenter.value.set(view.cx,view.cy);renderU.uRadius.value=view.radius;renderU.uParallax.value.set(0,0);return Array.from(built.motionReadback(undefined,true).pixels);}
      finally{renderU.uViewport.value.set(width,height);renderU.uAspect.value=aspect;renderU.uCenter.value.set(cx,cy);renderU.uRadius.value=radius;renderU.uParallax.value.set(px,py);}
    },
    continuityVertex(source){built.probeVertex(source);},
    jumpCapture,
    async probePass(kind,rain,living){if(!import.meta.env.DEV)return null;const previousLiving=renderU.uLiving.value.x,previous=renderU.uBackdrop.value.x;if(living!==undefined)renderU.uLiving.value.x=living?1:0;if(rain!==undefined)renderU.uBackdrop.value.x=rain;try{return await built.probePass(kind);}finally{renderU.uBackdrop.value.x=previous;renderU.uLiving.value.x=previousLiving;}},
    continuityFrame(settings){
      if(!import.meta.env.DEV)throw Error('Development-only probe');
      manualContinuity=true;cancelAnimationFrame(frame);frame=0;manualNow+=settings.dt*1000;
      step(manualNow,settings.dt);
      if(settings.cameraOnly){cameraProbeOnly=true;try{draw(settings.dt);}finally{cameraProbeOnly=false;}return {x:renderU.uCenter.value.x,y:renderU.uCenter.value.y,r:renderU.uRadius.value,focus:renderU.uFocus.value,px:renderU.uParallax.value.x,py:renderU.uParallax.value.y};}
      if(settings.quality!==undefined){built.setQuality(settings.quality);journal?.event(JUMP_EVENTS.quality);}
      for(const [key,value] of Object.entries(settings.uniforms??{})){
        const entry=(u as any)[key];if(!entry)throw Error(`Unknown probe uniform ${key}`);
        if(Array.isArray(value))entry.value.fromArray(value);else entry.value=value;
      }
      if(settings.render!==false)draw(settings.dt);
      else commitControls(settings.dt);
      if(settings.readback===false){if(settings.render===false)built.update(settings.dt);return null;}
      const readback=built.motionReadback(settings.render===false?settings.dt:undefined);
      return {ids:readback.ids,pixels:Array.from(readback.pixels),camera:[renderU.uCenter.value.x,renderU.uCenter.value.y,renderU.uRadius.value],time:bridge.getSnapshot().positionSec,quality:built.drawQuality(),hit:hitFrame.age>=0&&hitFrame.age<1.6&&hitFrame.amp>0};
    },
    arrivalProbe:()=>built.arrivalProbe(),
    inscribe: (text,options)=>inscriptionsEnabled?inscriptions.test(text,options):Promise.resolve(),
    setDirector(enabled) {if(import.meta.env.DEV){requestHandoff();const exit=startSurfaceExit();surfaceFadeAt=surfaceClock+exit;directorEnabled=enabled;}},
    directorInfo:()=>({plan:directorPlan,frame:directorFrame,preview:import.meta.env.DEV?(soloCharacter??(soloAt>=0&&performance.now()-soloAt<(previewSeconds(soloKind)+.7)*1000?GESTURES[soloKind]??null:null)):null}),
    soloDirector(gesture,character=null) {requestHandoff();soloKind=gesture;soloAt=performance.now();soloCharacter=character;signatureSolo=null;schedule();},
    soloSignature(kind) {
      if(!import.meta.env.DEV)return;
      requestHandoff();
      signatureSolo=kind;signatureSoloAt=performance.now();soloKind=-1;soloAt=-1;soloCharacter=null;
      smooth.scalar('signature',0,0,0);u.uStorm.value.x=0;schedule();
    },
    signatureInfo:()=>{
      const preview=signatureSolo!==null&&signatureSolo!=='none'&&performance.now()-signatureSoloAt<12000;
      return {kind:preview?signatureSolo!:signatureSolo==='none'?'none':signaturePlan?.kind??'none',preview,amount:u.uStorm.value.x,at:signaturePlan?.at??null};
    },
    soloHit(dir,amp) {if(!import.meta.env.DEV)return;soloHitPlan=prepareHits({...(story??{version:1,title:'',artist:'',bpm:null,palette:['#a9c5e5','#a080b5'],sections:[{start:0,end:10,energy:.5,dominant:'mid'}],shots:[{at:0,pose:0}]}),hits:[[1.2,Math.min(1,amp),dir,1,.8,0]]});soloHitAt=performance.now();schedule();},
    hitInfo:()=>({plan:hitPlan,frame:hitFrame}),
    journeyInfo() {
      if(!story || storyItem!==bridge.getSnapshot().itemId)return null;
      const position=bridge.getSnapshot().positionSec,state=journeyAt(story,position);
      if(!state)return null;
      return {value:markerState(story,position).dropped?Math.min(.06,state.amount):state.amount,peakAt:story.peakAt??null,ending:state.ending};
    },
    markerInfo() {
      if(!story || storyItem!==bridge.getSnapshot().itemId) return null;
      const pos=bridge.getSnapshot().positionSec;
      const next=markerState(story,pos).next;
      return {next,countdown:next?Math.max(0,next.at-pos):0};
    },
    setMood(value) {
      moodOverride=value;
      if(!reduced()&&(story?.mood||storyItem?.startsWith('mix:')))glideTo(poseRoute,presentationClock());
      if(reduced()&&!frozen())renderNow();
      schedule();
    },
    setVariant(v) {
      variant = v;
      params = { ...VARIANTS[v].params };
      applyParams();
      host.dataset.variant = v;
      renderNow();
      schedule();
    },
    setParam(key, value) {
      const phaseChange=key==='driftSpeed'||key==='spinSpeed'||key==='ringTurnsPerItem'||key==='rippleSeconds';
      if(phaseChange)requestHandoff();
      params[key] = value;
      if(phaseChange)prepareMotion();
      applyParams();
      if (reduced() && !frozen()) renderNow();
    },
    params: () => params,
    refreshMusicData,
    setAtmosphereTechnique(technique){if(import.meta.env.DEV&&(technique===null||Number.isInteger(technique)&&technique>=0&&technique<7)){atmospherePreview=technique;schedule();}},
    previewBackdrop(value){if(import.meta.env.DEV&&(value===null||[value.amount,value.wind,value.size].every(Number.isFinite)&&value.amount>=0&&value.amount<=1&&value.wind>=0&&value.wind<=1&&value.size>=.4&&value.size<=2&&typeof value.snow==='boolean')){backdropPreview=value;schedule();}},
    setSurfaceRecipe(recipe){if(import.meta.env.DEV&&(recipe===null||validSurfaceRecipe(recipe))){surfacePreview=recipe;schedule();}},
    setSeed(seed) {
      requestHandoff();
      seedOverride = seed;
      applySeed(bridge.getSnapshot().itemId);
      schedule();
    },
    renderNow,
    surfaceProbe(mode) {if(import.meta.env.DEV){probeMode=mode;if(mode!=='earth+inscription')inscriptions.cancel();if(mode?.startsWith('earth'))built.ensureEarth();schedule();}},
    soloSurface(kind,mask=2,literal=false) {if(!import.meta.env.DEV)return;const exit=startSurfaceExit();surfaceSoloKind=kind;surfaceMask=mask;literalEarth=literal;surfaceSoloAt=performance.now()+exit*1000;if(kind===3)built.ensureEarth();schedule();},
    inspect: import.meta.env.DEV ? () => {const u=renderU;return ({
      look:{enabled:lookEnabled,rings:ringVariant,roles:rolePlan?.map(p=>({start:p.start,end:p.end,authored:p.authored,roles:p.roles})),lightDirection:renderU.uLightDir.value.toArray()},
      uniforms:debugReaders?Object.fromEntries(Object.entries(debugReaders).map(([key,read])=>[key,read()])):null,
      camera:{fixed:fixedCamera,center:renderU.uCenter.value.toArray(),radius:renderU.uRadius.value,arrival:built.composite.uniforms.uArrival.value.toArray(),orbit:renderU.uCameraOrbit.value.toArray(),cursor:renderU.uCursor.value.toArray()},
      inscription:{age:u.uInscription.value.x,count:u.uInscription.value.w,rect:u.uInscriptionRect.value.toArray(),active:inscriptions.active},
      tempo: { ...tempo },
      breath, high,
      twinkleRate: 1.1 + (tempo.twinkleRate - 1.1) * env.coupling,
      sparkle: u.uSparkle.value / params.sparkle,
      rippleSeconds: u.uRipple.value.w,
      palette: [u.uAccent.value.getHexString(), u.uAccent2.value.getHexString()],
      light: u.uLightDir.value.toArray(),
      rim: u.uRimGain.value,
      faceGlow: u.uFaceGlow.value.toArray(),
      surfaceMood: u.uSurfaceMood.value.toArray(),
      atmosphere: u.uAtmoThick.value,
      surfaceShape:u.uSurfaceShape.value.toArray(),
      earthReady:u.uEarthReady.value,
      probe: built.probeStats(),
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
    });} : undefined,
    destroy() {
      captureButton?.remove();removeEventListener('keydown',onMarkJump);
      ownersOverlay?.remove();arcStrip?.remove();if(ownersTimer)clearInterval(ownersTimer);
      document.removeEventListener('stage:reroll-public',rerollPublic);
      destroyed = true;
      storyRequest++;
      if(import.meta.env.DEV)removeEventListener('stage:musicdata',onMusicData);
      document.removeEventListener('stage:inscribe-title',onShowTitle);
      inscriptions.destroy();
      caption.remove();
      clearInterval(captionTimer);
      observer.disconnect();sizeObserver?.disconnect();
      cancelAnimationFrame(frame);
      unsubscribe.forEach((off) => off());
      document.removeEventListener("click", onToggle, true);
      document.removeEventListener("astro:page-load", controls);
      document.removeEventListener("visibilitychange", onVisibility);
      removeEventListener("resize", resize);
      removeEventListener("pointerdown",onDragStart);removeEventListener("pointerup",onDragEnd);removeEventListener("pointercancel",onDragEnd);document.documentElement.removeEventListener("pointerleave",onPointerLeave);removeEventListener("blur",onPointerLeave);removeEventListener("pointermove", onPointer);removeEventListener("pointerdown", onFirstTap);removeEventListener("deviceorientation", onTilt);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      built.dispose();
      renderer.dispose();
      active = null;
    },
  };
}
