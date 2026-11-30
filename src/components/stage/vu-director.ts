import type {Color} from 'three';
import type {StageUniforms} from './scene.ts';
import type {StageBridge} from '../../lib/stage-bridge.ts';
import {isListeningSurface,type Storyboard} from './storyboard.ts';
import {wetDeviceGain,type prepareDevices,type createDeviceFrame} from './devices.ts';
import type {prepareEvolution,createEvolutionFrame} from './particle-evolution.ts';
import {particleStateAt,type createParticleFrame} from './particle-states.ts';
import {modulationAt,type ModulationPlan,type ModulationBus} from './modulation.ts';
import type {AlbumVariables} from './album-weather.ts';
import type {Pose} from './coupling.ts';

export interface VuDirectorInput {
 renderU:StageUniforms;bridge:StageBridge;story:Storyboard|null;
 devicePlan:ReturnType<typeof prepareDevices>|null;deviceFrame:ReturnType<typeof createDeviceFrame>;
 albumVars:AlbumVariables;albumBoundary:{opening:number;closing:number};
 evolutionPlan:ReturnType<typeof prepareEvolution>|null;evolutionFrame:ReturnType<typeof createEvolutionFrame>;
 sectionLookColours:{previous:Color[];current:Color[]}[];
 albumEntryColours:Color[];albumExitColours:Color[];evolutionExit:Color[];
 beautyMix:Color;beautyColours:Color[];beautyTemp:Color;
 reduced:()=>boolean;
 deviceCameraFrom:{cx:number;cy:number;r:number}[];deviceCameraTo:{cx:number;cy:number;r:number}[];
 particleStateFrame:ReturnType<typeof createParticleFrame>;seekLookSection:number;sectionLookFrame:{index:number};
 modulationPlan:ModulationPlan|null;modulationBus:ModulationBus;nativeFeatures:{energy:number};
 albumRoleTemp:StageUniforms['uLookRoles']['value'][number];albumEntryPose:Pose;albumExitPose:Pose;
}
/** Applies authored Vũ contributions; input getters follow the active score and album arc. */
export function createVuDirector(input:VuDirectorInput){
  const {renderU}=input;
  function currentDeviceLevel(id:number){const f=renderU.uDevice.value;return (f.x===id?f.y:0)+(f.z===id?f.w:0);}
  function applyDevices(){
    const {bridge,devicePlan,deviceFrame,story,albumVars,evolutionPlan,evolutionFrame,sectionLookColours,albumEntryColours,albumExitColours,albumBoundary,evolutionExit,beautyMix,beautyColours,beautyTemp,reduced,deviceCameraFrom,deviceCameraTo,particleStateFrame,seekLookSection,sectionLookFrame,modulationPlan,modulationBus,nativeFeatures}=input;
    const snap=bridge.getSnapshot(),active=devicePlan&&isListeningSurface(snap.ui,snap.route);renderU.uDeviceEnabled.value=active?1:0;if(!active){renderU.uStarDensity.value=1;renderU.uSynth.value.w=0;renderU.uModulation.value.set(0,0,0,0);renderU.uMusicDetail.value.set(0,0,0,0);renderU.uMusicScene.value.set(0,0,0,0);renderU.uPrivateStage.value=0;renderU.uParticleState.value.set(0,0,0,0);renderU.uBackdrop.value.set(0,0,0,0);renderU.uAtmosphere.value.set(0,0,0,0);renderU.uDevice.value.set(0,0,0,0);renderU.uBeauty.value.w=0;renderU.uBeautyBody.value=0;renderU.uEvolution.value.set(1,0,0,0);renderU.uDeviceRain.value.set(1,1,1,0);return;}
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
    }else{renderU.uSynth.value.w=0;renderU.uModulation.value.set(0,0,0,0);renderU.uMusicDetail.value.set(0,0,0,0);renderU.uMusicScene.value.set(0,0,0,0);renderU.uPrivateStage.value=0;renderU.uParticleState.value.set(0,0,0,0);renderU.uBackdrop.value.set(0,0,0,0);renderU.uAtmosphere.value.set(0,0,0,0);}
    if(story?.particleCues){renderU.uOutflow.value[0].x=0;renderU.uOutflowB.value[0].x=0;}
    if(story?.worldView){renderU.uRadius.value*=story.worldView[0];renderU.uStarDensity.value=story.worldView[1];}else renderU.uStarDensity.value=1;
    const oldSign=(f.index-1)%2===0?-1:1,newSign=f.index%2===0?-1:1,variation=oldSign+(newSign-oldSign)*f.blend;renderU.uRimGain.value*=1+variation*.06;renderU.uAtmoThick.value*=1+variation*.08;
  }
  function applyAlbumLight(){
    const {story,albumVars,albumBoundary,sectionLookFrame,albumRoleTemp,albumEntryPose,albumExitPose}=input;
    if(!story?.albumArc)return;
    const section=story.sections[sectionLookFrame.index];let own=section?.look?.daylight??.5;own+=(story.albumArc.entry[7]-own)*albumBoundary.opening;own+=(story.albumArc.exit[7]-own)*albumBoundary.closing;const day=(albumVars.daylight-.5)*.25+(own-.5),angle=day*.25;
    const x=renderU.uLightDir.value.x,z=renderU.uLightDir.value.z;renderU.uLightDir.value.x=x*Math.cos(angle)-z*Math.sin(angle);renderU.uLightDir.value.z=z*Math.cos(angle)+x*Math.sin(angle)+(own-.5);renderU.uLightDir.value.normalize();
    renderU.uLook.value.z*=Math.max(.75,Math.min(1.25,1+(albumVars.daylight-.5)*.5));
    albumRoleTemp.copy(renderU.uLookRoles.value[2]);if(albumVars.warmth>0)renderU.uLookRoles.value[3].lerp(albumRoleTemp,albumVars.warmth*.2);else renderU.uLookRoles.value[2].lerp(renderU.uLookRoles.value[3],-albumVars.warmth*.2);
    renderU.uCenter.value.x+=(albumEntryPose.cx-renderU.uCenter.value.x)*albumBoundary.opening;renderU.uCenter.value.y+=(albumEntryPose.cy-renderU.uCenter.value.y)*albumBoundary.opening;renderU.uRadius.value+=(albumEntryPose.r-renderU.uRadius.value)*albumBoundary.opening;renderU.uCenter.value.x+=(albumExitPose.cx-renderU.uCenter.value.x)*albumBoundary.closing;renderU.uCenter.value.y+=(albumExitPose.cy-renderU.uCenter.value.y)*albumBoundary.closing;renderU.uRadius.value+=(albumExitPose.r-renderU.uRadius.value)*albumBoundary.closing;
  }

  return {applyDevices,applyAlbumLight};
}
