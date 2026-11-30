import {SURFACE_SYNTH_GLSL} from './surface-synth-glsl.ts';
import {ATMOSPHERE_GLSL} from './atmosphere-glsl.ts';
// The one scene (D-014): a lit particle moon with a terminator, a thin
// atmosphere, three parallax depths of dust and (variant B) a debris ring,
// shot through one lens (ACES + sRGB, grain, vignette, dither).
// Buffers are generated once; all motion is shader time and parameters.
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color, DataTexture, Data3DTexture, RGBAFormat, RGFormat,
  CustomBlending,
  HalfFloatType,
  FloatType, RGBFormat,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  OrthographicCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  Texture, TextureLoader, RepeatWrapping, LinearFilter,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type WebGLRenderer,
} from "three";

import { QualityFade, CullThreshold, ColourFront, EXCLUSION_FADE_STEP, COLOUR_HISTORY, CULL_BAND, LIFE_PHASE, LIFE_PERIOD } from "./coupling.ts";
import { MAX_EXCLUSIONS, PALETTE } from "./params.ts";
import { createMotionReadback } from './motion-readback.ts';
import { FLOW_GLSL, flowVolume } from './flow.ts';

import {initialLookRoleColours} from './look-pass.ts';
import { FACE_NOISE_GLSL } from "./face-noise.ts";
import { WEATHER_TRANSITION_GLSL as WEATHER_GLSL, WEATHER_TRANSITION_BODY as WEATHER_BODY, WEATHER_TRANSITION_COMPOSITE as WEATHER_COMPOSITE, WEATHER_TRANSITION_FRONT as WEATHER_FRONT } from "./weather-transition-glsl.ts";
import {WAVE_FIELD_FRAGMENT} from "./wave-field";
import { FACES_GLSL as DEV_FACES_GLSL } from "./faces.ts";

const linear = (hex: string) => new Color(hex); // three converts sRGB hex → linear


function makeUniforms(mobile: boolean, flow = false) {
  const earthReady = { value: 0 };
  const size=flow?64:1,noise=new Data3DTexture(flow?flowVolume(size):new Uint8Array(2),size,size,size);
  noise.format=RGFormat;noise.type=UnsignedByteType;noise.minFilter=noise.magFilter=LinearFilter;
  noise.wrapS=noise.wrapT=noise.wrapR=RepeatWrapping;noise.unpackAlignment=1;noise.needsUpdate=true;
  return {
    uInscriptionTargets: { value: new DataTexture(new Float32Array(4),1,1,RGBAFormat,FloatType) },
    uInscription: { value: new Vector4(-1,2.2,3,0) },
    uInscriptionRect: { value: new Vector4(0,0,0,0) },
    uInscriptionFade: { value: 1 },
    uTextPass: { value: 0 },
    uInscriptionTravel: { value: new Vector2(0,1) },
    uAspect: { value: 1 },
    uViewport: { value: new Vector2(1, 1) },
    uDpr: { value: 1 },
    uCenter: { value: new Vector2(1, -1) },
    uRadius: { value: 1.3 },
    uCalm: { value: 1 },
    uSpin: { value: 0 },
    uDrift: { value: 0 },
    uTwinkle: { value: 0 },
    uMotion: { value: 1 },
    uDisturb: { value: 0 },
    uSurfaceAlpha: { value: 0.2 },
    uRimAlpha: { value: 0.6 },
    uRimGain: { value: 1 },
    uFace: { value: new Vector4(0,0,0,0) },
    uFaceMod: { value: new Vector4(0,.3,0,0) },
    uFaceParams: { value: new Vector4(2,1,0,.5) },
    uFaceClock: { value: 0 },
    uFaceEnabled: { value: 0 },
    uFaceNoise: { value: 0 },
    uCurlEnabled: { value: 0 },
    uFaceGlow: { value: new Vector2(0, 0) },
    // Two packed uniforms per group: settings and a shared clock/drive. Off by default.
    uOutflow: { value: Array.from({length:4},()=>new Vector4()) },
    uRainLab: { value: Array.from({length:4},()=>new Vector4()) },
    uMistLab: { value: new Vector4() },
    uWeatherClock: { value: new Vector4() },
    uOutflowB: { value: Array.from({length:4},()=>new Vector4()) },
    uRainLabB: { value: Array.from({length:4},()=>new Vector4()) },
    uMistLabB: { value: new Vector4() },
    uWeatherMix: { value: 0 },
    tWaveField: { value: null as Texture|null },
    uWaveRect: { value: new Vector4(0,0,1,1) },
    uWaveCached: { value: 0 },
    uSectionLook: { value: new Vector4(0,0,0,0) },
    uLook: { value: new Vector4(0,1,1,3) },
    uEmber: { value: new Vector4(0,0,.5,0) },
    uEmberColour: { value: new Vector3(.8,.45,.25) },
    uEclipse: { value: new Vector2(0,0) },
    uFlare: { value: new Vector4(0,0,1,0) },
    uFlareA: { value: Array.from({length:12},()=>new Vector4(-99,1,0,0)) },
    uFlareB: { value: Array.from({length:12},()=>new Vector4(0,0,0,0)) },
    uLookRoles: {value:initialLookRoleColours([PALETTE.accent,PALETTE.accent2]).map(c=>new Vector3().fromArray(c))},
    uOrganic: { value: new Vector2(0,0) },
    uSurfaceMood: { value: new Vector4(0, 0, 0, 0) },
    uComplement: { value: linear('#7ca8bb') },
    uEarthMap: { value: new Texture() },
    uComplement2: { value: linear('#7ca8bb') },
    uComplementShare: {value:.5},
    uSurfaceShape: {value:new Vector4(2,1,0,0)},
    uEarthOcean: {value:linear('#a9c5e5')},
    uEarthLand: {value:linear('#a080b5')},
    uEarthReady: earthReady,
    uDensity: { value: 0.88 },
    uDustAlpha: { value: 0.3 },
    uSparkle: { value: 0.2 },
    uAtmoIntensity: { value: 0.3 },
    uAtmoThick: { value: 0.05 },
    uEdge: { value: 0 },
    uColour: { value: 0.1 },
    uColourFront: { value: 0 },
    uColourHistory: { value: new Float32Array(COLOUR_HISTORY*4) },
    uParticleMode: { value: 0 },
    uParticlePalette: { value: [linear(PALETTE.accent),linear(PALETTE.accent2),linear(PALETTE.accent),linear(PALETTE.accent2),linear(PALETTE.moon)] },
    uBandTint: { value: new Vector4(0,0,0,0) },
    uLifeTime: { value: 0 },
    uCullDensity: { value: .88 },
    uCullDustDensity: { value: .72 },
    uQualityFade: { value: new Vector4(1,1,1,0) },
    uCullExcl: { value: Array.from({length:MAX_EXCLUSIONS},()=>new Vector4()) },
    uPrevCullExcl: { value: Array.from({length:MAX_EXCLUSIONS},()=>new Vector4()) },
    uCullExclCount: { value: 0 }, uPrevCullExclCount: { value: 0 },
    uCullExclBlend: { value: 1 }, uCullExclStable: { value: 1 },
    uDim: { value: 1 },
    uPathFade: { value: 1 },
    uLightDir: { value: new Vector3(0.5, 0.68, 0.3).normalize() },
    uSeedPhase: { value: new Vector3(0, 0, 0) },
    // x = age (s, <0 = none), y = start angle, z = strength, w = duration
    uRipple: { value: new Vector4(-1, 0, 0, 3) },
    /** Plan 40 D: kick/HIT shockwave (age s, strength, 0, 0); age < 0 = none. */
    uShock: { value: new Vector4(-1, 0, 0, 0) },
    uRingAlpha: { value: 0 },
    /** 0..1 share of the rim cap left for ripple brightness. */
    uRippleLight: { value: 1 },
    uOrbit: { value: 0 },
    uBeat: { value: new Vector4(0, 0, 0, 0) },
    uJourney: { value: new Vector4(0,0,0,0) },
    uTexture: { value: new Vector4(0,0,0,0) },
    uGesture: { value: new Vector4(0,0,0,0) },
    uWeather: { value: new Vector4(0,0,0,0) },
    // Signature envelope, column spread, direction (-1 = rain), clock age.
    uStorm: { value: new Vector4(0,0,0,0) },
    uStormTempo: { value: 120 },
    uEvolution:{value:new Vector4(1,0,0,0)},uEvolutionPhase:{value:new Vector3()},uEvolutionModes:{value:new Vector3()},uEvolutionTime:{value:0},uEvolutionCounts:{value:new Vector2(1,1)},uEvolutionOld:{value:[linear(PALETTE.accent),linear(PALETTE.accent2)]},uEvolutionNew:{value:[linear(PALETTE.accent),linear(PALETTE.accent2)]},uEvolutionNext:{value:[linear(PALETTE.accent),linear(PALETTE.accent2)]},
    uBeauty:{value:new Vector4(1,.5,.1,0)},uBeautyBody:{value:0},
    uDevice: {value:new Vector4(0,0,0,0)},uDeviceRain:{value:new Vector4(1,1,1,0)},uDeviceEnabled:{value:0},
    uLiving:{value:new Vector4()},uLivingPulse:{value:new Vector4()},uLivingDetail:{value:new Vector4()},uAtmosphereGain:{value:1},uRimColour:{value:new Color("#9cbec5")},uRimColour2:{value:new Color("#b9a4bd")},uFocus:{value:0},uCameraOrbit:{value:new Vector2()},uCursor:{value:new Vector4()},
    uRainDropSize:{value:1},
    uStarDensity:{value:1},
    uTheme:{value:new Vector4()},uColourMoment:{value:0},
    uSynth:{value:new Vector4()},uSynthParams:{value:new Vector4(2,.5,.04,0)},
    uModulation:{value:new Vector4()},uMusicDetail:{value:new Vector4()},uMusicScene:{value:new Vector4()},
    uPrivateStage:{value:0},uParticleState:{value:new Vector4()},uBackdrop:{value:new Vector4()},uAtmosphere:{value:new Vector4()},
    uParticleDirection: {value:1},
    uParticleRain: { value: new Vector4(0,0,0,-1) },
    uRainClock: { value: 0 },
    uRainMusic: { value: 1 },
    uSolar: { value: new Vector4(0,0,0,0) },
    uSolarLight: { value: 0 },
    uProgressionFlip: { value: 0 },
    uMarker: { value: new Vector4(0,0,0,0) },
    uInstruments: { value: new Vector4(0,0,0,0) },
    // air, brightness, layer presence × playback coupling, reserved
    uLayerTexture: { value: new Vector4(0,0,0,0) },
    uOnsets: { value: Array.from({length:4},()=>new Vector4(-1,0,0,0)) },
    uBands: { value: new Vector4(0, 0, 0, 0) },
    /** Ambient texture clock (s, integrated; slows behind text and in calm poses). */
    uFlow: { value: 0 },
    uFlowEnabled: { value: 0 },
    uFlowRate: { value: 0 },
    uFlowOctaves: { value: mobile ? 3 : 5 },
    uFlowNoise: { value: noise },
    /** Rhythm phase in cycles: rest period at idle, tempo breath while playing. */
    uPulse: { value: 0 },
    /** Ambient texture amplitude (1 at rest; CAPS.texture above that). */
    uWave: { value: 1 },
    /** Pointer parallax in half-height units (desktop, fine pointer). */
    uParallax: { value: new Vector2(0, 0) },
    uExcl: { value: Array.from({ length: MAX_EXCLUSIONS }, () => new Vector4()) },
    uExclCount: { value: 0 },
    uExclPad: { value: 120 },
    uAccent: { value: linear(PALETTE.accent) },
    uAccent2: { value: linear(PALETTE.accent2) },
    uMoon: { value: linear(PALETTE.moon) },
    uMoonDark: { value: linear(PALETTE.moonDark) },
    uBg: { value: linear(PALETTE.bg) },
    /** Plan 40 H: the track's space colour behind everything (clear colour). */
    uSpace: { value: linear(PALETTE.bg) },
    uBloom: { value: 0 },
    uMobile: { value: mobile ? 1 : 0 },
  };
}
export type StageUniforms = ReturnType<typeof makeUniforms>;

// Vũ's private face renderer stays in the development build only.
const FACES_GLSL = (import.meta.env?.DEV !== false || import.meta.env.PUBLIC_AV_RELEASE_ENABLED) ? DEV_FACES_GLSL : `
uniform vec4 uFace,uFaceMod,uFaceParams;
uniform float uFaceClock,uFaceEnabled,uCurlEnabled,uFaceNoise;
vec4 faceLight(vec3 p,float d,float m,vec3 s,vec4 b,vec4 t){return vec4(0.);}
vec4 faceComposite(vec3 p,float n,float t,float d,vec4 b){return vec4(0.);}
`;
const COMMON = /* glsl */ `
${FLOW_GLSL}
uniform float uAspect, uDpr, uRadius, uCalm, uMotion, uExclPad;
uniform vec2 uViewport, uCenter;
uniform vec4 uLook; // enabled, ring variant (1/2/3), light, rung
uniform vec4 uEmber; // Plan H ember: amount, level, breath, warmth
uniform vec3 uEmberColour; // warm role colour, prepared on the CPU
uniform vec2 uEclipse; // Plan H eclipse: amount, bead
uniform vec4 uSolar;
uniform float uSolarLight, uProgressionFlip;
// Invert effect radiance in its existing mask, preserving hue and zero light.
vec3 flipEffect(vec3 colour){
 float peak=max(colour.r,max(colour.g,colour.b));
 float inverted=clamp(1.-peak,.15,.85);
 return colour*mix(1.,inverted/max(.15,peak),uProgressionFlip);
}
uniform vec4 uFlare; // Plan H flares: grains on, trip, strength, hot spots on
uniform vec4 uFlareA[12]; // per burst slot: age (-99 idle), life, limb angle, energy
uniform vec4 uFlareB[12]; // per burst slot: eject, branch depth, heavy, seed
uniform vec3 uLookRoles[4]; // deep, body, key, air; prepared in OKLab on item load
${FACE_NOISE_GLSL}
${SURFACE_SYNTH_GLSL}
${FACES_GLSL}
uniform vec4 uExcl[${MAX_EXCLUSIONS}];
uniform int uExclCount;
vec2 toCss(vec2 p){
  vec2 ndc = vec2(p.x / uAspect, p.y);
  return vec2((ndc.x * .5 + .5) * uViewport.x, (.5 - ndc.y * .5) * uViewport.y);
}
uniform vec4 uCullExcl[12],uPrevCullExcl[12];
uniform int uCullExclCount,uPrevCullExclCount;
uniform float uCullExclBlend,uCullExclStable;
// Share the fading text-protection field across particles, body and lens.
vec2 exclusionFields(vec2 css) {
  vec2 f=vec2(0.);
  for(int i=0;i<12;i++) {
    if(uCullExclStable>.5 && i>=uCullExclCount) break;
    if(uCullExclStable<.5 && i<uPrevCullExclCount) {
      vec4 r=uPrevCullExcl[i];vec2 q=abs(css-(r.xy+r.zw)*.5)-(r.zw-r.xy)*.5;
      float d=length(max(q,0.))+min(max(q.x,q.y),0.);
      f.x=max(f.x,1.-smoothstep(0.,uExclPad,d));
    }
    if(i<uCullExclCount) {
      vec4 r=uCullExcl[i];vec2 q=abs(css-(r.xy+r.zw)*.5)-(r.zw-r.xy)*.5;
      float d=length(max(q,0.))+min(max(q.x,q.y),0.);
      f.y=max(f.y,1.-smoothstep(0.,uExclPad,d));
    }
  }
  return uCullExclStable>.5?vec2(f.y):f;
}
float exclusion(vec2 css) {
  vec2 f=exclusionFields(css);
  return mix(f.x,f.y,uCullExclBlend);
}

`;

