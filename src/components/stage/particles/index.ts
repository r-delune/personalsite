import {
  BufferAttribute,
  BufferGeometry,
  Camera,
  DataTexture,
  FloatType,
  GLSL3,
  HalfFloatType,
  LinearFilter,
  Mesh,
  NearestFilter,
  NoBlending,
  NormalBlending,
  Points,
  RGBAFormat,
  UnsignedByteType,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type WebGLRenderer,
} from "three";
import {
  DEFAULT_RAMP,
  PRESETS,
  VOID_RAMP,
  STEP,
  blendAt,
  clamp,
  mixRecord,
  musicInputs,
  nativeTime,
  seekWindow,
  tierSize,
  validateRamp,
  validateTuning,
  type Forces,
  type Frame,
  type ParticleState,
  type Quality,
  type Ramp,
  type Tuning,
} from "./model.ts";
import {
  pointsFragment,
  pointsVertex,
  quadVertex,
  simulationFragment,
} from "./shaders.ts";
export * from "./model.ts";

/** Preserve state exposed by Three around all offscreen and points passes. No raw GL state mutation. */
export function withRendererState<T>(renderer: WebGLRenderer, run: () => T): T {
  const target = renderer.getRenderTarget(),
    face = renderer.getActiveCubeFace(),
    mip = renderer.getActiveMipmapLevel();
  const actualViewport = renderer.getCurrentViewport(new Vector4());
  const gl = renderer.getContext();
  // State queries only, never simulation-texture or pixel readback.
  const actualScissor = new Vector4().fromArray(
    gl.getParameter(gl.SCISSOR_BOX),
  );
  const actualScissorTest = gl.isEnabled(gl.SCISSOR_TEST);
  const viewport = renderer.getViewport(new Vector4()),
    scissor = renderer.getScissor(new Vector4());
  const scissorTest = renderer.getScissorTest(),
    autoClear = renderer.autoClear,
    xr = renderer.xr.enabled;
  const onShaderError=renderer.debug?.onShaderError;
  let shaderError:Error|null=null;
  try {
    if(renderer.debug)renderer.debug.onShaderError=(gl,program,vertex,fragment)=>{
      onShaderError?.(gl,program,vertex,fragment);
      shaderError=new Error('Particle shader failed to compile: '+gl.getProgramInfoLog(program));
    };
    renderer.xr.enabled = false;
    renderer.autoClear = false;
    const result=run();
    if(shaderError)throw shaderError;
    return result;
  } finally {
    renderer.setRenderTarget(target, face, mip);
    renderer.setViewport(viewport);
    renderer.setScissor(scissor);
    renderer.setScissorTest(scissorTest);
    renderer.state.viewport(actualViewport);
    renderer.state.scissor(actualScissor);
    renderer.state.setScissorTest(actualScissorTest);
    renderer.autoClear = autoClear;
    renderer.xr.enabled = xr;
    if(renderer.debug)renderer.debug.onShaderError=onShaderError;
  }
}
export interface Support {
  supported: boolean;
  reason?: string;
  type?: typeof HalfFloatType | typeof FloatType;
}
/** Requires WebGL2 MRT and renderable float attachments. Checks completeness; never reads pixels. */
export function detectParticleSupport(renderer: WebGLRenderer): Support {
  const gl = renderer.getContext();
  if (
    renderer.capabilities.maxVertexTextures < 5 ||
    !("drawBuffers" in gl) ||
    gl.getParameter(gl.MAX_DRAW_BUFFERS) < 2
  )
    return {
      supported: false,
      reason: "WebGL2 with MRT and vertex texture fetch required",
    };
  if (!renderer.extensions.has("EXT_color_buffer_float"))
    return {
      supported: false,
      reason:
        "Renderable float textures unavailable; retain stateless particles",
    };
  for (const type of [HalfFloatType, FloatType] as const) {
    const probe = new WebGLRenderTarget(2, 2, {
      type,
      format: RGBAFormat,
      count: 2,
      minFilter: NearestFilter,
      magFilter: NearestFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });
    try {
      const valid = withRendererState(renderer, () => {
        renderer.setRenderTarget(probe);
        return (
          gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE
        );
      });
      if (valid) return { supported: true, type };
    } catch {
      /* Try the other storage format before falling back. */
    } finally {
      probe.dispose();
    }
  }
  return {
    supported: false,
    reason: "Float framebuffer incomplete; retain stateless particles",
  };
}
interface Transition<T> {
  start: number;
  duration: number;
  from: T;
  to: T;
}
function at<T>(
  events: Transition<T>[],
  time: number,
  mix: (a: T, b: T, t: number) => T,
): T {
  const event = events.findLast((e) => e.start <= time) ?? events[0]!;
  return mix(event.from, event.to, blendAt(time, event.start, event.duration));
}
function add<T>(
  events: Transition<T>[],
  to: T,
  time: number,
  duration: number,
  mix: (a: T, b: T, t: number) => T,
) {
  nativeTime(time);
  if (!Number.isFinite(duration) || duration <= 0)
    throw new RangeError("Finite positive blend duration required");
  const from = at(events, time, mix);
  while (events.length > 1 && events[events.length - 1]!.start >= time)
    events.pop();
  events.push({ start: time, duration, from, to });
}
const mixRamp = (a: Ramp, b: Ramp, t: number): Ramp =>
  a.map((tone, i) =>
    tone.map((c, j) => c * (1 - t) + b[i]![j]! * t),
  ) as unknown as Ramp;
