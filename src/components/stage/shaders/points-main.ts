// Particle vertex main body, separated from its shared declarations.
import {LIFE_PHASE,LIFE_PERIOD} from '../coupling.ts';
export const POINTS_MAIN=`void main(){
  bool owned=uInscription.x>=0. && aInscription>=0. && aInscription<uInscription.w;
  if(uTextPass>.5&&!owned){hide();return;}
  vDrop=vec3(0.);
  float kind = aSeed.w;
  // Brian (30 Nov): the GPU grains add to the textured field rather than replacing it.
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
      else if(state<3.5&&state>2.5){target+=vec2(sin(clock*.05+aSeed.x*9.),cos(clock*.04+aSeed.y*9.))*.2;gain=.25;soft+=.25;size*=1.1;} // was soft+1, size*1.4: thousands of out-of-focus grains merged into fog
      // 4 and 5 were tilted rings. Brian removed them (30 Nov): both are now a slow
      // noise current, so free grains stream and curl instead of tracing an ellipse.
      else if(state<5.5&&state>3.5){vec2 q=pos*1.7+vec2(clock*.021,-clock*.017)+aSeed.xy*.35;vec2 flow=vec2(sin(q.y*2.3+sin(q.x*1.3)),cos(q.x*2.1+sin(q.y*1.7)));target=pos+flow*(.1+.12*aSeed.z)+vec2(0.,(fract(clock*.012+aSeed.y)-.5)*.08);gain=.6+.3*step(4.5,state);}
      else if(state<6.5&&state>5.5){target=uCenter+(pos-uCenter)*(1.+.6*exp(-uParticleState.w*.6));}
      else if(state>6.5){float cycle=fract(aSeed.x+clock*.035);target=uCenter+vec2((aSeed.y-.5)*2.5,(cycle-.4)*3.)*uRadius;gain=sin(cycle*3.14159)*.7;col=mix(col,uAccent,.5);}
      if(j==0){targetA=target;gainA=gain;}else{targetB=target;gainB=gain;}
    }
    pos=mix(targetA,targetB,uParticleState.z);
    // Every free grain rides a slow two-layer noise current, so the sky is never still.
    // Bass and pads push it harder (Brian, 30 Nov: particles should move more, with noise).
    {vec2 q=pos*1.15+vec2(uRainClock*.018,-uRainClock*.013)+aSeed.zx*.2;vec2 c1=vec2(sin(q.y*1.9+sin(q.x*1.4+uRainClock*.02)),cos(q.x*1.7+sin(q.y*1.2-uRainClock*.017)));
     vec2 q2=pos*3.1+c1*.6+vec2(-uRainClock*.031,uRainClock*.027);vec2 c2=vec2(sin(q2.y*2.3),cos(q2.x*2.1));
     pos+=(c1*.035+c2*.012)*(.5+aSeed.z)*(1.+1.5*uModulation.y+.8*uModulation.z)*uMotion;}
    float behaviour=uMusicScene.w;
    if(behaviour>.5&&behaviour<1.5){float cycle=fract(aSeed.x+uRainClock*(.025+.01*uMusicDetail.x));pos=mix(pos,uCenter+vec2((aSeed.y-.5)*3.,(cycle-.5)*4.)*uRadius,.8);alpha*=sin(cycle*3.14159);}
    else if(behaviour>1.5&&behaviour<2.5)pos=uCenter+(pos-uCenter)*(1.-uMusicDetail.w*.12+uModulation.x*.08);
    else if(behaviour>2.5&&behaviour<3.5)pos+=vec2(sin(pos.y*4.+uRainClock*.1),cos(pos.x*4.-uRainClock*.08))*.15*uModulation.y;
    else if(behaviour>3.5&&behaviour<4.5)pos.y-=fract(aSeed.x+uRainClock*.015)*.8;
    // behaviour 6 was another orbit ellipse; it is now a slow vortex that curls grains around the globe.
    else if(behaviour>5.5){vec2 rel=pos-uCenter;float d0=length(rel)/max(.001,uRadius);float turn=.35*exp(-max(0.,d0-1.)*1.2)*sin(uRainClock*.05+aSeed.y*2.);pos=uCenter+mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*rel;}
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
  // Only relocating mid/near paths dissolve. The globe grains and far sky
  // remain lit alongside the opaque body throughout a live handoff.
  float pathGain=(textOwned||kind<1.5)?1.:uPathFade;
  alpha=min(1.,alpha*uDim*mix(.8,1.,uCalm))*coverage*pathGain;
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
