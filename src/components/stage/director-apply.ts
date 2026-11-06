import type { DirectorFrame } from './director.ts';
import type { StageUniforms } from './scene.ts';
import { CAPS } from './params.ts';
export const createDirectorContribution=()=>({radius:1,rimAdd:0,rimCap:CAPS.rim as number,sparkleFactor:1,sparkleCap:CAPS.sparkle as number,colourFactor:1,colourFloor:0,gather:0,bloom:0});
export type DirectorContribution=ReturnType<typeof createDirectorContribution>;
/** Single adapter from musical channels to existing render passes. */
export function applyDirector(frame:DirectorFrame,u:StageUniforms,caps:typeof CAPS,coupling:number,quality:number,reduced:boolean,budget=false,sparkleBase=.22,contribution?:DirectorContribution) {
  const a=frame.channels,c=reduced?0:coupling*Math.min(1,quality*1.5);
  u.uTexture.value.set(frame.texture[0]*c,frame.texture[1]*c,quality>=.5?frame.texture[2]*coupling:0,frame.texture[3]*frame.act*coupling);
  u.uGesture.value.set(a[0]*coupling,a[1]*c,a[2]*coupling,a[3]*c);
  u.uWeather.value.set(a[4]*c,a[5]*c,frame.pressure,reduced?0:1);
  // Total gain includes continuous output. Reserve headroom even between
  // previews, proving the rolling 8s cap analytically (see director tests).
  const burst=budget&&!reduced?frame.budget*c:0;
  const rimCap=budget ? .30+.25*burst:caps.rim;
  const sparkleCap=budget ? .14+.56*burst:caps.sparkle;
  if(contribution){
    contribution.radius=1+.025*a[1]*c+.055*burst-.025*a[3]*c+.03*a[5]*c;
    contribution.rimAdd=.15*a[1]*c+.08*a[4]*c;contribution.rimCap=rimCap;
    contribution.sparkleFactor=1+.35*a[0]*coupling;contribution.sparkleCap=sparkleCap;
    contribution.colourFactor=1-.15*a[5]*c;contribution.colourFloor=reduced?.08*frame.texture[3]:0;
    contribution.gather=a[3]*c;contribution.bloom=Math.max(a[4],a[7])*c;return;
  }
  u.uRimGain.value=Math.min(1+rimCap-.12*u.uBeat.value.z,u.uRimGain.value+.15*a[1]*c+.08*a[4]*c);
  u.uSparkle.value=Math.min(u.uSparkle.value*(1+.35*a[0]*coupling),sparkleBase*(1+sparkleCap));
  u.uRadius.value*=1+.025*a[1]*c+.055*burst-.025*a[3]*c+.03*a[5]*c;
  u.uColour.value*=1-.15*a[5]*c;
  if(reduced)u.uColour.value=Math.max(u.uColour.value,.08*frame.texture[3]);
  u.uMarker.value.x=a[3]*c;
  u.uMarker.value.y=Math.max(a[4],a[7])*c;
}