const SURFACE_GLSL = /* glsl */ `
uniform vec4 uSectionLook;
uniform vec2 uOrganic;
uniform vec2 uFaceGlow;
uniform vec4 uSurfaceMood;
uniform vec3 uComplement,uComplement2,uEarthOcean,uEarthLand;
uniform float uComplementShare;
// mask (seed/band/patch), arrival spread, body reveal, literal palette preview
uniform vec4 uSurfaceShape;
uniform sampler2D uEarthMap;
uniform float uEarthReady;
vec3 surfaceTone(vec3 before,vec3 after) {
  return after*min(1.,dot(before,vec3(.2126,.7152,.0722))/max(.00001,dot(after,vec3(.2126,.7152,.0722))));
}
vec2 earthUV(vec3 ground) {
  vec2 uv=vec2(fract(.75-atan(ground.z,ground.x)/6.2831853),asin(clamp(ground.y,-1.,1.))/3.14159265+.5);
  return uv;
}
vec2 earthGeography(vec3 ground) {
  return texture2D(uEarthMap,earthUV(ground)).rg;
}
`;

const DEVICE_GLSL=/* glsl */ `
uniform vec4 uTheme;
uniform vec4 uLiving,uLivingPulse,uLivingDetail;
uniform vec3 uRimColour,uRimColour2;
uniform float uFocus,uStarDensity;
uniform vec2 uCameraOrbit;
uniform vec4 uCursor;
uniform float uColourMoment;
uniform vec4 uModulation,uMusicDetail,uMusicScene;
uniform vec4 uParticleState,uBackdrop,uAtmosphere;
uniform float uPrivateStage;
uniform vec4 uDevice, uDeviceRain;
uniform float uDeviceEnabled,uBeautyBody;
uniform vec4 uBeauty;
vec3 beautyTint(vec3 c,float amount){float y=dot(c,vec3(.2126,.7152,.0722));return mix(c,uBeauty.rgb*y/max(.01,dot(uBeauty.rgb,vec3(.2126,.7152,.0722))),amount);}
float sceneVisibility(vec2 p){
 float a=uMusicScene.x,b=uMusicScene.y;
 float va=a<.5||a>3.5?1.:a>2.5?1.-smoothstep(-.6,-.3,p.y):0.;
 float vb=b<.5||b>3.5?1.:b>2.5?1.-smoothstep(-.6,-.3,p.y):0.;
 return mix(va,vb,uMusicScene.z);
}
float deviceLevel(float id){return uDeviceEnabled*(step(abs(uDevice.x-id),.1)*uDevice.y+step(abs(uDevice.z-id),.1)*uDevice.w);}
`;
const POINTS_VERTEX = /* glsl */ `
#define FACE_OCTAVES 1.
${COMMON}
${SURFACE_GLSL}
attribute float aOrder;
attribute float aInscription;
uniform sampler2D uInscriptionTargets;
uniform vec4 uInscription, uInscriptionRect;
uniform float uInscriptionFade, uTextPass;
uniform vec2 uInscriptionTravel;
attribute vec4 aSeed; // x,y,z random; w kind: 0 surface, 1/2/3 dust depth, 4 ring
uniform vec2 uParallax;
uniform float uSpin, uDrift, uTwinkle, uDisturb, uSurfaceAlpha, uRimAlpha, uRimGain,
  uDensity, uDustAlpha, uSparkle, uColour, uDim, uRingAlpha, uOrbit, uRippleLight;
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
uniform vec4 uQualityFade,uBandTint;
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
void main(){
  bool owned=uInscription.x>=0. && aInscription>=0. && aInscription<uInscription.w;
  if(uTextPass>.5&&!owned){hide();return;}
  vDrop=vec3(0.);
  float kind = aSeed.w;
  // Mix independent seed components: density culling must not select a
  // shared lifecycle phase or bias the visible field toward short periods.
  float lifePeriod=4.+8.*fract(aSeed.z*${LIFE_PERIOD[0]}+aSeed.y*${LIFE_PERIOD[1]});
  float lifePhase=6.2831853*fract(aSeed.x*${LIFE_PHASE[0]}+aSeed.y*${LIFE_PHASE[1]}+aSeed.z*${LIFE_PHASE[2]});
  vec2 pos;
  float alpha;
  vec3 col;
  float size;
  float soft = 0.; // extra edge softness (device px): depth of field
  float coverage = 1.;
  float glow = 0.; // share of light in a wide halo
  if (kind < .5) {
    // ---- surface: a lit body, dense at the limb and thinning inwards
    vec3 materialPosition = position;
    if(uFlowEnabled>.5)materialPosition=flowRotate(position,uFlow*flowBand(position.y));
    vec3 p = materialPosition;
    float ca = cos(uSpin+uCameraOrbit.x), sa = sin(uSpin+uCameraOrbit.x);
    p = vec3(ca * p.x + sa * p.z, p.y, -sa * p.x + ca * p.z);
    float ct = cos(.38+uCameraOrbit.y), st = sin(.38+uCameraOrbit.y);
    p.yz = vec2(ct * p.y - st * p.z, st * p.y + ct * p.z);
    // x-ray is face 9 only; the digital surface (10) keeps the far side hidden.
    float xray=uFaceEnabled*uFace.w*mix(step(8.5,uFace.x)*step(uFace.x,9.5),step(8.5,uFace.y)*step(uFace.y,9.5),uFace.z)*(1.-uMobile);
    coverage *= mix(smoothstep(-.04,.04,p.z),mix(.08,.3,smoothstep(-.04,.04,p.z)),xray);
    if(coverage<.0005) {hide();return;}
    // Tangential wind vanishes at the silhouette; all added motion shares
    // the exclusion field so text never gets a new moving highlight.
    if(uTexture.x>.001) {
      float windGate=smoothstep(.001,.003,uTexture.x);
      float windCalm=1.-exclusion(toCss(uCenter+p.xy*uRadius));
      vec3 wind=curlField(p*(2.+uTexture.y*3.)+vec3(uFlow*(.035+.04*uTexture.x)));
      wind-=p*dot(wind,p);
      p+=wind*.006*uTexture.x*smoothstep(.02,.3,p.z)*uMotion*windCalm*windGate;
      p.xy+=vec2(-p.y,p.x)*uGesture.w*.004*smoothstep(.02,.3,p.z)*windCalm*windGate;
    }
    float limb = 1. - p.z;
    float lit = dot(p, uLightDir);
    float day = uLook.x>.5?smoothstep(-.025,.085,lit):smoothstep(-.14, .4, lit);
    vec3 q = materialPosition * 2.1 + uSeedPhase;
    float low = .5 + .5 * sin(q.x * 1.9 + sin(q.y * 2.4 + q.z * 1.3)) * sin(q.y * 1.4 + sin(q.z * 2.2 + q.x * .8));
    // second octave: fine relief inside the broad maria
    vec3 q2 = materialPosition * 6.7 + uSeedPhase.zxy;
    float hi = .5 + .5 * sin(q2.x + sin(q2.y * 1.7 + q2.z * .6)) * sin(q2.y * 1.3 + sin(q2.z * 1.9 + q2.x));
    float terr = clamp(low * .72 + hi * .42 - .08, 0., 1.);
    float earth=uSurfaceMood.y*uEarthReady;
    vec2 geography=vec2(0.);
    if(earth>.001)geography=earthGeography(materialPosition);
    float land=geography.r;
    float keep = mix(.34, 1., pow(limb, .55));
    // Reveal existing grains across the near face rather than allocate more.
    float face=smoothstep(.08,.65,p.z);
    float densityRoom=max(0.,1.25/max(1.,uCullDensity/.88)-1.);
    keep=min(1.,keep*(1.+min(densityRoom,face*(.08+.12*uFaceGlow.x+.05*uFaceGlow.y)*uSurfaceMood.w)));
    keep*=mix(1.,.7+.3*land,earth);
    // points cluster on the bright ground and thin out over the dark maria
    keep *= mix(.55, 1., terr);
    keep *= mix(1., uCullDensity, smoothstep(.55, .96, limb));
    pos = uCenter + p.xy * uRadius + uParallax * .25;
    float rip = ripple(atan(p.y, p.x)) * smoothstep(.7, 1., limb);
    pos += normalize(p.xy + 1e-5) * uRadius * .013 * rip;
    float lw = limbWave(atan(p.y, p.x)) * smoothstep(.78, 1., limb) * uWave;
    lw *= mix(1.,.45+.55*uInstruments.x,uLayerTexture.z);
    pos += normalize(p.xy+1e-5)*uRadius*.004*uInstruments.x*uLayerTexture.z*smoothstep(.78,1.,limb);
    pos += normalize(p.xy + 1e-5) * uRadius * .0045 * lw * uMotion;
    vec2 excls=pointExclusions(toCss(pos));
    float excl=mix(excls.x,excls.y,uCullExclBlend);
    coverage *= exclusionCull(aSeed.x,keep,excls);
    if(coverage<.0005) {hide();return;}
    alpha = uSurfaceAlpha * mix(.06, 1., day) * mix(.2, 1., terr * terr) * (.55 + .45 * aSeed.y);
    // weather: soft shadow bands drifting over the lit side (alpha only, so no point popping)
    vec3 cq = position * 3.2 + uSeedPhase.yzx;
    float lon = uFlow * .06;
    float cloud = .5 + .5 * sin(cq.x * 1.3 + sin(cq.y * 2.1 + lon) * 1.6 + lon * 1.7)
      * sin(cq.z * 1.7 + sin(cq.x * 1.4 - lon * .8) * 1.4 - lon);
    float contour=1.-smoothstep(0.,.12,abs(fract(terr*(6.+12.*uTexture.z+6.*uGesture.w)+uFlow*.006*uWeather.w)-.5)*2.);
    alpha*=1.+.25*contour*uTexture.z*day*(1.-excl);
    alpha *= 1. - .38 * smoothstep(.45, .85, cloud) * day * uMotion * mix(1., .4, excl);
    float rim = pow(limb, 4.) * uRimAlpha * mix(.12, 1., day) * (uRimGain + rip * .12 * uRippleLight);
    rim *= 1. + .16 * lw * mix(1., .4, excl);
    float barArc = pow(.5 + .5 * cos(atan(p.y, p.x) - uBeat.x * 6.2831853), 8.);
    float beatSoft = .5 + .5 * cos(uBeat.y * 6.2831853);
    rim += pow(limb, 4.) * uRimAlpha * day * uBeat.z * (.09 * barArc + .03 * beatSoft + .20 * uBeat.w) * mix(1., .3, excl);
    alpha += rim;
    vec3 surf = mix(uMoonDark, uMoon, day);
    float colour=uColour;
    if(uParticleMode>.001)colour=mix(colour,particleColour(0.,aSeed.z,vec3(0.))*smoothstep(0.,.25,lit)*smoothstep(.55,.96,limb),uParticleMode);
    vec3 tone=mix(mix(uAccent,uAccent2,(1.-day)*.8),particleTone(aSeed.y),uParticleMode);
    tone*=mix(1.,mix(.55,1.,terr),uParticleMode);
    vec3 rimCol = mix(uMoon, tone, colour * .85);
    col = mix(surf, rimCol, clamp(rim / max(alpha, 1e-3), 0., 1.));
    col=mix(col,mix(surf,tone,colour),uParticleMode);
    col = mix(col, uAccent2, (1. - day) * uColour * .3 * (1.-uParticleMode));
    col=mix(col,mix(uAccent,uAccent2,aSeed.y),uSectionLook.w*.8);
    alpha*=1.+uSectionLook.z*face*.7;
    // Stable cohorts keep neighbouring depths coherent; only sparse seeds
    // carry the complementary tint or a broad halo. No CPU colour uploads.
    float cohort=step(.9,aSeed.y);
    float glint=pow(.5+.5*sin(uTwinkle*(.13+.1*aSeed.z)+aSeed.x*41.),6.);
    float ridge=smoothstep(.45,.85,terr);
    float grazing=max(1.-smoothstep(.04,.3,abs(lit)),smoothstep(.65,.95,limb)*day);
    float grainLight=face*uSurfaceMood.w*(.1+.9*day)*ridge*(.25+.75*grazing);
    float baseAlpha=alpha;
    // Share the continuous light budget rather than stack another luminous layer.
    float reliefGain=grainLight*(.12+.18*uFaceGlow.x+.12*uFaceGlow.y)*(.65+.35*glint);
    alpha=min(baseAlpha*1.35,baseAlpha*(1.+reliefGain));
    col=mix(col,mix(uAccent,uAccent2,aSeed.z),grainLight*.16);
    if(uSurfaceMood.z>.001) {
    float patchDistance=1.-max(dot(position,normalize(vec3(.4,.3,1.))),max(dot(position,normalize(vec3(-.8,-.3,.2))),dot(position,normalize(vec3(.3,.8,-.5)))));
    patchDistance+=.015*sin(position.x*4.+position.y*3.)*sin(position.z*3.);
    float distance_=uSurfaceShape.x<.5?1.-aSeed.y:uSurfaceShape.x<1.5?abs(position.y-.2):patchDistance;
    float edge=uSurfaceShape.x<1.5?.1:.07;
    cohort=1.-smoothstep(edge*uSurfaceShape.y,edge*uSurfaceShape.y+.015,distance_);
    if(uSurfaceShape.y<.001)cohort=0.;
    vec3 companion=mix(uComplement2,uComplement,step(aSeed.z,uComplementShare));
    companion*=1.+(aSeed.x-.5)*.08;
    col=mix(col,surfaceTone(col,companion),cohort*uSurfaceMood.z*.85);
    }
    if(earth>.001) {
      vec3 earthTone=mix(uEarthOcean,uEarthLand,land);
      if(uSurfaceShape.w>.5)earthTone=mix(vec3(.065,.29,.42),vec3(.22,.4,.2),land);
      earthTone=mix(earthTone,uMoon,smoothstep(.74,.9,cloud)*.4);
      col=mix(col,surfaceTone(col,earthTone),earth*(.55+.45*face));
      float cities=geography.g*step(.985,aSeed.y)*face*(1.-day)*earth;
      col=mix(col,mix(uEarthLand,uMoon,.15),cities*.35);
    }
    glow=cohort*grainLight*.025*(.4+.6*glint);
    // calm behind UI: alpha and contrast
    col *= mix(1., .72, excl);
    alpha *= mix(1., .58, excl);
    // long-tailed sizes: mostly fine grain, a few larger grains
    size = (.7 + aSeed.z * aSeed.z * 1.3 + limb * .6) * mix(.6,1.,uMobile);
    if(uLook.x>.5){
      // Stable seed brightness tiers; no path, membership or identity change.
      float glints=step(.92,aSeed.y)*smoothstep(.55,.85,terr)*max(smoothstep(.02,.3,lit),1.-smoothstep(.02,.13,abs(lit)));
      float sun=smoothstep(-.025,.08,lit);
      col=uLookRoles[1]*(.18+.65*sun)+uLookRoles[2]*glints*(.6+1.8*glint)*uLook.z;
      if(uFlowEnabled>.5){
        float weather=flowCloud(materialPosition,uFlow);
        float open=clamp((uLook.w-1.)/4.,0.,1.);
        float tops=smoothstep(.44-.08*open,.67-.08*open,weather);
        col=mix(col,uLookRoles[0]*.4+uLookRoles[3]*(.16+.32*sun),tops*(.25+.35*open)*mix(1.,.2,excl));
      }
      if(uEmber.x>.001){
        // Grains in the warm wrap and night pools catch the ember; same paths, light only.
        vec3 ember=uEmberColour*1.6;
        float wrapW=.05+.10*uEmber.y;
        float wrap=smoothstep(-wrapW-.06,-.01,lit)*(1.-smoothstep(-.01,.10,lit));
        float pool=(1.-smoothstep(-.06,.05,lit))*(1.-smoothstep(.35,.7,terr));
        float e=uEmber.x*uEmber.y*(.65+.7*uEmber.z)*(wrap*.5+pool*.25)*step(.55,aSeed.x)*mix(1.,.3,excl);
        col+=ember*e*.9;
        alpha+=e*.45;
      }
      alpha*=.28+.45*sun+glints*2.8;
      float thin=pow(limb,12.)*day;
      alpha+=thin*uRimAlpha*.25;
      size=mix(.65+aSeed.z*.45,1.6+aSeed.z*.6,glints)*mix(.7,1.,uMobile);
    }
    if(uFaceEnabled>.5){
      vec4 paint=faceLight(materialPosition,day,uMobile,uSeedPhase,uBands*uMotion,uBeat*uMotion);
      float digital=uFace.w*mix(step(9.5,uFace.x),step(9.5,uFace.y),uFace.z);
      col+=paint.rgb*(1.-excl)*(uLook.z*.7+digital*.9);
      alpha*=1.+paint.a*.35*(1.-excl);
    }
  } else if (kind < 3.5) {
    if(kind<1.5)coverage*=1.-smoothstep(uStarDensity-.03,uStarDensity+.03,aSeed.z);
    // ---- dust in three parallax depths, orbiting the moon
    bool writing=uInscription.x>=0. && aInscription>=0. && aInscription<uInscription.w;
    vec4 glyph=vec4(0.);float form=0.;
    if(writing){
      vec2 uv=(vec2(mod(aInscription,128.),floor(aInscription/128.))+.5)/vec2(128.,48.);
      glyph=texture2D(uInscriptionTargets,uv);
      float stagger=glyph.z*.55;
      float assemble=smoothstep(stagger,uInscription.y,uInscription.x);
      float dissolve=smoothstep(uInscription.y+uInscription.z,uInscription.y+uInscription.z+2.5,uInscription.x);
      form=assemble*(1.-dissolve);
    }
    bool glyphOwned=form>.5;
    if((uTextPass>.5)!=glyphOwned){hide();return;}
    coverage *= writing ? 1. : softCull(aSeed.z,uCullDustDensity);
    if(coverage<.0005) {hide();return;}
    float k = kind < 1.5 ? .55 : kind < 2.5 ? 1. : 1.28;
    float spread = kind < 1.5 ? 1.7 : 1.;
    float rad = position.x, ang0 = position.y;
    float speed = (.55 + aSeed.y * .9) / (rad * rad) * (kind < 1.5 ? .35 : 1.);
    float a = ang0 + uSeedPhase.x + uDrift * speed;
    vec2 local = vec2(cos(a), sin(a) * mix(1., .86, position.z)) * rad * spread;
    vec3 fieldPoint = vec3(local * 1.8,position.z * 2. + uFlow * .045) + uSeedPhase;
    vec3 flowA = curlField(fieldPoint);
    vec3 flowB = curlField(fieldPoint + flowA * .28 + vec3(0.,0.,uFlow * .018));
    float windCalm=1.;
    float movement=uTexture.x+uGesture.x+uGesture.y+uGesture.w+uWeather.x+uWeather.y;
    if(movement>.001)windCalm=1.-exclusion(toCss(uCenter*k+local*uRadius))*smoothstep(.001,.003,movement);
    float wind=mix(1.,.6+.8*uTexture.x,uWeather.w); // neutral path exactly preserved at zero
    local += (flowA.xy*.045+flowB.xy*(.025+.025*uTexture.y))*uMotion*wind*(1.-.85*uWeather.y);
    if(uFlowEnabled>.5){
      // Two curl octaves; a stable half cohort on phones. Bounded displacement
      // never reassigns a grain, and the debris ring below keeps its own band.
      float cohort=uMobile>.5?step(.5,aSeed.x):1.;
      float reach=uFlowRate>0.?mix(.4,1.,clamp((uLook.w-1.)/4.,0.,1.)):.4;
      local+=(flowA.xy*.065+flowB.xy*.035)*reach*cohort;
    }
    float pressure=exp(-pow((rad-1.-uWeather.z*2.4)/.18,2.))*uGesture.y;
    vec2 radial=normalize(local+vec2(.0001));
    local+=windCalm*(radial*(.16*pressure+.20*uWeather.x-.15*uGesture.w)
      +vec2(-radial.y,radial.x)*.22*uGesture.w);
    local*=1.+.08*uWeather.y*windCalm;
    // pressure wave: one ring leaves the moon per pulse and travels outwards
    float rw = sin(uPulse * 6.2831853 - rad * 5.);
    // Plan 40 D: one thin ring leaves the limb on a big kick or a HIT and nudges grains outwards.
    float shock = uShock.x < 0. ? 0. : exp(-pow((rad - 1. - uShock.x / .8 * 2.4) / .11, 2.)) * (1. - smoothstep(.45, .8, uShock.x)) * uShock.y;
    local *= 1. + .05 * shock;
    local *= (1. + .022 * rw * uWave * uMotion) * (1. - .045*uMarker.x + .12*uMarker.y + .10*uJourney.y + .025*uMarker.z) * (1. + .6*uJourney.x*smoothstep(1.,3.4,rad));
    // Rhythmic accents illuminate grains below; they do not rescale the field.
    // spiral density arms that rotate slower than the dust passing through them
    float arm = .5 + .5 * cos(2. * (a - uFlow * .018) - rad * 3.2);
    // rare glints: a grain turns into the sun for a second or two
    float gl = kind > 1.5 ? pow(max(0., sin(uTwinkle * (.18 + .12 * aSeed.z) + aSeed.x * 97.)), 48.) * step(.82, aSeed.y) : 0.;
    // Each onset picks a sparse, stable cohort. Four independent smooth
    // envelopes overlap without replacing particles mid-fade.
    for(int i=0;i<4;i++) {
      vec4 hit=uOnsets[i];
      float age=max(0.,hit.x);
      float envelope=smoothstep(0.,.1,age)*(1.-smoothstep(.15,1.5,age));
      float pick=abs(fract(aSeed.x*17.13+aSeed.y*31.7+hit.z)-.5);
      float cohort=1.-smoothstep(.008,.025,pick);
      gl=max(gl,cohort*envelope*hit.y*.32);
    }
    gl=max(gl,step(.94,aSeed.y)*uBeat.z*uBeat.w*.8);
    // A narrow, slowly drifting ribbon illuminates existing dust grains.
    float trailY=.2*sin(local.x*1.7-uFlow*.045)+.25*sin(uFlow*.022);
    float trail=exp(-pow((local.y-trailY)/.10,2.))*(.5+.5*sin(local.x*1.2-uFlow*.03));
    gl=max(gl,trail*max(uInstruments.w*uLayerTexture.z,uGesture.z)*.18);
    float shower=step(.86,fract(aSeed.x*37.17+aSeed.y*19.3))*uGesture.x;
    gl=max(gl,shower*.35);
    local+=normalize(local+vec2(.0001))*.025*shower*windCalm*uWeather.w;
    pos = uCenter * k + vec2(uAspect, 0.) * (1. - k) * .35 + local * uRadius + uParallax * k * k;
    vec2 excls=pointExclusions(toCss(pos));
    float excl=mix(excls.x,excls.y,uCullExclBlend);
    float wob = (.012 + .03 * uDisturb) * uMotion * mix(1., .72, excl);
    pos += vec2(sin(uDrift * 9. + aSeed.x * 40.), cos(uDrift * 7.7 + aSeed.y * 30.)) * wob * uRadius;
    float tw = .5 + .5 * sin(uLifeTime*6.2831853/lifePeriod+lifePhase);
    alpha = uDustAlpha * (.25 + .75 * aSeed.z) * (1. + uSparkle * (tw * 2. - 1.));
    alpha *= mix(.7, 1.25, arm) * (1. + .22 * rw * uWave);
    float sectionWave = uRipple.x < 0. ? 0. : exp(-pow((rad - 1. - uRipple.x / uRipple.w * 2.2) / .16, 2.))
      * sin(clamp(uRipple.x / uRipple.w, 0., 1.) * 3.14159265) * uRipple.z;
    alpha *= 1. + sectionWave * .28 + shock * .9;
    alpha *= kind < 1.5 ? .55 : kind < 2.5 ? .85 : 1.;
    alpha *= smoothstep(1.0, 1.08, rad) * (1. - smoothstep(2.2, 3.4, rad * spread));
    alpha += uDustAlpha * 1.1 * gl * uWave * mix(1., .15, excl);
    alpha *= mix(1., .58, excl);
    coverage *= glyphOwned?1.:exclusionCull(aSeed.x,1.,excls);
    if(coverage<.0005) {hide();return;}
    vec2 planetLocal=(pos-uCenter-uParallax*.25)/uRadius;
    float colour=uColour*.35*aSeed.z;
    if(uParticleMode>.001)colour=mix(colour,particleColour(max(0.,length(planetLocal)-1.),aSeed.x,orbitMasks(planetLocal)),uParticleMode);
    vec3 tone=mix(mix(uAccent,uAccent2,aSeed.y),particleTone(aSeed.y),uParticleMode);
    col = mix(uMoon*.9,tone,colour);
    col *= mix(1., .72, excl);
    if (kind < 1.5) {
      size = .6 + aSeed.z * aSeed.z * .6; // far: fine, crisp
      if(uFlowEnabled>.5)alpha*=.87+.13*sin(uFlow*.18+aSeed.x*31.);
    } else if (kind < 2.5) {
      size = .8 + aSeed.z * aSeed.z * 1.;
      soft = .3;
    } else {
      // near: larger, out of focus, a faint halo; dimmer so it stays quiet
      size = 1.1 + pow(aSeed.z, 1.6) * 2.2;
      soft = (.8 + aSeed.y * 1.2) * uDpr;
      glow = .14;
      alpha *= .7;
    }
    size *= (1. + .6 * gl) * mix(.6,1.,uMobile);
    // Reuse a stable cohort. Far grains are already drawn behind the opaque
    // body; mid grains use the same soft disc mask as the debris ring.
    float signatureSeed=fract(aSeed.x*37.17+aSeed.y*19.3);
    float cohort=kind<1.5?step(signatureSeed,.45):kind<2.5?step(signatureSeed,.18):uMobile*step(signatureSeed,.18);
    // Dedicated stable shares leave the original signature available on top.
    bool deviceForeground=uDeviceEnabled>.5&&kind>2.5;
    bool rainGrain=(signatureSeed>=.5&&signatureSeed<.76)||deviceForeground;
    bool weatherOwned=false;
    bool flaring=false;
    if(cohort>.5 && !glyphOwned && uFlare.x>.5 && kind>1.5 && kind<2.5) {
      // Plan H Flares (stop 1): prominences open into branching ejections. A grain belongs to
      // one of twelve burst slots by seed. It fades out on its dust path in the pre-roll,
      // switches to the burst path at exactly zero light, and comes back the same way.
      int slot=int(floor(fract(aSeed.x*91.7+aSeed.z*13.3)*12.));
      vec4 fa=uFlareA[slot],fb=uFlareB[slot];
      float age=fa.x,life=fa.y;
      if(age>-.35&&age<life+.5){
        if(age<0.)coverage*=1.-smoothstep(-.35,-.05,age);
        else if(age>life)coverage*=smoothstep(life+.05,life+.5,age);
        else{
          flaring=true;
          float phi=fa.z,energy=fa.w,ej=fb.x,depth=fb.y,heavy=fb.z,fs=fb.w;
          float u=fract(aSeed.y*17.31+aSeed.x*5.7),s=fract(aSeed.z*29.1+aSeed.y*3.3)-.5;
          vec2 n=vec2(cos(phi),sin(phi)),tg=vec2(-n.y,n.x);
          // Prominence: grains stream round a loop between two feet; it rises, hangs, falls back.
          float w=.07+.06*fract(fs*7.1);
          float h=(.12+.33*energy)*smoothstep(0.,.9,age)*(1.-.8*smoothstep(life*.55,life,age));
          float th=3.14159265*fract(u+age*(.12+.1*fract(fs*3.7)));
          vec2 loop=n*(1.+h*sin(th)*(1.+.3*s))+tg*(w*cos(th)+s*.025);
          float loopA=.35+.65*sin(th);
          // Ejection: a stream that forks like lightning (depth 1 -> 2) and slows with drag.
          float delay=u*life*.45,tau=max(0.,age-delay);
          float reach=mix(.7+1.3*energy,1.1+1.9*energy,heavy),drag=mix(1.7,.8,heavy);
          float d=reach*(1.-exp(-drag*tau));
          float ang=phi+(fract(fs*5.3)-.5)*.5+s*mix(.05,.2,heavy);
          vec2 jet=n;float rem=d,seg=reach*.32,lvl=0.;
          for(int i=0;i<4;i++){
            float stepLen=i<3?min(rem,seg):rem;
            jet+=vec2(cos(ang),sin(ang))*stepLen;rem-=stepLen;
            if(rem<=0.)break;
            float fi=float(i),open=clamp(depth-fi,0.,1.);
            float bit=step(.5,fract(aSeed.x*(7.77+3.1*fi)+aSeed.y*(2.3+fi)));
            ang+=(bit*2.-1.)*(.44+.17*fract(fs*(11.+fi)))*open;
            lvl+=open;seg*=.65;
          }
          // Branches writhe in Flow's current rather than sitting as a fixed tree.
          jet+=curlField(vec3(jet*1.7,uFlow*.05+fs*9.)).xy*.06*d;
          float jetA=smoothstep(0.,.08,tau)*(1.-smoothstep(.55,1.,d/reach))*pow(.75,lvl);
          vec2 fl=mix(loop,jet,ej);
          float env=smoothstep(0.,.35,age)*(1.-smoothstep(life-1.,life,age));
          pos=uCenter+fl*uRadius+uParallax*.25;
          float calm=1.-exclusion(toCss(pos));
          coverage*=env*smoothstep(.985,1.03,length(fl))*mix(.2,1.,calm);
          float tip=clamp((length(fl)-1.)/max(.15,mix(h,reach*.8,ej)),0.,1.);
          vec3 base=(uEmber.x>.001?uEmberColour*1.4:uLookRoles[2]*1.3)+.12;
          col=mix(base,uLookRoles[3]*1.2,smoothstep(.1,.9,tip));
          alpha=uDustAlpha*(1.8+1.4*energy)*mix(loopA,jetA,ej)*uFlare.z;
          size=(1.+.8*energy)*mix(1.25,.85,tip)*mix(.7,1.,uMobile)*mix(1.,mix(.8,1.3,heavy),ej);
          soft=.2*uDpr;glow=.18;
        }
      }
    } else if((cohort>.5||rainGrain) && !glyphOwned) {
      float rain=rainGrain?1.:step(uStorm.z,-.5);
      float amount=rainGrain?uParticleRain.x:uStorm.x;
      // Foreground drops are a small desktop-only share at heavy amounts.
      if(rainGrain&&kind>2.5)amount=signatureSeed<.52+deviceLevel(2.)*.45?max(0.,amount-.65*(1.-deviceLevel(2.)))*(2.-deviceLevel(2.))*(1.-uMobile):0.;
      float blend=smoothstep(0.,.6,amount);
      // The climax ramp can change amount at 2.4/s. A .48-wide handoff
      // leaves .096/2.4 = 40 ms of exact zero, covering a 30 Hz sample.
      float threshold=rainGrain?.24+.22*(deviceForeground?signatureSeed:(signatureSeed-.5)/.26):.24+.22*signatureSeed/(kind<1.5?.45:.18);
      float membership=clamp((amount-threshold)/.48+.5,0.,1.);
      coverage*=smoothstep(.2,1.,abs(2.*membership-1.));
      if(membership>.5) {
      weatherOwned=true;
      float clock=rainGrain?uRainClock*mix(uParticleDirection,1.,uDeviceEnabled):uStorm.w;
      float forward=.03*mix(uParticleDirection,uDeviceRain.x,uDeviceEnabled);
      float radius=1.06+1.1*sqrt(aSeed.x);
      float angularSpeed=rainGrain?.015:6.2831853*uStormTempo/480.*(.7+.6*aSeed.z)/radius*mix(1.,.6,rain);
      float theta=aSeed.y*6.2831853+uSeedPhase.x+clock*angularSpeed;
      float fall=.10*mix(1.,.65,rain)*(.6+.8*aSeed.z);
      if(rainGrain)fall*=kind<1.5?.75:kind<2.5?1.2:1.8;
      float cycle=fract(aSeed.z+clock*fall);
      float height=rainGrain?4.8:mix(.08,4.8,uStorm.y);
      float y=(.5-cycle)*height;
      if(rain<.5 && aSeed.y<.5)y=-y;
      vec3 column=vec3(radius*sin(theta),y,radius*cos(theta));
      column.yz=mat2(cos(.38),sin(.38),-sin(.38),cos(.38))*column.yz;
      vec2 dropVelocity=vec2(0.,-height*fall);
      float rainPatch=1.;
      if(rainGrain){
        // Analytic simplex derivatives form a divergence-free 2D curl slice.
        // Sample a seed-stable world column; no velocity integration or reset.
        vec3 field=vec3(radius*sin(theta),radius*cos(theta),clock*.075)+uSeedPhase;
        vec4 noise=particleNoise(field*.7);
        vec2 curl=vec2(noise.y,-noise.x)*.2;
        float wind=uParticleRain.y*(.35+.65*uBands.y);
        float gust=exp(-uParticleRain.z/3.)*.3;
        column.xy+=(curl+vec2(.22+gust,.03))*wind;
        column.x+=uDeviceRain.w*.22*sin(clock*.24+aSeed.y*6.2831853);
        column.x+=(.5-cycle)*(.25+wind*.7)*(aSeed.y-.2);
        // A forward sample uses this exact path, including the curl and tilt,
        // so each capsule follows its projected velocity rather than a preset angle.
        float nextTheta=theta+forward*angularSpeed,nextCycle=fract(aSeed.z+(clock+forward)*fall);
        vec3 future=vec3(radius*sin(nextTheta),(.5-nextCycle)*height,radius*cos(nextTheta));
        future.yz=mat2(cos(.38),sin(.38),-sin(.38),cos(.38))*future.yz;
        vec4 nextNoise=particleNoise((vec3(radius*sin(nextTheta),radius*cos(nextTheta),(clock+forward)*.075)+uSeedPhase)*.7);
        future.xy+=(vec2(nextNoise.y,-nextNoise.x)*.2+vec2(.22+exp(-(uParticleRain.z+.03)/3.)*.3,.03))*wind;
        future.x+=(.5-nextCycle)*(.25+wind*.7)*(aSeed.y-.2);
        dropVelocity=(future.xy-column.xy)/.03;
        rainPatch=.35+.65*smoothstep(-.4,.4,noise.w);
        float front=(uParticleRain.z/12.)*5.-2.5;
        float arrived=smoothstep(column.x-.45,column.x+.45,front+noise.w*.6);
        // A few seed-stable heavy drops precede the shower front.
        coverage*=max(arrived,step(.97,aSeed.z)*smoothstep(0.,2.,uParticleRain.z)*.22);
        if(uParticleRain.w>=0.){
          float birthAge=cycle/fall;
          coverage*=1.-smoothstep(birthAge-.3,birthAge+.3,uParticleRain.w);
        }
      }
      vec2 target=uCenter+column.xy*uRadius+uParallax*(rainGrain?(kind<1.5?.12:kind<2.5?.4:.85):.25);
      float calm=1.-exclusion(toCss(target));
      pos=target;
      // Rain stays entirely behind; storm/river occasionally cross the face.
      float behind=rainGrain?(kind>2.5?0.:1.):max(rain,1.-smoothstep(-.08,.08,column.z));
      if(rainGrain&&kind>1.5)behind*=1.-deviceLevel(2.)*step(.5,aSeed.y);
      vec2 disc=(pos-uCenter-uParallax*.25)/uRadius;
      float occlusion=mix(1.,smoothstep(.96,1.04,length(disc)),behind);
      float ends=smoothstep(.02,.08,cycle)*(1.-smoothstep(.92,.98,cycle));
      coverage*=occlusion*ends*calm;
      alpha*=mix(1.,mix(.65,.9,1.-behind),blend);
      size*=mix(1.,mix(.8,1.,1.-behind)*mix(1.,.75,rain),blend);
      soft=mix(soft,mix(.1,.35,1.-behind),blend);
      vec3 cool=uAccent.b-uAccent.r>uAccent2.b-uAccent2.r?uAccent:uAccent2;
      col=mix(col,mix(uMoon*.85,cool,.25),blend*.35);
      if(rainGrain){
        float limb=exp(-pow((length(disc)-1.06)/.22,2.));
        float key=.35+.65*max(0.,dot(normalize(column.xy),normalize(uLightDir.xy)));
        alpha*=rainPatch*uRainMusic*(.12+limb*1.4)*key;
        alpha*=1.+uBands.z*step(.96,aSeed.y)*.25;
        if(kind>2.5){alpha*=mix(.35,.9,deviceLevel(2.));size*=1.6;soft=1.2;}
        alpha*=1.+deviceLevel(2.)*6.;size*=uDeviceRain.z;soft+=uDeviceRain.w*.3;
        // Screen-velocity capsule. Phone tier retains cheaper soft points.
        vec2 velocity=vec2(dropVelocity.x,-dropVelocity.y);
        vDrop=vec3(normalize(velocity+vec2(.0001)),(1.-uMobile)*clamp(length(dropVelocity)*5.,.5,2.)*uDeviceRain.y);
      }
      }
    }
    // Backlit wind owns a disjoint, stable share of the existing dust pool.
    if(signatureSeed>=.76&&!glyphOwned&&!flaring){
      float amount=max(uSolar.x,max(uSolar.y,uSolar.z));
      if(kind>2.5)amount=signatureSeed<.78?max(0.,amount-.65)*2.*(1.-uMobile):0.;
      float threshold=.24+.22*(signatureSeed-.76)/.24;
      float membership=clamp((amount-threshold)/.48+.5,0.,1.);
      coverage*=smoothstep(.2,1.,abs(2.*membership-1.));
      if(membership>.5){
        weatherOwned=true;
        float clock=uSolar.w;
        // uFlow is the existing native-time integral of musical drift speed.
        float cycle=fract(aSeed.z+(.5*clock+.5*uFlow)*(.025+.02*aSeed.x)*(kind<1.5?.7:kind<2.5?1.:1.4));
        float distance_=cycle*2.5;
        float phi=aSeed.y*6.2831853+uSeedPhase.y;
        vec4 noise=particleNoise(vec3(cos(phi)*1.3,sin(phi)*1.3,clock*.04)+uSeedPhase);
        vec2 curl=vec2(noise.y,-noise.x)*.15;
        // Ray bundles keep stable seed angles; noise sways and folds the fans.
        float bundle=.5+.5*cos(phi*9.+noise.w*1.8+clock*.025);
        float angle=phi+curl.x*uSolar.y*distance_+.04*sin(clock*.035+aSeed.x*9.);
        vec2 fan=vec2(cos(angle),sin(angle))*(1.02+distance_);
        fan+=curl*uSolar.y*distance_;
        float depth=kind<1.5?.12:kind<2.5?.4:.85;
        pos=uCenter+fan*uRadius+uParallax*depth;
        vec2 disc=(pos-uCenter-uParallax*.25)/uRadius;
        float occlusion=kind>2.5?1.:smoothstep(.97,1.04,length(disc));
        float ends=smoothstep(.015,.07,cycle)*(1.-smoothstep(.90,.98,cycle));
        coverage*=occlusion*ends*(1.-exclusion(toCss(pos)));
        float limb=exp(-distance_*1.7);
        alpha=uDustAlpha*(.5+1.6*uSolarLight)*(.4+.6*uBands.w)*limb;
        // Reuse the section-arrival ripple and its existing cooldown. Light
        // crosses the wind as one bounded wave; grain positions never change.
        if(uRipple.x>=0.&&uRipple.x<uRipple.w){
          float front=uRipple.x/uRipple.w*2.5;
          float wave=exp(-pow((distance_-front)/.2,2.))*sin(uRipple.x/uRipple.w*3.14159265)*uRipple.z;
          alpha*=1.+.2*wave;
        }
        alpha*=mix(1.,.25+.75*pow(bundle,3.),uSolar.z)*(1.+uBands.z*step(.94,aSeed.x)*.2);
        col=mix(uMoon*.7,uLookRoles[3],.5);
        size=kind<1.5?.7:kind<2.5?1.15:2.4;
        soft=kind>2.5?1.3:.2;glow=kind>2.5?.08:0.;
        if(kind>2.5){
          // A narrow foreground fan crosses the disc, larger and dimmer.
          pos=uCenter+(fan*.55+vec2(-.6,0.))*uRadius+uParallax*depth;
          alpha*=.25;
          coverage*=1.-exclusion(toCss(pos));
        }
      }
    }
    if(aSeed.z<.58&&!glyphOwned&&!flaring&&!weatherOwned) {
      // Membership changes light, never mixes two trajectories. A zero-light
      // interval surrounds the selector and both ends of the wrapped path.
      float threshold=.04+.92*aSeed.z/.58;
      float membership=clamp((uSectionLook.y-threshold)/.08+.5,0.,1.);
      coverage*=smoothstep(.2,1.,abs(2.*membership-1.));
      if(membership>.5) {
      float cycle=fract(aSeed.y+uSectionLook.x*(.65+aSeed.z*.7)/6.);
      vec2 target=vec2((aSeed.x*2.-1.)*(uAspect+.3),(cycle-.5)*6.);
      float calm=1.-exclusion(toCss(target));
      float ends=smoothstep(.015,.08,cycle)*(1.-smoothstep(.92,.985,cycle));
      vec2 disc=(target-uCenter-uParallax*.25)/uRadius;
      float behind=smoothstep(.96,1.04,length(disc));
      pos=target;
      coverage*=ends*behind*calm;
      alpha*=1.8;
      }
    }
    col=mix(col,mix(uAccent,uAccent2,aSeed.x),uSectionLook.w*.85);
    if(weatherOwned)col=flipEffect(col);
    // One static dust cohort samples glyphs only while a word is active.
    // Existing geometry and point pass; dormant grains make no texture fetch.
    if(writing) {
      coverage*=smoothstep(.2,1.,abs(2.*form-1.))*uInscriptionFade;
      if(glyphOwned){
      vec2 css=uInscriptionRect.xy+glyph.xy*uInscriptionRect.zw;
      vec2 target=vec2((css.x/uViewport.x*2.-1.)*uAspect,1.-css.y/uViewport.y*2.);
      target+=vec2(sin(uInscription.x*1.3+aSeed.x*17.),cos(uInscription.x*1.1+aSeed.y*17.))*.6*2./uViewport.y;
      pos=target;
      float safe=mix(1.-smoothstep(0.,.3,exclusion(toCss(pos))),1.,smoothstep(.1,.5,uInscriptionTravel.x));
      // No blur/halo while formed: preserve sharp counters and letter edges.
      alpha=.7*glyph.w*safe*uInscriptionTravel.y;
      col=mix(uAccent,uMoon,.4)*.9;
      size=mix(1.1,1.,uMobile)*mix(1.,.8,uInscriptionTravel.x);soft=.1*uInscriptionTravel.x;glow=0.;
      }
    }
  } else {
    // ---- variant B: tilted debris ring whose orbit follows the mix
    if (uRingAlpha <= 0.) { hide(); return; }
    float rad = position.x;
    float a = position.y + uSeedPhase.y + uOrbit + uDrift * .15;
    vec2 local = vec2(cos(a) * rad, sin(a) * rad * .2 + position.z * .012);
    // tilted so the ring crosses the visible upper-left quadrant
    float ct = cos(2.32), st = sin(2.32);
    local = vec2(ct * local.x - st * local.y, st * local.x + ct * local.y);
    bool far = sin(a) < 0.;
    coverage *= far?smoothstep(.96,1.04,length(local)):1.;
    if(coverage<.0005) {hide();return;}
    pos = uCenter + local * uRadius + uParallax * .6;
    float rip = ripple(a);
    vec2 excls=pointExclusions(toCss(pos));
    float excl=mix(excls.x,excls.y,uCullExclBlend);
    float front = far ? .45 : 1.;
    alpha = uRingAlpha * (.3 + .7 * aSeed.z) * front * (uRimGain + rip * .12 * uRippleLight);
    alpha *= mix(1., .58, excl);
    vec2 planetLocal=(pos-uCenter-uParallax*.25)/uRadius;
    float colour=uColour*.45;
    if(uParticleMode>.001)colour=mix(colour,particleColour(max(0.,length(planetLocal)-1.),aSeed.x,orbitMasks(planetLocal)),uParticleMode);
    col = mix(uMoon*.85,mix(mix(uAccent,uAccent2,aSeed.y),particleTone(aSeed.y),uParticleMode),colour);
    col *= mix(1., .72, excl);
    size = .9 + aSeed.z * .9;
  }
  bool textOwned=kind>.5&&kind<3.5&&uInscription.x>=0.&&aInscription>=0.&&aInscription<uInscription.w;
  if(!textOwned&&uDeviceEnabled>.5){if(kind<.5)col*=.9+.2*stableColourSeed();else col=evolveParticle(col,(pos-uCenter)/max(.001,uRadius));}
  if(uPrivateStage>.5&&kind<.5){pos=uCenter+(pos-uCenter)*(1.+uModulation.y*.004);alpha*=sceneVisibility(pos);col*=1.+uModulation.w*.04;}
  if(!textOwned&&uPrivateStage>.5&&kind>.5&&kind<3.5){
    vec2 targetA=pos,targetB=pos;float gainA=1.,gainB=1.;
    for(int j=0;j<2;j++){
      float state=j==0?uParticleState.x:uParticleState.y;
      vec2 target=pos;float gain=1.;float clock=uRainClock;
      if(state>.5&&state<1.5){target.y-=fract(clock*.07+aSeed.x)*.35;gain=0.;}
      else if(state<2.5&&state>1.5){target=uCenter+vec2((aSeed.x-.5)*4.,(aSeed.y-.5)*3.)+vec2(sin(clock*.03+aSeed.z*6.)*.04);gain=step(.998,aSeed.z)*.45;}
      else if(state<3.5&&state>2.5){target+=vec2(sin(clock*.05+aSeed.x*9.),cos(clock*.04+aSeed.y*9.))*.2;gain=.25;soft+=1.;size*=1.4;}
      else if(state<4.5&&state>3.5){float angle=aSeed.x*6.2831853+clock*.12;float rad=.9+aSeed.y*.65;target=uCenter+vec2(cos(angle)*rad,sin(angle)*rad*.23)*uRadius;gain=.65;}
      else if(state<5.5&&state>4.5){target=uCenter+vec2(sin(aSeed.x*6.+clock*.07),cos(aSeed.x*6.+clock*.07)*.3+(aSeed.y-.5)*.2)*uRadius*1.6;gain=.8;}
      else if(state<6.5&&state>5.5){target=uCenter+(pos-uCenter)*(1.+.6*exp(-uParticleState.w*.6));}
      else if(state>6.5){float cycle=fract(aSeed.x+clock*.035);target=uCenter+vec2((aSeed.y-.5)*2.5,(cycle-.4)*3.)*uRadius;gain=sin(cycle*3.14159)*.7;col=mix(col,uAccent,.5);}
      if(j==0){targetA=target;gainA=gain;}else{targetB=target;gainB=gain;}
    }
    pos=mix(targetA,targetB,uParticleState.z);
    float behaviour=uMusicScene.w;
    if(behaviour>.5&&behaviour<1.5){float cycle=fract(aSeed.x+uRainClock*(.025+.01*uMusicDetail.x));pos=mix(pos,uCenter+vec2((aSeed.y-.5)*3.,(cycle-.5)*4.)*uRadius,.8);alpha*=sin(cycle*3.14159);}
    else if(behaviour>1.5&&behaviour<2.5)pos=uCenter+(pos-uCenter)*(1.-uMusicDetail.w*.12+uModulation.x*.08);
    else if(behaviour>2.5&&behaviour<3.5)pos+=vec2(sin(pos.y*4.+uRainClock*.1),cos(pos.x*4.-uRainClock*.08))*.15*uModulation.y;
    else if(behaviour>3.5&&behaviour<4.5)pos.y-=fract(aSeed.x+uRainClock*.015)*.8;
    else if(behaviour>5.5){float a=aSeed.x*6.2831853+uRainClock*.025;pos=mix(pos,uCenter+vec2(cos(a),sin(a)*.6)*uRadius*(1.3+.2*sin(a*3.)),.45);}
    pos=uCenter+(pos-uCenter)*(1.+.025*uModulation.x);size*=1.+.08*uModulation.x;
    alpha*=1.+.12*uMusicDetail.x+.06*uModulation.z;
    alpha*=mix(gainA,gainB,uParticleState.z);
    coverage*=smoothstep(.97,1.04,length((pos-uCenter)/max(.001,uRadius)));
  }
  if(!textOwned&&kind>.5&&kind<3.5&&uCursor.w>.001){vec2 delta=pos-uCursor.xy;float distanceToCursor=length(delta),influence=1.-smoothstep(0.,uCursor.z,distanceToCursor);float attraction=(uPrivateStage>.5&&(uParticleState.y>6.5||(uMusicScene.w>.5&&uMusicScene.w<1.5)))?-1.:1.;pos+=delta/max(.03,distanceToCursor)*influence*influence*.025*uCursor.w*attraction;}
  float empty=max(deviceLevel(3.),uAtmosphere.z),points=deviceLevel(12.);
  if(kind<.5){alpha*=1.-empty;col=beautyTint(col,uBeautyBody);}else col=beautyTint(col,uBeauty.w);
  if(!textOwned&&uTheme.y>.001){col=mix(col,mix(uAccent,uAccent2,aSeed.x),uTheme.y*.7);if(kind>.5&&kind<3.5){if(uTheme.x<1.5)pos.y+=fract(aSeed.x+uTheme.z*.02)*uTheme.y*.18;else if(uTheme.x<2.5)size*=1.+.1*uTheme.y*sin(pos.x*3.+uTheme.z*.1);}}
  // Plan 40 C: the planet's own grains become the planet, breathing with the bass.
  // Plan 40 G3: soft focus during BEAUTY. Far dust grows larger and softer, like an out-of-focus lens.
  if(!textOwned&&kind>.5&&kind<1.5){size*=1.+1.4*uFocus;alpha*=1.-.45*uFocus;}
  if(kind<.5&&points>.001){alpha=max(alpha*(1.+1.8*points),.5*points);col=mix(col,max(col,uAccent2*1.1),.6*points);size*=1.+.45*points;pos=uCenter+(pos-uCenter)*(1.+points*(.015+.03*uBands.x)*sin(uLifeTime*1.7+aSeed.x*6.2831853));}
  if(!textOwned&&kind>.5&&kind<3.5){pos=uCenter+(pos-uCenter)*(1.-empty*.12*fract(uRainClock*.08+aSeed.x));coverage*=mix(1.,smoothstep(.99,1.035,length((pos-uCenter)/max(.001,uRadius))),empty);}
  if(uQualityFade.w>.5 && aOrder>uQualityFade.x && aOrder<=uQualityFade.y)coverage*=uQualityFade.z;
  alpha=min(1.,alpha*uDim*mix(.8,1.,uCalm))*coverage*uPathFade;
  size*=sqrt(max(0.,coverage));
  // Mean-one luminance lifecycle, independent of transport tempo and culling.
  if(kind<.5 || kind>3.5)col*=1.+.15*sin(uLifeTime*6.2831853/lifePeriod+lifePhase);
  if(alpha<.0005) {hide();return;}
  bool isText=kind>.5&&kind<3.5&&uInscription.x>=0.&&aInscription>=0.&&aInscription<uInscription.w;
  vAlpha = alpha*(isText?1.:1.-uOrganic.x);
  vColor = col;
  gl_Position = vec4(pos.x / uAspect, pos.y, 0., 1.);
  // Draw every point as an anti-aliased disc at its true sub-pixel position.
  // Points smaller than ~1.6 device px are widened to that and dimmed by the
  // area ratio, so they keep their light but never render as square pixels.
  float r = .5 * size * uDpr;
  float rr = max(r, .8);
  vAlpha *= (r * r) / (rr * rr);
  vShape = vec3(rr, .75 + soft, glow);
  vDrop.z*=uDpr;
  float reach = rr + .75 + soft + (glow > 0. ? rr * 2.5 : 0.)+vDrop.z;
  gl_PointSize = 2. * reach + 1.;
  vHalf = .5 * gl_PointSize;
}
`;

