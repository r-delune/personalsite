import {createHistoryFeedback} from './history-feedback.ts';
import {createFarGlobe} from './far-globe.ts';
import {POINTS_VERTEX,POINTS_FRAGMENT} from './shaders/points.ts';
import {BODY_FRAGMENT} from './shaders/body.ts';
import {QUAD_VERTEX,COMPOSITE_FRAGMENT,BLOOM_FRAGMENT} from './shaders/post.ts';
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

import { QualityFade, CullThreshold, ColourFront, EXCLUSION_FADE_STEP, COLOUR_HISTORY } from "./coupling.ts";
import { MAX_EXCLUSIONS, PALETTE } from "./params.ts";
import { createMotionReadback } from './motion-readback.ts';
import { flowVolume } from './flow.ts';

import {initialLookRoleColours} from './look-pass.ts';
import { FACE_NOISE_GLSL } from "./face-noise.ts";
import { WEATHER_TRANSITION_GLSL as WEATHER_GLSL, WEATHER_TRANSITION_BODY as WEATHER_BODY, WEATHER_TRANSITION_COMPOSITE as WEATHER_COMPOSITE, WEATHER_TRANSITION_FRONT as WEATHER_FRONT } from "./weather-transition-glsl.ts";
import {WAVE_FIELD_FRAGMENT} from "./wave-field";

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
    uSimulatedParticles:{value:0},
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
    uCloudGain: { value: 1 },
    uEvolution:{value:new Vector4(1,0,0,0)},uEvolutionPhase:{value:new Vector3()},uEvolutionModes:{value:new Vector3()},uEvolutionTime:{value:0},uEvolutionCounts:{value:new Vector2(1,1)},uEvolutionOld:{value:[linear(PALETTE.accent),linear(PALETTE.accent2)]},uEvolutionNew:{value:[linear(PALETTE.accent),linear(PALETTE.accent2)]},uEvolutionNext:{value:[linear(PALETTE.accent),linear(PALETTE.accent2)]},
    uBeauty:{value:new Vector4(1,.5,.1,0)},uBeautyBody:{value:0},
    uDevice: {value:new Vector4(0,0,0,0)},uDeviceRain:{value:new Vector4(1,1,1,0)},uDeviceEnabled:{value:0},
    uLiving:{value:new Vector4()},uLivingPulse:{value:new Vector4()},uLivingDetail:{value:new Vector4()},uRimColour:{value:new Color("#9cbec5")},uRimColour2:{value:new Color("#b9a4bd")},uFocus:{value:0},uCameraOrbit:{value:new Vector2()},uCursor:{value:new Vector4()},
    uRainDropSize:{value:1},
    uStarDensity:{value:1},
    uTheme:{value:new Vector4()},uColourMoment:{value:0},
    uSynth:{value:new Vector4()},uSynthParams:{value:new Vector4(2,.5,.04,0)},
    uModulation:{value:new Vector4()},uMusicDetail:{value:new Vector4()},uMusicScene:{value:new Vector4()},
    uWorldFace:{value:new Vector4()},uWorldFaceBass:{value:.5},uWorldFaceLow:{value:new Color()},uWorldFaceMain:{value:new Color()},uWorldFaceHigh:{value:new Color()},uCatalogueSky:{value:new Vector4()},uBeams:{value:new Vector4()},uTechniqueHistory:{value:0},uFarMain:{value:new Vector3()},uFarPlanet:{value:0},uSnowWorld:{value:0},uReveal:{value:new Vector4()},uRevealTrail:{value:null as Texture|null},uRevealLow:{value:new Color()},uRevealMain:{value:new Color()},uRevealHigh:{value:new Color()},uBodyFormation:{value:1},uPrivateStage:{value:0},uParticleState:{value:new Vector4()},uBackdrop:{value:new Vector4()},uAtmosphere:{value:new Vector4()},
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

