/** Full-frame rain and soft atmospheric techniques share the existing compositor.
 * Two fixed depth layers; every drop is behind the disc, including mobile. */
export const ATMOSPHERE_GLSL=/*glsl*/`
uniform vec4 uTheme,uCatalogueSky,uBeams;
uniform vec4 uModulation,uMusicDetail,uMusicScene;
uniform vec4 uParticleState,uBackdrop,uAtmosphere;
uniform float uPrivateStage,uRainDropSize,uCloudGain;
float fieldHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float fieldNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(fieldHash(i),fieldHash(i+vec2(1.,0.)),f.x),mix(fieldHash(i+vec2(0.,1.)),fieldHash(i+1.),f.x),f.y);}
vec2 lensUV(vec2 uv,vec2 centre,float radius,float aspect,float time){
 vec2 p=(uv*2.-1.)*vec2(aspect,1.),d=(p-centre)/max(.001,radius);float r=length(d);
 float bend=exp(-pow((r-1.04)/.18,2.))*.025*uAtmosphere.z;
 return clamp(uv+normalize(d+vec2(.001))*bend/vec2(aspect,1.),vec2(.001),vec2(.999));
}
vec3 atmospheric(vec2 uv,vec2 centre,float radius,float aspect,vec3 accent,vec3 light,float time){
 vec2 p=(uv*2.-1.)*vec2(aspect,1.);vec2 d=(p-centre)/max(.001,radius);float r=length(d);
 float visible=mix(uMusicScene.x<.5||uMusicScene.x>3.5?1.:0.,uMusicScene.y<.5||uMusicScene.y>3.5?1.:0.,uMusicScene.z);
 float behind=mix(1.,smoothstep(1.,1.065,r),visible),rain=0.;float clock=time*(uBackdrop.w>.5?.33:1.);
 float amount=uBackdrop.x*(uBackdrop.w>.5?.25:1.);
 if(amount>.001)for(int i=0;i<2;i++){
  float depth=float(i),scale=uBackdrop.z>.5?mix(35.,22.,depth):mix(150.,87.,depth),speed=mix(.55,1.1,depth)*1.35; // never tied to amount: the clock is absolute, so a changing speed would make the rain jump up and down
  float gust=sin(clock*.27+depth)*uBackdrop.y*(uBackdrop.w>.5?0.:1.);
  float column=floor((p.x+p.y*(.08+uBackdrop.y*.3+gust*.05))*scale);
  float lane=fieldHash(vec2(column,depth+5.));
  float fall=p.y*(uBackdrop.z>.5?scale*.5:mix(2.7,1.6,depth))+clock*(uBackdrop.z>.5?.12:speed)*(.6+lane)+lane*97.;
  vec2 cell=vec2(column,floor(fall));float seed=fieldHash(cell+depth*37.);
  vec2 f=vec2(fract((p.x+p.y*(.08+uBackdrop.y*.3+gust*.05))*scale),fract(fall));
  float width=mix(.025,.13,seed)*uRainDropSize;float x=abs(f.x-(.15+.7*fieldHash(cell+vec2(3.1,depth)))); // each drop sits at its own x, so columns never read as dotted lines
  float streak=exp(-x*x/(width*width))*smoothstep(.02,.06,f.y)*(1.-smoothstep(.16+.24*seed,.26+.3*seed,f.y));
  float snow=exp(-pow(length(f-.5)*6.,2.));
  rain+=mix(streak,snow,uBackdrop.z)*step(seed,amount*.72)*mix(.2,.34,depth);
 }
 float fog=fieldNoise(p*2.2+vec2(clock*.018,-clock*.011));
 vec3 c=mix(light,accent,.25)*rain*behind*(.4+.6*smoothstep(-1.,1.,d.x));
 c+=mix(light,accent,.45)*fog*.018*amount*behind;
 if(uPrivateStage>.5){
  float technique=uTheme.x>1.5&&uTheme.x<2.5&&uTheme.y>.001?2.:uAtmosphere.x,energy=uAtmosphere.y;
  float cloud=fieldNoise(p*2.+vec2(clock*.016,0.));cloud=fieldNoise(p*3.+cloud*2.+vec2(0.,clock*.012));
  float nebula=fieldNoise(p*1.5+vec2(cloud*1.5,clock*.01));
  // No permanent nebula, shafts or cloud: they read as mist over every song (Brian, 30 Nov).
  if(technique<.5){}
  else if(technique<1.5)c+=mix(accent,light,cloud)*pow(cloud,2.)*behind*.055*uCloudGain;
  else if(technique<2.5){float curtain=exp(-pow((p.y-.35-.25*sin(p.x*2.+cloud+clock*.05))/.17,2.));c+=mix(vec3(.13,.42,.25),vec3(.3,.12,.45),cloud)*curtain*behind*.12*(uTheme.x>1.5&&uTheme.x<2.5?uTheme.y:1.)*uCloudGain;}
  else if(technique<3.5)c+=accent*pow(cloud,3.)*.09*behind*uCloudGain; // sky washes are moments, never a whole-song mist
  else if(technique<4.5){vec2 b=p*8.;vec2 id=floor(b);float glow=exp(-length(fract(b)-.5)*10.);c+=light*glow*step(.92,fieldHash(id))*behind*.08;}
  // 5, 6 and 7+: no sky technique.
  float hole=uAtmosphere.z;if(hole>.001){float angle=atan(d.y,d.x);float spiral=.5+.5*sin(angle*3.+r*17.-clock*.2+cloud*4.);c+=mix(accent,light,.25)*hole*(spiral*.022*exp(-r*2.)+.035*exp(-r*r*80.)*(.8+.2*energy));}
 }
 if(uTheme.x>2.5&&uTheme.y>.001&&amount<.01){vec2 q=p*vec2(35.,4.);q.y+=time*.18;vec2 id=floor(q);float glow=exp(-length(fract(q)-.5)*14.);c+=vec3(.5,.3,.08)*glow*step(.9,fieldHash(id))*uTheme.y*.3;}
 float selected=uCatalogueSky.x,gain=uCatalogueSky.y;
 if(gain>.001){
  float cloud=fieldNoise(p*2.+vec2(clock*.016,0.));cloud=fieldNoise(p*3.+cloud*2.+vec2(0.,clock*.012));
  float nebula=fieldNoise(p*1.5+vec2(cloud*1.5,clock*.01));vec3 extra=vec3(0.);
  if(selected<1.5)extra=mix(accent,light,nebula)*pow(nebula,3.)*.035;
  else if(selected<2.5)extra=mix(accent,light,cloud)*pow(cloud,2.)*.055;
  else if(selected<3.5)extra=accent*pow(cloud,3.)*.09;
  else if(selected<4.5){float curtain=exp(-pow((p.y-.35-.25*sin(p.x*2.+cloud+clock*.05))/.17,2.));extra=mix(vec3(.13,.42,.25),vec3(.3,.12,.45),cloud)*curtain*.12;}
  else if(selected<5.5){float angle=atan(p.y,p.x);float shaft=pow(fieldNoise(vec2(angle*3.,clock*.02)),8.);extra=mix(accent,light,.4)*shaft*exp(-length(p)*.7)*.035;}
  else if(selected<6.5)extra=accent*pow(max(0.,sin(p.x*.5+clock*.025)),12.)*.012;
  else extra=accent*pow(cloud,5.)*.08;
  c+=extra*behind*gain;
 }
 // Beams from the top of the globe (Brian, 1 Dec): a fresh fan fires on every beat and fades within it.
 if(uBeams.x>.001){
  float angle=atan(d.x,d.y),beat=floor(uBeams.y),fade=pow(1.-fract(uBeams.y),1.6),rays=0.;
  for(int k=0;k<6;k++){float fk=float(k);float a0=(fieldHash(vec2(fk*7.1,beat))-.5)*1.5;float width=.018+.035*fieldHash(vec2(fk,beat+3.));rays+=exp(-pow((angle-a0)/width,2.))*(.35+.65*fieldHash(vec2(beat,fk+11.)));}
  float off=smoothstep(1.,1.06,r)*exp(-(r-1.)*.45),up=smoothstep(-.2,.5,d.y/max(r,.001));
  c+=mix(accent,light,.65)*rays*off*up*(.35+.65*fade)*uBeams.x*.55;
 }
 // Texture takeover (Brian, 1 Dec): a domain-warped organic noise fills the sky behind the globe for a while.
 if(uBeams.z>.001){
  vec2 q=p*1.15;float t=time*.025;
  float wa=fieldNoise(q*1.6+vec2(t,-t*.7)),wb=fieldNoise(q*1.6+vec2(4.1,1.3)-t*.8);
  vec2 w=q+1.9*vec2(wa,wb);float n=0.,amp=.55,fr=1.;
  for(int o=0;o<5;o++){n+=amp*fieldNoise(w*fr+vec2(t*.6*fr,-t*.4*fr));fr*=2.03;amp*=.5;}
  float grain=fieldHash(uv*vec2(1733.,977.)+fract(time*.37)*91.)-.5;
  vec3 tex=mix(accent*.18,mix(accent,light,.55),smoothstep(.28,.9,n))*(.55+.45*n)+grain*.025;
  c=mix(c,tex*.6,uBeams.z*behind);
 }
 if(uCatalogueSky.z>.001){vec2 b=p*8.;vec2 id=floor(b);float glow=exp(-length(fract(b)-.5)*10.);c+=light*glow*step(.92,fieldHash(id))*behind*.08*uCatalogueSky.z;}
 return c;
}
`;