const POINTS_FRAGMENT = /* glsl */ `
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

const QUAD_VERTEX = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }
`;

// Body (opaque, occludes far dust) + atmosphere (additive), premultiplied.
const BODY_FRAGMENT = /* glsl */ `
#define FACE_OCTAVES 1.
${COMMON}
${SURFACE_GLSL}
${DEVICE_GLSL}
uniform float uColourFront,uParticleMode,uMobile;
uniform vec4 uShock;
uniform float uLifeTime;
uniform float uAtmoIntensity, uAtmoThick, uEdge, uColour, uDim, uRimGain, uRippleLight, uSpin;
uniform vec3 uSeedPhase;
uniform vec2 uParallax;
uniform vec3 uLightDir, uAccent, uAccent2, uMoon, uBg;
uniform vec4 uRipple;
uniform float uFlow, uPulse, uWave;
uniform vec4 uTexture, uGesture, uWeather;
uniform vec4 uBeat, uBands, uMarker, uJourney, uInstruments, uLayerTexture;
varying vec2 vUv;
float terrainHash(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float terrainNoise(vec3 p){
  vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(terrainHash(i),terrainHash(i+vec3(1,0,0)),f.x),mix(terrainHash(i+vec3(0,1,0)),terrainHash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(terrainHash(i+vec3(0,0,1)),terrainHash(i+vec3(1,0,1)),f.x),mix(terrainHash(i+vec3(0,1,1)),terrainHash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float terrainFbm(vec3 p){
  float h=0., a=.55;
  for(int j=0;j<5;j++){if(uSynth.w>.5&&j>=3)break; h+=a*terrainNoise(p); p=p*2.13+vec3(7.1,3.7,11.3); a*=.48; }
  return h;
}
void main(){
  vec2 ndc = vUv * 2. - 1.;
  vec2 p = vec2(ndc.x * uAspect, ndc.y);
  vec2 d = (p - uCenter - uParallax * .25) / uRadius;
  float r = length(d);
  vec2 css = vec2(vUv.x * uViewport.x, (1. - vUv.y) * uViewport.y);
  float excl = exclusion(css);
  float px = 2. / (uViewport.y * uRadius);
  float inside = 1. - smoothstep(1. - px, 1. + px * .5, r);
  vec2 dir = d / max(r, 1e-4);
  float litSide = .5 + .5 * dot(dir, normalize(uLightDir.xy));
  // Solid sphere with five-octave relief, derivative bump normals and soft
  // fixed-sun terminator. The terrain stays below the bloom threshold.
  vec3 n = vec3(d, sqrt(max(0.,1.-r*r)));
  float lam = max(dot(n,uLightDir),0.);
  vec3 body=uBg*.92;

  if(r<1.) {
    vec3 ground=n;
    ground.yz=mat2(cos(.38+uCameraOrbit.y),-sin(.38+uCameraOrbit.y),sin(.38+uCameraOrbit.y),cos(.38+uCameraOrbit.y))*ground.yz;
    ground.xz=mat2(cos(uSpin+uCameraOrbit.x),sin(uSpin+uCameraOrbit.x),-sin(uSpin+uCameraOrbit.x),cos(uSpin+uCameraOrbit.x))*ground.xz;
    if(uLiving.x>.5){
      float drift=uLiving.y*.028;ground.xz=mat2(cos(drift),-sin(drift),sin(drift),cos(drift))*ground.xz;
      vec3 warp=sin(ground.yzx*3.+vec3(uLiving.y*.11,-uLiving.y*.07,uLiving.y*.05));
      ground+=warp*.035*uLiving.w*(1.+.3*uLivingPulse.y);
      if(uShock.x>=0.&&uShock.x<2.7){float front=uShock.x/2.7;float ring=exp(-pow((length(d)-front)/.14,2.))*sin(front*3.14159)*uShock.y;ground+=vec3(d,0.)*ring*.018;}
    }
    float h=uFaceNoise>.5 ? .5+.5*simplex3D(ground*5.+uSeedPhase).w : terrainFbm(ground*5.+uSeedPhase+vec3(uModulation.z*.07,uModulation.y*.025,0.));
    vec3 sx=dFdx(n), sy=dFdy(n);
    vec3 rx=cross(sy,n), ry=cross(n,sx);
    float det=dot(sx,rx);
    vec3 grad=(rx*dFdx(h)+ry*dFdy(h))/max(abs(det),1e-8)*sign(det);
    vec3 normal=normalize(n-.026*grad*smoothstep(0.,.24,n.z));
    float day=uLook.x>.5?smoothstep(-.025,.06,dot(n,uLightDir)):smoothstep(-.12,.18,dot(n,uLightDir));
    float relief=max(0.,dot(normal,uLightDir))*day;
    float maria=smoothstep(.25,.7,h);
    if(uLook.x>.5){
      // Existing dFdx/dFdy are finite screen-pixel differences of terrainFbm.
      // Reuse that height gradient rather than add three five-octave samples.
      normal=normalize(n-.055*grad*smoothstep(0.,.24,n.z));
      relief=max(0.,dot(normal,uLightDir))*day;
      maria=clamp((maria-.5)*1.5+.5,0.,1.);
    }
    if(uTexture.z>.001) {
      float level=h*(6.+12.*uTexture.z+6.*uGesture.w)+uFlow*.006*uWeather.w;
      float distance_=abs(fract(level)-.5)*2.;
      float line=1.-smoothstep(0.,max(.001,fwidth(level)*3.),distance_);
      body+=uMoon*line*.08*uTexture.z*day*relief*(1.-excl)*(1.-.8*uWeather.y);
    }
    if(uLook.x>.5){
    float shape=maria;
    // The diffuse subject stays readable at the opening rung. The arc already
    // scales exposure and grain opacity; cubing it here crushed quiet sections.
    float light=(.45+.55*clamp(uLook.z,0.,1.))*mix(4.,1.,smoothstep(1.,3.,uLook.w));
    body=uLookRoles[0]*.35+uLookRoles[1]*(.025+(.05+.18*shape)*relief*day)*light;
    float ridge=pow(smoothstep(.53,.79,h),3.)*pow(relief,2.);
    // The ladder's major-entry ramp opens specular headroom. Slow score
    // energy still lights the diffuse body; a dense master cannot crush all
    // peak highlights by multiplying that energy six times.
    float shoulder=smoothstep(3.,5.,uLook.w);
    body+=uLookRoles[2]*ridge*shoulder*shoulder*(.75+.25*uLook.z)*7.5;
    body+=uLookRoles[2]*uSectionLook.z*.07*day*shape;
    float weather=0.;
    if(uFlowEnabled>.5){
      weather=flowCloud(ground,uFlow);
      float open=clamp((uLook.w-1.)/4.,0.,1.);
      float tops=smoothstep(.44-.08*open,.67-.08*open,weather);
      float eddies=1.-smoothstep(.29,.48,weather);
      // Retain lit relief and authored roles; moving weather adds no blackout.
      vec3 cloudLight=uLookRoles[3]*(.035+.15*relief)*day;
      body=mix(body,body*.78+cloudLight,tops*(.3+.45*open)*(1.-excl));
      body+=uLookRoles[0]*eddies*.05*(1.-excl);
    }
    if(uEmber.x>.001){
      // Ember: warm light from beneath the crust. It wraps past the terminator like light
      // through skin, pools in the low ground on the night side, and blushes the limb.
      // Colour stays in the key (warmest) role; warmth lowers lightness and lifts chroma.
      vec3 ember=uEmberColour;
      float ndl=dot(n,uLightDir),swell=uEmber.y*(.65+.7*uEmber.z);
      // A narrow terminator wrap that widens a little with the music, broken up by the
      // terrain so it reads as light glowing through thin crust rather than a flat band.
      float wrapW=.05+.10*uEmber.y;
      float wrap=smoothstep(-wrapW-.06,-.01,ndl)*(1.-smoothstep(-.01,.10,ndl));
      float crust=1.-smoothstep(.30,.68,h);
      float night=1.-smoothstep(-.08,.04,ndl);
      // Pools: deep low ground on the night side, fading toward the far limb.
      float pools=night*pow(crust,2.5)*smoothstep(.05,.45,n.z)*(.6+.4*sin(h*23.+uSeedPhase.x));
      float blush=pow(1.-n.z,3.)*(1.-day);
      body+=ember*uEmber.x*swell*(wrap*(.12+.20*crust)+pools*.16+blush*.05)*(1.+uFlowEnabled*weather*.35);
    }
      body*=mix(1.,.42,excl);
    }else{
      body+=uMoon*(.003+(.018+.055*maria)*relief)*mix(1.,.42,excl);
      float face=smoothstep(0.,.65,n.z);
      body+=mix(uAccent,uAccent2,h)*uSectionLook.z*.10*face*(.3+.7*maria)*(1.-excl);
    }
    if(uFaceEnabled>.5){
      // Reuse existing terrain height for body relief; only the point canvas
      // evaluates evolving 4D noise. No duplicate per-fragment noise workload.
      vec4 paint=faceComposite(ground*uFaceParams.x,(h-.5)*2.,uFaceClock*uFaceParams.y,day,uBands*uMotion);
      float digital=uFace.w*mix(step(9.5,uFace.x),step(9.5,uFace.y),uFace.z);
      body+=paint.rgb*(.12*uLook.z+.55*digital)*(1.-excl);
      float xray=uFace.w*mix(step(8.5,uFace.x)*step(uFace.x,9.5),step(8.5,uFace.y)*step(uFace.y,9.5),uFace.z)*(1.-uMobile);
      body*=1.-.8*xray;
      body+=uLookRoles[2]*exp(-dot(d,d)*12.)*.025*xray*(1.-excl);
    }
    // Amber light on the near face, textured by the terrain already sampled
    // above. No extra noise, geometry, bloom pass or audio analysis.
    if(uSurfaceMood.x>.001) {
    float face=smoothstep(0.,.55,n.z);
    float grain=.4+.6*smoothstep(.22,.75,h);
    float grazing=.45+.55*max(0.,dot(normal,normalize(vec3(-.3,.4,.85))));
    float warmth=.13*uSurfaceMood.x*face*grain*grazing;
    body=mix(body,surfaceTone(body,body*uEarthLand*2.),min(.35,warmth*2.)*(1.-excl));
    }
    float earth=uSurfaceMood.y*uEarthReady*uSurfaceShape.z;
    if(earth>.001) {
      float land=earthGeography(ground).r;
      vec3 earthBody=mix(uEarthOcean,uEarthLand,land)*.055;
      if(uSurfaceShape.w>.5)earthBody=mix(vec3(.003,.018,.033),vec3(.018,.036,.014),land);
      earthBody*=.25+.75*day;
      // Existing relief supplies soft cloud variation; geography is shared
      // with the particle shader so land, coast and ocean stay aligned.
      earthBody+=uMoon*smoothstep(.58,.78,h)*.018*day;
      body=mix(body,surfaceTone(body,earthBody),earth*(1.-excl));
    }
  }
  body*=1.-.12*clamp(uSolarLight,0.,1.);
  // atmosphere: view-angle scattering just inside and a thin shell outside
  float ang = atan(d.y, d.x);
  float tp = uPulse * 6.2831853;
  float lw = sin(ang * 5. - tp + sin(ang * 2. + uFlow * .07) * 1.2) * .65
    + sin(ang * 9. + tp * .5 - uFlow * .05) * .35;
  float th = uAtmoThick * (uLook.x>.5?(.6+.13*uLook.w):1.) * (1. + .22 * lw * uWave * uMotion * mix(1., .4, excl));
  float out_ = max(r - 1., 0.);
  float sharp = 1. + uEdge * 1.5;
  float shell = exp(-pow(out_ / th, sharp)) * smoothstep(1. - px, 1. + px, r);
  float inner = pow(clamp(r, 0., 1.), 10.) * inside;
  float rip = 0.;
  if (uRipple.x >= 0.) {
    float front = uRipple.y + uRipple.x / uRipple.w * 2.2;
    float da = abs(mod(ang - front + 3.14159265, 6.2831853) - 3.14159265);
    rip = exp(-da * da * 5.) * smoothstep(0., .5, uRipple.x)
      * (1. - smoothstep(uRipple.w * .55, uRipple.w, uRipple.x)) * uRipple.z;
  }
  float glow = (shell + inner * .55) * mix(mix(.12, 1., litSide), 1., uEclipse.x) * uAtmoIntensity * (uRimGain + rip * .12 * uRippleLight);
  float depth = clamp(out_ / (th * 2.5), 0., 1.) + inside * .35;
  float frontShade=mix(uColour,smoothstep(.01,.09,uColourFront-max(0.,r-1.)/2.4-.035*(.5+.5*sin(ang*37.))),uParticleMode);
  bool firstCool=uAccent.b-uAccent.r>uAccent2.b-uAccent2.r;
  vec3 temperature=mix(firstCool?uAccent2:uAccent,firstCool?uAccent:uAccent2,uLayerTexture.y);
  float temperatureMix=abs(uLayerTexture.y-.5)*.24*uLayerTexture.z;
  vec3 near = mix(uMoon * .9, mix(uAccent,temperature,temperatureMix), frontShade);
  vec3 far = mix(uMoon * .55, mix(uAccent2,temperature,temperatureMix), frontShade);
  vec3 atmo = mix(near, far, depth) * glow * mix(1., .58, excl);
  near=mix(uRimColour,uRimColour2,.25);far=uRimColour2;atmo=mix(near,far,depth*.65)*glow*(.65+.35*(1.-litSide))*mix(1.,.58,excl);
  if(uEclipse.x>.001){
    // Backlit atmosphere: a thin bright ring all the way round, strongest toward the hidden
    // sun, with a soft outer halo. The bead flares where the sun last touched the limb.
    vec2 sunDir=normalize(uLightDir.xy+vec2(1e-4));
    float toward=.5+.5*dot(dir,sunDir);
    float ringLine=exp(-pow(out_/(th*.45),1.6))*smoothstep(1.-px,1.+px,r);
    float halo=exp(-out_/(th*3.5))*smoothstep(1.-px,1.+px*2.,r);
    vec3 ringCol=uLook.x>.5?mix(uLookRoles[3],uLookRoles[2],.35+.4*toward):mix(uAccent2,uAccent,toward);
    atmo+=ringCol*uEclipse.x*(ringLine*(.35+.65*toward)*1.4+halo*.22)*uAtmoIntensity*mix(1.,.3,excl);
    float da=acos(clamp(dot(dir,sunDir),-1.,1.));
    float bead=exp(-da*da*55.)*exp(-pow(out_/(th*.35),2.))*smoothstep(1.-px*2.,1.+px,r);
    atmo+=vec3(1.,.96,.9)*uEclipse.y*uEclipse.x*bead*2.2*mix(1.,.2,excl);
  }
  if(uFlare.w>.5){
    // Flares: a hot spot on the limb at each active foot, in the bursts' base colour.
    vec3 flareBase=uEmber.x>.001?uEmberColour*1.4:uLookRoles[2]*1.3;
    float hot=0.;
    for(int i=0;i<12;i++){
      vec4 fa=uFlareA[i];
      if(fa.x<0.||fa.x>fa.y)continue;
      float env=smoothstep(0.,.35,fa.x)*(1.-smoothstep(fa.y-1.,fa.y,fa.x));
      float da=abs(mod(ang-fa.z+3.14159265,6.2831853)-3.14159265);
      hot+=exp(-da*da*(180.-60.*uFlareB[i].x))*env*(.5+.8*fa.w);
    }
    float flareBand=exp(-out_/(th*1.3))*smoothstep(1.-px*2.,1.+px,r);
    atmo+=flareBase*hot*flareBand*.9*uFlare.z*uAtmoIntensity*mix(1.,.3,excl);
  }
  // aurora: slow curtains hanging off the dark limb
  // Angular fields must meet at -pi/+pi. A fractional frequency creates a
  // visible horizontal cut on the left limb; blend complete harmonics instead.
  float cur;
  if(uLook.x>.5){
    // A noise field on the unit circle is seam-free with no 13-lobe comb.
    // Quasiperiodic angular field on a unit circle: irregular, seam-free,
    // and no extra eight-corner 3D noise evaluations per fragment.
    float slow=uFlow*.025;
    float field=.5+.24*sin(dot(dir,vec2(2.17,3.31))+slow)
      +.19*sin(dot(dir,vec2(4.73,-2.81))+.6*sin(dot(dir,vec2(3.1,2.3))-slow*.7));
    cur=smoothstep(.2,.85,field);
  }else{
  float bands=13.+uMarker.z;
  float harmonic=floor(bands);
  float curtainPhase=sin(ang*4.-uFlow*.09)*2.2+uFlow*.11;
  float curtainA=pow(.5+.5*sin(ang*harmonic+curtainPhase),4.);
  float curtainB=pow(.5+.5*sin(ang*(harmonic+1.)+curtainPhase),4.);
  cur=mix(curtainA,curtainB,smoothstep(0.,1.,fract(bands)));
  }
  float band = exp(-pow(out_ / (th * 2.2 * mix(1.,.65+.35*max(uInstruments.z,uTexture.w),max(uLayerTexture.z,step(.001,uTexture.w)))), 1.2)) * smoothstep(1. - px, 1. + px * 2., r);
  float aur = cur * band * (1. - litSide) * uAtmoIntensity * .55 * uWave * mix(1., .3, excl) * mix(.5, 1., uMotion);
  vec3 aurCol = mix(uMoon * .6, mix(uAccent2, uAccent, .5 + .5 * sin(ang * 3. + uFlow * .05)), frontShade);
  atmo += (uLook.x>.5?uLookRoles[3]:aurCol) * aur * (uLook.x>.5?.45:1.);
  // Three analytic, antialiased tilted orbits in the existing body pass.
  // Back arcs are occluded by the solid moon; no extra geometry or draw call.
  for(int i=0; i<3; i++) {
    if(uLook.y<.5)break;
    float fi = float(i);
    float tilt = uLook.x>.5?.38:-.48 + fi * .34;
    vec2 o = mat2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt)) * d;
    float squash = uLook.x>.5?.28:.38 + fi * .11;
    float radius = uLook.x>.5?1.32+fi*.15:1.24 + fi * .18 + uMarker.z * .035 + uJourney.x * 1.4;
    float bandEnergy = i==0 ? uBands.x : (i==1 ? uBands.y : uBands.z);
    float distance_ = abs(length(vec2(o.x, o.y / squash)) - radius);
    float width_ = px * (.32 + .38 * bandEnergy);
    float line_ = 1. - smoothstep(width_, width_ + px * 1.2, distance_);
    float visible = o.y < 0. ? 1. : (1. - inside);
    if(uLook.x>.5){
      // Positive projected y is the near half of a 3D tilted circle.
      float front=step(0.,o.y),over=inside*front;
      float width=px*1.8;
      line_=1.-smoothstep(width,width+px*1.8,distance_);
      vec2 unit=normalize(vec2(o.x,o.y/squash)+vec2(1e-6));
      float a=unit.y,b=unit.x;
      float sin3=3.*a-4.*a*a*a,sin5=16.*a*a*a*a*a-20.*a*a*a+5.*a;
      float texture=.45+.55*smoothstep(.2,.8,.5+.22*sin3+.22*sin5+fi*.03*b);
      float weight=1.-fi*.25;
      float gate=uLook.y<1.5?1.:uLook.y<2.5?(i==1?1.:0.):smoothstep(2.,3.,uLook.w);
      float depth=front*(1.-inside*.65)+(1.-front)*(1.-inside)*.38;
      atmo+=uLookRoles[2]*line_*depth*texture*weight*gate*(.6+.4*uJourney.x)*uBands.w*(.055+.025*bandEnergy)*mix(1.,.15,excl);
    }else atmo += mix(near, far, fi * .5) * (1. + .4*uJourney.z) * line_ * visible * uBands.w * (.018 + .045 * bandEnergy) * mix(1., .15, excl);
  }
  float pulseArc = pow(.5 + .5 * cos(ang - uBeat.x * 6.2831853), 8.);
  atmo += near * (shell + inner * .35) * litSide * uAtmoIntensity * uBeat.z
    * (.09 * pulseArc + .03 * (.5 + .5 * cos(uBeat.y * 6.2831853)) + .20 * uBeat.w) * mix(1., .15, excl);
  float empty=max(deviceLevel(3.),uAtmosphere.z),heavy=deviceLevel(2.);
  // Plan 40 C: the particle planet peels the solid body away from the limb inwards.
  float points=deviceLevel(12.);
  body=beautyTint(body,uBeautyBody);body*=1.-empty;body*=1.-.5*heavy;body*=1.-smoothstep(1.-r-.15,1.-r+.15,points*1.3);atmo=beautyTint(atmo,uBeauty.w);
  vec3 ringColour=beautyTint(max(mix(uAccent,uAccent2,.4),vec3(.09)),uBeauty.w);
  float ringLine=exp(-pow((r-1.)/max(.007,px*2.),2.));
  atmo=mix(atmo,ringColour*ringLine*.65,empty)*(1.-.15*heavy);
  if(uSynth.w>.5){float pattern=synthField(vec3(d,n.z),uAtmosphere.w,uModulation.y);vec3 tone=mix(uAccent,uAccent2,pattern);tone.r+=uSynthParams.z*(pattern-.5)*.04;body=mix(body,body*.55+tone*(.035+.19*pattern)*(.35+.65*lam),uSynth.z);}
  if(uColourMoment>.5)body=mix(body,body*.65+mix(uAccent,uAccent2,.4)*(.025+.15*lam),.4);
  if(uColourMoment>1.5){body*=1.12;atmo*=1.08;}
  if(uTheme.y>.001)atmo+=uAccent*exp(-pow((r-1.03)/.1,2.))*.1*uTheme.y;
  if(r<1.){
    vec3 layered=vec3(d,n.z);float clock=mix(uLifeTime*.012,uLiving.y*.022,uLiving.x);
    float low=synthNoise(layered*2.2+vec3(clock,-clock*.7,0.)),high=synthNoise(layered*7.5+vec3(-clock*.6,0.,clock*.4));
    float twilight=exp(-pow(dot(n,uLightDir)/(.16+.018*uLiving.x*uLivingPulse.x*uLiving.z),2.));float night=1.-smoothstep(-.24,.2,dot(n,uLightDir));
    vec3 terrainTone=mix(uAccent,uAccent2,clamp(.25+.5*low+.15*layered.y,0.,1.));
    body=body*(.86+.19*low+.08*high);body+=terrainTone*(.012+.035*low)*(.2+.8*lam);
    body*=1.-.12*smoothstep(.48,.76,low+.1*sin(high*5.+clock));
    body+=vec3(.15,.065,.028)*twilight*.22+uRimColour*pow(r,6.)*night*.035;
    if(uLiving.x>.5){
      float breath=1.+.08*uLivingPulse.w*uLiving.w;body*=1.-.065*uLivingPulse.w*smoothstep(.44,.74,low*breath);
      float micro=.5+.5*sin(layered.x*490.+clock)*sin(layered.y*470.-clock*.7),aa=max(.025,fwidth(micro));
      float glint=smoothstep(.97-aa,.995+aa,micro)*smoothstep(.65,.9,high);
      body+=uRimColour*glint*.018*uLivingPulse.z*uLiving.w*(.2+.8*lam);
      body+=mix(uAccent,uAccent2,low)*pow(low,3.)*.025*uLivingDetail.x*uLiving.w;
      body+=uRimColour*twilight*.018*uLivingPulse.x*uLiving.z;
    }

  }
  body*=sceneVisibility(p);atmo*=sceneVisibility(p);
  body*=1.+.025*uModulation.w;
  vec3 col = (body * inside + atmo) * uDim;
  float opacity=inside*sceneVisibility(p);
  if(uOrganic.x>.001) {
    // A rare authored section replaces the sphere with a slowly living field.
    // Native playback time keeps pause/seek behaviour aligned with the music.
    float time=uOrganic.y*.025;
    vec3 q=vec3(ndc*vec2(uAspect,1.)*1.7,time);
    q.xy+=.45*vec2(sin(q.y+time*.7),cos(q.x-time*.6));
    float broad=terrainNoise(q),detail=terrainNoise(q*3.7+vec3(4.,1.,time*.2));
    float field=smoothstep(.12,.88,.72*broad+.28*detail);
    float grain=fract(sin(dot(floor(css*.7),vec2(12.9898,78.233)))*43758.5453);
    vec3 organic=mix(uAccent,uAccent2,field)*(.07+.24*field)*(.85+.15*grain);
    organic*=mix(1.,.35,excl);
    if(uLook.x>.5){
      // Authored field amount retained, but it lives behind the opaque subject.
      organic=uLookRoles[0]*(.35+.65*field)*(.04+.16*uOrganic.x);
      col+=organic*(1.-inside)*uDim;opacity=mix(inside,1.,uOrganic.x);
    }else{col=mix(col,organic*uDim,uOrganic.x);opacity=mix(inside,1.,uOrganic.x);}
  }
  if(uLook.x>.5&&uOrganic.x<=.001){
    float field=.5+.25*sin(ndc.x*1.3+sin(ndc.y*1.7+uOrganic.y*.025))+.25*cos(ndc.y*.9-ndc.x*.7-uOrganic.y*.01);
    col+=uLookRoles[0]*(.01+.015*uLook.w)*field*(1.-inside);opacity=1.;
  }
  gl_FragColor = vec4(col, opacity);
}
`;

