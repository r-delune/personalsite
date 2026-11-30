import type {StageController} from '../runtime.ts';
import type {StageUniforms,BuiltScene} from '../scene.ts';
import type {StageBridge} from '../../../lib/stage-bridge.ts';
import type {Storyboard,Character} from '../storyboard.ts';
import type {WebGLRenderer} from 'three';
import type {createInscriptionPlayer} from '../inscription-player.ts';
import type {prepareLookRoles} from '../look-pass.ts';
import type {Signature} from '../signatures.ts';
import {prepareHits,type HitPlan,type HitFrame} from '../section-hits.ts';
import {validSurfaceRecipe,type SurfaceRecipe} from '../surface-synth.ts';
import {JUMP_EVENTS,type JumpJournal} from '../jump-journal.ts';
import type {VisualSmoother} from '../smoothing.ts';
import type {tempoProfile,PhaseEnvelopes} from '../coupling.ts';
import type {SceneParams} from '../params.ts';

interface DevControlsInput {
  story:Storyboard | null;
  requestHandoff:() => void;
  bridge:StageBridge;
  particlePreview:Storyboard | null;
  reduced:() => boolean;
  renderNow:() => void;
  schedule:() => void;
  watchWeather:boolean;
  lifeEnabled:boolean;
  query:URLSearchParams;
  lookEnabled:boolean;
  host:HTMLElement;
  moonX:number;
  reconstruct:boolean;
  renderU:StageUniforms;
  built:BuiltScene;
  manualContinuity:boolean;
  frame:number;
  manualNow:number;
  step:(now:number,dt:number)=>boolean;
  cameraProbeOnly:boolean;
  draw:(dt?: number) => void;
  journal:JumpJournal | null;
  u:StageUniforms;
  commitControls:(dt: number) => void;
  hitFrame:HitFrame;
  startSurfaceExit:() => 0 | 0.8;
  surfaceFadeAt:number;
  surfaceClock:number;
  directorEnabled:boolean;
  signatureSolo:Signature|null;
  signatureSoloAt:number;
  soloKind:number;
  soloAt:number;
  soloCharacter:Character | null;
  smooth:VisualSmoother;
  soloHitPlan:HitPlan|null;
  soloHitAt:number;
  atmospherePreview:number | null;
  backdropPreview:{ amount: number; wind: number; size: number; snow: boolean; } | null;
  surfacePreview:SurfaceRecipe|null;
  probeMode:string | null;
  inscriptions:ReturnType<typeof createInscriptionPlayer>;
  surfaceSoloKind:number;
  surfaceMask:number;
  literalEarth:boolean;
  surfaceSoloAt:number;
  ringVariant:0 | 1 | 3 | 2;
  rolePlan:ReturnType<typeof prepareLookRoles>|null;
  debugReaders:Record<string, () => number> | null;
  fixedCamera:boolean;
  tempo:ReturnType<typeof tempoProfile>;
  breath:number;
  high:number;
  env:PhaseEnvelopes;
  params:SceneParams;
  renderer:WebGLRenderer;
}

