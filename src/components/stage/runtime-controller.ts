import { GESTURES,previewSeconds } from './director.ts';
import { journeyAt } from "./journey.ts";
import { VARIANTS } from "./params.ts";
import { RuntimeContext } from './runtime-context.ts';
import type { StageController } from './runtime-types.ts';
import { markerState } from "./storyboard.ts";

interface ControllerBindings {
  jumpCapture:() => void;
  applyParams:() => void;
  refreshMusicData:() => Promise<void>;
  seedOverride:number | null;
  captureButton:HTMLButtonElement | null;
  onMarkJump:(event: KeyboardEvent) => void;
  ownersOverlay:HTMLPreElement | null;
  ownersTimer:number | null;
  onMusicData:(event: Event) => void;
  stopPreparedStories:()=>void;
  onShowTitle:() => void;
  captionTimer:number;
  observer:IntersectionObserver;
  sizeObserver:ResizeObserver | null;
  unsubscribe:(() => void)[];
  onToggle:(event: Event) => void;
  controls:() => void;
  onVisibility:() => void;
  resize:() => void;
  onDragStart:(event: PointerEvent) => void;
  onDragEnd:() => void;
  onPointerLeave:() => void;
  onPointer:(event: PointerEvent) => void;
  onFirstTap:()=>void;
  onTilt:(event: DeviceOrientationEvent) => void;
  onLost:(event: Event) => void;
  onRestored:() => void;
  renderer:import('three').WebGLRenderer;
  devControls:Partial<StageController>;
  active:Promise<StageController|null>|null;
}

