// Shared shader vocabulary; keep generated GLSL byte-identical across passes.
import {FLOW_GLSL} from '../flow.ts';
import {FACE_NOISE_GLSL} from '../face-noise.ts';
import {SURFACE_SYNTH_GLSL} from '../surface-synth-glsl.ts';
import {FACES_GLSL as DEV_FACES_GLSL} from '../faces.ts';
export const FACES_GLSL = (import.meta.env?.DEV !== false || import.meta.env.PUBLIC_AV_RELEASE_ENABLED) ? DEV_FACES_GLSL : `
uniform vec4 uFace,uFaceMod,uFaceParams;
uniform float uFaceClock,uFaceEnabled,uCurlEnabled,uFaceNoise;
vec4 faceLight(vec3 p,float d,float m,vec3 s,vec4 b,vec4 t){return vec4(0.);}
vec4 faceComposite(vec3 p,float n,float t,float d,vec4 b){return vec4(0.);}
`;
export const COMMON = /* glsl */ `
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
export const SURFACE_GLSL = /* glsl */ `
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
export const DEVICE_GLSL=/* glsl */ `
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
