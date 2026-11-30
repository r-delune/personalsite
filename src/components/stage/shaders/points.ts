// Particle shader declarations and fragments.
import {COMMON,SURFACE_GLSL,DEVICE_GLSL} from './common.ts';
import {COLOUR_HISTORY,CULL_BAND} from '../coupling.ts';
import {POINTS_MAIN} from './points-main.ts';
export const POINTS_VERTEX=`
#define FACE_OCTAVES 1.
${COMMON}
${SURFACE_GLSL}
attribute float aOrder;
attribute float aInscription;
uniform sampler2D uInscriptionTargets;
uniform vec4 uInscription, uInscriptionRect;
uniform float uInscriptionFade, uTextPass, uSimulatedParticles;
uniform vec2 uInscriptionTravel;
attribute vec4 aSeed; // x,y,z random; w kind: 0 surface, 1/2/3 dust depth, 4 ring
uniform vec2 uParallax;
uniform float uSpin, uDrift, uTwinkle, uDisturb, uSurfaceAlpha, uRimAlpha, uRimGain,
  uDustAlpha, uSparkle, uColour, uDim, uRingAlpha, uOrbit, uRippleLight;
uniform float uMobile;
uniform float uPathFade;
uniform vec3 uLightDir, uSeedPhase, uAccent, uAccent2, uMoon, uMoonDark;
uniform vec4 uRipple;
uniform vec4 uOnsets[4];
uniform vec4 uShock;
uniform float uFlow, uPulse, uWave;
uniform vec4 uTexture, uGesture, uWeather;
${DEVICE_GLSL}
uniform vec4 uStorm;
uniform float uStormTempo;
uniform vec4 uParticleRain;
uniform float uRainClock, uRainMusic, uParticleDirection;
uniform vec4 uBeat, uBands, uMarker, uJourney, uInstruments, uLayerTexture;
uniform float uCullDensity,uCullDustDensity,uLifeTime,uParticleMode;
uniform vec4 uQualityFade;
uniform vec4 uColourHistory[${COLOUR_HISTORY}];
uniform vec3 uParticlePalette[5];
float softCull(float seed,float keep) { return smoothstep(seed-${CULL_BAND/2},seed+${CULL_BAND/2},keep); }
vec2 pointExclusions(vec2 css) { return exclusionFields(css); }
float exclusionCull(float seed,float keep,vec2 e) {
  return mix(softCull(seed,keep*mix(1.,.68,e.x)),softCull(seed,keep*mix(1.,.68,e.y)),uCullExclBlend);
}
vec3 layerTemperature(vec3 tone) {
  // Interpolate existing cover tones only; no hue is introduced.
  vec3 cool=uAccent.b-uAccent.r>uAccent2.b-uAccent2.r?uAccent:uAccent2;
  vec3 warm=uAccent.b-uAccent.r>uAccent2.b-uAccent2.r?uAccent2:uAccent;
  return mix(tone,mix(warm,cool,uLayerTexture.y),abs(uLayerTexture.y-.5)*.24*uLayerTexture.z);
}
uniform vec4 uEvolution;
uniform vec3 uEvolutionPhase,uEvolutionModes,uEvolutionOld[2],uEvolutionNew[2],uEvolutionNext[2];
uniform float uEvolutionTime;
uniform vec2 uEvolutionCounts;
float stableColourSeed(){return fract(sin(aOrder*1234.567+17.13)*43758.5453);}
float evolutionRank(float source){
 float kind=aSeed.w;
 if(source>2.5)return stableColourSeed();
 if(source>.5&&source<1.5)return kind<.5?(position.x+1.)*.5:.5+asin(sin(position.y))/3.14159265;
 if(source>1.5)return kind<.5?(1.-position.y)*.5:.5-asin(cos(position.y))/3.14159265;
 if(kind<.5)return 1.-abs(position.z);
 if(kind<1.5)return clamp((position.x-1.05)/2.2,0.,1.);
 if(kind<2.5)return pow(clamp((position.x-1.04)/1.3,0.,1.),1./2.4);
 if(kind<3.5)return pow(clamp((position.x-1.04)/1.6,0.,1.),1./1.6);
 return position.x<1.55?.7*clamp((position.x-1.38)/.14,0.,1.):.7+.3*clamp((position.x-1.58)/.07,0.,1.);
}
float evolutionMix(float mode,float phase,vec2 local){
 float seeded=fract(aSeed.z+phase);
 if(mode<.5)return seeded;
 if(mode<1.5)return clamp((aSeed.w-1.)*.35+seeded*.3,0.,1.);
 if(mode<2.5)return clamp((local.y+2.4)/4.8,0.,1.);
 return fract(uEvolutionTime*.08+aSeed.z+phase);
}
float colourFront(float rank,float progress){return progress>=1.?1.:smoothstep(rank,min(1.,rank+.025),progress);}
vec3 evolveParticle(vec3 col,vec2 local){
 float rank=evolutionRank(uEvolution.z),turned=colourFront(rank,uEvolution.x),nextRank=evolutionRank(mod(uEvolution.z+1.,4.));
 vec3 old=mix(uEvolutionOld[0],uEvolutionOld[1],evolutionMix(uEvolutionModes.x,uEvolutionPhase.x,local));
 vec3 now=mix(uEvolutionNew[0],uEvolutionNew[1],evolutionMix(uEvolutionModes.y,uEvolutionPhase.y,local));
 vec3 future=mix(uEvolutionNext[0],uEvolutionNext[1],evolutionMix(uEvolutionModes.z,uEvolutionPhase.z,local));
 vec3 tone=mix(old,now,turned);float anticipate=colourFront(nextRank,uEvolution.y);tone=mix(tone,future,anticipate);
 float accent=0.;for(int i=0;i<4;i++){float age=max(0.,uOnsets[i].x);accent=max(accent,(1.-smoothstep(.03,.5,age))*step(0.,uOnsets[i].x)*min(1.,uOnsets[i].y));}
 float count=aSeed.w>.5&&aSeed.w<1.5?uEvolutionCounts.y:uEvolutionCounts.x;float accentLimit=floor(.03*floor(count*uQualityFade.x));float cohort=1.-step(accentLimit,floor(aOrder*count));
 tone=mix(tone,uEvolutionNew[1],cohort*accent);
 float y=dot(col,vec3(.2126,.7152,.0722));tone*=y/max(.001,dot(tone,vec3(.2126,.7152,.0722)));
 return mix(col,tone,.85)*(.82+.36*stableColourSeed());
}
vec3 particleTone(float seed) {
  int tone=int(floor(seed*5.));
  for(int i=0;i<5;i++)if(tone==i)return layerTemperature(uParticlePalette[i]);
  return layerTemperature(uParticlePalette[4]);
}
vec3 orbitMasks(vec2 p) {
  vec3 masks=vec3(0.);
  for(int i=0;i<3;i++) {
    float fi=float(i),tilt=uLook.x>.5?.38:-.48+fi*.34;
    vec2 o=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*p;
    float radius=uLook.x>.5?1.32+fi*.15:1.24+fi*.18+uMarker.z*.035+uJourney.x*1.4;
    float distance_=abs(length(vec2(o.x,o.y/(uLook.x>.5?.28:.38+fi*.11)))-radius);
    masks[i]=1.-smoothstep(.08,.2,distance_);
  }
  return masks;
}
// Temporal convolution of each seed's front crossings. Its own .6–1.2s
// window handles arrivals, reversals and band-local shifts without GPU state.
float particleColour(float distance_,float seed,vec3 masks) {
  float trigger=.03+.84*clamp(distance_/2.4,0.,1.)+.08*seed;
  float duration=.6+.6*fract(seed*7.13);
  float sum=0.;
  for(int i=0;i<${COLOUR_HISTORY-1};i++) {
    vec4 a=uColourHistory[i],b=uColourHistory[i+1];
    if(a.x>=duration)break;
    float span=max(0.,min(duration,b.x)-min(duration,a.x));
    float front=(a.y+b.y)*.5;
    float colour=smoothstep(trigger-.02,trigger+.02,front);
    float band=a.z<.5?0.:(a.z<1.5?masks.x:(a.z<2.5?masks.y:masks.z));
    colour=max(colour,band*a.w);
    sum+=span*colour;
  }
  return smoothstep(0.,1.,sum/duration);
}
varying float vAlpha;
varying vec3 vColor;
// Point footprint in device px: core radius, edge softness, glow share.
varying vec3 vShape;
varying float vHalf;
varying vec3 vDrop;
void hide(){ gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; vAlpha = 0.; }
float ripple(float ang){
  if (uRipple.x < 0.) return 0.;
  float front = uRipple.y + uRipple.x / uRipple.w * 2.2;
  float da = abs(mod(ang - front + 3.14159265, 6.2831853) - 3.14159265);
  float env = smoothstep(0., .5, uRipple.x) * (1. - smoothstep(uRipple.w * .55, uRipple.w, uRipple.x));
  return exp(-da * da * 5.) * env * uRipple.z;
}
// Two counter-travelling wave trains around the limb; one crest per pulse.
float limbWave(float ang){
  float t = uPulse * 6.2831853;
  return sin(ang * 5. - t + sin(ang * 2. + uFlow * .07) * 1.2) * .65
    + sin(ang * 9. + t * .5 - uFlow * .05) * .35;
}
// Analytic curl of four incommensurate Fourier-noise potentials.
// div(curl(A))=0: stream/fold motion, no per-point CPU work or texture fetch.
vec3 curlField(vec3 p){
  if(uCurlEnabled>.5)return simplexCurl(p);
  return cross(vec3(.7,1.3,-.9),vec3(.2,.8,.4))*cos(dot(p,vec3(.7,1.3,-.9)))
    + cross(vec3(-1.7,.6,1.1),vec3(.7,-.3,.2))*cos(dot(p,vec3(-1.7,.6,1.1))+1.8)*.55
    + cross(vec3(2.9,-2.1,.8),vec3(.1,.4,-.8))*cos(dot(p,vec3(2.9,-2.1,.8))+4.1)*.22
    + cross(vec3(-3.6,1.7,2.4),vec3(.6,.2,.3))*cos(dot(p,vec3(-3.6,1.7,2.4))+2.7)*.1;
}
`+POINTS_MAIN;
export const POINTS_FRAGMENT = /* glsl */ `
varying float vAlpha;
varying vec3 vColor;
varying vec3 vShape;
varying float vHalf;
varying vec3 vDrop;
void main(){
  vec2 footprint=(gl_PointCoord-.5)*2.*vHalf;
  float along=clamp(dot(footprint,vDrop.xy),-vDrop.z,vDrop.z);
  float dpx=length(footprint-vDrop.xy*along); // oriented soft capsule, device px
  float core = 1. - smoothstep(vShape.x - vShape.y, vShape.x + vShape.y, dpx);
  float halo = vShape.z > 0. ? exp(-dpx * dpx / (vShape.x * vShape.x * 4.)) : 0.;
  float a = (core * (1. - vShape.z) + halo * vShape.z) * vAlpha;
  if (a < .002) discard;
  gl_FragColor = vec4(vColor, a);
}
`;