/** Public controller and teardown for the existing stage session. */
export function createRuntimeController(context:RuntimeContext,local:ControllerBindings):StageController {
  return {
    soloTechnique(id){if(import.meta.env.DEV){context.techniqueSolo=id;context.techniqueSoloAt=context.bridge.getSnapshot().positionSec;context.renderNow();context.schedule();}},
    previewTechniques(section,codes){if(import.meta.env.DEV){context.techniquePreview=codes?{track:context.bridge.getSnapshot().itemId,section,codes}:null;context.renderNow();context.schedule();}},
    async measureLivingFace(){if(import.meta.env.DEV)return (await import('./living-face-cost.ts')).measureLivingFace(context);},
    async measureReveal(){if(import.meta.env.DEV)return (await import('./reveal-cost.ts')).measureReveal(context);},
    previewImprovWorld(world){if(import.meta.env.DEV&&context.story?.improv){context.story={...context.story,worldKind:world};context.reduced()?context.renderNow():context.schedule();}},
    previewParticleTuning(value){if(import.meta.env.DEV)context.previewParticleTuning(value);},
    previewWeather(settings){if(context.weatherDrive){context.weatherDrive.configure(settings);if(context.reduced())context.renderNow();else context.schedule();}},
    previewParticles:()=>{},
    playWeatherLooks:()=>{},
    weatherBeat(){context.weatherDrive?.tap();if(context.reduced())context.renderNow();else context.schedule();},
    previewLife:()=>{},
    previewFaces:()=>{},
    reviewLook:()=>{throw Error('Development-only look comparison');},
    continuityReference:()=>{throw Error('Development-only camera compensation');},
    continuityVertex(source){context.built.probeVertex(source);},
    jumpCapture:local.jumpCapture,
    probePass:async()=>null,
    continuityFrame:()=>{throw Error('Development-only probe');},
    inscribe: (text,options)=>context.inscriptionsEnabled?context.inscriptions.test(text,options):Promise.resolve(),
    setDirector:()=>{},
    directorInfo:()=>({plan:context.directorPlan,frame:context.directorFrame,preview:import.meta.env.DEV?(context.soloCharacter??(context.soloAt>=0&&performance.now()-context.soloAt<(previewSeconds(context.soloKind)+.7)*1000?GESTURES[context.soloKind]??null:null)):null}),
    soloDirector(gesture,character=null) {context.requestHandoff();context.soloKind=gesture;context.soloAt=performance.now();context.soloCharacter=character;context.signatureSolo=null;context.schedule();},
    soloSignature:()=>{},
    signatureInfo:()=>{
      const preview=context.signatureSolo!==null&&context.signatureSolo!=='none'&&performance.now()-context.signatureSoloAt<12000;
      return {kind:preview?context.signatureSolo!:context.signatureSolo==='none'?'none':context.signaturePlan?.kind??'none',preview,amount:context.u.uStorm.value.x,at:context.signaturePlan?.at??null};
    },
    soloHit:()=>{},
    hitInfo:()=>({plan:context.hitPlan,frame:context.hitFrame}),
    journeyInfo() {
      if(!context.story || context.storyItem!==context.bridge.getSnapshot().itemId)return null;
      const position=context.bridge.getSnapshot().positionSec,state=journeyAt(context.story,position);
      if(!state)return null;
      return {value:markerState(context.story,position).dropped?Math.min(.06,state.amount):state.amount,peakAt:context.story.peakAt??null,ending:state.ending};
    },
    markerInfo() {
      if(!context.story || context.storyItem!==context.bridge.getSnapshot().itemId) return null;
      const pos=context.bridge.getSnapshot().positionSec;
      const next=markerState(context.story,pos).next;
      return {next,countdown:next?Math.max(0,next.at-pos):0};
    },
    setMood(value) {
      context.moodOverride=value;
      if(!context.reduced()&&(context.story?.mood||context.storyItem?.startsWith('mix:')))context.glideTo(context.poseRoute,context.presentationClock());
      if(context.reduced()&&!context.frozen())context.renderNow();
      context.schedule();
    },
    setVariant(v) {
      context.variant = v;
      context.params = { ...VARIANTS[v].params };
      local.applyParams();
      context.host.dataset.variant = v;
      context.renderNow();
      context.schedule();
    },
    setParam(key, value) {
      const phaseChange=key==='driftSpeed'||key==='spinSpeed'||key==='ringTurnsPerItem'||key==='rippleSeconds';
      if(phaseChange)context.requestHandoff();
      context.params[key] = value;
      if(phaseChange)context.prepareMotion();
      local.applyParams();
      if (context.reduced() && !context.frozen()) context.renderNow();
    },
    params: () => context.params,
    refreshMusicData:local.refreshMusicData,
    setAtmosphereTechnique:()=>{},
    previewBackdrop:()=>{},
    setSurfaceRecipe:()=>{},
    setSeed(seed) {
      context.requestHandoff();
      local.seedOverride = seed;
      context.applySeed(context.bridge.getSnapshot().itemId);
      context.schedule();
    },
    renderNow:context.renderNow,
    surfaceProbe:()=>{},
    soloSurface:()=>{},
    inspect:undefined,
    destroy() {
      local.captureButton?.remove();removeEventListener('keydown',local.onMarkJump);
      local.ownersOverlay?.remove();context.arcStrip?.remove();if(local.ownersTimer)clearInterval(local.ownersTimer);
      context.destroyed = true;
      context.storyRequest++;
      if(import.meta.env.DEV)removeEventListener('stage:musicdata',local.onMusicData);
      local.stopPreparedStories();
      document.removeEventListener('stage:inscribe-title',local.onShowTitle);
      context.inscriptions.destroy();
      context.caption.remove();
      clearInterval(local.captionTimer);
      local.observer.disconnect();local.sizeObserver?.disconnect();
      cancelAnimationFrame(context.frame);
      local.unsubscribe.forEach((off) => off());
      document.removeEventListener("click", local.onToggle, true);
      document.removeEventListener("astro:page-load", local.controls);
      document.removeEventListener("visibilitychange", local.onVisibility);
      removeEventListener("resize", local.resize);
      removeEventListener("pointerdown",local.onDragStart);removeEventListener("pointerup",local.onDragEnd);removeEventListener("pointercancel",local.onDragEnd);document.documentElement.removeEventListener("pointerleave",local.onPointerLeave);removeEventListener("blur",local.onPointerLeave);removeEventListener("pointermove", local.onPointer);removeEventListener("pointerdown", local.onFirstTap);removeEventListener("deviceorientation", local.onTilt);
      context.canvas.removeEventListener("webglcontextlost", local.onLost);
      context.canvas.removeEventListener("webglcontextrestored", local.onRestored);
      context.disposeParticles();context.built.dispose();
      local.renderer.dispose();
      local.active = null;
    },
    ...local.devControls,
  };
}
