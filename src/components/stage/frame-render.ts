import {applyTechniques} from './technique-runtime.ts';
import {phraseFrame,type PhraseFrame} from './phrase.ts';
import { applyCalmStage } from './calm-stage.ts';
import { composeControls } from './compositor.ts';
import {
approach
} from "./coupling.ts";
import { faceId } from "./faces.ts";
import { LOOK_RINGS } from './look-pass.ts';
import { modulationAt } from './modulation.ts';
import { sampleNativeFeatures } from './motion-timeline.ts';
import { sampleFaces } from './orchestration.ts';
import { lateLineFrame } from './quiet-skies.ts';
import { storyboardAt } from "./storyboard.ts";
import { THEME_SIGNATURES,themeAt } from './themes.ts';
import { sampleWeatherTimeline } from './weather-timeline.ts';

import type { RuntimeContext } from './runtime-context.ts';
import {createParticleRuntime} from './particle-runtime.ts';
import {improvEnvelope,improvPulseAt} from './improv.ts';
import {createRevealRuntime} from './reveal-runtime.ts';
import {sectionPulse} from './snow-story.ts';
import {createAlbumNarrative} from './album-narrative.ts';

/** frame render for one persistent stage session. */
export function createFrameRender(input:RuntimeContext) {
  const narrative=createAlbumNarrative();
  const phrase:PhraseFrame={beat:0,beatPhase:0,barPhase:0,pulse:0,accent:0,eclipse:0,rim:1,persp:0,beams:0,hole:0,texture:0};
  const particles=createParticleRuntime(input);
  const reveals=createRevealRuntime(input);
  input.disposeParticles=()=>{particles.dispose();reveals.dispose();};
  input.previewParticleTuning=particles.preview;
  function commitControls(dt:number){
    const scoreFace=import.meta.env.DEV&&(input.watchWeather||input.weatherLab)?sampleFaces(input.savedFaces,input.bridge.getSnapshot().positionSec,input.reduced()):null;
    const enabled=import.meta.env.DEV && input.query.has('face') && input.query.get('face')!=='off';
    input.u.uFaceEnabled.value=enabled?1:0;
    input.u.uFaceNoise.value=import.meta.env.DEV&&input.query.get('noise')==='1'?1:0;
    input.u.uCurlEnabled.value=import.meta.env.DEV&&input.query.get('curl')==='1'?1:0;
    if(enabled){
      input.u.uFace.value.set(faceId(input.query.get('face')),faceId(input.query.get('face-b')??input.query.get('face')),Math.max(0,Math.min(1,Number(input.query.get('face-mix')??0))),Math.max(0,Math.min(1,Number(input.query.get('strength')??.7))));
      input.u.uFaceMod.value.set(Number(input.query.get('fold'))||0,Math.max(0,Math.min(1,Number(input.query.get('warp')??.3))),0,Math.max(0,Math.min(1,Number(input.query.get('glow')??.3))));
      input.u.uFaceParams.value.set(Math.max(.3,Math.min(5,Number(input.query.get('scale')??2))),Math.max(0,Math.min(2,Number(input.query.get('speed')??1))),Math.max(0,Math.min(1,Number(input.query.get('depth')??.5))),Math.max(0,Math.min(1,Number(input.query.get('intensity')??.5))));
      input.u.uFaceClock.value=input.reduced()?0:input.u.uFlow.value;
    }
    if(scoreFace&&!input.query.has('face')){
      input.u.uFaceEnabled.value=1;input.u.uFace.value.set(scoreFace.a,scoreFace.b,input.reduced()?1:scoreFace.mix,scoreFace.strength);
      input.u.uFaceMod.value.set(scoreFace.fold,.3,scoreFace.lead===1?.35:-.35,.3);input.u.uFaceParams.value.set(2,1,.5,.5);input.u.uFaceClock.value=input.reduced()?0:input.bridge.getSnapshot().positionSec*.12;
    }
    if(input.story?.albumArc){const arc=input.story.albumArc;input.u.uFace.value.w+=(arc.entry[4]-input.u.uFace.value.w)*input.albumBoundary.opening;input.u.uFace.value.w+=(arc.exit[4]-input.u.uFace.value.w)*input.albumBoundary.closing;input.u.uFaceMod.value.w=Math.min(1,input.u.uFaceMod.value.w+.06*input.albumVars.wetness);}
    const p=input.composition.phases;
    p.spin=input.u.uSpin.value;p.drift=input.u.uDrift.value;p.twinkle=input.u.uTwinkle.value;p.flow=input.u.uFlow.value;p.pulse=input.u.uPulse.value;p.life=input.u.uLifeTime.value;p.orbit=input.u.uOrbit.value;
    input.composition.lifeFloor=input.lifeEnabled&&!input.reduced();
    composeControls(input.u,input.renderU,input.composition,input.controlsDraft.copy);
    if(input.weatherLab&&!document.body.classList.contains('watching')&&!input.fixedCamera){input.renderU.uCenter.value.set(input.mobile?0:.45,input.mobile?.4:.06);input.renderU.uRadius.value=input.mobile?Math.min(.65,input.renderU.uAspect.value*.72):.65;}
    if(input.weatherLab&&!input.bridge.getSnapshot().itemId)input.renderU.uLook.value.set(1,1,1,3);
    input.stageHandoff.apply(dt);
    if(input.weatherDrive){
      const snap=input.bridge.getSnapshot(),f=input.motionTimeline?.hasAnalysis?sampleNativeFeatures(input.motionTimeline,snap.positionSec,input.nativeFeatures):input.bridge.getFeatures();
      const weatherMusic={time:snap.positionSec,playing:snap.phase==='playing',energy:f.energy,low:f.low,mid:f.mid,high:f.high,build:input.sectionLookFrame.build,breakdown:!!input.story?.sections[input.sectionLookFrame.index]?.break,marker:input.renderU.uMarker.value.y>.1?1:0,beat:input.renderU.uBeat.value.w};
      input.renderU.uWeatherMix.value=0;
      if(input.watchWeather){
        const sample=sampleWeatherTimeline(input.savedWeather,snap.positionSec,input.reduced());
        // Analytic streaks and lens effects are workbench-only. Migrated song
        // rain is a separate particle state, never a full-screen overlay.
        if(!input.weatherLab){sample.from={...sample.from,rain:'off'};sample.to={...sample.to,rain:'off'};}
        if(input.story?.albumArc){const arc=input.story.albumArc;let mist=Math.max(sample.to.mist,input.albumVars.haze*.3);mist+=(arc.entry[1]-mist)*input.albumBoundary.opening;mist+=(arc.exit[1]-mist)*input.albumBoundary.closing;sample.from={...sample.from,mist};sample.to={...sample.to,mist};}
        input.weatherSecond.uLightDir.value.copy(input.renderU.uLightDir.value);input.weatherSecond.uEclipse.value.copy(input.renderU.uEclipse.value);
        input.weatherDrive.configure(input.reduced()?sample.to:sample.from);input.weatherDrive.frame(input.renderU,dt,input.reduced(),input.mobile,weatherMusic);
        input.weatherLightA.copy(input.renderU.uLightDir.value);input.weatherEclipseA.copy(input.renderU.uEclipse.value);
        input.weatherDrive.configure(sample.to);input.weatherDrive.frame(input.weatherSecond,0,input.reduced(),input.mobile,weatherMusic);
        if(!input.story?.progressionLooks){
        const growth=lateLineFrame((input.story?.sections??[]).map(s=>{const w=input.savedWeather.findLast(w=>w.at<=s.start);return {at:s.start,on:!!w?.value&&w.value.lines!=='off'};}),snap.positionSec,input.story?.sections.at(-1)?.end??snap.durationSec??0);
        for(const layer of [input.renderU.uOutflow.value,input.renderU.uOutflowB.value]){
          layer[0].y=growth.density;layer[1].y*=growth.speed;layer[1].z*=growth.speed;
          layer[2].y=growth.reach;
          layer[3].set(layer[3].x,1,growth.gain,0);
        }
        }
        const blend=input.reduced()?1:sample.mix;input.renderU.uWeatherMix.value=blend;
        input.renderU.uLightDir.value.copy(input.weatherLightA).lerp(input.weatherSecond.uLightDir.value,blend).normalize();input.renderU.uEclipse.value.copy(input.weatherEclipseA).lerp(input.weatherSecond.uEclipse.value,blend);
      }else input.weatherDrive.frame(input.renderU,dt,input.reduced(),input.mobile,weatherMusic);
    }
  }

  function draw(dt=0) {
    input.built.setBloom(!input.mobile && !input.reduced());
    if(import.meta.env.DEV && input.probeMode!==null) {
      const m=input.probeMode;
      input.u.uCenter.value.set(0,0);input.u.uRadius.value=.72;input.u.uSpin.value=.4;
      input.u.uFlow.value=2;input.u.uTwinkle.value=2;input.u.uLifeTime.value=2;
      input.u.uFaceGlow.value.set(m==='base'?0:.7,0);
      input.u.uSurfaceMood.value.set(m==='amber'?1:0,m.startsWith('earth')?1:0,m.startsWith('complement')?1:0,m==='base'?0:1);
      input.u.uWeather.value.x=m==='earth+hit'?1:0;
      input.u.uMarker.value.y=m==='earth+hit'?1:0;
      input.u.uStorm.value.set(m==='storm+glow'?1:0,1,0,4);
      if(m==='seam'){input.u.uMarker.value.z=1.37;input.u.uWave.value=1;}
      input.u.uSurfaceShape.value.set(m.includes('seed')?0:m.includes('band')?1:2,1,input.mobile||m==='earth-points'?0:1,m==='earth-literal'?1:0);
      if(m==='earth+hit'){input.u.uRimGain.value=1.65;input.u.uSparkle.value=input.params.sparkle*1.95;}
      if(m==='earth+inscription'){input.u.uInscription.value.x=1;input.u.uInscription.value.w=Math.max(1,input.u.uInscription.value.w);}
    }
    input.commitControls(dt);input.applyDevices();input.applyAlbumLight();
    const snap=input.bridge.getSnapshot();
    const moment=input.story?.colourMoments?.[input.sectionLookFrame.index]??0;input.renderU.uColourMoment.value=moment;
    themeAt(input.story?.albumArc?input.story.themes:undefined,input.story?.sections??input.emptyThemeSections,snap.positionSec,input.themeFrame);
    input.renderU.uTheme.value.set(input.themeFrame.id,input.reduced()?0:input.themeFrame.amount*(.6+.4*(input.story?.intensity??1)),input.reduced()?0:snap.positionSec,input.story?.intensity??1);
    if(input.themeFrame.id&&input.themeFrame.amount){const signature=THEME_SIGNATURES[input.themeFrame.id-1],colours=input.themeColours[input.themeFrame.id-1],amount=signature.mix*input.themeFrame.amount*(.6+.4*(input.story?.intensity??1));input.renderU.uAccent.value.lerp(colours[0],amount);input.renderU.uAccent2.value.lerp(colours[1],amount);for(let i=0;i<4;i++)input.renderU.uParticlePalette.value[i].lerp(colours[Math.floor(i/2)],amount);input.renderU.uColourMoment.value=1;}
    // Any cloud wash (technique 1) swells and fades within twelve seconds of its section starting.
    {const s=input.bridge.getSnapshot(),index=input.story?storyboardAt(input.story,s.positionSec).section:0,start=input.story?input.story.sections[index]?.start??0:0,age=s.positionSec-start,peak=!!input.story&&(input.sectionRoles[index]===1||input.story.sections[index]?.act==='peak'),swell=input.reduced()||!peak?0:Math.min(1,Math.max(0,age/4))*(1-Math.min(1,Math.max(0,(age-8)/4)));input.renderU.uCloudGain.value=swell*swell*(3-2*swell);} // only peaks get a sky swell: rare, never a mist
    if(input.surfacePreview){const r=input.surfacePreview;input.renderU.uSynth.value.set(r[0],r[1],r[5],1);input.renderU.uSynthParams.value.set(r[2],r[3],r[4],0);input.renderU.uPrivateStage.value=1;input.renderU.uAtmosphere.value.set(5,.3,0,performance.now()/1000);}

    if(import.meta.env.DEV&&input.atmospherePreview!==null){input.renderU.uPrivateStage.value=1;input.renderU.uAtmosphere.value.x=input.atmospherePreview;}
    input.renderU.uRainDropSize.value=1;
    if(import.meta.env.DEV&&input.backdropPreview){input.renderU.uBackdrop.value.set(input.backdropPreview.amount,input.backdropPreview.wind,input.backdropPreview.snow?1:0,input.reduced()?1:0);input.renderU.uRainDropSize.value=input.backdropPreview.size;input.renderU.uRainLab.value[0].x=0;input.renderU.uRainLabB.value[0].x=0;}
    {const s=input.bridge.getSnapshot(),target=input.renderU.uBackdrop.value.x,next=approach(input.backdropRain,target,dt,3),continuous=s.itemId===input.rainItem&&s.positionSec>=input.rainAt&&s.positionSec-input.rainAt<.5;input.backdropRain=input.story?.albumArc?.rising&&continuous?Math.max(input.backdropRain,next):next;input.renderU.uBackdrop.value.x=input.backdropRain;input.rainAt=s.positionSec;input.rainItem=s.itemId;}
    {const snap=input.bridge.getSnapshot(),i=input.story?storyboardAt(input.story,snap.positionSec).section:0,section=input.story?.sections[i],role=input.sectionRoles[i]??0,quiet=!!section?.break;
      modulationAt(input.modulationPlan,snap.positionSec,role,0,input.modulationBus,input.reduced()||quiet);
      const depth=input.reduced()?0:quiet?.12:role===1?.8:.4,speed=quiet?.12:role===1?1.4:.45;
      if(snap.phase==='playing'&&!input.reduced())input.livingClock+=dt*speed;
      input.renderU.uLiving.value.set(input.reduced()?0:1,input.livingClock,role===1?1:0,depth);
      input.renderU.uLivingPulse.value.set(input.modulationBus.kick,input.modulationBus.bass,input.modulationBus.hats,input.modulationBus.pads);input.renderU.uLivingDetail.value.set(input.modulationBus.lead,input.hitFrame.age,input.hitFrame.amp,input.modulationBus.energy);
    }
    if(!input.story?.albumArc && !(input.story?.improv&&snap.ui==='storyboard') && !(import.meta.env.DEV&&(input.surfacePreview||input.atmospherePreview!==null||input.backdropPreview||input.particlePreview))){
      applyCalmStage(input.renderU);
      modulationAt(input.modulationPlan,snap.positionSec,0,0,input.modulationBus,input.reduced());
      input.renderU.uModulation.value.set(input.modulationBus.kick*.2,input.modulationBus.bass*.2,input.modulationBus.pads*.2,input.modulationBus.hats*.2);
    }
    input.applyCamera(dt);
    const narrativeActive=snap.ui==='storyboard'||snap.route==='listen';
    const album=narrative.sample(narrativeActive?input.story:null,snap.positionSec,input.reduced(),narrativeActive&&input.bridge.getItemMeta()?.experience==='audiovisual');
    input.renderU.uSnowWorld.value=narrativeActive&&input.story?.worldKind==='snow'&&input.story.farGlobe===true?1:0; // Brian (1 Dec): no second globe unless explicitly turned on
    input.renderU.uBodyFormation.value=album.body;
    input.host.dataset.albumAssembly=String(album.assembly);input.host.dataset.albumFade=album.fade.toFixed(4);
    input.host.dataset.albumCarry=String(album.carried);
    const improv=input.story?.improv&&snap.ui==='storyboard';
    input.built.composite.uniforms.uStoryFade.value=improv&&!input.reduced()?improvEnvelope(snap.positionSec,input.story!.sections.at(-1)!.end):album.fade;
    if(improv&&!input.reduced())input.renderU.uRadius.value*=1+.004*improvPulseAt(input.story!,snap.positionSec);
    const pulse=input.story&&!input.reduced()&&narrativeActive?sectionPulse(input.story,snap.positionSec):0;
    input.renderU.uRadius.value*=1+.006*pulse;input.renderU.uRimGain.value*=1+.07*pulse;
    input.host.dataset.sectionPulse=pulse.toFixed(4);
    applyTechniques(input);
    // Phrase clock (Brian, 1 Dec): bar-grid light phases, the beat arc, beams and the black hole.
    {const ph=narrativeActive&&!input.reduced()?phraseFrame(input.story,snap.positionSec,phrase):null,u=input.renderU;
      if(ph){u.uBeat.value.set(ph.barPhase,ph.beatPhase,ph.pulse,ph.accent);u.uEclipse.value.x=Math.max(u.uEclipse.value.x,ph.eclipse);u.uRimGain.value*=ph.rim;
        u.uBeams.value.set(ph.beams,ph.beat,ph.texture,0);if(ph.hole>0){u.uPrivateStage.value=1;u.uAtmosphere.value.z=Math.max(u.uAtmosphere.value.z,ph.hole);}
        input.host.dataset.phrase=`${ph.beat.toFixed(2)},${ph.eclipse.toFixed(2)},${ph.rim.toFixed(2)},${ph.persp.toFixed(2)},${ph.hole.toFixed(2)},${ph.texture.toFixed(2)}`;}
      else u.uBeams.value.set(0,0,0,0);}
    reveals.update();
    particles.update();
    if(input.story?.particleCues&&!input.mobile)input.built.setQuality(Math.min(input.governor.quality,.24));
    if(input.cameraProbeOnly)input.built.update(dt);else input.built.render(dt);
    if(import.meta.env.DEV&&document.getElementById('locator-timing')){
      const native=input.bridge.getSnapshot();
      const section=input.story?.sections[input.sectionLookFrame.index];
      document.dispatchEvent(new CustomEvent('stage:locator-frame',{detail:{itemId:native.itemId,time:native.positionSec,at:section?.start??0,modulation:input.modulationBus,blend:input.sectionLookFrame.blend,stable:!input.handoff.active,weatherBlend:input.renderU.uWeatherMix.value,arcBlend:input.arcFrame.blend,reduced:input.reduced()}}));
    }
    input.stageHandoff.markRendered(input.bridge.getSnapshot().positionSec);
    if(input.journal&&input.screenshots){
      input.journalDelta=dt;input.journal.record();
      const shot=input.screenshots[input.screenshotIndex];
      if(shot.width!==input.canvas!.width||shot.height!==input.canvas!.height){shot.width=input.canvas!.width;shot.height=input.canvas!.height;}
      shot.getContext('2d')!.drawImage(input.canvas!,0,0);
      if(input.capturePending){
        const blob=new Blob([JSON.stringify({journal:input.captureJournal,itemId:input.captureItem,markedAt:input.captureNativeTime,afterAt:input.bridge.getSnapshot().positionSec,afterItemId:input.bridge.getSnapshot().itemId,screenshots:{before:input.captureBefore,after:shot.toDataURL('image/png')}})],{type:'application/json'});
        const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`jump-${Date.now()}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);input.capturePending=false;
      }
      input.screenshotIndex=1-input.screenshotIndex;
    }
    input.publishMoon();
    input.stats.gpuMs=input.built.gpuMs();
    input.stats.particles=Math.round((input.built.counts.surface+input.built.counts.dust+input.built.counts.ring)*input.built.drawQuality());
    if(import.meta.env.DEV) {
      const u=input.renderU;
      input.host!.dataset.fps=input.stats.fps.toFixed(1);
      input.host!.dataset.gpuMs=input.stats.gpuMs?.toFixed(2)||"unavailable";
      input.host!.dataset.quality=String(input.governor.quality);
      input.host!.dataset.drawQuality=String(input.built.drawQuality());
      input.host!.dataset.qualityFade=u.uQualityFade.value.toArray().map(n=>n.toFixed(3)).join(",");
      input.host!.dataset.colourFront=u.uColourFront.value.toFixed(3);
      input.host!.dataset.cullDensity=u.uCullDensity.value.toFixed(3);
      input.host!.dataset.dpr=String(input.dpr);
      input.host!.dataset.particles=String(input.stats.particles);
      input.host!.dataset.pose=input.poseRoute;
      input.host!.dataset.palette=u.uAccent.value.getHexString()+","+u.uAccent2.value.getHexString();
      input.host!.dataset.journey=u.uJourney.value.x.toFixed(3);
      input.host!.dataset.colour=u.uColour.value.toFixed(3);
      input.host!.dataset.radius=input.renderU.uRadius.value.toFixed(3);
      input.host!.dataset.density=u.uDensity.value.toFixed(3);
      input.host!.dataset.marker=u.uMarker.value.toArray().map(n=>n.toFixed(3)).join(",");
      input.host!.dataset.storyItem=input.storyItem??'';
      input.host!.dataset.cueCount=String(input.story?.markers?.length??0);
      input.host!.dataset.arcRung=input.arcFrame.active?String(input.arcFrame.rung):'off';
      input.host!.dataset.renderedTime=input.stageHandoff.renderedTime.toFixed(6);
      input.host!.dataset.requestedTime=input.bridge.getSnapshot().positionSec.toFixed(6);
      input.host!.dataset.sampledSection=String(input.sectionLookFrame.index);
      input.host!.dataset.handoff=`${input.handoff.active?1:0},${input.handoff.holdOld?1:0},${input.handoff.alpha.toFixed(3)}`;
      input.host!.dataset.pausedHold=String(input.env.hold);
      input.host!.dataset.sectionLook=u.uSectionLook.value.toArray().map(n=>n.toFixed(3)).join(',');
      input.host!.dataset.buildProgress=(input.sectionLooks?input.sectionLookFrame.build:-1).toFixed(3);
      input.host!.dataset.organic=u.uOrganic.value.toArray().map(n=>n.toFixed(3)).join(',');
      input.host!.dataset.inscriptionRect=u.uInscriptionRect.value.toArray().map(n=>n.toFixed(1)).join(',');
      input.host!.dataset.inscription=u.uInscription.value.toArray().map(n=>n.toFixed(2)).join(',');
      input.host!.dataset.hitStrike=input.hitFrame.strike.toFixed(3);
      input.host!.dataset.gesture=u.uGesture.value.toArray().map(n=>n.toFixed(3)).join(',');
      input.host!.dataset.exposure=input.built.composite.uniforms.uExposure.value.toFixed(3);
      input.host!.dataset.mood=input.activeMood() ? input.moodOverride ?? input.story?.mood ?? "dusk" : "none";
      input.host!.dataset.instrumentSource=input.instrumentLayers?.source ?? 'score';
      input.host!.dataset.instruments=u.uInstruments.value.toArray().map(n=>n.toFixed(3)).join(',');
      input.host!.dataset.layerMix=u.uLayerTexture.value.z.toFixed(3);
      input.host!.dataset.rim=u.uRimGain.value.toFixed(4);
      input.host!.dataset.atmosphere=u.uAtmoThick.value.toFixed(4);
      input.host!.dataset.peak=u.uJourney.value.y.toFixed(4);
      input.host!.dataset.beatSource=input.instrumentLayers ? 'layers' : (input.bridge.getScoreWindow(0,0)?.onsets ? 'onsets' : input.story?.bpm ? 'metadata' : 'score');
      input.host!.dataset.rhythm=u.uBeat.value.toArray().map(n=>n.toFixed(3)).join(',');
      input.host!.dataset.onsets=u.uOnsets.value.map(e=>e.toArray().map(n=>n.toFixed(3)).join(',')).join(';');
      input.host!.dataset.face=input.renderU.uFace.value.toArray().map(n=>n.toFixed(2)).join(',')+'|'+input.renderU.uFaceEnabled.value;input.host!.dataset.device=input.renderU.uDevice.value.toArray().map(n=>n.toFixed(2)).join(',');input.host!.dataset.shock=input.renderU.uShock.value.toArray().slice(0,2).map(n=>n.toFixed(2)).join(',');
      input.host!.dataset.bands=u.uBands.value.toArray().map(n=>n.toFixed(3)).join(",");
    }
    input.frames++;
    input.host!.dataset.frames = String(input.frames);
    input.stats.frames = input.frames;
  }

  function publishMoon() {
    const u=input.renderU;
    const w=u.uViewport.value.x,h=u.uViewport.value.y;
    const x=((u.uCenter.value.x+u.uParallax.value.x*.25)/u.uAspect.value+1)*w/2,y=(1-u.uCenter.value.y-u.uParallax.value.y*.25)*h/2,r=u.uRadius.value*h/2;
    if(Math.abs(x-input.moonX)+Math.abs(y-input.moonY)+Math.abs(r-input.moonR)<.5)return;
    input.moonX=x;input.moonY=y;input.moonR=r;
    input.rootStyle.setProperty('--moon-x',`${x.toFixed(1)}px`);input.rootStyle.setProperty('--moon-y',`${y.toFixed(1)}px`);input.rootStyle.setProperty('--moon-r',`${r.toFixed(1)}px`);
    input.rootStyle.setProperty('--orbit-scale',String(input.lookEnabled?LOOK_RINGS.playhead:1.18));
    input.rootStyle.setProperty('--orbit-squash',String(input.lookEnabled?LOOK_RINGS.squash:1));
    input.rootStyle.setProperty('--orbit-tilt',`${input.lookEnabled?-LOOK_RINGS.tilt:0}rad`);
  }

  return {commitControls,draw,publishMoon};
}
