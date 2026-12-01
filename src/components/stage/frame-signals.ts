import { albumBoundaryAt,albumRainFloor,sampleAlbumCurve } from './album-weather.ts';
import { arcAt } from './arc-ladder.ts';
import {
approach,
ARC_LOOKAHEAD_SEC,
crossedBoundary,
easeInOut,
mixPose,
musicalGains,
sampleEnvelope,
seeded,
tempoBreath,
type Phase
} from "./coupling.ts";
import { devicesAt } from './devices.ts';
import { directorAt,directorStructure,previewDirector,previewSeconds,TEXTURES } from './director.ts';
import { flowAt } from './flow.ts';
import { crossedPeak,journeyAt } from "./journey.ts";
import { chapterPaletteStep,moodJourney } from "./moods.ts";
import { sectionGlow } from './moon-glow.ts';
import { sampleMotionTimeline,sampleNativeFeatures } from './motion-timeline.ts';
import { CAPS,VARIANTS } from "./params.ts";
import { evolutionAt } from './particle-evolution.ts';
import { particleLightAt } from './particle-light.ts';
import { particleRainAt } from './particle-weather.ts';
import { hitAt,hitMotion,MEDIUM_TIER } from './section-hits.ts';
import { sectionLookAt } from './section-look.ts';
import { rainTextureAt,signatureAt } from './signatures.ts';
import { crossedMarker,isListeningSurface,markerAnticipation,markerState,storyboardAt,storyboardTint,type Storyboard } from "./storyboard.ts";

import type { RuntimeContext } from './runtime-context.ts';