const COMPOSITE_FRAGMENT = /* glsl */ `
${COMMON}
${ATMOSPHERE_GLSL}
uniform vec3 uAccent,uAccent2;
uniform sampler2D tScene, tBloom;
uniform sampler2D tArrival;
uniform vec2 uArrival;
uniform sampler2D tHistory;
uniform float uHistoryMix;
uniform float uBloom;
uniform vec2 uParallax;
uniform vec2 uResolution;
uniform float uTime, uGrain, uVignette, uExposure;
varying vec2 vUv;
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec3 c = texture2D(tScene, lensUV(vUv,uCenter,uRadius,uAspect,uTime)).rgb;
  if(uBloom>0.) c+=texture2D(tBloom,vUv).rgb*uBloom*.22;
  c+=atmospheric(vUv,uCenter+uParallax*.25,uRadius,uAspect,uAccent,uAccent2,uTime);
  if(uHistoryMix>.001){vec2 shift=vec2(sin(vUv.y*9.+uTime*.07),cos(vUv.x*8.-uTime*.04))*.0025*(.5+uSynthParams.y);c=mix(c,texture2D(tHistory,clamp(vUv+shift,vec2(.001),vec2(.999))).rgb,uHistoryMix);}
  c*=uExposure;
  vec2 v = vUv - .5;
  v.x *= uResolution.x / uResolution.y;
  c *= 1. - uVignette * smoothstep(.35, 1.05, length(v));
  float grainTime=uTime*.5;float grainMix=fract(grainTime);grainMix=grainMix*grainMix*(3.-2.*grainMix);
  float g = (uPrivateStage>.5?mix(hash(floor(gl_FragCoord.xy*.65)+floor(grainTime)*.017),hash(floor(gl_FragCoord.xy*.65)+(floor(grainTime)+1.)*.017),grainMix):hash(gl_FragCoord.xy+fract(uTime*7.31)*113.))-.5;
  float grainGain=uPrivateStage>.5?(1.+.5*uAtmosphere.z+.35*step(1.5,uParticleState.y)*step(uParticleState.y,2.5))*(.85+.15*uAtmosphere.y):1.;
  c += g * uGrain * grainGain * (.015 + dot(c, vec3(.3, .5, .2)));
  if(uArrival.x<.9999)c=mix(texture2D(tArrival,vUv).rgb,c,uArrival.x);
  gl_FragColor = vec4(max(c, 0.), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // Layer factors calm detail, but additive highlights can still accumulate.
  // Bound display luminance behind text after the shared lens, with the same
  // 120 px soft field (no opaque card or rectangular cutout).
  float e = exclusion(vec2(vUv.x * uViewport.x, (1. - vUv.y) * uViewport.y));
  float peak = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));
  gl_FragColor.rgb *= mix(1., min(1., .14 / max(peak, .14)), e);
  gl_FragColor.rgb += (ign(gl_FragCoord.xy) - .5) / 255.;
}
`;

