export const FACES = ['terrain','veins','night-lights','bands','contours','cells','ripples','vortex','iridescence','x-ray','digital'] as const;
export type FaceName = typeof FACES[number];
export function faceId(name: string | null) { return Math.max(0, FACES.indexOf(name as FaceName)); }
/** No displacement: faces consume shared noise and change light only. Bloom
 * deliberately remains unimplemented pending continuity approval. */
export const FACES_GLSL = /* glsl */ `
#ifndef FACE_OCTAVES
#define FACE_OCTAVES 1.
#endif
uniform vec4 uFace,uFaceMod,uFaceParams; // A,B,mix,strength; fold,warp,hue,glow; scale,speed,depth,intensity
uniform float uFaceClock,uFaceEnabled,uCurlEnabled,uFaceNoise;
vec3 faceLab(vec3 c){
 vec3 lms=mat3(.4122214708,.2119034982,.0883024619,.5363325363,.6806995451,.2817188376,.0514459929,.1073969566,.6299787005)*c;
 lms=pow(max(lms,vec3(0.)),vec3(1./3.));
 return mat3(.2104542553,1.9779984951,.0259040371,.793617785,-2.428592205,.7827717662,-.0040720468,.4505937099,-.808675766)*lms;
}
vec3 faceRGB(vec3 lab){
 vec3 lms=mat3(1.,1.,1.,.3963377774,-.1055613458,-.0894841775,.2158037573,-.0638541728,-1.291485548)*lab;
 lms=lms*lms*lms;
 return max(vec3(0.),mat3(4.0767416621,-1.2684380046,-.0041960863,-3.3077115913,2.6097574011,-.7034186147,.2309699292,-.3413193965,1.707614701)*lms);
}
float facePattern(float id,vec3 p,float n,float phase,float low,float high){
 float h=.5+.5*n;
 if(id<.5)return 0.;
 if(id<1.5)return pow(faceRidged(n),3.);
 if(id<2.5)return smoothstep(.61,.82,h)*smoothstep(.3,.8,faceRidged(sin(p.x*17.)*cos(p.z*13.)));
 if(id<3.5)return .5+.5*sin(p.y*11.+n*5.+phase*.3);
 if(id<4.5){float a=abs(sin(h*48.+phase*.35)),b=abs(sin(h*51.-phase*.22));return pow(1.-a,2.)*.7+pow(1.-b,2.)*.3;}
 if(id<5.5){
  vec3 sphere=normalize(p+vec3(n*.2,-n*.1,n*.15));float first=-2.,second=-2.,d;
  d=dot(sphere,vec3(0.3996526,0.0000000,0.9166667));if(d>first){second=first;first=d;}else second=max(second,d);
  d=dot(sphere,vec3(-0.4877237,0.4467948,0.7500000));if(d>first){second=first;first=d;}else second=max(second,d);
  d=dot(sphere,vec3(0.0710100,-0.8091229,0.5833333));if(d>first){second=first;first=d;}else second=max(second,d);
  d=dot(sphere,vec3(0.5531070,0.7214302,0.4166667));if(d>first){second=first;first=d;}else second=max(second,d);
  d=dot(sphere,vec3(-0.9534447,-0.1686509,0.2500000));if(d>first){second=first;first=d;}else second=max(second,d);
  d=dot(sphere,vec3(0.8408205,-0.5348612,0.0833333));if(d>first){second=first;first=d;}else second=max(second,d);
  d=dot(sphere,vec3(-0.2587013,0.9623561,-0.0833333));if(d>first){second=first;first=d;}else second=max(second,d);
  d=dot(sphere,vec3(-0.4462713,-0.8592682,-0.2500000));if(d>first){second=first;first=d;}else second=max(second,d);
  d=dot(sphere,vec3(0.8538988,0.3118425,-0.4166667));if(d>first){second=first;first=d;}else second=max(second,d);
  d=dot(sphere,vec3(-0.7507838,0.3099127,-0.5833333));if(d>first){second=first;first=d;}else second=max(second,d);
  d=dot(sphere,vec3(0.2803478,-0.5990869,-0.7500000));if(d>first){second=first;first=d;}else second=max(second,d);
  d=dot(sphere,vec3(0.1196096,0.3813342,-0.9166667));if(d>first){second=first;first=d;}else second=max(second,d);
  return 1.-smoothstep(.005,.16,first-second);
 }
 if(id<6.5){float a=length(p-vec3(.3,.8,1.)),b=length(p-vec3(-.9,-.1,.6));return pow(.5+.5*sin(a*16.-phase)*sin(b*15.-phase*.8),4.);}
 if(id<7.5){float r=length(p.xy);return pow(.5+.5*sin(atan(p.y,p.x)*3.+log(r+.08)*9.+n*3.-phase*.2),5.);}
 if(id<8.5)return smoothstep(.2,.85,h+high*.12);
 if(id>9.5){
  // Saved digital IDs now resolve to warm, softly warped compression noise.
  vec3 q=p*2.+vec3(phase*.025,0.,0.);float broad=synthNoise(q),blocks=synthNoise(floor(q*3.)/3.);
  return smoothstep(.15,.85,mix(broad,blocks,.28)+low*.025);
 }

 return pow(1.-abs(n),3.)*.75+exp(-dot(p.xy,p.xy)*5.)*(.1+.15*low);
}
vec4 faceComposite(vec3 p,float n,float phase,float day,vec4 bands){
 // The digital surface arrives behind a straight scan line instead of a noise edge.
 bool digital=uFace.x>9.5||uFace.y>9.5;
 float angle=uFaceClock*.07;float edge=digital?dot(normalize(p),normalize(vec3(cos(angle),sin(angle),.35)))*.8+n*.35:n;
 float mask=smoothstep(edge-(digital?.18:.18),edge+(digital?.18:.18),mix(-1.3,1.3,uFace.z));
 float a=facePattern(uFace.x,p,n,phase,bands.x,bands.z);
 float b=facePattern(uFace.y,p,n,phase,bands.x,bands.z);
 // Night lights only show on the night side; apply that to whichever face is night lights.
 if(uFace.x>1.5&&uFace.x<2.5)a*=1.-day;
 if(uFace.y>1.5&&uFace.y<2.5)b*=1.-day;
 float pattern=mix(a,b,mask);
 float burn=(1.-smoothstep(.02,digital?.2:.13,abs(edge-mix(-1.3,1.3,uFace.z))))*step(.001,uFace.z)*step(uFace.z,.999)*(digital?1.:1.);
 float sweep=clamp(.5+.5*n+bands.z*.12+uFaceMod.z*.3,0.,1.);
 vec3 tone=faceRGB(mix(faceLab(uLookRoles[2]),faceLab(uLookRoles[3]),sweep));
 // Digital light is brighter than the world's own tones so it reads on dark sections.
 if(digital)tone=mix(tone,uLookRoles[3],.2)*1.1;
 // The digital surface glows on the night side too, so the whole planet reads as a screen.
 float gain=uFace.w*(pattern+burn*.15)*(digital?.7+.3*day:.3+.7*day)*(1.+uFaceMod.w*.6);
 return vec4(tone*gain,gain);
}
vec4 faceLight(vec3 position_,float day,float mobile,vec3 seed,vec4 bands,vec4 beat){
 vec3 p=position_*uFaceParams.x;
 float phase=uFaceClock*uFaceParams.y;
 if(uFaceMod.x>=3.){
  float angle=atan(p.y,p.x)+sin(beat.x*6.2831853)*.008+phase*.004;
  float wedge=6.2831853/uFaceMod.x;
  angle=abs(mod(angle+wedge*.5,wedge)-wedge*.5);
  p.xy=length(p.xy)*vec2(cos(angle),sin(angle));
 }
 vec3 domain=p+seed;
 vec4 warp=simplex3D(domain);
 domain+=warp.xyz*.06*uFaceMod.y*(.5+.5*bands.x);
 // One warp only: the second derivative-noise warp exceeded the GPU budget.
 float n=faceFbm(vec4(domain,phase*.035),FACE_OCTAVES,.4+.16*uFaceParams.w,2.+.2*bands.z);
 return faceComposite(p,n,phase,day,bands);
}
`;