function rampTexture(ramp: Ramp) {
  const data = new Uint8Array(256 * 4);
  const texture = new DataTexture(data, 256, 1, RGBAFormat, UnsignedByteType);
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.generateMipmaps = false;
  writeRamp(texture, ramp);
  return texture;
}
function writeRamp(texture: DataTexture, ramp: Ramp) {
  const data = texture.image.data as Uint8Array;
  for (let i = 0; i < 256; i++) {
    const t = (i / 255) * 2,
      a = t < 1 ? 0 : 1,
      f = t - a;
    for (let c = 0; c < 3; c++)
      data[i * 4 + c] = Math.round(
        255 * (ramp[a]![c]! * (1 - f) + ramp[a + 1]![c]! * f),
      );
    data[i * 4 + 3] = 255;
  }
  texture.needsUpdate = true;
}
export interface ParticleOptions {
  quality?: Quality;
  width: number;
  height: number;
  pixelRatio?: number;
  seed?: number;
  state?: ParticleState;
  tuning?: Partial<Tuning>;
  ramp?: Ramp;
}
export interface ParticleOutputs {
  position: WebGLRenderTarget["texture"];
  velocity: WebGLRenderTarget["texture"];
  static: DataTexture;
  capacity: number;
  baseCount: number;
}
export interface ParticleCore {
  update(frame: Frame): void;
  /** Retain GPU position/velocity textures, rebase only the native-time event schedule. */
  carry(time?:number):void;
  /** Historical native-time bus/analysis sampling is required: no present-frame music replay. */
  seek(frame: Frame, sample: (nativeTime: number) => Frame): void;
  setPreset(state: ParticleState, time: number, blendSeconds?: number): void;
  setTuning(tuning: Partial<Tuning>, time: number, blendSeconds?:number): void;
  setRamp(ramp: Ramp, time: number, blendSeconds?: number): void;
  preview(tuning:Partial<Tuning>|null,ramp?:Ramp):void;
  setSize(width: number, height: number, pixelRatio?: number): void;
  /** Reconstructs immediately with caller-provided history; replaces/disposes tier resources. */
  setQuality(
    quality: Quality,
    frame: Frame,
    sample: (nativeTime: number) => Frame,
  ): void;
  /** Both scenes are clip-space; caller may render them with its camera, in body order. */
  readonly behind: Scene;
  readonly front: Scene;
  draw(layer: "behind" | "front"): void;
  outputs(): ParticleOutputs;
  dispose(): void;
}
/** Null means the caller must keep its existing stateless path. Does not create a renderer. */
export function createParticleCore(
  renderer: WebGLRenderer,
  options: ParticleOptions,
): ParticleCore | null {
  if (
    ![options.width, options.height, options.pixelRatio ?? 1].every(
      (v) => Number.isFinite(v) && v > 0,
    )
  )
    throw new RangeError("Positive viewport and pixel ratio required");
  const support = detectParticleSupport(renderer);
  if (!support.supported) return null;
  let disposed = false,
    quality = options.quality ?? "desktop",
    side = tierSize(quality),
    current = 0,
    time = 0,
    initialized = false;
  let aspect = 1,
    pixelRatio = 1;
  const seed = (options.seed ?? 7) >>> 0;
  const state = options.state ?? "halo";
  const forces: Transition<Forces>[] = [
    {
      start: 0,
      duration: 1,
      from: { ...PRESETS[state] },
      to: { ...PRESETS[state] },
    },
  ];
  const initialTuning = validateTuning(options.tuning);
  const tuning: Transition<Tuning>[] = [
    { start: 0, duration: 1, from: initialTuning, to: initialTuning },
  ];
  const initialRamp = validateRamp(
    options.ramp ?? (state === "void" ? VOID_RAMP : DEFAULT_RAMP),
  );
  const ramps: Transition<Ramp>[] = [
    { start: 0, duration: 1, from: initialRamp, to: initialRamp },
  ];
  const rampA = rampTexture(initialRamp),
    rampB = rampTexture(initialRamp);
  let uploadedRamp: Transition<Ramp> | undefined;
  let previewTuning:Tuning|null=null,previewRamp:Transition<Ramp>|null=null;
  const u = {
    uPosition: { value: null as WebGLRenderTarget["texture"] | null },
    uVelocity: { value: null as WebGLRenderTarget["texture"] | null },
    uStatic: { value: null as DataTexture | null },
    uResolution: { value: new Vector2(side, side) },
    uDt: { value: 0 },
    uTime: { value: 0 },
    uAssembly:{value:-1},
    uSnow:{value:new Vector4()},uSnowOnset:{value:new Vector2(4,27)},uCapacity:{value:side*side},
    uInit: { value: 0 },
    uAspect: { value: 1 },
    uFlow: { value: 0 },
    uScale: { value: 0 },
    uSwirl: { value: 0 },
    uGravity: { value: 0 },
    uWind: { value: 0 },
    uLife: { value: 1 },
    uSpawn: { value: 0 },
    uBehind: { value: 0.62 },
    uSway: { value: 0 },
    uSwell: { value: 0 },
    uDensity: { value: 1 },
    uPlanet: { value: new Vector3(0, 0, 0.4) },
    uMusic: { value: new Vector4() },
    uSize: { value: 1 },
    uAsh: { value: 0 },
    uStreak: { value: 0 },
    uSpread: { value: 0.6 },
    uRampA: { value: rampA },
    uRampB: { value: rampB },
    uRampMix: { value: 0 },
    uPixelRatio: { value: 1 },
    uCssSize:{value:new Vector2(options.width,options.height)},
    uExclusionCount:{value:0},
    uExclusions:{value:Array.from({length:16},()=>new Vector4())},
  };
  const camera = new Camera(),
    simulation = new Scene(),
    behind = new Scene(),
    front = new Scene();
  const quadGeometry = new BufferGeometry();
  quadGeometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
  );
  const simMaterial = new ShaderMaterial({
    glslVersion: GLSL3,
    uniforms: u,
    vertexShader: quadVertex,
    fragmentShader: simulationFragment,
    depthTest: false,
    depthWrite: false,
    blending: NoBlending,
    toneMapped: false,
  });
  const quad = new Mesh(quadGeometry, simMaterial);
  quad.frustumCulled = false;
  simulation.add(quad);
  const pointMaterial = (layer: number) =>
    new ShaderMaterial({
      uniforms: { ...u, uFront: { value: layer } },
      vertexShader: pointsVertex,
      fragmentShader: pointsFragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: NormalBlending,
      toneMapped: false,
    });
  const backMaterial = pointMaterial(0),
    frontMaterial = pointMaterial(1);
  let geometry: BufferGeometry,
    staticTexture: DataTexture,
    targets: WebGLRenderTarget[];
  const backPoints = new Points(undefined, backMaterial),
    frontPoints = new Points(undefined, frontMaterial);
  // Points constructs an empty default geometry; dispose it before assigning owned geometry.
  backPoints.geometry.dispose();
  frontPoints.geometry.dispose();
  backPoints.frustumCulled = frontPoints.frustumCulled = false;
  behind.add(backPoints);
  front.add(frontPoints);
  function alive() {
    if (disposed) throw new Error("Particle core disposed");
  }
  function allocate() {
    const count = side * side,
      lookup = new Float32Array(count * 2),
      data = new Float32Array(count * 4);
    let random = seed;
    const rand = () => {
      random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
      return random / 4294967296;
    };
    for (let i = 0; i < count; i++) {
      lookup[i * 2] = ((i % side) + 0.5) / side;
      lookup[i * 2 + 1] = (Math.floor(i / side) + 0.5) / side;
      data.set([rand(), rand(), rand(), (i + 0.5) / count], i * 4);
    }
    geometry = new BufferGeometry();
    geometry.setAttribute("particleUv", new BufferAttribute(lookup, 2));
    // Three derives the draw count from position, although the shader obtains position from a texture.
    geometry.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(count * 3), 3),
    );
    geometry.setDrawRange(0, count);
    backPoints.geometry = frontPoints.geometry = geometry;
    staticTexture = new DataTexture(data, side, side, RGBAFormat, FloatType);
    staticTexture.needsUpdate = true;
    u.uStatic.value = staticTexture;
    targets = [0, 1].map(
      () =>
        new WebGLRenderTarget(side, side, {
          count: 2,
          type: support.type!,
          format: RGBAFormat,
          minFilter: NearestFilter,
          magFilter: NearestFilter,
          depthBuffer: false,
          stencilBuffer: false,
        }),
    );
    u.uResolution.value.set(side, side);
    current = 0;
  }
  function bind() {
    u.uPosition.value = targets[current]!.textures[0]!;
    u.uVelocity.value = targets[current]!.textures[1]!;
  }
  function uniforms(frame: Frame) {
    const exclusions=frame.exclusions??[];
    u.uExclusionCount.value=Math.min(16,exclusions.length);
    for(let i=0;i<u.uExclusionCount.value;i++)u.uExclusions.value[i]!.fromArray(exclusions[i]!);
    nativeTime(frame.time);
    if (
      ![frame.planet.x, frame.planet.y, frame.planet.radius].every(
        Number.isFinite,
      ) ||
      frame.planet.radius < 0
    )
      throw new RangeError("Invalid projected planet");
    const f = at(forces, frame.time, mixRecord),
      t = previewTuning??at(tuning, frame.time, mixRecord),
      m = musicInputs(frame);
    u.uTime.value = frame.time;
    u.uAssembly.value=frame.assembly??-1;
    u.uSnow.value.set(frame.snow?.count??0,frame.snow?.still??0,frame.snow?.pulse??0,frame.snow?1:0);
    if(frame.snow)u.uSnowOnset.value.fromArray(frame.snow.onset);
    u.uCapacity.value=side*side;
    u.uPlanet.value.set(frame.planet.x, frame.planet.y, frame.planet.radius);
    u.uMusic.value.set(m.kick, m.bass, m.pads, m.hats);
    u.uFlow.value = f.flow * t.flowSpeed;
    u.uScale.value = f.scale * t.curlScale;
    u.uSwirl.value = f.swirl;
    u.uGravity.value = f.gravity;
    u.uWind.value = f.wind;
    u.uLife.value = f.life;
    u.uSpawn.value = f.spawn;
    u.uBehind.value = f.behind;
    u.uSway.value = f.sway;
    u.uSwell.value = f.swell;
    u.uDensity.value =
      (previewTuning?.density??(tuning.findLast((e) => e.start <= frame.time) ?? tuning[0]!).to.density) *
      f.density;
    // Keep retiring grains drawable through interrupted cues until alpha fades out.
    const fading = [...tuning, ...forces].some(
      (e) => frame.time >= e.start && frame.time < e.start + e.duration + 1,
    );
    geometry.setDrawRange(
      0,
      fading
        ? side * side
        : Math.min(
            side * side,
            Math.ceil((side * side * u.uDensity.value) / 2.5),
          ),
    );
    u.uAsh.value = f.ash;
    u.uStreak.value = f.streak;
    u.uSize.value = t.size * f.size;
    u.uSpread.value = t.spread;
    const ramp = previewRamp??ramps.findLast((e) => e.start <= frame.time) ?? ramps[0]!;
    if (uploadedRamp !== ramp) {
      writeRamp(rampA, ramp.from);
      writeRamp(rampB, ramp.to);
      uploadedRamp = ramp;
    }
    u.uRampMix.value = blendAt(frame.time, ramp.start, ramp.duration);
  }
  function pass(frame: Frame, dt: number, init = false,preserveState=true) {
    uniforms(frame);
    u.uDt.value = dt;
    u.uInit.value = init ? 1 : 0;
    bind();
    const next = 1 - current;
    const draw=() => {
      renderer.setRenderTarget(targets[next]!);
      renderer.setViewport(0, 0, side, side);
      renderer.setScissorTest(false);
      renderer.render(simulation, camera);
    };
    if(preserveState)withRendererState(renderer,draw);else draw();
    current = next;
    bind();
  }
  function seek(frame: Frame, sample: (t: number) => Frame) {
    alive();
    const window = seekWindow(frame.time);
    const historical = (t: number) => {
      const f = sample(t);
      if (Math.abs(f.time - t) > 1e-6)
        throw new RangeError(
          "History sampler must return requested native time",
        );
      return f;
    };
    pass(historical(window.start), 0, true);
    const dt = window.steps ? (window.end - window.start) / window.steps : 0;
    withRendererState(renderer,()=>{
      for (let i = 1; i <= window.steps; i++)pass(historical(window.start + i * dt), dt,false,false);
    });
    uniforms(frame);
    time = frame.time;
    initialized = true;
  }
  function setSize(width: number, height: number, ratio = 1) {
    alive();
    if (![width, height, ratio].every((v) => Number.isFinite(v) && v > 0))
      throw new RangeError("Positive viewport and pixel ratio required");
    u.uCssSize.value.set(width,height);
    aspect = width / height;
    pixelRatio = clamp(ratio, 0.5, 3);
    u.uAspect.value = aspect;
    u.uPixelRatio.value = pixelRatio;
  }
  setSize(options.width, options.height, options.pixelRatio);
  allocate();
  return {
    behind,
    front,
    carry(next=0){
      alive();nativeTime(next);
      const f=at(forces,time,mixRecord),t=at(tuning,time,mixRecord),r=at(ramps,time,mixRamp);
      forces.splice(0,forces.length,{start:next,duration:1,from:f,to:f});
      tuning.splice(0,tuning.length,{start:next,duration:1,from:t,to:t});
      ramps.splice(0,ramps.length,{start:next,duration:1,from:r,to:r});
      previewTuning=null;previewRamp=null;uploadedRamp=undefined;time=next;
    },
    update(frame) {
      alive();
      nativeTime(frame.time);
      if (!initialized) {
        if (frame.time !== 0)
          throw new Error(
            "Call seek with historical inputs before nonzero startup",
          );
        pass(frame, 0, true);
        initialized = true;
        time = 0;
        return;
      }
      const delta = frame.time - time;
      if (delta < -1e-6 || delta > 0.25)
        throw new RangeError(
          "Discontinuous native time: call seek(frame, historySampler)",
        );
      if (delta <= 1e-6) {
        uniforms(frame);
        return;
      }
      // Small frame gaps are subdivided. A caller seeking must supply historical analysis instead.
      const steps = Math.ceil(delta / STEP),
        dt = delta / steps;
      for (let i = 1; i <= steps; i++)
        pass({ ...frame, time: time + i * dt }, dt);
      time = frame.time;
    },
    seek,
    setPreset(next, t, duration = 3) {
      alive();
      if (!PRESETS[next]) throw new RangeError("Unknown particle preset");
      add(forces, { ...PRESETS[next] }, t, clamp(duration, 2, 20), mixRecord);
      add(
        ramps,
        next === "void" ? VOID_RAMP : DEFAULT_RAMP,
        t,
        clamp(duration, 2, 20),
        mixRamp,
      );
    },
    setTuning(next, t, duration=1) {
      alive();
      const merged = validateTuning({ ...at(tuning, t, mixRecord), ...next });
      add(tuning, merged, t, clamp(duration,1,20), mixRecord);
    },
    setRamp(next, t, duration = 3) {
      alive();
      add(ramps, validateRamp(next), t, clamp(duration, 2, 20), mixRamp);
    },
    setSize,
    preview(value,ramp){
      alive();previewTuning=value===null?null:validateTuning(value);
      const colour=ramp?validateRamp(ramp):null;
      previewRamp=colour?{start:0,duration:1,from:colour,to:colour}:null;
    },
    setQuality(next, frame, sample) {
      alive();
      if (next === quality) return;
      geometry.dispose();
      staticTexture.dispose();
      targets.forEach((t) => t.dispose());
      quality = next;
      side = tierSize(next);
      allocate();
      seek(frame, sample);
    },
    draw(layer) {
      alive();
      if (!initialized) return;
      withRendererState(renderer, () =>
        renderer.render(layer === "behind" ? behind : front, camera),
      );
    },
    outputs() {
      alive();
      return {
        position: targets[current]!.textures[0]!,
        velocity: targets[current]!.textures[1]!,
        static: staticTexture,
        capacity: side * side,
        baseCount: (side * side) / 2.5,
      };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      geometry.dispose();
      staticTexture.dispose();
      targets.forEach((t) => t.dispose());
      quadGeometry.dispose();
      simMaterial.dispose();
      backMaterial.dispose();
      frontMaterial.dispose();
      rampA.dispose();
      rampB.dispose();
      behind.clear();
      front.clear();
      simulation.clear();
    },
  };
}