/** Loaded only in development; getters retain the running stage and its native clock. */
export function createDevControls(input:DevControlsInput):Pick<StageController,'previewParticles'|'playWeatherLooks'|'previewLife'|'previewFaces'|'reviewLook'|'continuityReference'|'probePass'|'continuityFrame'|'setDirector'|'soloSignature'|'soloHit'|'setAtmosphereTechnique'|'previewBackdrop'|'setSurfaceRecipe'|'surfaceProbe'|'soloSurface'|'inspect'>{
  return {
    previewParticles(value){if(import.meta.env.DEV&&input.story){input.requestHandoff();const time=input.bridge.getSnapshot().positionSec;input.particlePreview={...input.story,sections:input.story.sections.map(s=>time>=s.start&&time<s.end?{...s,...value}:s)};if(input.reduced())input.renderNow();else input.schedule();}},
    playWeatherLooks(enabled){if(import.meta.env.DEV){const previewChanged=enabled&&!!input.particlePreview;if(enabled)input.particlePreview=null;if(input.watchWeather===enabled&&!previewChanged)return;input.requestHandoff();input.watchWeather=enabled;if(input.reduced())input.renderNow();else input.schedule();}},
    previewLife(enabled){if(import.meta.env.DEV){input.lifeEnabled=enabled;input.requestHandoff();if(input.reduced())input.renderNow();else input.schedule();}},
    previewFaces(settings){
      if(!import.meta.env.DEV)return;
      for(const key of ['face','face-b','face-mix','strength','scale','speed','depth','intensity','fold','warp','glow','noise','curl']){
        if(settings[key]!==undefined)input.query.set(key,settings[key]);
      }
      if(input.reduced())input.renderNow();else input.schedule();
    },
    reviewLook(enabled){
      if(!import.meta.env.DEV)throw Error('Development-only look comparison');
      input.lookEnabled=enabled;input.host.dataset.look=document.documentElement.dataset.look=enabled?'1':'0';
      input.moonX=-1;input.requestHandoff();input.reconstruct=true;input.schedule();
    },
    continuityReference(view){
      if(!import.meta.env.DEV)throw Error('Development-only camera compensation');
      const width=input.renderU.uViewport.value.x,height=input.renderU.uViewport.value.y,aspect=input.renderU.uAspect.value,cx=input.renderU.uCenter.value.x,cy=input.renderU.uCenter.value.y,radius=input.renderU.uRadius.value,px=input.renderU.uParallax.value.x,py=input.renderU.uParallax.value.y;
      try{input.renderU.uViewport.value.set(view.width,view.height);input.renderU.uAspect.value=view.width/view.height;input.renderU.uCenter.value.set(view.cx,view.cy);input.renderU.uRadius.value=view.radius;input.renderU.uParallax.value.set(0,0);return Array.from(input.built.motionReadback(undefined,true).pixels);}
      finally{input.renderU.uViewport.value.set(width,height);input.renderU.uAspect.value=aspect;input.renderU.uCenter.value.set(cx,cy);input.renderU.uRadius.value=radius;input.renderU.uParallax.value.set(px,py);}
    },
    async probePass(kind,rain,living){if(!import.meta.env.DEV)return null;const previousLiving=input.renderU.uLiving.value.x,previous=input.renderU.uBackdrop.value.x;if(living!==undefined)input.renderU.uLiving.value.x=living?1:0;if(rain!==undefined)input.renderU.uBackdrop.value.x=rain;try{return await input.built.probePass(kind);}finally{input.renderU.uBackdrop.value.x=previous;input.renderU.uLiving.value.x=previousLiving;}},
    continuityFrame(settings){
      if(!import.meta.env.DEV)throw Error('Development-only probe');
      input.manualContinuity=true;cancelAnimationFrame(input.frame);input.frame=0;input.manualNow+=settings.dt*1000;
      input.step(input.manualNow,settings.dt);
      if(settings.cameraOnly){input.cameraProbeOnly=true;try{input.draw(settings.dt);}finally{input.cameraProbeOnly=false;}return {x:input.renderU.uCenter.value.x,y:input.renderU.uCenter.value.y,r:input.renderU.uRadius.value,focus:input.renderU.uFocus.value,px:input.renderU.uParallax.value.x,py:input.renderU.uParallax.value.y};}
      if(settings.quality!==undefined){input.built.setQuality(settings.quality);input.journal?.event(JUMP_EVENTS.quality);}
      for(const [key,value] of Object.entries(settings.uniforms??{})){
        const entry=(input.u as any)[key];if(!entry)throw Error(`Unknown probe uniform ${key}`);
        if(Array.isArray(value))entry.value.fromArray(value);else entry.value=value;
      }
      if(settings.render!==false)input.draw(settings.dt);
      else input.commitControls(settings.dt);
      if(settings.readback===false){if(settings.render===false)input.built.update(settings.dt);return null;}
      const readback=input.built.motionReadback(settings.render===false?settings.dt:undefined);
      return {ids:readback.ids,pixels:Array.from(readback.pixels),camera:[input.renderU.uCenter.value.x,input.renderU.uCenter.value.y,input.renderU.uRadius.value],time:input.bridge.getSnapshot().positionSec,quality:input.built.drawQuality(),hit:input.hitFrame.age>=0&&input.hitFrame.age<1.6&&input.hitFrame.amp>0};
    },
    setDirector(enabled) {if(import.meta.env.DEV){input.requestHandoff();const exit=input.startSurfaceExit();input.surfaceFadeAt=input.surfaceClock+exit;input.directorEnabled=enabled;}},
    soloSignature(kind) {
      if(!import.meta.env.DEV)return;
      input.requestHandoff();
      input.signatureSolo=kind;input.signatureSoloAt=performance.now();input.soloKind=-1;input.soloAt=-1;input.soloCharacter=null;
      input.smooth.scalar('signature',0,0,0);input.u.uStorm.value.x=0;input.schedule();
    },
    soloHit(dir,amp) {if(!import.meta.env.DEV)return;input.soloHitPlan=prepareHits({...(input.story??{version:1,title:'',artist:'',bpm:null,palette:['#a9c5e5','#a080b5'],sections:[{start:0,end:10,energy:.5,dominant:'mid'}],shots:[{at:0,pose:0}]}),hits:[[1.2,Math.min(1,amp),dir,1,.8,0]]});input.soloHitAt=performance.now();input.schedule();},
    setAtmosphereTechnique(technique){if(import.meta.env.DEV&&(technique===null||Number.isInteger(technique)&&technique>=0&&technique<7)){input.atmospherePreview=technique;input.schedule();}},
    previewBackdrop(value){if(import.meta.env.DEV&&(value===null||[value.amount,value.wind,value.size].every(Number.isFinite)&&value.amount>=0&&value.amount<=1&&value.wind>=0&&value.wind<=1&&value.size>=.4&&value.size<=2&&typeof value.snow==='boolean')){input.backdropPreview=value;input.schedule();}},
    setSurfaceRecipe(recipe){if(import.meta.env.DEV&&(recipe===null||validSurfaceRecipe(recipe))){input.surfacePreview=recipe;input.schedule();}},
    surfaceProbe(mode) {if(import.meta.env.DEV){input.probeMode=mode;if(mode!=='earth+inscription')input.inscriptions.cancel();if(mode?.startsWith('earth'))input.built.ensureEarth();input.schedule();}},
    soloSurface(kind,mask=2,literal=false) {if(!import.meta.env.DEV)return;const exit=input.startSurfaceExit();input.surfaceSoloKind=kind;input.surfaceMask=mask;input.literalEarth=literal;input.surfaceSoloAt=performance.now()+exit*1000;if(kind===3)input.built.ensureEarth();input.schedule();},
    inspect: import.meta.env.DEV ? () => {const u=input.renderU;return ({
      look:{enabled:input.lookEnabled,rings:input.ringVariant,roles:input.rolePlan?.map(p=>({start:p.start,end:p.end,authored:p.authored,roles:p.roles})),lightDirection:input.renderU.uLightDir.value.toArray()},
      uniforms:input.debugReaders?Object.fromEntries(Object.entries(input.debugReaders).map(([key,read])=>[key,read()])):null,
      camera:{fixed:input.fixedCamera,center:input.renderU.uCenter.value.toArray(),radius:input.renderU.uRadius.value,orbit:input.renderU.uCameraOrbit.value.toArray(),cursor:input.renderU.uCursor.value.toArray()},
      inscription:{age:u.uInscription.value.x,count:u.uInscription.value.w,rect:u.uInscriptionRect.value.toArray(),active:input.inscriptions.active},
      tempo: { ...input.tempo },
      breath:input.breath, high:input.high,
      twinkleRate: 1.1 + (input.tempo.twinkleRate - 1.1) * input.env.coupling,
      sparkle: u.uSparkle.value / input.params.sparkle,
      rippleSeconds: u.uRipple.value.w,
      palette: [u.uAccent.value.getHexString(), u.uAccent2.value.getHexString()],
      light: u.uLightDir.value.toArray(),
      rim: u.uRimGain.value,
      faceGlow: u.uFaceGlow.value.toArray(),
      surfaceMood: u.uSurfaceMood.value.toArray(),
      atmosphere: u.uAtmoThick.value,
      surfaceShape:u.uSurfaceShape.value.toArray(),
      earthReady:u.uEarthReady.value,
      probe: input.built.probeStats(),
      geometries: input.renderer.info.memory.geometries,
      textures: input.renderer.info.memory.textures,
    });} : undefined,
  };
}