const BLOOM_FRAGMENT = /* glsl */ `
uniform sampler2D tInput;
uniform vec2 uStep;
uniform float uThreshold;
varying vec2 vUv;
vec3 readLight(vec2 p){
  vec3 c=texture2D(tInput,p).rgb;
  float peak=max(c.r,max(c.g,c.b));
  return c * (uThreshold>0. ? smoothstep(uThreshold,uThreshold+.2,peak) : 1.);
}
void main(){
  vec3 c=readLight(vUv)*.227027;
  c+=(readLight(vUv+uStep*1.384615)+readLight(vUv-uStep*1.384615))*.316216;
  c+=(readLight(vUv+uStep*3.230769)+readLight(vUv-uStep*3.230769))*.070270;
  gl_FragColor=vec4(c,1.);
}
`;

export interface BuiltScene {
  captureArrival():void;
  arrivalProbe():{on:string;off:string;snapshot:string;snapshotInvariant:boolean;size:number[]};
  probePass(kind:'points'|'body'|'post'|'title'):Promise<number|null>;
  probeVertex(source:string|null):void;
  update(dt:number):void;
  motionReadback(dt?:number,reference?:boolean): {ids:ReturnType<typeof createMotionReadback>['ids'];pixels:Float32Array};
  uniforms: StageUniforms;
  composite: ShaderMaterial;
  /** Fraction (0.125..1) of points drawn; buffers are allocated once. */
  setQuality(q: number): void;
  setSize(width: number, height: number, dpr: number): void;
  render(dt?: number): void;
  snapColour(): void;
  drawQuality(): number;
  setBloom(enabled: boolean): void;
  ensureEarth(onReady?:()=>void):void;
  releaseEarth():void;
  gpuMs(): number | null;
  probeStats(): {gpu: number|null; serial:number; cpu:number; calls:number; submitted:number; visible:null};
  compile(): Promise<void>;
  counts: { surface: number; dust: number; ring: number };
  dispose(): void;
}

