export const quadVertex = `
void main() { gl_Position = vec4(position.xy,0.,1.); }
`;
export const simulationFragment = `
precision highp float;
uniform sampler2D uPosition, uVelocity, uStatic;
uniform vec2 uResolution;
uniform float uDt,uTime,uInit,uAspect,uFlow,uScale,uSwirl,uGravity,uWind,uLife,uSpawn,uBehind,uDensity,uSway,uSwell;
uniform vec3 uPlanet;
uniform vec4 uSnow;
uniform vec2 uSnowOnset;
uniform float uCapacity;
uniform vec4 uMusic;
layout(location=0) out vec4 nextPosition;
layout(location=1) out vec4 nextVelocity;
float hash(vec3 p) { p=fract(p*.1031); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
float noise3(vec3 p) {
 vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1)),f.x),f.y),f.z);
}
vec2 curl(vec3 p) { float e=.06; return vec2(noise3(p+vec3(0,e,0))-noise3(p-vec3(0,e,0)),noise3(p-vec3(e,0,0))-noise3(p+vec3(e,0,0)))/(2.*e); }
void main() {
 vec2 uv=gl_FragCoord.xy/uResolution;
 vec4 s=texture(uStatic,uv), p=texture(uPosition,uv), v=texture(uVelocity,uv);
 float generation=v.w;
 bool init=uInit>.5;
 if(init || p.w>=1. || abs(p.x)>uAspect+ .2 || abs(p.y)>1.2) {
   generation=init?0.:mod(generation+1.,1024.);
   vec3 key=vec3(s.x,generation,s.y);
   float rx=hash(key+3.), ry=hash(key+7.), rd=hash(key+11.);
   // Exactly uBehind of the seeded population lies below the .62 draw split.
   float depth=rd<uBehind ? rd/max(.001,uBehind)*.62 : .62+(rd-uBehind)/max(.001,1.-uBehind)*.38;
   p=vec4((rx*2.-1.)*uAspect,ry*2.-1.,depth,init?s.z:0.);
   if(!init) { if(uSpawn>.5 && uSpawn<1.5) p.y=1.15; else if(uSpawn>=1.5 && uSpawn<2.5) p.y=-1.15;
     else if(uSpawn>=2.5&&uSpawn<3.5) p.xy=uPlanet.xy+vec2(cos(rx*6.283),sin(rx*6.283))*uPlanet.z;
     else if(uSpawn>=3.5) p.y=-1.+ry*.75; }
   v=vec4(0.,0.,init?step(s.w,uDensity/2.5):v.z,generation);
 }
 float flakeSize=.35+3.*pow(s.y,8.);
 if(uSnow.w>.5){
   int id=int(floor(s.w*uCapacity));
   if(id<10){float delays[10]=float[10](0.,1.5,2.8,3.9,4.9,5.8,6.6,7.3,7.9,8.4);
     float birth=uSnowOnset.x+delays[id]*min(1.,uSnowOnset.y/12.);
     if(uTime<birth){p.xy=vec2((s.x-.5)*.6,.88+s.y*.08);p.w=.3;v.xy=vec2(0.);}
   }
 }
 vec2 delta=p.xy-uPlanet.xy;
 float r=length(delta);
 // Tangential only: no radial accumulation at the limb.
 vec2 tangent=vec2(-delta.y,delta.x)/max(.001,r);
 float limb=exp(-pow((r-uPlanet.z)/max(.08,uPlanet.z*.45),2.));
 vec2 field=curl(vec3(p.xy*uScale,uTime*.13)) * uFlow*(1.+uMusic.y*.6+uMusic.z*.4);
 field+=tangent*limb*uSwirl+vec2(uWind,uGravity*(uSnow.w>.5?sqrt(flakeSize):1.));
 if(uSnow.w>.5)field*=1.-uSnow.y;
 field+=curl(vec3(p.xy*28.,uTime*.7))*uMusic.w*.008;
 // Snow: each grain sways on its own period. Ocean: a swell, and a pull into a band below the globe.
 field.x+=sin(uTime*(.45+s.y*.6)+s.x*6.283)*uSway*(.5+p.z)*(uSnow.w>.5?1.-uSnow.y*.94:1.);
 // Most grains sit low; fewer reach the top, and the horizon waves slowly, so it never reads as a line.
 float band=-.3-pow(s.y,.7)*.66+.07*sin(p.x*1.3+uTime*.07+s.x*1.5);
 field.y+=(cos(p.x*2.6+uTime*.55+p.z*5.)*.6+cos(p.x*5.3-uTime*.8)*.25)*uSwell+(band-p.y)*.1*step(.001,uSwell); // softer pull: a drifting sea, not a box (Brian, 1 Dec)
 v.xy+=(field-v.xy)*min(1.,uDt*2.5);
 // A short kick envelope is supplied by the native-time modulation bus.
 v.xy+=delta/max(.05,r)*uMusic.x*.06*uDt;
 p.xy+=v.xy*uDt;
 p.w+=uDt/max(.1,uLife);
 float visibilityTarget=step(s.w,uDensity/2.5);
 v.z+=clamp(visibilityTarget-v.z,-uDt,uDt);
 nextPosition=p; nextVelocity=v;
}
`;
export const pointsVertex = `
uniform sampler2D uPosition,uVelocity,uStatic,uRampA,uRampB;
uniform float uAspect,uSize,uSpread,uRampMix,uLife,uPixelRatio,uTime,uAsh,uStreak,uAssembly;
uniform vec3 uPlanet;
uniform vec4 uSnow;
uniform vec2 uSnowOnset;
uniform float uCapacity;
attribute vec2 particleUv;
varying vec4 vColour;
varying vec3 vSky;
varying vec2 vMotion;
void main() {
 vec4 p=texture2D(uPosition,particleUv), v=texture2D(uVelocity,particleUv), s=texture2D(uStatic,particleUv);
 float life=clamp(p.w,0.,1.);
 float t=clamp(.42+uSpread*((s.x-.5)+.7*((1.-p.y)*.5-.5)+.35*(p.z-.5))+(life-.5)*.045,0.,1.);
 vec3 colour=mix(texture2D(uRampA,vec2(t,.5)).rgb,texture2D(uRampB,vec2(t,.5)).rgb,uRampMix);
 colour=mix(colour,vec3(.11,.10,.095),uAsh*smoothstep(.55,1.,life));
 float fade=smoothstep(0.,.12,life)*(1.-smoothstep(.82,1.,life));
 // Brian (30 Nov): grains were too faint and small to see. Near grains carry most of the light.
 vColour=vec4(colour,v.z*fade*(.2+.45*p.z)*(.94+.06*sin(s.x*23.+uTime*.8)));
 if(uAssembly>=0. && s.w<.35){
   float a=s.x*6.2831853, r=sqrt(s.y)*uPlanet.z;
   vec2 target=uPlanet.xy+vec2(cos(a),sin(a))*r;
   p.xy=mix(p.xy,target,uAssembly);p.z=.8;
   vColour.a*=mix(1.,.05,smoothstep(.75,1.,uAssembly));
 }
 if(uSnow.w>.5){
   float id=floor(s.w*uCapacity);if(id>=uSnow.x)vColour.a=0.;
   float distanceToPlanet=length(p.xy-uPlanet.xy);
   p.xy+=normalize(p.xy-uPlanet.xy+vec2(.0001))*uSnow.z*.012*(1.-smoothstep(uPlanet.z,uPlanet.z*1.5,distanceToPlanet));
 }
 vSky=p.xyz;
 vMotion=length(v.xy)>.001?normalize(v.xy):vec2(0.,-1.);
 gl_Position=vec4(p.x/uAspect,p.y,0.,1.);
 // Rain streaks keep a thinner size, so drops read as streaks, not blobs (Brian, 1 Dec).
 gl_PointSize=clamp((uSnow.w>.5?.35+3.*pow(s.y,8.):1.)*uSize*mix(.9+1.9*p.z,.5+1.1*p.z,uStreak)*uPixelRatio*mix(1.,2.2,uStreak),1.,28.);
}
`;
export const pointsFragment = `
uniform float uFront,uStreak,uAspect,uExclusionCount;
uniform vec2 uCssSize;
uniform vec4 uExclusions[16];
uniform vec3 uPlanet;
uniform vec4 uSnow;
uniform vec2 uSnowOnset;
uniform float uCapacity;
varying vec4 vColour;
varying vec3 vSky;
varying vec2 vMotion;
void main() {
 if((vSky.z>=.62 ? 1.:0.)!=uFront) discard;
 if(uFront<.5 && distance(vSky.xy,uPlanet.xy)<uPlanet.z) discard;
 vec2 css=vec2((vSky.x/uAspect+1.)*.5*uCssSize.x,(1.-vSky.y)*.5*uCssSize.y);
 float mask=1.;
 for(int i=0;i<16;i++){if(float(i)>=uExclusionCount)break;vec4 r=uExclusions[i];
   float outside=max(max(r.x-css.x,css.x-r.z),max(r.y-css.y,css.y-r.w));
   mask*=smoothstep(-2.,10.,outside);}
 vec2 q=(gl_PointCoord-.5)*2.;
 vec2 axis=vec2(vMotion.x,-vMotion.y);
 vec2 grain=vec2(dot(q,vec2(-axis.y,axis.x)),dot(q,axis));
 float r=length(vec2(grain.x*mix(1.,4.,uStreak),grain.y));
 float soft=exp(-r*r*4.)*(1.-smoothstep(.65,1.,r));
 gl_FragColor=vec4(vColour.rgb,vColour.a*soft*mask);
}
`;
