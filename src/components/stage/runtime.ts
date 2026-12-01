import { createArcFrame } from './arc-ladder.ts';
import { createCameraDrive } from './camera-drive.ts';
import { createDeviceFrame,deviceBlend } from './devices.ts';
import { createDirectorContribution } from './director-apply.ts';
import { createDirectorFrame } from './director.ts';
import { createEclipseFrame } from './eclipse.ts';
import { createEmberFrame } from './ember.ts';
import { createExclusionUpdater } from './exclusions.ts';
import { createFrameRender } from './frame-render.ts';
import { createFrameScheduler } from './frame-scheduler.ts';
import { createFrameSignals } from './frame-signals.ts';
import { createFrameVisuals } from './frame-visuals.ts';
import { createInscriptionPlayer } from "./inscription-player.ts";
import { createModulationBus } from './modulation.ts';
import { isMixMood,MOODS,type MixMood } from "./moods.ts";
import { type FaceTimeline } from './orchestration.ts';
import { createEvolutionFrame } from './particle-evolution.ts';
import { createSolarFrame } from './particle-light.ts';
import { createParticleFrame } from './particle-states.ts';
import { createRainFrame } from './particle-weather.ts';
import { RhythmResponse } from './rhythm.ts';
import { RuntimeContext } from './runtime-context.ts';
import { createRuntimeController } from './runtime-controller.ts';
import type { StageController,StageOptions } from './runtime-types.ts';
import { createHitFrame } from './section-hits.ts';
import { createSignatureFrame,isSignature,type Signature } from './signatures.ts';
import { createStorySession } from './story-session.ts';
import { EarthLoadGate } from './surface-loading.ts';
import { THEME_SIGNATURES } from './themes.ts';
import { createVuDirector } from './vu-director.ts';
import { createWeatherDrive } from "./weather-drive.ts";
import { type WeatherTimeline } from './weather-timeline.ts';
export type { StageController,StageOptions,StageStats } from './runtime-types.ts';
// Hosts the one background scene. Reads the app only through the stage
// bridge (D-042). Owns frame tiers, the quality governor, route poses,
// exclusion zones, motion settings, context loss and the poster swap.
import type { StageSnapshot } from "../../lib/stage-bridge";
import { createControlDraft } from './compositor.ts';
import {
DEFAULT_LIGHT_Z,
DEFAULT_SEED,
hashString,
lunarPhase,
mixPose,
moonLightZ,
PhaseEnvelopes,
PlayingPresence,
poseFor,
poseSecondsFor,
QualityGovernor,
seeded,
tempoProfile
} from "./coupling.ts";
import { createHandoff } from './handoff.ts';
import { JUMP_EVENTS } from './jump-journal.ts';
import { LayerEnvelopes,type InstrumentLayers } from "./layers.ts";
import { PALETTE,variantFromString,VARIANTS,type SceneParams,type VariantId } from "./params.ts";
import type { BuiltScene } from "./scene.ts";
import { VisualSmoother } from "./smoothing.ts";
import "./storyboard.css";
import { isListeningSurface,markerState,storyboardAt,type Storyboard } from "./storyboard.ts";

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
  const devModule=import.meta.env.DEV?import('./dev/controls.ts'):null;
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
    const [{createStageRenderer},{buildScene}]=await Promise.all([import('./renderer.ts'),import('./scene.ts')]);
    renderer=createStageRenderer(canvas,!!options.still || import.meta.env.DEV && query.get('debug')==='1');
    built = buildScene(renderer, { mobile, seed: DEFAULT_SEED, flow: query.get('flow')==='1', weather:import.meta.env.DEV,weatherField:query.get('wave-field')!=='analytic',weatherVisibility:query.get('weather-visibility')!=='0' });
  } catch (error) {
    host.dataset.renderer = "poster";
    console.warn("Ambient scene using static fallback.", error);
    return null;
  }
  const renderU=built.uniforms;
  const context=new RuntimeContext();
  context.bridge=bridge;
  context.params=params;
  context.host=host;
  context.weatherDrive=weatherDrive;
  context.savedWeather=savedWeather;
  context.savedFaces=savedFaces;
  context.query=query;
  context.mobile=mobile;
  context.built=built;
  context.renderer=renderer;
  context.weatherPhone=weatherPhone;
  context.options=options;
  context.timeScale=timeScale;
  context.variant=variant;
  context.watchWeather=watchWeather;
  context.weatherLab=weatherLab;
  context.renderU=renderU;
  context.canvas=canvas;
  context.requestHandoff=requestHandoff;
  context.deviceCameras=deviceCameras;
  context.albumCameras=albumCameras;
  const {step,applyHit,tick}=createFrameSignals(context);
  context.step=step;
  context.applyHit=applyHit;
  context.tick=tick;
  const {applyFrameVisuals}=createFrameVisuals(context);
  context.applyFrameVisuals=applyFrameVisuals;
  const {commitControls,draw,publishMoon}=createFrameRender(context);
  context.commitControls=commitControls;
  context.draw=draw;
  context.publishMoon=publishMoon;
  const {loadStory,prepareMotion,ensureMacro,updateCaption,bindPreparedStories}=createStorySession(context);
  context.loadStory=loadStory;
  context.prepareMotion=prepareMotion;
  context.ensureMacro=ensureMacro;
  context.updateCaption=updateCaption;
  const {renderNow,loop,schedule,resize}=createFrameScheduler(context);
  context.renderNow=renderNow;
  context.loop=loop;
  context.schedule=schedule;

  const cameraDrive=createCameraDrive(context.renderU,{
    bridge:context.bridge,
    get fixedCamera(){return context.fixedCamera;},
    get story(){return context.story;},
    get deviceCameraTo(){return deviceCameraTo;},
    get devicePlan(){return context.devicePlan;},
    get sectionRoles(){return context.sectionRoles;},
    get rimPlan(){return context.rimPlan;},
    get albumEntryPose(){return albumEntryPose;},
    get albumExitPose(){return albumExitPose;},
    get albumBoundary(){return context.albumBoundary;},
    reduced:()=>context.reduced(),focusSteering:()=>focusSteering(),
  },innerWidth/innerHeight);
  const cameraRig=cameraDrive.rig;
  context.backdropRain=0;
  context.rainAt=-1;
  context.rainItem=null;
  context.livingClock=0;
  context.sectionRoles=[];context.rimPlan=[];context.rimHSL={h:0,s:0,l:0};
  context.previousRimHSL={h:0,s:0,l:0};
  context.weatherSecond={...context.renderU,uOutflow:context.renderU.uOutflowB,uRainLab:context.renderU.uRainLabB,uMistLab:context.renderU.uMistLabB,uLightDir:{value:context.renderU.uLightDir.value.clone()},uEclipse:{value:context.renderU.uEclipse.value.clone()}};
  context.weatherLightA=context.renderU.uLightDir.value.clone();
  context.weatherEclipseA=context.renderU.uEclipse.value.clone();
  context.controlsDraft=createControlDraft(context.renderU);
  context.u=context.controlsDraft.draft;
  context.stageHandoff=createHandoff(context.renderU,()=>context.built.snapColour());
  context.handoff=context.stageHandoff.path;
  context.lookEnabled=context.query.get('look')==='1';
  // Plan H technique 1 (review only): warm ember light inside the globe, ?look=1&ember=1.
  context.eclipseEnabled=context.query.get('eclipse')==='1';
  context.eclipseOverride=Number(context.query.get('eclipse-at'))||null;
  context.eclipseFrame=createEclipseFrame();context.eclipsePlan=null;
  context.emberEnabled=context.query.get('ember')==='1';
  context.emberPull=context.query.get('ember-hue')==='palette'?0:.75;
  context.emberFrame=createEmberFrame();context.emberPlan=null;
  context.flowEnabled=context.query.get('flow')==='1';
  context.flowFrame={clock:0,rate:0};context.flowPlan=null;
  // Plan H technique 3 (review only): ?look=1&flares=1, with &trip-max=<0..1> or &trip=<0..1>.
  context.flaresEnabled=context.query.get('flares')==='1';
  context.flareTripMax=context.query.has('trip-max')?Number(context.query.get('trip-max')):null;
  context.flareTrip=context.query.has('trip')?Number(context.query.get('trip')):null;
  context.flarePlan=null;context.flareA=new Float32Array(48);
  context.flareB=new Float32Array(48);
  context.ringVariant=context.query.get('rings')==='a'?1:context.query.get('rings')==='b'?2:context.query.get('rings')==='c'?3:0;
  context.lookTarget={x:0,y:0,radius:1};
  context.lookCamera={scale:1,x:0};
  context.lookBasePose={cx:0,cy:0,r:1,calm:1};
  context.lifeEnabled=context.query.get('life')!=='0';context.lifeFrame={angle:0,spin:0};context.lifePlan=null;
  context.rolePlan=null;
  context.releaseLight=DEFAULT_LIGHT_Z;
  context.releaseAzimuth=.94;
  context.releaseSide=.5;
  context.host.dataset.look=context.lookEnabled?'1':'0';
  document.documentElement.dataset.look=context.lookEnabled?'1':'0';
  context.arcFrame=createArcFrame();
  context.ladderEnabled=context.query.get('ladder')!=='0';
  context.composition={arc:context.arcFrame,persistent:{authoredPalette:null,fixedCamera:false,cx:0,cy:0,radius:1},phases:{spin:0,drift:0,twinkle:0,flow:0,pulse:0,life:0,orbit:0},transients:{textCalm:0,hit:createHitFrame(),hitPresence:0,reduced:false,rippleStrength:0,rippleAngle:0,sparkleBase:context.params.sparkle,surfaceLight:0},director:createDirectorContribution()};
  context.nativePhases={spin:0,drift:0,twinkle:0,flow:0,pulse:0,life:0,orbit:0};
  context.atmospherePreview=null;
  context.backdropPreview=null;
  context.emptyThemeSections=[];
  context.surfacePreview=null;
  context.themeFrame={id:0,amount:0};
  context.modulationBus=createModulationBus();context.modulationPlan=null;
  context.motionTimeline=null;
  context.nativeFeatures={energy:0,low:0,mid:0,high:0,playing:1};
  context.reconstruct=false;
  context.seekLookSection=-1;
  context.presentationClock=()=>isListeningSurface(context.bridge.getSnapshot().ui,context.bridge.getSnapshot().route)&&context.bridge.getSnapshot().itemId?context.bridge.getSnapshot().positionSec*1000:performance.now();
  function requestHandoff(){context.stageHandoff.request(context.planVersion);}

  context.manualContinuity=false;
  context.planVersion=0;
  context.journalDelta=0;
  context.journal=null;context.screenshots=null;context.arcStrip=null;
  context.screenshotIndex=0;context.capturePending=false;context.captureBefore='';
  context.captureJournal=null;context.captureNativeTime=0;context.captureItem=null;
  const diagnostics=import.meta.env.DEV?(await import('./dev/jump-diagnostics.ts')).createJumpDiagnostics(context):null;
  const {jumpCapture=()=>{},captureButton=null,onMarkJump=()=>{},ownersOverlay=null,ownersTimer=null,debugReaders=null}=diagnostics??{};
  context.probeMode=null;
  context.earthGate=new EarthLoadGate();
  context.surfaceSoloKind=0;
  context.surfaceSoloAt=-1;
  context.surfaceMask=2;
  context.literalEarth=import.meta.env.DEV&&context.query.get('earth-palette')==='literal';
  context.surfaceClock=performance.now()/1000;
  context.surfaceFadeAt=-1;
  context.surfaceExit=0;
  context.surfaceFlourish=0;
  context.surfaceWaiting=false;
  context.surfaceResumeAt=-1;
  context.surfaceExitMood=context.u.uSurfaceMood.value.clone();
  context.surfaceExitShape=context.u.uSurfaceShape.value.clone();
  function startSurfaceExit(){
    const mood=context.renderU.uSurfaceMood.value;
    if(mood.x+mood.y+mood.z<=0)return 0;
    context.surfaceExitMood.copy(mood);context.surfaceExitShape.copy(context.renderU.uSurfaceShape.value);context.surfaceExit=.8;return .8;
  }
  context.surfaceEnabled=context.query.get('surface')!=='0';
  // Full-body Earth remains a lab path until paired costs are qualified.
  context.fullEarth=import.meta.env.DEV&&context.query.get('earth-path')==='full';
  context.complementAvailable=1;

  context.smooth=new VisualSmoother();
  const { Color, SRGBColorSpace } = await import("three");
  context.Color=Color;
  context.SRGBColorSpace=SRGBColorSpace;
  context.themeColours=THEME_SIGNATURES.map(t=>t.palette.map(c=>new context.Color(c)));
  context.fixedPalette=[new context.Color(PALETTE.accent),new context.Color(PALETTE.accent2)];
  // Plan 40 H: each track's colour world sets the space behind the planet and the particle accent.
  context.defaultSpace=new context.Color(PALETTE.bg);
  context.spaceTarget=new context.Color(PALETTE.bg);
  context.worldAccent=new context.Color(PALETTE.accent);context.worldStory=null;
  context.storyPalette=context.fixedPalette.map(c=>c.clone());
  context.evolutionPlan=null;context.evolutionFrame=createEvolutionFrame();
  context.evolutionExit=context.fixedPalette.map(c=>c.clone());
  context.devicePlan=null;
  context.beautyColours=context.fixedPalette.map(c=>c.clone());
  const beautyMix=context.fixedPalette[0].clone();
  const beautyTemp=context.fixedPalette[0].clone();
  let deviceCameraFrom:{cx:number;cy:number;r:number}[]=[],deviceCameraTo:{cx:number;cy:number;r:number}[]=[];
  context.deviceFrame=createDeviceFrame();
  const devicePoses=Array.from({length:5},()=>({cx:0,cy:0,r:.7}));
  function deviceCameras(){const aspect=context.width/Math.max(1,context.height),radii=[.68,.95,1.4,.22,2.4];for(let i=0;i<5;i++){devicePoses[i].cx=i===2?.18:i===4?-.45:0;devicePoses[i].cy=i===4?-1.4:-.04;devicePoses[i].r=radii[i]*(context.mobile?Math.min(1,aspect/.8):1);}if(context.devicePlan){deviceCameraTo=context.devicePlan.map(s=>{const target={...devicePoses[s.row[2]]};if(s.row[1]<1&&(s.row[0]===9||s.row[0]===10)){const preset=devicePoses[s.row[0]===9?4:3];target.cx+=(preset.cx-target.cx)*s.row[1];target.cy+=(preset.cy-target.cy)*s.row[1];target.r+=(preset.r-target.r)*s.row[1];}return target;});deviceCameraFrom=[];context.devicePlan.forEach((s,i)=>{if(!i){deviceCameraFrom.push({...deviceCameraTo[0]});return;}const p=context.devicePlan![i-1],q=deviceBlend(s.start-s.ease-p.start,p.ease),a=deviceCameraFrom[i-1],b=deviceCameraTo[i-1];deviceCameraFrom.push({cx:a.cx+(b.cx-a.cx)*q,cy:a.cy+(b.cy-a.cy)*q,r:a.r+(b.r-a.r)*q});});}}
  context.albumPlan=null;
  context.albumVars={wetness:0,haze:0,warmth:0,daylight:.5};
  context.albumBoundary={opening:0,closing:0};
  context.albumEntryColours=context.fixedPalette.map(c=>c.clone());
  context.albumExitColours=context.fixedPalette.map(c=>c.clone());
  context.albumMixColours=context.fixedPalette.map(c=>c.clone());
  const albumEntryPose={cx:0,cy:0,r:1,calm:1},albumExitPose={cx:0,cy:0,r:1,calm:1},albumPoseA={cx:0,cy:0,r:1,calm:1},albumPoseB={cx:0,cy:0,r:1,calm:1};
  function albumCameras(){if(!context.story?.albumArc)return;for(const [value,out] of [[context.story.albumArc.entry[3],albumEntryPose],[context.story.albumArc.exit[3],albumExitPose]] as const){poseFor(`storyboard-${Math.floor(value)}`,context.width/Math.max(1,context.height),albumPoseA);poseFor(`storyboard-${Math.ceil(value)}`,context.width/Math.max(1,context.height),albumPoseB);mixPose(albumPoseA,albumPoseB,value-Math.floor(value),out);}}
  const albumRoleTemp=context.u.uLookRoles.value[2].clone();

  context.sectionLooks=null;
  context.sectionLookFrame={index:0,blend:0,phase:0,stream:0,glow:0,background:0,density:1,build:-1,flip:0,paletteBlend:0};
  context.sectionLookColours=[];
  context.particlePalette=context.u.uParticlePalette.value.map(c=>c.clone());
  context.moodOverride=import.meta.env.DEV&&isMixMood(context.query.get("mood"))?context.query.get("mood") as MixMood:null;
  context.activeMood=()=>context.storyItem?.startsWith("mix:") ? MOODS[context.moodOverride ?? context.story?.mood ?? "dusk"] : null;
  context.story=null;
  context.storyItem=null;
  context.storyRequest=0;
  context.directorEnabled=!(import.meta.env.DEV&&context.query.get('director')==='0');
  context.gestureBudget=import.meta.env.DEV&&context.query.get('gesture-budget')==='1';
  context.directorPlan=null;
  context.directorSuppressedAt=-Infinity;
  context.directorPresence=0;
  context.directorFrame=createDirectorFrame();
  context.directorState={layers:0,drop:0,dropped:false,band:'',left:'',bandStrength:0,angle:0,strength:0};
  context.soloKind=-1;
  context.soloAt=-1;
  context.soloCharacter=null;
  context.signaturePlan=null;
  context.signatureBuild=true;
  context.signatureFrame=createSignatureFrame();
  const particleStateFrame=createParticleFrame();
  context.particleRainFrame=createRainFrame();
  context.solarFrame=createSolarFrame();
  context.particlePreview=null;
  context.signatureSolo=import.meta.env.DEV&&isSignature(context.query.get('signature'))?context.query.get('signature') as Signature:null;
  context.signatureSoloAt=performance.now();
  context.signaturePreview={kind:'rain',strength:1,at:4,lead:4};
  // Section hits (D-085). `?hits=0` (dev) compares against the plain crossfade;
  // `?ticks=1` flashes and `?ticks=click` also clicks on every hit/marker.
  context.hitsEnabled=!(import.meta.env.DEV&&context.query.get('hits')==='0');
  context.fixedCamera=import.meta.env.DEV&&context.query.get('camera')==='fixed';
  context.ticks=import.meta.env.DEV?context.query.get('ticks'):null;
  context.hitPlan=null;
  context.soloHitPlan=null;
  context.soloHitAt=-1;
  context.poseEaseOut=false;
  context.tickPos=-1;
  context.tickFlash=0;
  context.tickAudio=null;
  context.hitFrame=createHitFrame();
  context.markerHit=null;
  context.suppressUntil=-1;
  context.instrumentLayers=null;
  context.layerEnvelopes=new LayerEnvelopes();
  // Plan 40 D: kick and HIT shockwaves, rebuilt when the story or its layers change.
  context.shockPlan=null;
  context.shockStory=null;
  context.shockLayers=null;context.shockFrame={age:-1,strength:0};
  context.visualLayers=0;
  context.visualDrop=0;
  context.anticipationEnvelope=0;
  context.shiftEnvelope=0;
  context.cameraStrength=0;
  context.bloomEnvelope=0;
  context.peakEnvelope=0;
  context.layerCache=new Map<string, InstrumentLayers | null>();
  context.peakFired=false;
  context.peakEventAt=-1;
  context.cameraJourney=0;
  context.cameraDrop=0;
  context.homePose={cx:0,cy:0,r:1,calm:1};
  context.musicalPose={cx:0,cy:0,r:1,calm:1};
  context.shotPose={cx:0,cy:0,r:1,calm:1};
  context.cameraFrom={cx:0,cy:0,r:1,calm:1};
  context.cameraBlend={...context.cameraFrom};
  context.cameraMode=false;
  context.cameraTransition=-1;
  context.snapStoryPose=false;
  context.markerAngle=0;
  context.markerScale=1;
  context.captionKey="";
  context.captionUntil=0;
  context.colourMix=0;
  context.caption=document.createElement("div");
  context.caption.className = "story-caption";
  context.caption.setAttribute("aria-hidden", "true");
  document.body.append(context.caption);
  context.storyCache=new Map<string, Storyboard | null>();

  context.baseDpr=Math.min(devicePixelRatio || 1, context.mobile ? 1.5 : 2);
  context.governor=new QualityGovernor();
  // Development-only fixed tier makes paired GPU probes comparable.
  const requestedQuality=Number(context.query.get("quality"));
  context.fixedQuality=import.meta.env.DEV&&context.query.has("quality")&&[1,.75,.5,.25,.125].includes(requestedQuality)?requestedQuality:null;
  if(context.fixedQuality!==null)context.governor.quality=context.fixedQuality;
  context.inscriptions=createInscriptionPlayer(context.bridge,context.u,context.mobile,context.host);
  context.inscriptionsEnabled=!(import.meta.env.DEV&&context.query.get("inscriptions")==="0");
  context.env=new PhaseEnvelopes(context.params.idleColour);
  context.presence=new PlayingPresence();
  context.rhythm=new RhythmResponse();

  // ---- state
  context.width=0;
  context.height=0;
  context.dpr=context.baseDpr;
  context.frame=0;
  context.previous=0;
  context.lastRender=0;
  context.frames=0;
  context.destroyed=false;
  context.contextLost=false;
  context.inView=true;
  context.life=0;
  context.spin=0;
  context.drift=0;
  context.twinkle=0;
  context.disturb=0;
  context.breath=0;
  context.arc=0;
  context.high=0;
  context.low=0;
  context.mid=0;
  context.seekBoost=0;
  context.macro=null;
  context.macroFor=null;
  context.boundaryItem=undefined!;
  context.boundaries=[];
  context.lastPos=0;
  context.tempo=tempoProfile(context.bridge.getItemMeta()?.bpm);
  context.rippleAge=-1;
  context.rippleOrigin=-1;
  context.rippleSeed=0;
  context.rippleStrength=1;
  // Ambient texture clocks (integrated so tempo/state changes never jump).
  context.flow=0;
  context.pulse=0;
  context.REST_PULSE_SEC=5.2;
  context.orbit=0;
  let seedOverride: number | null = import.meta.env.DEV && context.query.has("seed") ? Number(context.query.get("seed")) || 0 : context.options.seed ?? null;
  context.seedPhase={ x: 0, y: 0, z: 0 };
  context.seedTarget={ x: 0, y: 0, z: 0 };
  context.poseFrom={ cx: 0, cy: 0, r: 1, calm: 1 };
  context.poseTo={ cx: 0, cy: 0, r: 1, calm: 1 };
  context.pose={ cx: 0, cy: 0, r: 1, calm: 1 };
  context.poseStart=-1;
  context.poseSeconds=0.9;
  context.poseRoute=context.bridge.getSnapshot().route;
  // Tonight's moon eases in after the poster swap (lab: ?moon=0..1).
  const moonOverride = import.meta.env.DEV && context.query.has("moon") ? Number(context.query.get("moon")) : null;
  context.moonTarget=moonLightZ(moonOverride ?? lunarPhase(new Date()));
  context.lightZ=DEFAULT_LIGHT_Z;
  // Pointer parallax: desktop with a fine pointer only, never when frozen
  // or in reduced motion.
  const fine = matchMedia("(pointer: fine)");
  context.parallax={ x: 0, y: 0, tx: 0, ty: 0 };
  let dragId=-1,dragX=0,dragY=0;
  const focusSteering=()=>context.bridge.getSnapshot().ui==='storyboard'&&!context.options.still&&!context.frozen()&&!context.reduced();
  const onDragStart=(event:PointerEvent)=>{if(event.pointerType==='touch'&&focusSteering()&&!(event.target instanceof Element&&event.target.closest('button,a,input,[role="slider"],.focus-progress'))){dragId=event.pointerId;dragX=event.clientX;dragY=event.clientY;}};
  const onDragEnd=()=>{dragId=-1;};
  const onPointer = (event: PointerEvent) => {
    if(context.options.still||context.frozen()||context.reduced())return;
    const touch=event.pointerType==='touch';if(touch&&(dragId!==event.pointerId||Math.hypot(event.clientX-dragX,event.clientY-dragY)<8))return;
    if(!touch&&!fine.matches)return;
    const rect=context.host.getBoundingClientRect(),x=(event.clientX-rect.left)/Math.max(1,rect.width)*2-1,y=(event.clientY-rect.top)/Math.max(1,rect.height)*2-1;
    if(focusSteering())cameraRig.steer(x,y);
    else if(!touch){context.parallax.tx=x;context.parallax.ty=y;}
    context.schedule();
  };
  const onPointerLeave=()=>{cameraRig.leave();context.schedule();};
  addEventListener("pointermove",onPointer,{passive:true});
  addEventListener("pointerdown",onDragStart,{passive:true});addEventListener("pointerup",onDragEnd,{passive:true});addEventListener("pointercancel",onDragEnd,{passive:true});
  document.documentElement.addEventListener("pointerleave",onPointerLeave);addEventListener("blur",onPointerLeave);
  // Plan 40 E: phones tilt the scene. Motion permission is only ever asked from a tap.
  let tiltAsked=false;
  const onTilt=(event:DeviceOrientationEvent)=>{
    if(fine.matches||context.options.still||context.frozen()||context.reduced()||event.gamma==null||event.beta==null)return;
    const x=Math.max(-1,Math.min(1,event.gamma/30)),y=Math.max(-1,Math.min(1,(event.beta-45)/30));if(focusSteering())cameraRig.steer(x,y);else{context.parallax.tx=x;context.parallax.ty=y;}context.schedule();
  };
  const onFirstTap=()=>{
    if(tiltAsked||fine.matches||context.reduced())return;tiltAsked=true;
    const request=(globalThis.DeviceOrientationEvent as unknown as {requestPermission?:()=>Promise<string>})?.requestPermission;
    if(request)request().then(state=>{if(state==='granted')addEventListener("deviceorientation",onTilt,{passive:true});}).catch(()=>{});
    else if('DeviceOrientationEvent' in globalThis)addEventListener("deviceorientation",onTilt,{passive:true});
  };
  addEventListener("pointerdown", onFirstTap, { passive: true });
  context.fpsEma=0;
  context.msEma=0;

  context.applySeed=(id: string | null) => {
    const seed = seedOverride ?? (id ? hashString(id) : DEFAULT_SEED);
    context.seedTarget.x = (seeded(seed, 1) - 0.5) * 6;
    context.seedTarget.y = (seeded(seed, 2) - 0.5) * 6;
    context.seedTarget.z = (seeded(seed, 3) - 0.5) * 6;
    context.rippleSeed = seed;
  };
  context.applySeed(context.bridge.getSnapshot().itemId);
  Object.assign(context.seedPhase, context.seedTarget);

  const applyParams = () => {
    context.u.uSurfaceAlpha.value = context.params.surfaceAlpha;
    context.u.uRimAlpha.value = context.params.rimAlpha;
    context.u.uAtmoIntensity.value = context.params.atmoIntensity;
    context.u.uDustAlpha.value = context.params.dustAlpha;
    context.u.uRingAlpha.value = 0; // The debris ring is gone (Brian, 30 Nov).
    context.u.uRipple.value.w = context.params.rippleSeconds * context.tempo.rippleScale;
    context.built.composite.uniforms.uGrain.value = context.params.grain;
    context.built.composite.uniforms.uVignette.value = context.params.vignette;
    context.built.composite.uniforms.uExposure.value = context.params.exposure;
    context.env.setIdleColour(context.params.idleColour);
  };
  applyParams();

  context.snapPose=(route: string) => {
    poseFor(route, context.width / Math.max(1, context.height), context.poseTo);
    Object.assign(context.pose, context.poseTo);
    Object.assign(context.poseFrom, context.poseTo);
    context.poseStart = -1;
    context.poseRoute = route as StageSnapshot["route"];
  };
  context.glideTo=(route: string, now: number) => {
    Object.assign(context.poseFrom, context.pose);
    context.poseSeconds = route.startsWith("storyboard-")&&context.activeMood()?Math.min(context.activeMood()!.shotSeconds,context.activeMood()!.transitionSeconds):poseSecondsFor(context.poseRoute, route);
    poseFor(route, context.width / Math.max(1, context.height), context.poseTo);
    context.poseStart = now;
    context.poseRoute = route as StageSnapshot["route"];
  };

  context.updateExclusions=createExclusionUpdater({
    contained:context.options.contained,bridge:context.bridge,uniforms:context.u,
    get width(){return context.width;},get height(){return context.height;},
  });

  context.frozen=() => context.bridge.getSnapshot().userPausedAnimation;
  context.reduced=() => context.bridge.getSnapshot().reducedMotion || !!context.options.still;

  /** Section hits act after the final smoothing filter so the strike lands
   * crisply (D-085). Values are recomputed from scratch every frame. */

  context.stats={
    fps: 0,
    frameMs: 0,
    gpuMs: null,
    particles: 0,
    quality: 1,
    dpr:context.dpr,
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
  context.moonX=-1;
  context.moonY=-1;
  context.moonR=-1;
  context.rootStyle=document.documentElement.style;

  const {applyDevices,applyAlbumLight}=createVuDirector({
    renderU:context.renderU,bridge:context.bridge,reduced:()=>context.reduced(),
    get devicePlan(){return context.devicePlan;},
    get deviceFrame(){return context.deviceFrame;},
    get story(){return context.story;},
    get albumVars(){return context.albumVars;},
    get evolutionPlan(){return context.evolutionPlan;},
    get evolutionFrame(){return context.evolutionFrame;},
    get sectionLookColours(){return context.sectionLookColours;},
    get albumEntryColours(){return context.albumEntryColours;},
    get albumExitColours(){return context.albumExitColours;},
    get albumBoundary(){return context.albumBoundary;},
    get evolutionExit(){return context.evolutionExit;},
    get beautyMix(){return beautyMix;},
    get beautyColours(){return context.beautyColours;},
    get beautyTemp(){return beautyTemp;},
    get deviceCameraFrom(){return deviceCameraFrom;},
    get deviceCameraTo(){return deviceCameraTo;},
    get particleStateFrame(){return particleStateFrame;},
    get seekLookSection(){return context.seekLookSection;},
    get sectionLookFrame(){return context.sectionLookFrame;},
    get modulationPlan(){return context.modulationPlan;},
    get modulationBus(){return context.modulationBus;},
    get nativeFeatures(){return context.nativeFeatures;},
    get albumRoleTemp(){return albumRoleTemp;},
    get albumEntryPose(){return albumEntryPose;},
    get albumExitPose(){return albumExitPose;},
  });
  context.applyDevices=applyDevices;
  context.applyAlbumLight=applyAlbumLight;

  context.applyCamera=cameraDrive.step;

  context.cameraProbeOnly=false;

  /** Still frame: idle state, current route pose, no coupling. */
  context.stillGeneration=0;

  let reducedSectionKey='';
  const captionTimer=window.setInterval(()=>{
    if(context.reduced() && !document.hidden && !context.frozen()) {
      const snap=context.bridge.getSnapshot();context.updateCaption(snap,performance.now());
      const key=context.story&&isListeningSurface(snap.ui,snap.route)?`${context.storyItem}:${storyboardAt(context.story,snap.positionSec).section}`:'';
      if(key!==reducedSectionKey){reducedSectionKey=key;if(key)context.renderNow();}
    }
  },500);

  // ---- bridge events
  const unsubscribe = [
    context.bridge.subscribe("phase", () => {context.journal?.event(JUMP_EVENTS.phase);if(context.options.contained)context.handoff.cut();else context.requestHandoff();if(context.reduced())context.renderNow();context.schedule();}),
    context.bridge.subscribe("seek", (s) => {
      cameraRig.seek();
      context.journal?.event(JUMP_EVENTS.seek);
      if(context.options.contained||context.story?.albumArc)context.handoff.cut();else context.requestHandoff();
      context.reconstruct=true;
      context.seekLookSection=context.story?storyboardAt(context.story,s.positionSec).section:-1;
      context.cameraTransition=-1;
      context.inscriptions.seek(s.positionSec);
      context.presence.seek();
      context.rhythm.reset(s.positionSec);
      context.directorSuppressedAt=s.positionSec;context.surfaceWaiting=false;context.surfaceResumeAt=-1;
      context.layerEnvelopes.seek(s.positionSec);
      context.markerHit=null; context.peakEventAt=-1; context.snapStoryPose=true;
      if(context.story?.peakAt!==undefined && s.positionSec>=context.story.peakAt)context.peakFired=true;
      context.suppressUntil=context.story?markerState(context.story,s.positionSec).next?.at ?? -1:-1;
      context.rippleAge = -1;
      context.seekBoost = 1.3;
      context.disturb = 0;
      context.lastPos = s.positionSec;
      if (context.reduced() && !context.frozen()) {context.updateCaption(s,performance.now());context.renderNow();}
      context.schedule();
    }),
    context.bridge.subscribe("itemchange", (s) => {
      context.storyItem=null;
      context.journal?.event(JUMP_EVENTS.item);
      context.requestHandoff();context.motionTimeline=null;context.savedWeather=[];context.savedFaces=[];context.storyRequest++;
      context.surfaceExitMood.copy(context.u.uSurfaceMood.value);context.surfaceExitShape.copy(context.u.uSurfaceShape.value);context.surfaceExit=.8;context.surfaceWaiting=false;context.surfaceResumeAt=-1;
      context.inscriptions.cancel();
      context.presence.reset();
      context.rhythm.reset(s.positionSec);
      context.layerEnvelopes.seek(s.positionSec);
      context.instrumentLayers=null;
      context.tempo = tempoProfile(context.bridge.getItemMeta()?.bpm);
      context.u.uRipple.value.w = context.params.rippleSeconds * context.tempo.rippleScale;
      if(!context.story?.albumArc||context.bridge.getItemMeta()?.experience!=='audiovisual')context.applySeed(s.itemId);
      context.macroFor = null;
      context.markerHit=null; context.snapStoryPose=true; context.peakFired=false;context.peakEventAt=-1;
      context.lastPos = s.positionSec;
      context.rippleAge = -1;
      if (isListeningSurface(context.bridge.getSnapshot().ui,context.bridge.getSnapshot().route)) void context.loadStory(s.itemId);
      context.schedule();
    }),
    context.bridge.subscribe("ui", () => {
      context.requestHandoff();context.reconstruct=true;
      if (isListeningSurface(context.bridge.getSnapshot().ui,context.bridge.getSnapshot().route)) void context.loadStory(context.bridge.getSnapshot().itemId,false,context.bridge.getSnapshot().ui==='storyboard');
      else { context.caption.classList.remove("is-visible"); context.captionKey=""; }
      if (context.reduced()) {context.reconstruct=true;context.updateCaption(context.bridge.getSnapshot(),performance.now());context.renderNow();}
      context.schedule();
    }),
    context.bridge.subscribe("route", (s) => {
      // Paused animation: never move the scene; apply the pose on resume.
      if (context.frozen()) return;
      if (context.reduced()) { if (!isListeningSurface(s.ui,s.route)) context.snapPose(s.route); }
      else context.glideTo(s.route, context.presentationClock());
      if (context.reduced()) {context.reconstruct=true;context.renderNow();}
      context.schedule();
    }),
    context.bridge.subscribe("motionprefs", (s) => {
      context.requestHandoff();
      controls();
      if (s.userPausedAnimation) {
        cancelAnimationFrame(context.frame);
        context.frame = 0;
        context.previous = 0;
        context.stats.tier = "frozen";
      } else if (context.poseStart >= 0) {
        context.glideTo(s.route, context.presentationClock());
      }
      if (!s.userPausedAnimation && !s.reducedMotion && s.route !== context.poseRoute)
        context.glideTo(s.route, context.presentationClock());
      if (s.reducedMotion && !s.userPausedAnimation) context.renderNow();
      context.schedule();
    }),
    context.bridge.subscribe("exclusions", () => {
      context.updateExclusions();
      if (context.reduced() && !context.frozen()) context.renderNow();
    }),
  ];

  const refreshMusicData=async () => {await context.loadStory(context.bridge.getSnapshot().itemId,true);};
  const onMusicData=(event:Event) => {
    const id=(event as CustomEvent<{id:string}>).detail?.id;
    if(id) {context.storyCache.clear();context.layerCache.delete(id);}
    if(id===context.bridge.getSnapshot().itemId)void refreshMusicData();
  };
  if(import.meta.env.DEV)addEventListener('stage:musicdata',onMusicData);
  const stopPreparedStories=bindPreparedStories();
  const onShowTitle=()=>{
    if(context.inscriptionsEnabled&&context.bridge.getSnapshot().ui==='storyboard')void context.inscriptions.showTitle().then(()=>context.schedule());
  };
  document.addEventListener('stage:inscribe-title',onShowTitle);

  // Footer/menu toggle labels (the bridge owns the persisted preference).
  const controls = () => {
    const s = context.bridge.getSnapshot();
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
    if (context.bridge.getSnapshot().reducedMotion) return;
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
      cancelAnimationFrame(context.frame);
      context.frame = 0;
      context.previous = 0;
    } else {
      context.governor.reset();
      context.schedule();
    }
  };
  document.addEventListener("visibilitychange", onVisibility);
  addEventListener("resize", resize);
  const onLost = (event: Event) => {
    context.journal?.event(JUMP_EVENTS.context);
    event.preventDefault();
    context.contextLost = true;
    context.built.releaseEarth();
    context.host.classList.remove("is-ready");
    cancelAnimationFrame(context.frame);
    context.frame = 0;
  };
  const onRestored = () => {
    context.contextLost = false;
    if(context.directorPlan?.worlds.some(w=>w.kind===3)){context.earthGate.reset(context.directorFrame.surface[5]);context.built.ensureEarth(()=>{if(context.reduced())context.renderNow();else context.schedule();});}
    resize();
    if (context.frozen()) context.draw();
    context.host.classList.add("is-ready");
    context.schedule();
  };
  const observer = new IntersectionObserver(([entry]) => {
    context.inView = entry.isIntersecting;
    if (context.inView) context.schedule();
    else { cancelAnimationFrame(context.frame); context.frame = 0; context.previous = 0; }
  });
  observer.observe(context.host);
  const sizeObserver=context.options.contained?new ResizeObserver(resize):null;sizeObserver?.observe(context.host);
  context.canvas.addEventListener("webglcontextlost", onLost);
  context.canvas.addEventListener("webglcontextrestored", onRestored);

  // ---- first frame: warm shaders, render, then swap the poster
  context.width = context.weatherPhone?390:Math.max(1, context.options.contained?context.host.clientWidth:innerWidth);
  context.height = Math.max(1, context.options.contained?context.host.clientHeight:innerHeight);
  context.built.setSize(context.width, context.height, context.dpr);
  context.snapPose(context.bridge.getSnapshot().route);
  context.updateExclusions();
  context.built.setQuality(context.governor.quality);
  try {
    await context.built.compile();
  } catch {}
  context.step(performance.now(), 0);
  if (context.reduced()) context.renderNow();
  else context.draw();
  requestAnimationFrame(() => {
    context.host.classList.add("is-ready");
    context.host.dataset.renderer = "webgl";
    context.host.dataset.variant = context.variant;
    (window as unknown as { __stageReady?: boolean }).__stageReady = true;
  });
  context.schedule();

  context.manualNow=0;context.startSurfaceExit=startSurfaceExit;context.debugReaders=debugReaders;context.renderer=renderer;
  const devControls=devModule?(await devModule).createDevControls(context):{};

  return createRuntimeController(context,{
    jumpCapture,
    applyParams,
    refreshMusicData,
    get seedOverride(){return seedOverride;},set seedOverride(value){seedOverride=value;},
    captureButton,
    onMarkJump,
    ownersOverlay,
    ownersTimer,
    onMusicData,stopPreparedStories,
    onShowTitle,
    captionTimer,
    observer,
    sizeObserver,
    unsubscribe,
    onToggle,
    controls,
    onVisibility,
    resize,
    onDragStart,
    onDragEnd,
    onPointerLeave,
    onPointer,
    onFirstTap,
    onTilt,
    onLost,
    onRestored,
    renderer,
    devControls,
    get active(){return active;},set active(value){active=value;},
  });
}
