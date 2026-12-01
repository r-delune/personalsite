import {CameraRig,type CameraTarget,type CameraContext} from './camera.ts';
import {boundedFraming} from './framing.ts';
import {poseFor,easeInOut,type Pose} from './coupling.ts';
import {isListeningSurface,type Storyboard} from './storyboard.ts';
import {phraseFrame} from './phrase.ts';
import type {StageBridge} from '../../lib/stage-bridge.ts';
import type {StageUniforms} from './scene.ts';
import type {Color} from 'three';
import type {prepareDevices} from './devices.ts';

export interface CameraDriveInput {
  fixedCamera:boolean;
  bridge:StageBridge;
  story:Storyboard|null;
  deviceCameraTo:readonly {cx:number;cy:number;r:number}[];
  devicePlan:ReturnType<typeof prepareDevices>|null;
  sectionRoles:readonly number[];
  rimPlan:readonly (readonly Color[])[];
  albumEntryPose:Pose;
  albumExitPose:Pose;
  albumBoundary:{opening:number;closing:number};
  reduced:()=>boolean;
  focusSteering:()=>boolean;
}

/** One persistent rig. Live input getters follow story loads without resetting its velocity. */
export function createCameraDrive(renderU:StageUniforms,input:CameraDriveInput,initialAspect:number){
  const cameraRig=new CameraRig(renderU.uCenter.value.x,renderU.uCenter.value.y,Math.min(renderU.uRadius.value,.62*Math.min(1,initialAspect)));
  const cameraTarget:CameraTarget={x:0,y:0,r:1,focus:0};
  const cameraContext:CameraContext={item:null,section:'',critical:false,reduced:false,interactive:false,aspect:1};
  const springPose:Pose={cx:0,cy:0,r:1,calm:1};
  function step(dt:number){
    const {fixedCamera,bridge,story,deviceCameraTo,devicePlan,sectionRoles,rimPlan,albumEntryPose,albumExitPose,albumBoundary,reduced,focusSteering}=input;
    if(fixedCamera)return; // Explicit development-only calibration, not a playback view.
    const snap=bridge.getSnapshot(),listening=isListeningSurface(snap.ui,snap.route)&&(!story?.improv||snap.ui==='storyboard');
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
    const c=cameraRig.step(cameraTarget,dt,cameraContext);
    // Phrase perspective (Brian, 1 Dec): rise over the top of the globe mid-song and come back, in time with the bars.
    const ph=listening&&story&&!reduced()?phraseFrame(story,snap.positionSec):null,k=ph?.persp??0;
    if(k>0){const r=c.r*(1+2*k);renderU.uCenter.value.set(c.x,c.y+(-.3-r*.97-c.y)*k);renderU.uRadius.value=r;}else{renderU.uCenter.value.set(c.x,c.y);renderU.uRadius.value=c.r;}
    renderU.uFocus.value=c.focus;
    renderU.uCameraOrbit.value.set(c.orbitX,c.orbitY);
    if(cameraContext.interactive)renderU.uParallax.value.set(c.parallaxX,c.parallaxY);
    renderU.uCursor.value.set(c.steerX*renderU.uAspect.value,-c.steerY,.24,cameraContext.interactive?Math.min(1,Math.hypot(c.steerX,c.steerY)*3):0);
  }
  return {rig:cameraRig,step};
}