/** frame signals for one persistent stage session. */
export function createFrameSignals(input:RuntimeContext) {
  function step(now: number, dt: number) {
    const snap = input.bridge.getSnapshot();
    const bridgeFeatures = input.bridge.getFeatures();
    const features=input.motionTimeline?.hasAnalysis?sampleNativeFeatures(input.motionTimeline,snap.positionSec,input.nativeFeatures):bridgeFeatures;
    const phase = snap.phase as Phase;
    const sim = dt * (input.seekBoost > 0 ? 1 : Math.max(1, input.timeScale()));
    input.ensureMacro(snap);
    const listening = isListeningSurface(snap.ui,snap.route);
    const storyMode = listening && !!(input.story?.albumArc||input.story?.improv&&snap.ui==='storyboard');
    if (listening && snap.itemId !== input.storyItem) void input.loadStory(snap.itemId,false,snap.ui==='storyboard');
    arcAt(storyMode?input.story:null,snap.positionSec,input.arcFrame,input.ladderEnabled,input.reduced());
    const settledSection=input.story?storyboardAt(input.story,snap.positionSec).section:-1;
    if(input.story?.albumArc&&input.albumPlan){const arc=input.story.albumArc,duration=input.story.sections.at(-1)!.end;sampleAlbumCurve(input.albumPlan,arc.range[0]+(arc.range[1]-arc.range[0])*(input.reduced()?input.story.sections[settledSection].start:snap.positionSec)/duration,input.albumVars);albumBoundaryAt(arc,snap.positionSec,duration,input.reduced(),input.albumBoundary);}else input.albumBoundary.opening=input.albumBoundary.closing=0;
    if(input.evolutionPlan)evolutionAt(input.evolutionPlan,snap.positionSec,input.reduced(),input.evolutionFrame);
    if(input.devicePlan&&input.story)devicesAt(input.devicePlan,input.reduced()?input.story.sections[settledSection].start:snap.positionSec,input.reduced(),input.deviceFrame);
    if(input.seekLookSection!==settledSection)input.seekLookSection=-1;
    const sectionLook=storyMode&&input.story&&input.storyItem===snap.itemId&&input.sectionLooks?sectionLookAt(input.sectionLooks,snap.positionSec,input.sectionLookFrame,input.reduced()||input.seekLookSection===settledSection):null;
    const directing=input.directorEnabled&&storyMode&&!!input.directorPlan;
    if(directing)directorAt(input.directorPlan!,snap.positionSec,input.reduced(),input.directorFrame,input.directorSuppressedAt);
    else {input.directorFrame.surface.fill(0);input.directorFrame.texture.fill(0);input.directorFrame.channels.fill(0);input.directorFrame.hero=-1;input.directorFrame.budget=0;}
    const soloActive=import.meta.env.DEV&&input.soloAt>=0&&now-input.soloAt<(previewSeconds(input.soloKind)+.7)*1000&&input.soloKind>=0;
    const signatureSoloActive=import.meta.env.DEV&&input.signatureSolo!==null&&input.signatureSolo!=='none'&&now-input.signatureSoloAt<12000;
    if(signatureSoloActive){
      input.signaturePreview.kind=input.signatureSolo!;
      signatureAt(input.signaturePreview,(now-input.signatureSoloAt)/1000,input.signatureFrame,input.reduced());
      input.directorFrame.channels.fill(0);input.directorFrame.hero=-1;input.directorFrame.budget=0;
    }else signatureAt(directing&&input.signatureSolo!=='none'?input.signaturePlan:null,snap.positionSec,input.signatureFrame,input.reduced(),input.directorSuppressedAt,input.signatureBuild);
    if(input.arcFrame.active&&!signatureSoloActive&&input.peakFired&&input.peakEventAt<0)input.signatureFrame.amount=0;
    if(!signatureSoloActive&&directing)rainTextureAt(input.story,snap.positionSec,input.signatureFrame,input.reduced(),input.governor.quality,input.query.get('rain')!=='0');
    particleRainAt(storyMode?(input.particlePreview??input.story):null,snap.positionSec,input.particleRainFrame,input.reduced(),import.meta.env.DEV&&input.query.get('rain')!=='0'&&(!!input.particlePreview||input.story?.progressionLooks||input.story?.title.toLowerCase()!=='cloud again'||input.query.get('rain')==='particles'));
    if(input.story?.albumArc&&!input.reduced()&&input.query.get('rain')!=='0'){const section=input.story.sections[input.sectionLookFrame.index],arc=input.story.albumArc,protectedRain=section?.break||section?.look?.eye||section?.signature&&snap.positionSec-section.start<8;
      if(!protectedRain&&!arc.rising){input.particleRainFrame.amount=albumRainFloor(input.particleRainFrame.amount,input.albumVars.wetness,false,arc.rising);input.particleRainFrame.amount+=(arc.entry[0]-input.particleRainFrame.amount)*input.albumBoundary.opening;input.particleRainFrame.amount+=(arc.exit[0]-input.particleRainFrame.amount)*input.albumBoundary.closing;}
      if(section?.break||section?.look?.eye)input.particleRainFrame.amount=0;
    }
    particleLightAt(storyMode?(input.particlePreview??input.story):null,snap.positionSec,input.solarFrame,input.reduced(),Number(input.query.get('intensity')??.5),features.energy,import.meta.env.DEV&&input.query.get('solar')!=='0');
    if(soloActive)previewDirector(input.soloKind,(now-input.soloAt)/1000,input.directorFrame);
    if(import.meta.env.DEV&&input.soloCharacter)for(let i=0;i<5;i++)input.directorFrame.texture[i]=TEXTURES[input.soloCharacter][i];
    if(import.meta.env.DEV&&input.soloHitPlan&&now-input.soloHitAt<7000)hitAt(input.soloHitPlan,(now-input.soloHitAt)/1000,input.reduced(),input.hitFrame);
    else if(!soloActive&&!signatureSoloActive&&directing&&input.hitsEnabled&&input.hitPlan)hitAt(input.hitPlan,snap.positionSec,input.reduced(),input.hitFrame,input.directorSuppressedAt);
    else {input.hitFrame.inhale=input.hitFrame.strike=input.hitFrame.settle=input.hitFrame.amp=input.hitFrame.camera=0;input.hitFrame.age=-1;input.hitFrame.index=-1;}
    input.directorPresence=approach(input.directorPresence,phase==='playing'||soloActive||signatureSoloActive||!!input.soloCharacter?1:0,dt,.35);
    if(directing&&input.directorFrame.channels[7]>0&&!soloActive) {
      if(input.peakFired&&input.peakEventAt<0)input.directorFrame.channels[7]=0;
      else if(!input.peakFired){input.peakFired=true;input.peakEventAt=input.story!.peakAt!;}
    }
    if(import.meta.env.DEV&&input.ticks&&input.story)input.tick(input.story,snap.positionSec,phase==='playing');
    const structure = directing ? directorStructure(input.directorPlan!,snap.positionSec,input.directorState) : storyMode && input.story ? markerState(input.story,snap.positionSec) : null;
    if(input.reconstruct){
      input.smooth.reset();input.visualLayers=structure?.layers??0;input.visualDrop=structure?.drop??0;input.shiftEnvelope=structure?.bandStrength??0;
      input.markerAngle=structure?.angle??0;input.markerScale=1+.15*input.visualDrop-.045*input.visualLayers;
      input.anticipationEnvelope=input.bloomEnvelope=input.peakEnvelope=0;
      if(phase==='playing'){input.env.coupling=input.env.colour=input.env.dim=1;input.env.inhale=0;input.directorPresence=1;}
      input.breath=features.energy;input.high=features.high;input.low=features.low;input.mid=features.mid;
      input.arc=input.macro?sampleEnvelope(input.macro,snap.positionSec+ARC_LOOKAHEAD_SEC):0;
    }
    const journey=storyMode&&input.story?journeyAt(input.story,snap.positionSec):null;
    const mood=storyMode?input.activeMood():null;
    const journeyAmount=journey?(mood?moodJourney(journey.amount,mood):journey.amount):0;
    if(input.reconstruct){input.cameraJourney=journeyAmount;input.cameraDrop=structure?.drop??0;input.cameraStrength=structure?.strength??0;}
    const amount=journey ? journeyAmount*(1-input.visualDrop)+Math.min(.06,journeyAmount)*input.visualDrop : null;
    if(!directing&&storyMode&&input.story&&phase==='playing'&&crossedPeak(input.story,input.lastPos,snap.positionSec,.75+sim*1.5,input.peakFired,input.seekBoost>0)) {
      input.peakFired=true;input.peakEventAt=input.story.peakAt!;
    }
    const peakAge=input.peakEventAt<0?-1:snap.positionSec-input.peakEventAt;
    const peakStrength=input.story?.markers?.find(m=>m.kind==='peak')?.strength ?? 1;
    const peakTarget=peakAge>=0&&peakAge<8&&!input.reduced()&&phase==='playing'?Math.sin(peakAge/8*Math.PI)*peakStrength:0;
    const legacyNext = !directing&&input.story ? markerState(input.story,snap.positionSec).next : null;
    const anticipationTarget = !directing && structure && phase==='playing' ? markerAnticipation(legacyNext,snap.positionSec,input.story!.bpm,
      input.reduced() || legacyNext?.at===input.suppressUntil) : 0;
    const hit = !directing && storyMode && input.story && phase==='playing'
      ? crossedMarker(input.story,input.lastPos,snap.positionSec,.75+sim*1.5,input.seekBoost>0) : null;
    if(hit) input.markerHit=hit;
    input.anticipationEnvelope=approach(input.anticipationEnvelope,anticipationTarget,dt,anticipationTarget>input.anticipationEnvelope ? .35 : .8);
    const anticipation=input.reduced()?0:input.anticipationEnvelope;
    input.visualLayers=approach(input.visualLayers,structure?.layers ?? 0,dt,.9);
    input.visualDrop=approach(input.visualDrop,structure?.drop ?? 0,dt,1.2);
    input.shiftEnvelope=approach(input.shiftEnvelope,structure?.bandStrength ?? 0,dt,.8);
    const age=input.markerHit?snap.positionSec-input.markerHit.at:-1;
    const bloomTarget=input.markerHit?.kind==='arrival' && age>=0 && age<6 && !input.reduced() && phase==='playing'
      ? Math.sin(age/6*Math.PI)*input.markerHit.strength*(input.markerHit.minor ? .25 : 1) : 0;

    input.bloomEnvelope=approach(input.bloomEnvelope,bloomTarget,dt,bloomTarget>input.bloomEnvelope ? .12 : .7);
    input.peakEnvelope=approach(input.peakEnvelope,peakTarget,dt,peakTarget>input.peakEnvelope ? .12 : .9);
    const bloom=input.reduced()?0:input.bloomEnvelope, peakBloom=input.reduced()?0:directing||soloActive?input.directorFrame.channels[7]*input.directorPresence:input.peakEnvelope;

    input.env.step(dt, phase, Math.max(0, (now - snap.phaseSince) / 1000));
    if(phase!=='buffering'&&(phase!=='paused'||input.surfaceSoloKind>0&&now-input.surfaceSoloAt<12000))input.surfaceClock+=dt;

    // Everyday relief follows the existing score energy and section-hit envelope.
    if (!input.env.hold || input.reduced()) {
      const character=input.story?.sections[input.directorFrame.section]?.character;
      const quiet=character==='still'||character==='deep';
      const act=storyMode?input.directorFrame.act:1;
      const level=Math.max(0,Math.min(1,features.energy))*act*(quiet?.4:1);
      input.u.uFaceGlow.value.set(input.reduced()?0:input.smooth.scalar('faceLevel',level,dt,.3),input.reduced()?0:sectionGlow(input.hitFrame));
    }

    if (!input.reduced()) input.presence.step(dt, phase);

    // ---- musical inputs (score-driven; identical on every device)
    if (!input.env.hold) {
      const scored = snap.scoreAvailable && !!input.macro;
      const pos = snap.positionSec;
      const tau = input.seekBoost > 0 ? 0.4 : 1;
      input.breath = approach(input.breath, scored ? features.energy : !snap.scoreAvailable ? tempoBreath(input.tempo, pos) : 0, sim, 1.5 * tau);
      input.arc = approach(input.arc, scored && input.macro ? sampleEnvelope(input.macro, pos + ARC_LOOKAHEAD_SEC) : 0, sim, 1.5 * tau);
      input.high = approach(input.high, scored ? features.high : !snap.scoreAvailable ? input.tempo.shimmer : 0, sim, 0.8);
      input.low = approach(input.low, scored ? features.low : input.tempo.breathDepth, sim, 1.2);
      input.mid = approach(input.mid, scored ? features.mid : input.tempo.shimmer, sim, .8);
      if (phase === "playing") {
        const hit = !input.story?.albumArc || (storyMode && input.story?.markers) ? null : crossedBoundary(input.boundaries, input.lastPos, pos, 0.75 + sim * 1.5);
        if (hit !== null) {
          input.rippleAge = 0;input.rippleOrigin=hit;
          const w = input.bridge.getScoreWindow(Math.max(0, hit - 2), hit + 2);
          if (w) {
            const a = w.data.energy[Math.max(0, Math.floor((hit - 1) * w.rateHz))] ?? 0;
            const b = w.data.energy[Math.min(w.data.energy.length - 1, Math.floor((hit + 1) * w.rateHz))] ?? a;
            input.rippleStrength = .45 + .55 * Math.abs(b - a) / 255;
          } else input.rippleStrength = .6;
          // Start where the limb is on screen and travel across it.
          const toScreen = Math.atan2(-input.pose.cy, -input.pose.cx);
          input.u.uRipple.value.y = toScreen - 1.1 + (seeded(input.rippleSeed, Math.round(hit)) - 0.5) * 0.4;
        }
      }
      // variant B: ring orbit follows progress through the item
      const progress = snap.durationSec ? Math.min(1, pos / snap.durationSec) : 0;
      input.orbit = approach(input.orbit, progress * input.params.ringTurnsPerItem * Math.PI * 2, sim, input.seekBoost > 0 ? 0.45 : 1.2);
      input.lastPos = pos;
    }
    input.seekBoost = Math.max(0, input.seekBoost - dt);

    input.layerEnvelopes.step(input.instrumentLayers,snap.positionSec,sim,phase==='playing',input.env.hold,mood?.layerProfile);
    const layer=input.layerEnvelopes.values, layerMix=storyMode ? input.layerEnvelopes.mix : 0;
    const c = input.env.coupling;
    const gains = musicalGains(
      input.params,
      { breath: input.breath * c, arc: input.arc * c, high: input.high * c, low: (input.low*(1-layerMix)+layer.bass*layerMix) * c, playing: c, ...(amount===null?{}:{journey:amount}) },
      VARIANTS[input.variant].atmosphereCap,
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
      input.built.composite.uniforms.uGrain.value=Math.min(.05,input.params.grain*mood.grain);
    }else input.built.composite.uniforms.uGrain.value=input.params.grain;

    // The native audio clock owns shots; /sky and the site share this path.
    let route = snap.route;
    const currentSection = input.story ? storyboardAt(input.story, snap.positionSec) : null;
    if (storyMode && !input.reduced()) {
      const poseIndex=mood?mood.poses[(currentSection?.section??0)%5]:currentSection?.pose??0;
      route=`storyboard-${poseIndex}`;
    }
    // Reduced motion keeps the current framing while still showing captions.
    if (input.reduced() && storyMode) route = input.poseRoute;
    const targetTint = journey ? Math.min(1,(amount ?? 0)+input.visualLayers*.06*(1-journey.ending)) : input.reduced() ? 0 : storyboardTint(storyMode ? "storyboard" : snap.ui, structure?.dropped ? .04 : (currentSection?.energy ?? 0)+.1*(structure?.layers ?? 0));
    if(input.reconstruct){input.colourMix=targetTint;input.lightZ=input.moonTarget;}
    const committing=input.hitFrame.age>=0&&input.hitFrame.age<.6&&!!input.hitPlan?.section[input.hitFrame.index];
    input.colourMix = storyMode ? (approach(input.colourMix,targetTint,dt,committing?.15:2)) : 0;
    const tint = (journey && storyMode ? 1 : input.colourMix)*(mood?.palette ?? 1);
    if(sectionLook){const colours=input.sectionLookColours[sectionLook.index];for(let i=0;i<2;i++)input.storyPalette[i].copy(colours.previous[i]).lerp(colours.current[i],sectionLook.paletteBlend);}
    input.u.uAccent.value.copy(input.fixedPalette[0]).lerp(input.storyPalette[0], tint);
    input.u.uAccent2.value.copy(input.fixedPalette[1]).lerp(input.storyPalette[1], tint);
    const colourMoment=input.story?.colourMoments?.[sectionLook?.index??0]??0;
    if(input.story?.albumArc&&sectionLook){const cap=colourMoment?.15:1;for(let i=0;i<2;i++){input.storyPalette[i].lerp(input.albumEntryColours[i],input.albumBoundary.opening*cap).lerp(input.albumExitColours[i],input.albumBoundary.closing*cap);input.albumMixColours[i].copy(input.storyPalette[i]);}input.storyPalette[0].lerp(input.albumMixColours[1],Math.max(0,-input.albumVars.warmth)*(colourMoment?.03:.2));input.storyPalette[1].lerp(input.albumMixColours[0],Math.max(0,input.albumVars.warmth)*(colourMoment?.03:.2));}
    if(sectionLook){input.u.uAccent.value.copy(input.storyPalette[0]);input.u.uAccent2.value.copy(input.storyPalette[1]);for(let i=0;i<4;i++)input.particlePalette[i].copy(input.storyPalette[Math.floor(i/2)]);}
    {const world=storyMode&&input.story?.world&&input.storyItem===snap.itemId?input.story.world:null;
     if(world&&input.worldStory!==input.story){input.worldStory=input.story;input.spaceTarget.set(world[0]);input.worldAccent.set(world[1]);}else if(!world){input.worldStory=null;input.spaceTarget.copy(input.defaultSpace);}
     if(world&&sectionLook)input.particlePalette[3].lerp(input.worldAccent,colourMoment?.1:.6);
     const k=input.reconstruct||input.reduced()?1:Math.min(1,dt/1.2);input.u.uSpace.value.lerp(input.spaceTarget,k);}
    if(mood&&!colourMoment) {
      const nudge=input.story?.sections[input.directorFrame.section]?.surface?.[0]?0:chapterPaletteStep(input.story?.chapterStarts,snap.positionSec);
      const firstWarm=input.storyPalette[0].r-input.storyPalette[0].b>input.storyPalette[1].r-input.storyPalette[1].b;
      const warm=input.storyPalette[firstWarm?0:1];
      input.u.uAccent.value.lerp(input.storyPalette[1],Math.max(0,nudge)).lerp(warm,mood.warmth);
      input.u.uAccent2.value.lerp(input.storyPalette[0],Math.max(0,-nudge)).lerp(warm,mood.warmth);
    }
    input.updateCaption(snap,now);
    // ---- pose (route camera move, ease-in-out)
    const chapterStrength=mood ? (input.story?.chapterStarts?.length ? .65 : .45) : 0;
    input.cameraStrength=approach(input.cameraStrength,Math.max(chapterStrength,structure?.strength ?? 0),dt,1.2);
    input.cameraJourney=approach(input.cameraJourney,amount ?? 0,dt,mood?mood.shotSeconds/9:2);
    input.cameraDrop=approach(input.cameraDrop,structure?.drop ?? 0,dt,2);
    const scaleTarget=1+.15*input.visualDrop-.045*input.visualLayers;
    input.markerScale=approach(input.markerScale,scaleTarget,dt,2);
    input.markerAngle=approach(input.markerAngle,structure?.angle ?? 0,dt,2);
    const cameraNow=storyMode&&snap.itemId?snap.positionSec*1000:now;
    if(input.reconstruct&&storyMode&&phase==='paused'&&!input.reduced())input.snapPose(route);
    if(input.snapStoryPose && !input.reduced()) { if(input.reconstruct)input.snapPose(route);else input.glideTo(route,cameraNow); input.snapStoryPose=false; }
    if (route !== input.poseRoute) {
      // A pose change on a section hit starts moving on the beat (ease-out),
      // rather than waiting through an eleven-second ease-in.
      input.poseEaseOut=storyMode&&input.hitFrame.age>=0&&input.hitFrame.age<.6&&input.hitFrame.amp>=MEDIUM_TIER;
      input.glideTo(route, cameraNow);
    }
    if (input.poseStart >= 0) {
      const t = (cameraNow - input.poseStart) / 1000 / input.poseSeconds;
      mixPose(input.poseFrom, input.poseTo, input.poseEaseOut ? 1 - (1 - Math.min(1, Math.max(0, t))) ** 3 : easeInOut(t), input.pose);
      if (t >= 1) input.poseStart = -1;
    }

    input.life+=dt;
    // ---- integrated phases: speed changes never jump
    const motion = (1 - 0.15 * input.env.inhale) * (0.72 + 0.28 * input.pose.calm) * (1 - (1 - hitMotion(input.hitFrame)) * input.directorPresence);
    input.drift += dt * (1-.7*input.visualDrop) * input.params.driftSpeed * (input.env.hold ? 1 : gains.drift) * motion;
    input.spin += dt * input.params.spinSpeed * motion;
    input.twinkle += dt * (1.1 + (input.tempo.twinkleRate - 1.1) * c) * (journey?1+CAPS.sparkle*(1/3+2/3*(amount ?? 0))*c:1);
    input.flow += dt * (input.env.hold ? 1 : gains.drift) * motion;
    input.pulse += (dt * motion) / (input.REST_PULSE_SEC + (input.tempo.breathSec - input.REST_PULSE_SEC) * c);
    input.disturb = approach(input.disturb, 0, dt, 0.6);
    if (input.rippleAge >= 0 && !input.env.hold) {
      input.rippleAge = snap.itemId?snap.positionSec-input.rippleOrigin:input.rippleAge+dt;
      if (input.rippleAge > input.params.rippleSeconds * input.tempo.rippleScale) input.rippleAge = -1;
    }
    if(snap.itemId){input.seedPhase.x=input.seedTarget.x;input.seedPhase.y=input.seedTarget.y;input.seedPhase.z=input.seedTarget.z;}
    else {input.seedPhase.x=approach(input.seedPhase.x,input.seedTarget.x,dt,1);input.seedPhase.y=approach(input.seedPhase.y,input.seedTarget.y,dt,1);input.seedPhase.z=approach(input.seedPhase.z,input.seedTarget.z,dt,1);}
    // A selected recording owns every positional phase. Idle alone keeps
    // ambient integration. Paused/buffering native position holds these.
    if(snap.itemId&&!input.reduced()){
      sampleMotionTimeline(input.motionTimeline,snap.positionSec,input.params,input.story?.bpm??input.bridge.getItemMeta()?.bpm??120,input.nativePhases);
      input.spin=input.nativePhases.spin;input.drift=input.nativePhases.drift;input.twinkle=input.nativePhases.twinkle;
      input.flow=input.nativePhases.flow;input.pulse=input.nativePhases.pulse;input.life=input.nativePhases.life;
      input.orbit=(snap.durationSec?snap.positionSec/snap.durationSec:0)*input.params.ringTurnsPerItem*Math.PI*2;
    }
    if(input.flowEnabled&&input.lookEnabled){
      flowAt(input.flowPlan,snap.positionSec,!isListeningSurface(snap.ui,snap.route),input.reduced(),input.flowFrame);
      input.flow=input.flowFrame.clock;input.spin=input.flow*input.params.spinSpeed;input.drift=input.flow*input.params.driftSpeed;input.twinkle=input.flow*1.1;
      input.orbit=(snap.durationSec?input.flow/snap.durationSec:0)*input.params.ringTurnsPerItem*Math.PI*2;
      if(input.reduced()){input.pulse=0;input.life=0;}
    }

    const surfaceSoloActive=input.applyFrameVisuals(journey,c,cameraNow,structure,amount,peakBloom,sectionLook,snap,storyMode,anticipation,bloom,layer,layerMix,dt,gains,phase,mood,hit,directing,now,features);

    input.stats.colour = input.env.colour;
    input.stats.coupling = c;
    input.stats.breath = input.breath;
    input.stats.scored = !!input.macro;
    input.stats.arc = input.arc;
    input.stats.rim = gains.rim;
    input.stats.ripple = input.rippleAge;
    input.reconstruct=false;
    return (
      phase === "playing" ||
      soloActive || signatureSoloActive || surfaceSoloActive || input.surfaceExit>0 ||
      input.poseStart >= 0 ||
      (input.rippleAge >= 0 && !input.env.hold) ||
      input.disturb > 0.01 ||
      Math.abs(input.lightZ - input.moonTarget) > 0.002 ||
      Math.abs(input.parallax.x - input.parallax.tx) + Math.abs(input.parallax.y - input.parallax.ty) > 0.004 ||
      input.env.settling(phase) ||
      input.seekBoost > 0
      || input.handoff.active
    );
  }

  function applyHit(dt: number) {
    const f=input.hitFrame,p=import.meta.env.DEV&&input.soloHitPlan&&performance.now()-input.soloHitAt<7000?1:input.directorPresence,r=input.reduced();
    const s=f.strike*p,st=f.settle*p,inh=f.inhale*p,up=f.dir>0,down=f.dir<0;
    input.tickFlash=Math.max(0,input.tickFlash-dt*4);
    input.built.composite.uniforms.uExposure.value=input.params.exposure*(1-.08*inh+(up?.16:down?.04:.08)*s-(down?.12*st:0)+.35*input.tickFlash)*(input.arcFrame.active?.85+.15*input.arcFrame.light:1);
    const contribution=input.composition.transients;
    contribution.hit=f;contribution.hitPresence=p;contribution.reduced=r;
    contribution.rippleStrength=input.params.rippleStrength;contribution.rippleAngle=Math.atan2(-input.pose.cy,-input.pose.cx)-1.1;
    contribution.sparkleBase=input.params.sparkle;contribution.surfaceLight=.35*Math.min(1,input.u.uSurfaceMood.value.w);
  }

  function tick(story: Storyboard, pos: number, playing: boolean) {
    if(playing&&input.tickPos>=0&&pos>input.tickPos&&pos-input.tickPos<.5) {
      let crossed=false;
      for(const h of story.hits??[])if(h[0]>input.tickPos&&h[0]<=pos)crossed=true;
      for(const m of story.markers??[])if(!m.minor&&m.at>input.tickPos&&m.at<=pos)crossed=true;
      if(crossed) {
        input.tickFlash=1;
        if(input.ticks==='click')try {
          input.tickAudio??=new AudioContext();
          const o=input.tickAudio.createOscillator(),g=input.tickAudio.createGain(),t0=input.tickAudio.currentTime;
          o.frequency.value=1800;g.gain.setValueAtTime(.25,t0);g.gain.exponentialRampToValueAtTime(.001,t0+.03);
          o.connect(g).connect(input.tickAudio.destination);o.start(t0);o.stop(t0+.04);
        } catch {}
      }
    }
    input.tickPos=pos;
  }

  return {step,applyHit,tick};
}
