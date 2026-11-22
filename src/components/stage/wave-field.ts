import {FACE_NOISE_GLSL} from './face-noise';
/** One quarter/sixth-resolution scalar field; R and G retain independent
 * section endpoints so a native-time crossfade also survives arbitrary seeks. */
export const WAVE_FIELD_FRAGMENT=/* glsl */`
precision highp float;
varying vec2 vUv;
uniform vec4 uWaveRect,uOutflow[4],uOutflowB[4],uWeatherClock;
uniform vec2 uCenter,uParallax;
uniform float uAspect,uRadius,uWeatherMix;
${FACE_NOISE_GLSL}
float field(vec2 d,vec4 shape,vec4 motion){
 if(shape.x<.5)return 0.;
 vec2 p=d*shape.w;float t=uWeatherClock.x*motion.y;
 vec4 bend=simplex3D(vec3(p*.6,t*.3)),gradient;
 return simplex4D(vec4(p+motion.x*bend.w,t,3.7),gradient);
}
void main(){
 vec2 uv=vUv;
 vec2 d=((uv*2.-1.)*vec2(uAspect,1.)-uCenter-uParallax*.25)/uRadius;
 // Leave padding inside the limb for bilinear filtering at the visible edge.
 if(length(d)<.94){gl_FragColor=vec4(0.);return;}
 float a=0.,b=0.;
 if(uWeatherMix<.999)a=field(d,uOutflow[0],uOutflow[1]);
 if(uWeatherMix>.001)b=field(d,uOutflowB[0],uOutflowB[1]);
 gl_FragColor=vec4(a,b,0.,1.);
}
`;