export interface BuiltScene {
  setParticleLayer(layer:{prepare:()=>void;draw:(pass:'behind'|'front')=>void}|null):void;
  probePass(kind:'points'|'body'|'post'|'title',count?:number):Promise<number|null>;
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
  let particleLayer:Parameters<BuiltScene['setParticleLayer']>[0]=null;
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
    fragmentShader: opts.weather ? BODY_FRAGMENT.replace("void main(){", weatherGLSL+"\nvoid main(){").replace("  col*=uBodyFormation;", WEATHER_BODY+"\n  col*=uBodyFormation;") : BODY_FRAGMENT,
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
  const farGlobe=createFarGlobe(scene,quad,bodyMaterial);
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
      tHistory:{value:target.texture},uHistoryMix:{value:0},
      tScene: { value: target.texture },
      tBloom: { value: bloomB?.texture || target.texture },
      uResolution: { value: new Vector2(1, 1) },
      uTime: { value: 0 },
      uGrain: { value: 0.012 },
      uVignette: { value: 0.22 },
      uExposure: { value: 1.15 },
      uStoryFade:{value:1},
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
  const history=createHistoryFeedback(renderer,post,camera,composite);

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
    setParticleLayer(layer){particleLayer=layer;uniforms.uSimulatedParticles.value=layer?1:0;},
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
    },
    setBloom(enabled) { bloomEnabled=enabled&&!mobile; uniforms.uBloom.value=bloomEnabled?1:0; },
    ensureEarth,releaseEarth,
    async probePass(kind,count=1){
      if(!import.meta.env.DEV||!timer)return null;
      if(pending){gl.deleteQuery(pending);pending=null;}
      const query=gl.createQuery();if(!query)return null;
      const bodyWas=body.visible,farWas=far.visible,mainWas=main.visible;
      gl.beginQuery(timer.TIME_ELAPSED_EXT,query);
      try{for(let batch=0;batch<count;batch++){if(kind==='title'){renderer.setRenderTarget(null);drawTitle();}else if(kind==='post'){renderer.setRenderTarget(null);renderer.render(post,camera);}else{body.visible=kind==='body';far.visible=main.visible=kind==='points';renderer.setRenderTarget(target);renderer.render(scene,camera);}}}
      finally{gl.endQuery(timer.TIME_ELAPSED_EXT);body.visible=bodyWas;far.visible=farWas;main.visible=mainWas;renderer.setRenderTarget(null);}
      gl.flush();const started=performance.now();while(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)&&performance.now()-started<2000)await new Promise(r=>setTimeout(r,16));
      const result=gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)&&!gl.getParameter(timer.GPU_DISJOINT_EXT)?gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6/count:null;gl.deleteQuery(query);return result;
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
      particleLayer?.prepare();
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
        // Scissor the fixed-size target instead of reallocating it when the
        // song camera moves. Full texture coordinates retain exact projection.
        waveTarget.scissor.set(Math.floor(left*waveWidth),Math.floor(bottom*waveHeight),Math.ceil((right-left)*waveWidth),Math.ceil((top-bottom)*waveHeight));
        waveTarget.scissorTest=true;
        renderer.setRenderTarget(waveTarget);renderer.render(waveScene,camera);
      }
      farGlobe.update();
      renderer.setRenderTarget(target);
      renderer.setClearColor(uniforms.uSpace.value, 1);
      renderer.clear();
      if(particleLayer){
        const autoClear=renderer.autoClear;renderer.autoClear=false;
        try{particleLayer.draw('behind');renderer.render(scene,camera);particleLayer.draw('front');}
        finally{renderer.autoClear=autoClear;}
      }else renderer.render(scene, camera);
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
      history.draw(uniforms.uTechniqueHistory.value,uniforms.uAtmosphere.value.w,uniforms.uSeedPhase.value.x, target.width,target.height);
      renderer.setRenderTarget(null);renderer.render(post,camera);
      drawTitle();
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
      motionProbe?.dispose();
      referenceProbe?.dispose();
      uniforms.uInscriptionTargets.value.dispose();
      uniforms.uFlowNoise.value.dispose();
      releaseEarth();
      mainGeometry.dispose();
      farGeometry.dispose();
      quad.dispose();
      pointsMaterial.dispose();titleMaterial.dispose();titleGeometry.dispose();
      farGlobe.dispose();bodyMaterial.dispose();
      history.dispose();composite.dispose();
      target.dispose();waveTarget?.dispose();waveMaterial?.dispose();
      bloomA?.dispose();bloomB?.dispose();bloomMaterial.dispose();
      if(pending)gl.deleteQuery(pending);
    },
  };
}
