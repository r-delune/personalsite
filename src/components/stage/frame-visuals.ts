import type { StageBridge,StageSnapshot } from "../../lib/stage-bridge";
import {
approach,
beatGrid,
easeInOut,
mixPose,
musicalGains,
poseFor,
rippleBudget,
type Phase
} from "./coupling.ts";
import { applyDirector } from './director-apply.ts';
import { directorStructure,previewSurface } from './director.ts';
import { eclipseAt } from './eclipse.ts';
import { emberAt,emberColour } from './ember.ts';
import { openerLight,sampleLife } from './first-impression.ts';
import { flaresAt,tripAt } from './flares.ts';
import { journeyAt,journeyPose } from "./journey.ts";
import { LayerEnvelopes } from "./layers.ts";
import { lookFraming,sampleLookRoles } from './look-pass.ts';
import { MOODS,type MixMood } from "./moods.ts";
import { CAPS } from "./params.ts";
import { sectionLookAt } from './section-look.ts';
import { prepareShocks,shockAt } from './shockwave.ts';
import { isListeningSurface,markerState,type Marker } from "./storyboard.ts";

import type { RuntimeContext } from './runtime-context.ts';

/** frame visuals for one persistent stage session. */
export function createFrameVisuals(input:RuntimeContext) {
  function applyFrameVisuals(journey:ReturnType<typeof journeyAt>,c:number,cameraNow:number,structure:ReturnType<typeof markerState>|ReturnType<typeof directorStructure>|null,amount:number | null,peakBloom:number,sectionLook:ReturnType<typeof sectionLookAt>|null,snap:StageSnapshot,storyMode:boolean,anticipation:number,bloom:number,layer:LayerEnvelopes["values"],layerMix:number,dt:number,gains:ReturnType<typeof musicalGains>,phase:Phase,mood:(typeof MOODS)[MixMood]|null,hit:Marker | null,directing:boolean,now:number,features:ReturnType<StageBridge["getFeatures"]>) {
    // ---- uniforms
    // The compositor also uses this pose for idle home, without a journey.
    // Refresh it every frame so first paint and viewport changes use the
    // responsive home radius rather than the scratch pose's default of 1.
    poseFor('home',input.width/Math.max(1,input.height),input.homePose);
    let framing=input.pose;
    if(journey&&!input.reduced()) {
      framing=journeyPose(input.homePose,input.cameraJourney,input.cameraDrop,journey.ending,input.musicalPose);
      // Preserve the long journey reveal while allowing each section's
      // selected view to steer it; a whisper barely moves the camera.
      mixPose(framing,input.pose,.28*input.cameraStrength*(1-journey.ending)*c,input.shotPose);
      framing=input.shotPose;
    }
    const nextCameraMode = !!journey && !input.reduced();
    if (nextCameraMode !== input.cameraMode) {
      input.cameraMode = nextCameraMode;
      input.cameraFrom.cx = input.u.uCenter.value.x; input.cameraFrom.cy = input.u.uCenter.value.y;
      input.cameraFrom.r = input.u.uRadius.value; input.cameraFrom.calm = input.u.uCalm.value;
      input.cameraTransition = cameraNow;
    }
    if (input.cameraTransition >= 0) {
      const elapsed = (cameraNow-input.cameraTransition)/500;
      mixPose(input.cameraFrom,framing,easeInOut(elapsed),input.cameraBlend);
      framing = input.cameraBlend;
      if (elapsed >= 1) input.cameraTransition = -1;
    }
    if(input.fixedCamera)framing=input.homePose;
    input.u.uCenter.value.set(framing.cx + (!input.fixedCamera && !input.reduced() && structure ? Math.sin(input.markerAngle*.7)*.07*(1-(journey?.ending ?? 0)) : 0), framing.cy);
    input.u.uRadius.value = framing.r * (input.fixedCamera || input.reduced() || journey ? 1 : input.markerScale);
    input.u.uJourney.value.set(amount ?? 0,peakBloom,amount===null?0:(1/3+2/3*amount)*c,journey?1:0);
    input.u.uProgressionFlip.value=sectionLook?.flip??0;
    input.u.uSectionLook.value.set(sectionLook&&!input.reduced()?sectionLook.phase:0,!input.reduced()?(input.arcFrame.active?input.arcFrame.stream:sectionLook?.stream??0):0,sectionLook?.glow??0,sectionLook?1:0);
    if(sectionLook&&sectionLook.build>=0&&!input.reduced()){input.u.uSparkle.value*=1+.1*sectionLook.build;input.built.composite.uniforms.uExposure.value*=1-.1*sectionLook.build;}
    input.u.uOrganic.value.set(sectionLook?.background??0,input.reduced()?0:snap.positionSec);
    let lookRung=5;
    if(input.arcFrame.active&&input.story){const i=sectionLook?.index??0,section=input.story.sections[i],previous=input.story.sections[Math.max(0,i-1)],q=i?(sectionLook?.blend??input.arcFrame.blend):1;lookRung=(previous.rung??1)*(1-q)+(section.rung??1)*q;}
    input.u.uLook.value.set(input.lookEnabled?1:0,input.ringVariant,input.arcFrame.active?input.arcFrame.light:1,lookRung);
    input.u.uFlowEnabled.value=input.flowEnabled&&input.lookEnabled?1:0;
    input.u.uFlowRate.value=input.flowEnabled&&input.lookEnabled?input.flowFrame.rate:0;
    input.u.uFlowOctaves.value=input.mobile||input.governor.quality<.5?3:5;
    {
      // Ember strength opens with the rung (authored tracks without an arc sit at rung 5) and
      // is quieter on browse pages. Native time only, so seeks and pauses reconstruct it.
      const eg=beatGrid(input.story?.bpm ?? input.bridge.getItemMeta()?.bpm, input.story?.beatStartAtSec ?? input.bridge.getItemMeta()?.beatStartAtSec, snap.positionSec);
      const rungOpen=Math.max(0,Math.min(1,(lookRung-1)/4)),listening=isListeningSurface(snap.ui,snap.route)?1:.4;
      emberAt(input.emberEnabled&&input.lookEnabled?input.emberPlan:null,snap.positionSec,eg.bar,eg.barIndex,(.45+.55*rungOpen)*listening,input.reduced(),input.emberFrame);
      input.u.uEmber.value.set(input.emberFrame.amount,input.emberFrame.level,input.emberFrame.breath,input.emberFrame.warmth);
      if(input.emberFrame.amount>0)emberColour(input.u.uLookRoles.value[2],input.emberPull,input.emberFrame.warmth,input.u.uEmberColour.value);
      // Flares: burst slots and trip are pure functions of native time; reduced motion keeps the hot spots only.
      const flaring=input.flaresEnabled&&input.lookEnabled&&!!input.flarePlan;
      flaresAt(flaring?input.flarePlan:null,snap.positionSec,input.flareA,input.flareB);
      for(let i=0;i<12;i++){input.u.uFlareA.value[i].fromArray(input.flareA,i*4);input.u.uFlareB.value[i].fromArray(input.flareB,i*4);}
      input.u.uFlare.value.set(flaring&&!input.reduced()?1:0,flaring?tripAt(input.flarePlan,snap.positionSec):0,listening,flaring?1:0);
    }
    if(input.lookEnabled&&input.rolePlan){
      const i=sectionLook?.index??0,blend=sectionLook?.blend??1;
      sampleLookRoles(input.rolePlan,i,sectionLook?.paletteBlend??blend,input.u.uLookRoles.value,input.arcFrame.minor);
    }
    lookFraming(input.lookEnabled&&input.query.get('framing')!=='centre'?input.story:null,snap.positionSec,input.releaseSide,input.mobile,input.reduced(),input.lookCamera);
    const authoredPose=!!input.story?.sections[input.sectionLookFrame.index]?.look||input.story?.arc?.source==='reviewed'||input.story?.arc?.source==='locators';
    input.composition.persistent.preservePose=input.lookEnabled&&storyMode&&authoredPose;
    input.composition.persistent.lookCamera=null;
    if(input.lookEnabled&&storyMode&&!input.fixedCamera&&!authoredPose){
      poseFor('storyboard-0',input.width/Math.max(1,input.height),input.lookBasePose);
      input.lookTarget.radius=input.lookBasePose.r*input.lookCamera.scale;
      input.lookTarget.x=input.lookBasePose.cx+input.lookCamera.x/.20*(input.width/Math.max(1,input.height))/3;input.lookTarget.y=input.lookBasePose.cy;
      input.composition.persistent.lookCamera=input.lookTarget;
    }
    input.u.uMarker.value.set(anticipation,Math.max(bloom,peakBloom),input.visualLayers,input.visualDrop);
    input.u.uInstruments.value.set(layer.bass,layer.drums,layer.pads,layer.lead);
    input.u.uLayerTexture.value.set(layer.air,layer.brightness,input.reduced()?0:layerMix*c,0);
    input.layerEnvelopes.events.forEach((event,i)=>input.u.uOnsets.value[i].set(event.age,event.strength*(input.reduced()?0:layerMix*c),event.seed,0));
    if(input.story?.devices&&storyMode&&input.storyItem===snap.itemId){
      if(input.shockStory!==input.story||input.shockLayers!==input.instrumentLayers){input.shockStory=input.story;input.shockLayers=input.instrumentLayers;input.shockPlan=prepareShocks(input.instrumentLayers,input.story.sections,input.story.moments??[],{scale:input.story.intensity??1});}
      shockAt(input.shockPlan,snap.positionSec,input.reduced(),input.shockFrame);input.u.uShock.value.set(input.shockFrame.age,input.shockFrame.strength,0,0);
    }else input.u.uShock.value.set(-1,0,0,0);
    input.u.uCalm.value = input.pose.calm;
    input.u.uMotion.value = input.pose.calm;
    input.u.uLifeTime.value=input.life;
    input.u.uParticleMode.value=storyMode?1:0;
    const enteringBand=input.visualDrop>.99?0:structure?.band==='low'?1:structure?.band==='mid'?2:structure?.band==='high'?3:0;
    if(input.reconstruct)input.u.uBandTint.value.x=enteringBand;
    const tintStrength = input.smooth.scalar("bandStrength", enteringBand === input.u.uBandTint.value.x ? 1 : 0, dt, .18);
    if (tintStrength < .03) input.u.uBandTint.value.x = enteringBand;
    input.u.uBandTint.value.set(input.u.uBandTint.value.x, tintStrength * (enteringBand ? .65*input.shiftEnvelope*(1-input.visualDrop)*input.env.colour*(journey?Math.min(1,(amount ?? 0)*4):1) : 0),0,0);
    sampleLife(input.lifeEnabled?input.lifePlan:null,snap.positionSec,input.reduced(),input.lifeFrame);
    input.u.uSpin.value = input.spin+input.lifeFrame.spin;
    input.u.uDrift.value = input.drift;
    input.u.uTwinkle.value = input.twinkle;
    input.u.uDisturb.value = input.disturb;
    input.u.uRimGain.value = Math.min(1 + CAPS.rim - .12 * input.presence.pulse, gains.rim * (1 + 0.04 * input.env.inhale) + anticipation*.04);
    input.u.uDensity.value = gains.density * (input.reduced()?1:sectionLook?.density??1);
    input.u.uSparkle.value = input.params.sparkle * gains.sparkle;
    input.u.uAtmoThick.value = input.params.atmoThickness * gains.atmosphere;
    input.u.uEdge.value = gains.edge;
    input.u.uColour.value = journey ? input.env.colour*input.colourMix : input.env.colour * (structure ? (.06*input.visualDrop+Math.min(1,.65+.09*input.visualLayers)*(1-input.visualDrop)) : 1);
    input.u.uDim.value = input.env.dim;
    input.u.uOrbit.value = input.orbit;
    input.u.uFlow.value = input.flow;
    input.u.uPulse.value = input.pulse % 1024;
    input.u.uWave.value = 1 + CAPS.texture * Math.min(1, Math.max(0, input.breath*(1-layerMix)+layer.bass*layerMix)) * c;
    input.u.uRipple.value.x = input.rippleAge;
    input.u.uRipple.value.z = input.rippleAge >= 0 ? input.params.rippleStrength * input.rippleStrength * (journey?1/3+2/3*(amount ?? 0):1) : 0;
    const grid = beatGrid(input.story?.bpm ?? input.bridge.getItemMeta()?.bpm, input.story?.beatStartAtSec ?? input.bridge.getItemMeta()?.beatStartAtSec, snap.positionSec);
    const rhythmScore = input.macro ? input.bridge.getScoreWindow(Math.max(0, snap.positionSec - 1), snap.positionSec) : null;
    const detectedOnset = input.layerEnvelopes.events.reduce((v, e) => Math.max(v, e.age >= 0 ? e.strength * Math.exp(-e.age / .16) : 0), 0);
    const beatBpm = input.instrumentLayers?.beat.bpm ?? input.story?.bpm ?? input.bridge.getItemMeta()?.bpm;
    const beatStart = input.instrumentLayers?.beat.startSec ?? input.story?.beatStartAtSec ?? input.bridge.getItemMeta()?.beatStartAtSec;
    const accent = input.env.hold ? input.rhythm.accent : input.rhythm.step(rhythmScore, snap.positionSec, dt, phase === 'playing', beatBpm, beatStart, detectedOnset);
    input.u.uBeat.value.set(grid.bar, grid.beat, input.reduced() ? 0 : input.presence.pulse, accent);
    const bandLevel=(name:string,value:number)=>structure?.band===name?value+(1-value)*input.shiftEnvelope:structure?.left===name?value*(1-.85*input.shiftEnvelope):value;
    input.u.uBands.value.set(bandLevel('low',input.low)*(1-layerMix)+layer.bass*layerMix, bandLevel('mid',input.mid), bandLevel('high',input.high), input.reduced() ? 0 : input.presence.orbits*(journey?1/3+2/3*(amount ?? 0):1));
    if(mood) { input.u.uBands.value.w*=mood.orbit; input.u.uColour.value*=mood.palette; }
    if(hit && (hit.kind==='turn' || hit.minor) && !input.reduced()) {
      input.rippleAge=0;input.rippleOrigin=hit.at; input.rippleStrength=hit.strength*(hit.minor ? .25 : .45);
      input.u.uRipple.value.x=0; input.u.uRipple.value.z=input.params.rippleStrength*input.rippleStrength*(journey?1/3+2/3*(amount ?? 0):1);
      input.u.uRipple.value.y=Math.atan2(-input.pose.cy,-input.pose.cx)-1.1;
    }
    // Ripple brightness only spends what is left of the +15% rim cap.
    input.u.uRippleLight.value = Math.min(1, rippleBudget(input.u.uRimGain.value) / 0.12);
    input.u.uSeedPhase.value.set(input.seedPhase.x, input.seedPhase.y, input.seedPhase.z);
    // Sun upper right, slightly behind: a terminator crosses the visible limb
    // and the side nearest the content stays dark.
    const la = (input.lookEnabled?input.releaseAzimuth:Math.atan2(0.68, 0.5))+input.lifeFrame.angle*.35;
    if (!input.reduced()) input.lightZ = approach(input.lightZ, input.moonTarget, dt, 2);
    eclipseAt(input.eclipseEnabled&&input.lookEnabled?input.eclipsePlan:null,snap.positionSec,input.reduced(),input.eclipseFrame);
    input.u.uEclipse.value.set(input.eclipseFrame.amount,input.eclipseFrame.bead);
    // Eclipse swings the key light behind the globe (z → -.93) along the same azimuth.
    const z0=input.lookEnabled?input.releaseLight:input.lightZ,ez=input.eclipseFrame.amount*input.eclipseFrame.amount*(3-2*input.eclipseFrame.amount);
    const movingZ=Math.cos(Math.acos(Math.max(-1,Math.min(1,z0)))+input.lifeFrame.angle);
    const zBase=movingZ+(-.93-movingZ)*ez;
    const z=input.query.get('opener')==='1'&&input.story?.title.trim().toLowerCase()==='outhere'?openerLight(snap.positionSec,zBase):zBase,xy = Math.sqrt(Math.max(0,1 - z * z));
    input.u.uLightDir.value.set(Math.cos(la) * xy, Math.sin(la) * xy, z);
    // ~8 px of depth at the near layer, ~2 px on the planet
    input.parallax.x = approach(input.parallax.x, input.parallax.tx, dt, 0.9);
    input.parallax.y = approach(input.parallax.y, input.parallax.ty, dt, 0.9);
    const unit = 2 / Math.max(1, input.height);
    input.u.uParallax.value.set(-input.parallax.x * 6 * unit * input.pose.calm, input.parallax.y * 6 * unit * input.pose.calm);
    input.built.composite.uniforms.uTime.value = snap.itemId?snap.positionSec:input.built.composite.uniforms.uTime.value+dt;

    if(directing||(import.meta.env.DEV&&(input.soloAt>=0||input.soloCharacter))) {
      applyDirector(input.directorFrame,input.u,CAPS,input.directorPresence,input.governor.quality,input.reduced(),input.gestureBudget,input.params.sparkle,input.composition.director);
      let gestureDucking=0;
      for(let i=1;i<8;i++)gestureDucking=Math.max(gestureDucking,input.directorFrame.channels[i]);
      for(const onset of input.u.uOnsets.value)onset.y*=1-.65*gestureDucking;
      if(input.mobile&&!storyMode)input.u.uTexture.value.z=0;
      input.built.composite.uniforms.uGrain.value=Math.min(.05,input.params.grain*(.85+.3*input.directorFrame.texture[4])*(mood?.grain??1));
    } else {input.u.uTexture.value.set(0,0,0,0);input.u.uGesture.value.set(0,0,0,0);input.u.uWeather.value.set(0,0,0,0);
      const d=input.composition.director;d.radius=d.sparkleFactor=d.colourFactor=1;d.rimAdd=d.colourFloor=d.gather=d.bloom=0;d.rimCap=CAPS.rim;d.sparkleCap=CAPS.sparkle;
    }

    const surfaceSoloActive=import.meta.env.DEV&&input.surfaceSoloKind>0&&now-input.surfaceSoloAt<12000;
    const stillPreview=import.meta.env.DEV?input.query.get('surface-preview'):null;
    if(surfaceSoloActive)previewSurface(input.surfaceSoloKind,(now-input.surfaceSoloAt)/1000,input.directorFrame);
    else if(stillPreview&&stillPreview!=='particles')previewSurface(stillPreview==='earth'?3:stillPreview==='amber'?2:1,6,input.directorFrame);
    const inscriptionActive=input.inscriptions.frame(snap,input.probeMode==='earth+inscription'?0:dt,input.governor.quality,storyMode,input.reduced()||!input.inscriptionsEnabled);
    const textAge=input.u.uInscription.value.x,textEnd=input.u.uInscription.value.y+input.u.uInscription.value.z+2.5;
    const textEdge=Math.max(0,Math.min(1,textAge/.6,(textEnd-textAge)/.6));
    input.composition.transients.textCalm=inscriptionActive?textEdge*textEdge*(3-2*textEdge)*input.u.uInscriptionFade.value:0;
    input.composition.persistent.authoredPalette=sectionLook?input.storyPalette:null;
    // Home keeps its menu framing while the full music-driven effects run.
    input.composition.persistent.fixedCamera=input.fixedCamera||(snap.route==='home'&&snap.ui!=='storyboard');
    input.composition.persistent.cx=input.homePose.cx;input.composition.persistent.cy=input.homePose.cy;input.composition.persistent.radius=input.homePose.r;
    if(!input.env.hold||input.reduced()) {
      const f=input.directorFrame.surface;
      const kind=f[0];let world;
      if(input.directorPlan)for(const w of input.directorPlan.worlds)if(w.section===f[5]&&w.kind===kind){world=w;break;}
      // A forming inscription admits no new entrance. Planned chapter delays
      // are clock-pure; this guard also protects manually requested words.
      const assembling=inscriptionActive&&input.inscriptions.assembling;
      const entering=world?snap.positionSec<=world.at+1.6:surfaceSoloActive&&(now-input.surfaceSoloAt)<3600;
      if(assembling&&entering){input.surfaceWaiting=true;input.surfaceResumeAt=-1;}
      else if(input.surfaceWaiting&&!assembling){input.surfaceWaiting=false;input.surfaceResumeAt=input.surfaceClock;}
      const allowed=input.surfaceEnabled&&!input.surfaceWaiting;
      const resumed=input.surfaceResumeAt<0?1:Math.max(0,Math.min(1,(input.surfaceClock-input.surfaceResumeAt)/1.5));
      const late=input.reduced()||input.surfaceFadeAt<0?1:Math.max(0,Math.min(1,(input.surfaceClock-input.surfaceFadeAt)/1.5));
      const browse=storyMode?1:.4;
      const presence=(phase==='playing'||phase==='paused'||input.reduced()||surfaceSoloActive||!!stillPreview)?1:0;
      let amount=allowed?f[1]*late*resumed*browse*presence:0;
      if(kind===3) {
        if(surfaceSoloActive||stillPreview==='earth')input.built.ensureEarth();
        amount*=input.governor.quality<.25?0:input.reduced()?(input.u.uEarthReady.value>0?1:0):input.earthGate.sample(f[5],world?.start??Infinity,snap.positionSec,input.u.uEarthReady.value>0,input.surfaceClock);
      }
      const paused=phase==='paused'?0:1;
      // World light spends the same .35 continuous gain ceiling as base glow.
      // Optional extra entrance light is a proposal and defaults off.
      const extra=import.meta.env.DEV&&input.query.get('surface-budget')==='1'&&!input.reduced()?f[2]*paused:0;
      input.surfaceFlourish=input.reduced()?0:approach(input.surfaceFlourish,!allowed?0:f[2]*paused,dt,.18);
      input.u.uFaceGlow.value.y=Math.max(input.u.uFaceGlow.value.y,input.surfaceFlourish*(.2+extra*.3));
      input.u.uSurfaceMood.value.set(kind===2?amount:0,kind===3?amount:0,kind===1?amount*input.complementAvailable:0,browse*presence);
      input.u.uSurfaceShape.value.set(input.surfaceMask,input.reduced()?1:f[3],(!input.mobile&&input.governor.quality>=.5&&input.fullEarth?f[4]:0),input.literalEarth?1:0);
      if(input.fullEarth&&!input.mobile&&input.governor.quality>=.5&&input.query.get('earth-reveal')==='simultaneous')input.u.uSurfaceShape.value.z=f[1];
      if(input.surfaceExit>0){const everyday=input.u.uSurfaceMood.value.w;input.surfaceExit=Math.max(0,input.surfaceExit-dt);input.u.uSurfaceMood.value.copy(input.surfaceExitMood).multiplyScalar(input.surfaceExit/.8);input.u.uSurfaceMood.value.w=everyday;input.u.uSurfaceShape.value.copy(input.surfaceExitShape);}
    }
    const signatureAmount=input.reduced()?0:input.signatureFrame.amount*input.directorPresence*(inscriptionActive&&input.inscriptions.assembling?.35:1);
    input.u.uStorm.value.set(signatureAmount,input.signatureFrame.spread,input.signatureFrame.direction,input.signatureFrame.age);
    if(input.reduced())input.u.uStorm.value.x=0;
    // Flares is the peak signature when on: the same dust cohort can't also be the storm.
    if(input.flaresEnabled&&input.lookEnabled&&input.flarePlan)input.u.uStorm.value.x=0;
    input.u.uStormTempo.value=input.story?.bpm&&input.story.bpm>0?input.story.bpm:120;
    input.u.uParticleDirection.value=input.story?.albumArc?.rising?-1:1;
    input.u.uParticleRain.value.set(input.particleRainFrame.amount,input.particleRainFrame.wind,input.particleRainFrame.age,input.particleRainFrame.leaving);
    input.u.uRainClock.value=input.particleRainFrame.clock+(input.story?.albumArc?(input.story.sections.at(-1)!.end*input.story.albumArc.range[0]/(input.story.albumArc.range[1]-input.story.albumArc.range[0])):0);
    input.u.uRainMusic.value=input.particleRainFrame.music*(.4+.6*features.energy)*(1+.15*Math.max(0,input.sectionLookFrame.build));
    input.u.uSolar.value.set(input.solarFrame.amount,input.solarFrame.wind,input.mobile?0:input.solarFrame.rays,input.solarFrame.clock);
    input.u.uSolarLight.value=input.solarFrame.light;

    // Filter the complete continuous output, including transitions between
    // journey/browse branches and data that arrives after playback starts.
    for (const key of ["uRadius", "uCalm", "uMotion", "uParticleMode", "uRimGain", "uDensity", "uSparkle", "uAtmoThick", "uEdge", "uColour", "uDim", "uWave", "uRippleLight"] as const)
      input.u[key].value = input.smooth.scalar(key, input.u[key].value, dt, key === "uRadius" ? .22 : .35);
    for (const key of ["uCenter", "uJourney", "uMarker", "uInstruments", "uLayerTexture", "uBands", "uAccent", "uAccent2"] as const)
      input.smooth.vector(key, input.u[key].value, dt, key === "uCenter" ? .22 : .4);
    // Section texture already has its native-clock locator envelope. Applying
    // another low-pass filter would delay its 70% commit. Filter gestures before the
    // deliberate section strike, which keeps its original attack timing.
    for(const key of ["uGesture","uWeather"] as const)
      input.smooth.vector(key,input.u[key].value,dt,.18);
    if(input.arcFrame.active){input.composition.director.gather=input.u.uGesture.value.w;input.composition.director.bloom=Math.max(input.u.uWeather.value.x,input.u.uJourney.value.y);}
    // Reserve the fast accent's rim budget after smoothing and director output.
    // It must not be delayed by the continuous-channel low-pass filter.
    input.applyHit(dt);
    if(input.signatureFrame.direction<0)input.built.composite.uniforms.uExposure.value*=1-.05*input.u.uStorm.value.x;
    for (let i=0;i<input.particlePalette.length;i++) {
      input.u.uParticlePalette.value[i].copy(input.particlePalette[i]);
      input.smooth.vector(`palette-${i}`,input.u.uParticlePalette.value[i],dt,1.2);
    }

    return surfaceSoloActive;
  }

  return {applyFrameVisuals};
}
