/** Injected exclusively into the existing lab body/composite materials. */
export const WEATHER_GLSL = /* glsl */ `
uniform vec4 uOutflow[4],uRainLab[4],uMistLab,uWeatherClock;
uniform sampler2D tWaveField;
uniform vec4 uWaveRect;
uniform float uWaveCached;
float waveNoise(vec2 d,float channel){
 vec2 uv=((d*uRadius+uCenter+uParallax*.25)/vec2(uAspect,1.)+1.)*.5;
 vec2 n=texture2D(tWaveField,uv).rg;
 return mix(n.r,n.g,channel);
}
float waveNoiseFar(vec2 d,float channel){
 vec2 uv=((d*uRadius+uCenter+uParallax*.125)/vec2(uAspect,1.)+1.)*.5;
 vec2 n=texture2D(tWaveField,uv).ba;
 return mix(n.r,n.g,channel);
}
float wetHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
// Analytic contours of one scalar stream function: curves cannot cross.
float wetContour(float psi,float width,float gradient){
 float dist=abs(fract(psi)-.5)/max(.01,gradient);
 float aa=max(.0005,fwidth(dist));
 return 1.-smoothstep(width,width+aa,dist);
}
vec3 wetLinesLayer(vec2 d,float lit,float depth){
 float mode=uOutflow[0].x,r=length(d);if(mode<.5||r<.998)return vec3(0.);
 if(uOutflow[3].y>.5&&r>1.+uOutflow[2].y*4.)return vec3(0.);
 float t=uWeatherClock.x*mix(1.,.5,depth),scale=uOutflow[0].w*mix(1.,.55,depth),warp=uOutflow[1].x;
 vec2 p=d*scale;
 float n;vec2 derivative;
#ifdef WAVE_FIELD
  n=waveNoise(d,0.);
  if(depth>.5)n=waveNoiseFar(d,0.);
  derivative=vec2(dFdx(n)/dFdx(d.x),dFdy(n)/dFdy(d.y));
#else
  vec4 bend=simplex3D(vec3(p*.6,t*uOutflow[1].y*.3)),grad;
  n=simplex4D(vec4(p+warp*bend.w,t*uOutflow[1].y,3.7),grad);
  derivative=(grad.xy+warp*(grad.x+grad.y)*bend.xy*.6)*scale;
#endif
 float density=uOutflow[0].y*mix(1.,.55,depth);
 // Integer angular winding closes exactly at -pi/+pi, even with density edits.
 float winding=floor(density*uOutflow[2].x+.5);
 float psi=atan(d.y,d.x)*winding/6.2831853+n*density*.32;
 derivative*=density*.32;
 derivative+=winding/6.2831853*vec2(-d.y,d.x)/max(.01,r*r);
#ifdef WEATHER_VISIBLE
 // Same cached field, distinct contour geometry: relaxed radial rings,
 // a directional wake, flowing lower rivers, prism fringes, crossing fields.
 if(mode<1.5){psi=(r+n*warp*.18)*density;derivative=normalize(d)*density+derivative*warp*.56;}
 if(mode>2.5&&mode<3.5){psi=n*density*.65+d.y*density*.35;derivative=derivative*2.03+vec2(0.,density*.35);}
#endif
 float gradient=length(derivative);
 float width=uOutflow[0].z*mix(1.,1.6,depth);
 float line=wetContour(psi,width,gradient);
 float along=r-t*uOutflow[1].z;
 float pulse=pow(.5+.5*cos(along*8.),mix(8.,1.,uOutflow[1].w));
 // A single slow outward arrival wave; no beat-frequency full-field flashing.
 float arrival=exp(-pow((r-1.-uWeatherClock.z*.5)/.22,2.))*uWeatherClock.w;
 float mask=smoothstep(.998,1.015,r)*exp(-(r-1.)/max(.1,uOutflow[2].y));
#ifdef WEATHER_VISIBLE
 mask=smoothstep(.998,1.015,r)*exp(-(r-1.)/max(.1,uOutflow[2].y*1.45));
#endif
 if(uWaveCached>.5)mask*=1.-smoothstep(3.5,4.,(r-1.)/max(.1,uOutflow[2].y));
 if(mode>1.5&&mode<2.5)mask*=smoothstep(-.3,.65,d.x/max(r,.01));
 if(mode>2.5&&mode<3.5)mask*=smoothstep(.15,.85,-d.y/max(r,.01));
 vec3 colour=uLookRoles[2]*line;
 if(mode>3.5&&mode<4.5&&uMistLab.z<.5){
  float offset=uOutflow[2].z;
  colour=uLookRoles[0]*wetContour(psi-offset,width,gradient)*3.
   +uLookRoles[2]*line*.55+uLookRoles[3]*wetContour(psi+offset,width,gradient)*.7;
 }
 if(mode>4.5){
  float other=n*density*.25+d.x*3.+d.y*2.;
  colour+=uLookRoles[3]*wetContour(other,width,gradient)*uOutflow[2].w;
 }
 vec3 light=colour*mask*(.025+.13*pulse+.1*arrival)*(.35+.65*lit)*(1.+uOutflow[3].x*4.);
 // Broad moving contours have a strict radiance ceiling. Bloom-strength
 // light is confined to a screen-space thin limb band, never a wide field.
 light=flipEffect(light);
 float peak=max(light.r,max(light.g,light.b));
#ifdef WEATHER_VISIBLE
 light*=min(1.,.12/max(.0001,peak));
#else
 light*=min(1.,.025/max(.0001,peak));
#endif
 float limbBand=exp(-pow((r-1.)*uRadius/.008,2.));
 return (light+flipEffect(colour*mask*uOutflow[3].x*.9*limbBand))*mix(1.,.28,depth);
}
vec3 wetLines(vec2 d,float lit){
 if(uOutflow[3].y<.5)return wetLinesLayer(d,lit,0.);
 if(uOutflow[3].z<=.0001)return vec3(0.);
 // Far contours share the low-resolution field target, with half-speed
 // evolution and half the camera parallax. No new pass or geometry.
 vec2 farD=d+uParallax*.125/uRadius;
 return (wetLinesLayer(d,lit,0.)+wetLinesLayer(farD,lit,1.))*uOutflow[3].z;
}
// Hash columns and stretched segments; neighbouring cells included for continuity.
float wetStreak(vec2 p,vec2 velocity,float depth,float blur){
 vec2 dir=normalize(velocity),side=vec2(-dir.y,dir.x);
 vec2 q=vec2(dot(p,side),dot(p,dir))*vec2(28.,5.)/depth;
 q.y-=uWeatherClock.x*length(velocity)*2.*sqrt(depth);
 vec2 cell=floor(q);float rain=0.;
 for(int j=-1;j<=1;j++){
  vec2 id=cell+vec2(0.,float(j));float seed=wetHash(id);
  vec2 v=q-id-vec2(.15+.7*seed,.2+.6*wetHash(id+17.));
  float len=(.12+.5*uRainLab[1].x)*(.65+.5*length(velocity));
  float strandWidth=.016;
#ifdef WEATHER_VISIBLE
  strandWidth=.045;
#endif
  float x=exp(-pow(v.x/(strandWidth+blur*.07),2.));
  float y=1.-smoothstep(len,len+.08,abs(v.y));
  rain+=x*y*step(seed,clamp(uRainLab[0].y,0.,1.));
 }
 return rain;
}
vec3 wetRain(vec2 p,vec2 d,float nearLayer,float mobile,float lit,vec2 parallax){
 float mode=uRainLab[0].x;
#ifdef WEATHER_VISIBLE
 if(mode<.5||mode>5.5&&mode<6.5||mode>3.5&&mode<4.5)return vec3(0.);
#else
 if(mode<.5||mode>5.5&&mode<6.5||mode>6.5||mode>3.5&&mode<4.5)return vec3(0.);
#endif
 float t=uWeatherClock.x;
 vec2 velocity=vec2(uRainLab[0].z+.24*uRainLab[0].w*sin(t*.23+p.y),-1.)*(.2+uRainLab[1].y);
 if(mode>2.5&&mode<3.5){vec2 gravity=-normalize(d+vec2(.001));velocity=gravity*(.2+uRainLab[1].y)+vec2(-gravity.y,gravity.x)*.24;}
 float mask=1.,r=length(d);
#ifdef WEATHER_VISIBLE
 if(mode>6.5){velocity*=.12;mask*=smoothstep(.05,.8,-d.y)*exp(-abs(d.x)*.55);}
#endif
 if(mode>1.5&&mode<2.5)mask=smoothstep(.6,1.,-d.y)*exp(-abs(d.x)*2.)*smoothstep(.98,1.05,r);
 if(mode>4.5&&mode<5.5){
  // A narrow storm band: the lit cloud never covers a quarter of the frame.
  mask*=exp(-pow((p.x-.8*sin(t*.09))/.18,2.));
 }
 float sum=0.;
 if(nearLayer<.5){
  sum=wetStreak(p+parallax*.04,velocity,.65,0.)*uRainLab[1].z*.55;
  if(mobile<.5)sum+=wetStreak(p+vec2(13.,7.)+parallax*.12,velocity,1.,.1)*uRainLab[1].w*.7;
 }else sum=wetStreak(p+vec2(31.,17.)+parallax*.35,velocity,1.8,uRainLab[2].x)*uRainLab[2].y;
 float lighting=mix(.5,.08+.92*lit,uRainLab[2].z)*(1.+uRainLab[3].z);
#ifdef WEATHER_VISIBLE
 if(nearLayer<.5)lighting=max(.7,lighting)*2.;
#endif
 float flash=0.;
 if(mode>4.5&&mode<5.5){float wave=.5+.5*cos(t*6.2831853*uRainLab[3].x);flash=pow(wave,12.)*.10;}
 return flipEffect(uLookRoles[3]*sum*mask*(.16+flash)*lighting);
}
vec3 wetMist(vec2 d,float lit){
 float r=length(d);if(uMistLab.x<.001||r<1.)return vec3(0.);
 float n=faceFbm(vec4(d*2.+vec2(0.,-uWeatherClock.x*.025),uWeatherClock.x*.02,8.),2.,.48,2.13);
 float mask=exp(-(r-1.)*4.)*smoothstep(.99,1.06,r)*(.5+.5*n);
 return uLookRoles[3]*mask*uMistLab.x*(.025+.045*lit);
}
`;
export const WEATHER_BODY = /* glsl */ `
 if(uOutflow[0].x>.5||uRainLab[0].x>.5||uMistLab.x>.001){
  vec3 weather=wetLines(d,litSide)+wetMist(d,litSide);
  weather+=wetRain(p,d,0.,uMobile,exp(-abs(r-1.)*4.)*litSide,uParallax)*(1.-inside);
  if(uRainLab[0].x>5.5&&uRainLab[0].x<6.5){
   float ash=wetStreak(p+uParallax*.05,vec2(.15,.25),1.,.1);
   float ashGain=.09,ashReach=1.3;
#ifdef WEATHER_VISIBLE
   ashGain=.28;ashReach=.45;
#endif
   weather+=uLookRoles[2]*ash*uRainLab[0].y*ashGain*(1.-inside)*exp(-abs(r-1.)*ashReach);
  }
#ifdef WEATHER_VISIBLE
  if(uRainLab[0].x>6.5){
   float rings=wetContour((r+.08*sin(d.x*5.-uWeatherClock.x*.08))*9.,.012,9.);
   float pool=smoothstep(.05,.8,-d.y)*smoothstep(1.,1.06,r)*exp(-abs(r-1.)*1.2);
   weather+=uLookRoles[3]*rings*pool*uRainLab[0].y*.18*(1.-inside);
  }
  float weatherFloor=max(.7,uLook.z*uDim)/max(.001,.75+.25*uLook.z);
  col+=weather*(1.-excl)*weatherFloor;opacity=1.;
#else
  col+=weather*(1.-excl)*uDim;opacity=1.;
#endif
 }
`;
export const WEATHER_COMPOSITE = /* glsl */ `
 vec2 weatherUV=vUv;float weatherRim=0.;
 if(uRainLab[0].x>3.5&&uRainLab[0].x<4.5){
  // Local ellipsoids on glass; finite support avoids refraction seams.
  vec2 screen=(vUv-.5)*vec2(uAspect,1.);
  for(int i=0;i<9;i++){
   if(float(i)>=uRainLab[2].w)break;
   float seed=wetHash(vec2(float(i),21.));
   vec2 centre=vec2((seed-.5)*uAspect,.65-mod(wetHash(vec2(float(i),9.))+uWeatherClock.x*.013,1.3));
   vec2 delta=(screen-centre)/vec2(.035,.055)/uRainLab[3].y;
   float rr=dot(delta,delta),edge=1.-smoothstep(.55,1.,rr);
   float rimGain=.006,refraction=.007;
#ifdef WEATHER_VISIBLE
   rimGain=.04;refraction=.028;
#endif
   weatherRim+=exp(-pow((sqrt(rr)-.87)/.07,2.))*rimGain*uRainLab[0].y;
   // A faint finite trail above a sliding drop.
   weatherRim+=exp(-delta.x*delta.x*35.)*smoothstep(.2,1.,delta.y)*(1.-smoothstep(1.,2.5,delta.y))*.001;
   if(uMistLab.z<.5)weatherUV-=delta*edge*refraction*uRainLab[3].y/vec2(uAspect,1.);
  }
 }
`;
export const WEATHER_FRONT = /* glsl */ `
 c+=uLookRoles[3]*weatherRim;
 if(uRainLab[0].x>.5){
  vec2 p=(vUv*2.-1.)*vec2(uAspect,1.);
  vec2 d=(p-uCenter)/uRadius;
  float lit=exp(-abs(length(d)-1.)*3.);
  c+=wetRain(p,d,1.,uMistLab.z,lit,uParallax)*(1.-exclusion(vec2(vUv.x*uViewport.x,(1.-vUv.y)*uViewport.y)));
  if(uRainLab[0].x>4.5&&uRainLab[0].x<5.5){
   float cloud=exp(-pow((p.x-.8*sin(uWeatherClock.x*.09))/.18,2.));
   c*=1.-cloud*.18*uRainLab[0].y;
   float lightning=pow(.5+.5*cos(uWeatherClock.x*6.2831853*uRainLab[3].x),12.);
   c+=uLookRoles[3]*cloud*lightning*.018*uRainLab[0].y;
  }
 }
`;