export function buildScene(
  renderer: WebGLRenderer,
  opts: { mobile: boolean; seed: number; flow?: boolean; weather?: boolean; weatherField?: boolean; weatherVisibility?:boolean },
): BuiltScene {
  const { mobile } = opts;
  let s = opts.seed >>> 0 || 19;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const uniforms = makeUniforms(mobile,opts.flow);
  const canFloat =
    renderer.extensions.has("EXT_color_buffer_float") ||
    renderer.extensions.has("EXT_color_buffer_half_float");
  const cachedWaves=!!opts.weather&&opts.weatherField!==false&&canFloat;
  const weatherGLSL=(opts.weatherVisibility?"#define WEATHER_VISIBLE 1\n":"")+(cachedWaves?"#define WAVE_FIELD 1\n":"")+(BODY_FRAGMENT.includes("vec4 simplex3D")?"":FACE_NOISE_GLSL)+WEATHER_GLSL;
  let earthRequested=false,earthGeneration=0;const earthCallbacks:(()=>void)[]=[];
  function releaseEarth(){earthCallbacks.length=0;earthGeneration++;earthRequested=false;uniforms.uEarthReady.value=0;uniforms.uEarthMap.value.dispose();}
  function ensureEarth(onReady?:()=>void){
    if(onReady){if(uniforms.uEarthReady.value>0)onReady();else earthCallbacks.push(onReady);}
    if(earthRequested)return;earthRequested=true;const generation=earthGeneration;
    new TextureLoader().load('/textures/earth-land.png',texture=>{
      if(generation!==earthGeneration){texture.dispose();return;}
      texture.wrapS=RepeatWrapping;texture.generateMipmaps=false;texture.minFilter=LinearFilter;
      uniforms.uEarthMap.value.dispose();uniforms.uEarthMap.value=texture;uniforms.uEarthReady.value=1;
      for(const callback of earthCallbacks)callback();earthCallbacks.length=0;
    },undefined,()=>{earthCallbacks.length=0; /* Keep this play map-free after failure. */ });
  }
  const surface = mobile ? 24000 : 160000;
  const dustMid = mobile ? 3900 : 45000;
  const dustNear = mobile ? 1050 : 10000;
  const dustFar = mobile ? 2400 : 25000;
  const ring = mobile ? 2400 : 7000;

  // Main points: surface + mid/near dust + ring, in shuffled order so a draw
  // range subsamples every class evenly. Positions are sampled independently
  // after the class shuffle: both the retained prefix and cut tail are
  // spatially random. aOrder names this immutable order; no re-shuffle on recovery.
  const mainCount = surface + dustMid + dustNear + ring;
  const pos = new Float32Array(mainCount * 3);
  const seedAttr = new Float32Array(mainCount * 4);
  const kinds: number[] = [];
  for (let i = 0; i < surface; i++) kinds.push(0);
  for (let i = 0; i < dustMid; i++) kinds.push(2);
  for (let i = 0; i < dustNear; i++) kinds.push(3);
  for (let i = 0; i < ring; i++) kinds.push(4);
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  const fill = (target: Float32Array, seeds: Float32Array, i: number, kind: number) => {
    if (kind === 0) {
      const z = rand() * 2 - 1,
        a = rand() * Math.PI * 2,
        r = Math.sqrt(1 - z * z);
      target.set([Math.cos(a) * r, Math.sin(a) * r, z], i * 3);
    } else if (kind <= 3) {
      const near = kind === 3;
      const rad = 1.04 + Math.pow(rand(), near ? 1.6 : 2.4) * (near ? 1.6 : 1.3);
      target.set([kind === 1 ? 1.05 + rand() * 2.2 : rad, rand() * Math.PI * 2, rand()], i * 3);
    } else {
      const t = rand();
      // two bands with a gap, like a real debris ring
      const band = rand() < 0.7 ? 1.38 + t * 0.14 : 1.58 + t * 0.07;
      target.set([band, rand() * Math.PI * 2, (rand() * 2 - 1) * 0.35], i * 3);
    }
    seeds.set([rand(), rand(), rand(), kind], i * 4);
  };
  kinds.forEach((kind, i) => fill(pos, seedAttr, i, kind));
  // Sequential indices are assigned after class shuffle: no frame work,
  // spatially unbiased cohort, and enough existing phone grains for 3072.
  const inscriptionIndex=new Float32Array(mainCount).fill(-1);
  let inscriptionCount=0;
  for(let i=0;i<mainCount;i++)if(kinds[i]===3||(mobile&&kinds[i]===2))inscriptionIndex[i]=inscriptionCount++;
  const mainGeometry = new BufferGeometry();
  mainGeometry.setAttribute("aInscription",new BufferAttribute(inscriptionIndex,1));
  mainGeometry.setAttribute("position", new BufferAttribute(pos, 3));
  mainGeometry.setAttribute("aSeed", new BufferAttribute(seedAttr, 4));
  mainGeometry.setAttribute("aOrder",new BufferAttribute(Float32Array.from({length:mainCount},(_,i)=>(i+.5)/mainCount),1));

  const farPos = new Float32Array(dustFar * 3);
  const farSeed = new Float32Array(dustFar * 4);
  for (let i = 0; i < dustFar; i++) fill(farPos, farSeed, i, 1);
  uniforms.uEvolutionCounts.value.set(mainCount,dustFar);
  const farGeometry = new BufferGeometry();
  farGeometry.setAttribute("aInscription",new BufferAttribute(new Float32Array(dustFar).fill(-1),1));
  farGeometry.setAttribute("position", new BufferAttribute(farPos, 3));
  farGeometry.setAttribute("aSeed", new BufferAttribute(farSeed, 4));
  farGeometry.setAttribute("aOrder",new BufferAttribute(Float32Array.from({length:dustFar},(_,i)=>(i+.5)/dustFar),1));

  const pointsMaterial = new ShaderMaterial({
    uniforms,
    vertexShader: POINTS_VERTEX,
    fragmentShader: POINTS_FRAGMENT,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
  });
  const bodyMaterial = new ShaderMaterial({
    uniforms,
    vertexShader: QUAD_VERTEX,
    fragmentShader: opts.weather ? BODY_FRAGMENT.replace("void main(){", weatherGLSL+"\nvoid main(){").replace("  gl_FragColor = vec4(col, opacity);", WEATHER_BODY+"\n  gl_FragColor = vec4(col, opacity);") : BODY_FRAGMENT,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    toneMapped: false,
  });
  const scene = new Scene();
  const far = new Points(farGeometry, pointsMaterial);
  far.frustumCulled = false;
  far.renderOrder = 0;
  const quad = new PlaneGeometry(2, 2);
  const body = new Mesh(quad, bodyMaterial);
  body.frustumCulled = false;
  body.renderOrder = 1;
  const main = new Points(mainGeometry, pointsMaterial);
  main.frustumCulled = false;
  main.renderOrder = 2;
  scene.add(far, body, main);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // Share immutable attributes; submit only the reserved glyph cohort after post.
  const titleGeometry=new BufferGeometry();
  for(const [name,attribute] of Object.entries(mainGeometry.attributes))titleGeometry.setAttribute(name,attribute);
  titleGeometry.setIndex(kinds.flatMap((_,i)=>inscriptionIndex[i]>=0?[i]:[]));
  const titleMaterial=new ShaderMaterial({uniforms:{...uniforms,uTextPass:{value:1}},vertexShader:POINTS_VERTEX,fragmentShader:POINTS_FRAGMENT,transparent:true,depthTest:false,depthWrite:false,blending:AdditiveBlending,toneMapped:false});
  const titleScene=new Scene(),titlePoints=new Points(titleGeometry,titleMaterial);
  titlePoints.frustumCulled=false;titleScene.add(titlePoints);


  const packedHDR = renderer.extensions.has("EXT_color_buffer_float");
  const target = new WebGLRenderTarget(1, 1, {
    ...(packedHDR ? { type: FloatType, format: RGBFormat } : { type: canFloat ? HalfFloatType : UnsignedByteType }),
    depthBuffer: false,
  });
  // Positive-only HDR needs no stored alpha: source alpha still drives body
  // blending. R11G11B10 keeps floating-point dark detail at half RGBA16F's
  // bandwidth. EXT_color_buffer_float guarantees this renderable format.
  if(packedHDR) target.texture.internalFormat="R11F_G11F_B10F";
  // Development-only, one small RG16F framebuffer. Unsupported devices keep
  // the analytic comparison path; all-off adds no draw. No temporal skipping.
  const waveTarget=cachedWaves?new WebGLRenderTarget(1,1,{type:HalfFloatType,format:RGBAFormat,minFilter:LinearFilter,magFilter:LinearFilter,depthBuffer:false}):null;
  const waveMaterial=waveTarget?new ShaderMaterial({uniforms,vertexShader:QUAD_VERTEX,fragmentShader:WAVE_FIELD_FRAGMENT,depthTest:false,depthWrite:false,toneMapped:false}):null;
  const waveScene=new Scene();if(waveMaterial)waveScene.add(new Mesh(quad,waveMaterial));
  if(waveTarget){waveTarget.texture.internalFormat="RGBA16F";uniforms.tWaveField.value=waveTarget.texture;}
  let waveWidth=1,waveHeight=1;
  let bloomEnabled = !mobile;
  const arrivalA=new WebGLRenderTarget(1,1,{type:UnsignedByteType,depthBuffer:false}),arrivalB=arrivalA.clone();let arrivalRead=arrivalA,arrivalWrite=arrivalB,arrivalAge=8;
  const historyA=new WebGLRenderTarget(1,1,{type:UnsignedByteType,depthBuffer:false}),historyB=historyA.clone();
  let historyRead=historyA,historyWrite=historyB,historyReady=false,lastHistoryTime=-1,lastHistorySeed=-1;
  const bloomA = mobile ? null : new WebGLRenderTarget(1,1,{type:UnsignedByteType,depthBuffer:false});
  const bloomB = bloomA?.clone() || null;
  const bloomMaterial = new ShaderMaterial({uniforms:{tInput:{value:target.texture},uStep:{value:new Vector2(1,0)},uThreshold:{value:.42}},vertexShader:QUAD_VERTEX,fragmentShader:BLOOM_FRAGMENT,depthTest:false,depthWrite:false,toneMapped:false});
  const bloomScene=new Scene(); bloomScene.add(new Mesh(quad,bloomMaterial));
  const gl=renderer.getContext() as WebGL2RenderingContext;
  const timer=gl.getExtension("EXT_disjoint_timer_query_webgl2");
  let rawGpu:number|null=null, querySerial=0, cpuMs=0;
  let pending: WebGLQuery | null=null, gpu: number | null=null, timerFrame=0, lastQuality=1;
  const composite = new ShaderMaterial({
    uniforms: {
      ...uniforms,
      tArrival:{value:arrivalRead.texture},uArrivalRunning:{value:1},uArrival:{value:new Vector2(1,8)},
      tHistory:{value:historyRead.texture},uHistoryMix:{value:0},
      tScene: { value: target.texture },
      tBloom: { value: bloomB?.texture || target.texture },
      uResolution: { value: new Vector2(1, 1) },
      uTime: { value: 0 },
      uGrain: { value: 0.012 },
      uVignette: { value: 0.22 },
      uExposure: { value: 1.15 },
    },
    vertexShader: QUAD_VERTEX,
    fragmentShader: opts.weather ? COMPOSITE_FRAGMENT.replace("void main(){", weatherGLSL+"\nvoid main(){"+WEATHER_COMPOSITE).replace("lensUV(vUv,", "lensUV(clamp(weatherUV,vec2(.001),vec2(.999)),").replace("  c*=uExposure;",WEATHER_FRONT+"\n  c*=uExposure;") : COMPOSITE_FRAGMENT,
    depthTest: false,
    depthWrite: false,
    toneMapped: true,
  });
  const post = new Scene();
  const postMesh = new Mesh(quad, composite);
  postMesh.frustumCulled = false;
  post.add(postMesh);

  const qualityFade=new QualityFade(),density=new CullThreshold(),dustDensity=new CullThreshold(.72),front=new ColourFront();
  let requestedQuality=1,snapFront=false,exclusionsReady=false,lastParticleMode=0;
  function copyExclusions(previous=false) {
    const source=previous?uniforms.uCullExcl.value:uniforms.uExcl.value;
    const target=previous?uniforms.uPrevCullExcl.value:uniforms.uCullExcl.value;
    target.forEach((r,i)=>r.copy(source[i]));
    if(previous)uniforms.uPrevCullExclCount.value=uniforms.uCullExclCount.value;
    else uniforms.uCullExclCount.value=uniforms.uExclCount.value;
  }
  function exclusionsMatch() {
    return uniforms.uCullExclCount.value===uniforms.uExclCount.value && uniforms.uCullExcl.value.every((r,i)=>i>=uniforms.uExclCount.value||r.equals(uniforms.uExcl.value[i]));
  }
  function organicStep(dt:number) {
    arrivalAge=Math.min(8,arrivalAge+Math.max(0,dt)*composite.uniforms.uArrivalRunning.value);const q=arrivalAge/8;composite.uniforms.uArrival.value.set(q*q*(3-2*q),arrivalAge);
    qualityFade.step(requestedQuality,dt);
    uniforms.uQualityFade.value.set(qualityFade.low,qualityFade.high,qualityFade.opacity,qualityFade.active?1:0);
    if(qualityFade.draw!==lastQuality) {
      gpu=null;if(pending){gl.deleteQuery(pending);pending=null;}
      lastQuality=qualityFade.draw;
    }
    mainGeometry.setDrawRange(0,Math.round(mainCount*qualityFade.draw));
    farGeometry.setDrawRange(0,Math.round(dustFar*qualityFade.draw));
    const dustTarget=.72*(1-uniforms.uJourney.value.w)+uniforms.uDensity.value*uniforms.uJourney.value.w;
    if(!exclusionsReady) {density.value=uniforms.uDensity.value;dustDensity.value=dustTarget;}
    if(dt>0) {density.step(uniforms.uDensity.value);dustDensity.step(dustTarget);}
    uniforms.uCullDensity.value=density.value;uniforms.uCullDustDensity.value=dustDensity.value;
    if(!exclusionsReady) {copyExclusions();copyExclusions(true);exclusionsReady=true;}
    if(dt>0&&uniforms.uCullExclBlend.value<1)uniforms.uCullExclBlend.value=Math.min(1,uniforms.uCullExclBlend.value+Math.min(EXCLUSION_FADE_STEP,dt/.5));
    if(dt>0&&uniforms.uCullExclBlend.value>=1&&!exclusionsMatch()) {
      copyExclusions(true);copyExclusions();uniforms.uCullExclBlend.value=0;
    }
    uniforms.uCullExclStable.value=uniforms.uCullExclBlend.value>=1&&exclusionsMatch()?1:0;
    if(uniforms.uParticleMode.value>.5&&lastParticleMode<.5&&!snapFront)front.reset(0);
    lastParticleMode=uniforms.uParticleMode.value;
    const band=uniforms.uBandTint.value;
    const texture=uniforms.uLayerTexture.value;
    const reach=1-texture.z+texture.z*(.4+.6*uniforms.uInstruments.value.z);
    front.step(uniforms.uColour.value*reach+uniforms.uMarker.value.y*.25,dt,band.x,band.y,snapFront);
    snapFront=false;uniforms.uColourFront.value=front.value;
    uniforms.uColourHistory.value.set(front.history);
  }
  function drawTitle(){
    if(uniforms.uInscription.value.x<0||uniforms.uInscriptionFade.value<=.0001)return;
    const autoClear=renderer.autoClear;renderer.autoClear=false;
    try{renderer.render(titleScene,camera);}finally{renderer.autoClear=autoClear;}
  }
  let motionProbe:ReturnType<typeof createMotionReadback>|null=null;
  let referenceProbe:ReturnType<typeof createMotionReadback>|null=null;
  return {
    arrivalProbe(){
      if(!import.meta.env.DEV)throw Error('Development-only arrival readback');
      renderer.setRenderTarget(null);renderer.render(post,camera);
      const off=renderer.domElement.toDataURL();drawTitle();const on=renderer.domElement.toDataURL();
      const bytes=new Uint8Array(arrivalRead.width*arrivalRead.height*4);
      renderer.readRenderTargetPixels(arrivalRead,0,0,arrivalRead.width,arrivalRead.height,bytes);
      const canvas=document.createElement('canvas');canvas.width=arrivalRead.width;canvas.height=arrivalRead.height;
      const ctx=canvas.getContext('2d')!,pixels=ctx.createImageData(canvas.width,canvas.height);
      for(let y=0;y<canvas.height;y++)pixels.data.set(bytes.subarray(y*canvas.width*4,(y+1)*canvas.width*4),(canvas.height-y-1)*canvas.width*4);
      ctx.putImageData(pixels,0,0);
      // Paired capture of exactly the same scene with the inscription switch off.
      const read=()=>{renderer.setRenderTarget(arrivalWrite);renderer.render(post,camera);const b=new Uint8Array(bytes.length);renderer.readRenderTargetPixels(arrivalWrite,0,0,arrivalWrite.width,arrivalWrite.height,b);return b;};
      const a=read(),age=uniforms.uInscription.value.x;uniforms.uInscription.value.x=-1;
      let b:Uint8Array;try{b=read();}finally{uniforms.uInscription.value.x=age;renderer.setRenderTarget(null);}
      return {on,off,snapshot:canvas.toDataURL(),snapshotInvariant:a.every((v,i)=>v===b[i]),size:[arrivalRead.width,arrivalRead.height]};
    },
    captureArrival(){
      if(uniforms.uMotion.value<.001)return;
      const previous=renderer.getRenderTarget();renderer.setRenderTarget(arrivalWrite);renderer.render(post,camera);renderer.setRenderTarget(previous);
      const swap=arrivalRead;arrivalRead=arrivalWrite;arrivalWrite=swap;composite.uniforms.tArrival.value=arrivalRead.texture;
      arrivalAge=0;composite.uniforms.uArrival.value.set(0,0);
    },
    probeVertex(source){if(!import.meta.env.DEV)throw Error('Development-only shader comparison');pointsMaterial.vertexShader=source??POINTS_VERTEX;pointsMaterial.needsUpdate=true;},
    update:organicStep,
    motionReadback(dt,reference=false){
      if(!import.meta.env.DEV)throw Error('Development-only readback');
      if(dt!==undefined)organicStep(dt);
      if(reference){referenceProbe??=createMotionReadback(renderer,POINTS_VERTEX,uniforms,mainGeometry,farGeometry,true);return {ids:referenceProbe.ids,pixels:referenceProbe.read(qualityFade.draw)};}
      motionProbe??=createMotionReadback(renderer,POINTS_VERTEX,uniforms,mainGeometry,farGeometry);
      return {ids:motionProbe.ids,pixels:motionProbe.read(qualityFade.draw)};
    },
    uniforms,
    composite,
    counts: { surface, dust: dustMid + dustNear + dustFar, ring },
    setQuality(q) { requestedQuality=Math.min(1,Math.max(.125,q)); },
    drawQuality:()=>qualityFade.draw,
    snapColour:()=>{snapFront=true;},
    setSize(width, height, dpr) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      target.setSize(Math.max(1, Math.round(width * dpr)), Math.max(1, Math.round(height * dpr)));
      bloomA?.setSize(Math.max(1,Math.round(width*dpr/2)),Math.max(1,Math.round(height*dpr/2)));
      bloomB?.setSize(Math.max(1,Math.round(width*dpr/2)),Math.max(1,Math.round(height*dpr/2)));
      waveWidth=Math.max(1,Math.round(width*dpr/(mobile?6:4)));waveHeight=Math.max(1,Math.round(height*dpr/(mobile?6:4)));
      waveTarget?.setSize(waveWidth,waveHeight);
      uniforms.uAspect.value = width / Math.max(1, height);
      uniforms.uViewport.value.set(width, height);
      uniforms.uDpr.value = dpr;
      composite.uniforms.uResolution.value.set(width, height);
      arrivalA.setSize(Math.max(1,Math.round(width*dpr/(mobile?2:1))),Math.max(1,Math.round(height*dpr/(mobile?2:1))));arrivalB.setSize(arrivalA.width,arrivalA.height);arrivalAge=8;
      historyA.setSize(Math.max(1,Math.round(width*dpr/4)),Math.max(1,Math.round(height*dpr/4)));historyB.setSize(historyA.width,historyA.height);historyReady=false;
    },
    setBloom(enabled) { bloomEnabled=enabled&&!mobile; uniforms.uBloom.value=bloomEnabled?1:0; },
    ensureEarth,releaseEarth,
    async probePass(kind){
      if(!import.meta.env.DEV||!timer)return null;
      if(pending){gl.deleteQuery(pending);pending=null;}
      const query=gl.createQuery();if(!query)return null;
      const bodyWas=body.visible,farWas=far.visible,mainWas=main.visible;
      gl.beginQuery(timer.TIME_ELAPSED_EXT,query);
      try{if(kind==='title'){renderer.setRenderTarget(null);drawTitle();}else if(kind==='post'){renderer.setRenderTarget(null);renderer.render(post,camera);}else{body.visible=kind==='body';far.visible=main.visible=kind==='points';renderer.setRenderTarget(target);renderer.render(scene,camera);}}
      finally{gl.endQuery(timer.TIME_ELAPSED_EXT);body.visible=bodyWas;far.visible=farWas;main.visible=mainWas;renderer.setRenderTarget(null);}
      gl.flush();const started=performance.now();while(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)&&performance.now()-started<2000)await new Promise(r=>setTimeout(r,16));
      const result=gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)&&!gl.getParameter(timer.GPU_DISJOINT_EXT)?gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6:null;gl.deleteQuery(query);return result;
    },
    gpuMs: () => gpu,
    probeStats:()=>({gpu:rawGpu,serial:querySerial,cpu:cpuMs,calls:renderer.info.render.calls,submitted:renderer.info.render.points,visible:null}),
    render(dt=0) {
      const cpuStart=performance.now();
      renderer.info.autoReset=false;renderer.info.reset();
      organicStep(dt);
      if(timer && pending && gl.getQueryParameter(pending,gl.QUERY_RESULT_AVAILABLE)) {
        if(!gl.getParameter(timer.GPU_DISJOINT_EXT)) {
          const ms=gl.getQueryParameter(pending,gl.QUERY_RESULT)/1e6;
          rawGpu=ms;querySerial++;
          gpu=gpu===null?ms:gpu+(ms-gpu)*.12;
        }
        gl.deleteQuery(pending);pending=null;
      }
      let measuring=false;
      if(timer&&!pending&&++timerFrame%8===0) {pending=gl.createQuery();if(pending){gl.beginQuery(timer.TIME_ELAPSED_EXT,pending);measuring=true;}}
      const mix=uniforms.uWeatherMix.value;
      const waveOn=!!waveTarget&&((mix<.999&&uniforms.uOutflow.value[0].x>.5)||(mix>.001&&uniforms.uOutflowB.value[0].x>.5));
      uniforms.uWaveCached.value=waveOn?1:0;
      if(waveOn&&waveTarget){
        const aspect=uniforms.uAspect.value,radius=uniforms.uRadius.value;
        const centre=uniforms.uCenter.value,parallax=uniforms.uParallax.value;
        const reach=Math.max(mix<.999?uniforms.uOutflow.value[2].y:0,mix>.001?uniforms.uOutflowB.value[2].y:0);
        // Four fade lengths plus the limb. Clip the bounding box to the view.
        const extent=radius*(1.+4.*Math.max(.1,reach));
        const x=centre.x+parallax.x*.25,y=centre.y+parallax.y*.25;
        const left=Math.max(0,Math.min(1,(x-extent)/aspect*.5+.5));
        const bottom=Math.max(0,Math.min(1,(y-extent)*.5+.5));
        const right=Math.max(left+.0001,Math.min(1,(x+extent)/aspect*.5+.5));
        const top=Math.max(bottom+.0001,Math.min(1,(y+extent)*.5+.5));
        uniforms.uWaveRect.value.set(left,bottom,right-left,top-bottom);
        // Scissor the fixed-size target instead of reallocating it when the
        // song camera moves. Full texture coordinates retain exact projection.
        waveTarget.scissor.set(Math.floor(left*waveWidth),Math.floor(bottom*waveHeight),Math.ceil((right-left)*waveWidth),Math.ceil((top-bottom)*waveHeight));
        waveTarget.scissorTest=true;
        renderer.setRenderTarget(waveTarget);renderer.render(waveScene,camera);
      }
      renderer.setRenderTarget(target);
      renderer.setClearColor(uniforms.uSpace.value, 1);
      renderer.clear();
      renderer.render(scene, camera);
      if(bloomEnabled && bloomA && bloomB) {
        bloomMaterial.uniforms.tInput.value=target.texture;
        bloomMaterial.uniforms.uThreshold.value=.42;
        bloomMaterial.uniforms.uStep.value.set(2/bloomA.width,0);
        renderer.setRenderTarget(bloomA);renderer.render(bloomScene,camera);
        bloomMaterial.uniforms.tInput.value=bloomA.texture;
        bloomMaterial.uniforms.uThreshold.value=0;
        bloomMaterial.uniforms.uStep.value.set(0,2/bloomA.height);
        renderer.setRenderTarget(bloomB);renderer.render(bloomScene,camera);
      }
      const nativeTime=uniforms.uAtmosphere.value.w,historyEnabled=uniforms.uMotion.value>.001&&uniforms.uSynth.value.w>.5&&(Math.abs(uniforms.uSynth.value.x-1.)<.1||Math.abs(uniforms.uMusicScene.value.w-5.)<.1);
      if(nativeTime<lastHistoryTime||nativeTime-lastHistoryTime>.25||uniforms.uSynth.value.y!==lastHistorySeed)historyReady=false;lastHistorySeed=uniforms.uSynth.value.y;
      composite.uniforms.tHistory.value=historyRead.texture;composite.uniforms.uHistoryMix.value=historyEnabled&&historyReady?.28:0;
      if(historyEnabled){renderer.setRenderTarget(historyWrite);renderer.render(post,camera);}
      renderer.setRenderTarget(null);renderer.render(post,camera);
      drawTitle();
      if(historyEnabled){const swap=historyRead;historyRead=historyWrite;historyWrite=swap;historyReady=true;}else historyReady=false;
      lastHistoryTime=nativeTime;
      if(measuring)gl.endQuery(timer.TIME_ELAPSED_EXT);
      cpuMs=performance.now()-cpuStart;
    },
    async compile() {
      await renderer.compileAsync(scene, camera);
      await renderer.compileAsync(post, camera);
      await renderer.compileAsync(titleScene,camera);
      if(waveMaterial)await renderer.compileAsync(waveScene,camera);
      if(!mobile)await renderer.compileAsync(bloomScene,camera);
    },
    dispose() {
      arrivalA.dispose();arrivalB.dispose();motionProbe?.dispose();
      referenceProbe?.dispose();
      uniforms.uInscriptionTargets.value.dispose();
      uniforms.uFlowNoise.value.dispose();
      releaseEarth();
      mainGeometry.dispose();
      farGeometry.dispose();
      historyA.dispose();historyB.dispose();
      quad.dispose();
      pointsMaterial.dispose();titleMaterial.dispose();titleGeometry.dispose();
      bodyMaterial.dispose();
      composite.dispose();
      target.dispose();waveTarget?.dispose();waveMaterial?.dispose();
      bloomA?.dispose();bloomB?.dispose();bloomMaterial.dispose();
      if(pending)gl.deleteQuery(pending);
    },
  };
}
