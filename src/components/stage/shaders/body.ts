import {LIVING_FACE_GLSL} from '../living-face-glsl.ts';
import {RIM_COLOUR_GLSL} from '../rim-colour.ts';
import {REVEAL_GLSL} from '../reveal-glsl.ts';
// The opaque planet and its atmosphere share this fragment shader.
import {COMMON,SURFACE_GLSL,DEVICE_GLSL} from './common.ts';
export const BODY_FRAGMENT = /* glsl */ `
#define FACE_OCTAVES 1.
${COMMON}
${SURFACE_GLSL}
${DEVICE_GLSL}
${REVEAL_GLSL}
${RIM_COLOUR_GLSL}
uniform float uBodyFormation,uFarPlanet;
uniform vec3 uFarMain;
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
${LIVING_FACE_GLSL}
void main(){
  vec2 ndc = vUv * 2. - 1.;
  vec2 p = vec2(ndc.x * uAspect, ndc.y);
  vec2 d = (p - uCenter - uParallax * .25) / uRadius;
  float r = length(d);
  if(uFarPlanet>.5){
    if(r>1.03||distance(p,uFarMain.xy)<uFarMain.z)discard;
    vec3 n=vec3(d,sqrt(max(0.,1.-r*r))),g=n;g.xz=mat2(cos(uSpin*.3),-sin(uSpin*.3),sin(uSpin*.3),cos(uSpin*.3))*g.xz;
    float noise=terrainNoise(g*3.+vec3(uLifeTime*.008));float lit=max(0.,dot(n,normalize(vec3(-.6,.35,.7))));
    vec3 cold=mix(vec3(.015,.025,.04),vec3(.11,.15,.2),noise)*(.06+.7*lit)+vec3(.025,.035,.055)*pow(r,12.);
    gl_FragColor=vec4(cold*.28,1.-smoothstep(.99,1.03,r));return;
  }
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
    // The base terrain has no contour overlay. Catalogue contours remain explicitly selectable.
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
  if(r<1.&&uWorldFace.y>.001){
    float familyDay=smoothstep(-.16,.22,dot(n,uLightDir));
    vec3 paint=livingFacePaint(n,uLightDir)*(1.-.58*excl);
    body=mix(body,body*.22*mix(.06,1.,familyDay)+paint,uWorldFace.y);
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
  vec3 sectionAtmo=atmo;
  near=mix(uRimColour,uRimColour2,.25);far=uRimColour2;
  vec3 rimAtmo=mix(near,far,depth*.65)*glow*(.65+.35*(1.-litSide))*mix(1.,.58,excl);
  atmo=blendRimColour(rimAtmo,sectionAtmo);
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
  // The surface pattern lives on the turning sphere, not on the screen, so the face rotates
  // with the grains and keeps evolving (Brian, 30 Nov: "the face is not moving").
  vec3 spun=n;{float a=.38+uCameraOrbit.y,b=uSpin+uCameraOrbit.x;spun.yz=mat2(cos(a),-sin(a),sin(a),cos(a))*spun.yz;spun.xz=mat2(cos(b),sin(b),-sin(b),cos(b))*spun.xz;}
  if(uSynth.w>.5){float pattern=synthField(spun*1.25,uAtmosphere.w*2.5,uModulation.y);vec3 tone=mix(uAccent,uAccent2,pattern);tone.r+=uSynthParams.z*(pattern-.5)*.04;body=mix(body,body*.55+tone*(.035+.19*pattern)*(.35+.65*lam),uSynth.z);}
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
  if(r<1.&&uReveal.y>.001&&(uReveal.x==1.||uReveal.x==3.||uReveal.x==5.)){
    vec2 uv=spun.xy*.5+.5;float ink=uReveal.x==5.?revealFractal(spun.xy,uModulation.z,uModulation.y,uMobile):revealInk(uv+sin(spun.yx*3.+uReveal.w*.01)*uModulation.y*.008);
    vec3 pattern=revealRamp(clamp(.25+ink*.65,0.,1.))*(.012+.085*ink)*(.12+.88*lam);
    body=mix(body,body*.4+pattern,uReveal.y);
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
  col*=uBodyFormation;
  gl_FragColor = vec4(col, opacity);
}
`;
