import {REVEAL_GLSL} from '../reveal-glsl.ts';
// Lens/compositing, full-screen vertex and separable bloom shaders.
import {COMMON} from './common.ts';
import {ATMOSPHERE_GLSL} from '../atmosphere-glsl.ts';
export const QUAD_VERTEX = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }
`;
export const COMPOSITE_FRAGMENT = /* glsl */ `
${COMMON}
${ATMOSPHERE_GLSL}
${REVEAL_GLSL}
uniform vec3 uAccent,uAccent2;
uniform sampler2D tScene, tBloom,tHistory;
uniform float uHistoryMix;
uniform float uBloom;
uniform vec2 uParallax;
uniform vec2 uResolution;
uniform float uMobile;
uniform float uTime, uGrain, uVignette, uExposure, uStoryFade;
varying vec2 vUv;
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec3 c = texture2D(tScene, lensUV(vUv,uCenter,uRadius,uAspect,uTime)).rgb;
  if(uBloom>0.) c+=texture2D(tBloom,vUv).rgb*uBloom*.22;
  c+=atmospheric(vUv,uCenter+uParallax*.25,uRadius,uAspect,uAccent,uAccent2,uTime);
  if(uReveal.y>.001&&(uReveal.x==2.||uReveal.x==4.||uReveal.x==6.)){
    vec2 sky=(vec2((vUv.x*2.-1.)*uAspect,vUv.y*2.-1.)-uCenter-uParallax*.25)/max(.01,uRadius);
    float outside=smoothstep(.98,1.08,length(sky));
    float ink=uReveal.x==6.?revealFractal(sky*.6,0.,0.,uMobile):revealInk(sky/3.+.5);
    c=mix(c,c*.65+revealRamp(.3+ink*.55)*ink*.035,uReveal.y*outside);
  }
  if(uHistoryMix>.001){
    vec2 d=((vUv*2.-1.)*vec2(uAspect,1.)-uCenter-uParallax*.25)/max(.001,uRadius);
    vec2 shift=vec2(sin(vUv.y*9.+uTime*.07),cos(vUv.x*8.-uTime*.04))*.0025;
    c=mix(c,texture2D(tHistory,clamp(vUv+shift,vec2(.001),vec2(.999))).rgb,uHistoryMix*smoothstep(1.08,1.3,length(d)));
  }
  c*=uExposure;
  vec2 v = vUv - .5;
  v.x *= uResolution.x / uResolution.y;
  c *= 1. - uVignette * smoothstep(.35, 1.05, length(v));
  float grainTime=uTime*.5;float grainMix=fract(grainTime);grainMix=grainMix*grainMix*(3.-2.*grainMix);
  float g = (uPrivateStage>.5?mix(hash(floor(gl_FragCoord.xy*.65)+floor(grainTime)*.017),hash(floor(gl_FragCoord.xy*.65)+(floor(grainTime)+1.)*.017),grainMix):hash(gl_FragCoord.xy+fract(uTime*7.31)*113.))-.5;
  float grainGain=uPrivateStage>.5?(1.+.5*uAtmosphere.z+.35*step(1.5,uParticleState.y)*step(uParticleState.y,2.5))*(.85+.15*uAtmosphere.y):1.;
  c += g * uGrain * grainGain * (.015 + dot(c, vec3(.3, .5, .2)));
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
  gl_FragColor.rgb *= uStoryFade;
}
`;
export const BLOOM_FRAGMENT = /* glsl */ `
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
