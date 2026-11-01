// Hosts the one background scene. Reads the app only through the stage
// bridge (D-042). Owns frame tiers, the quality governor, route poses,
// exclusion zones, motion settings, context loss and the poster swap.
import type { StageBridge, StageSnapshot } from "../../lib/stage-bridge";
import {
  ARC_LOOKAHEAD_SEC,
  PlayingPresence, beatGrid,
  DEFAULT_SEED,
  PhaseEnvelopes,
  poseSecondsFor,
  QualityGovernor,
  activeBoundaries,
  approach,
  crossedBoundary,
  easeInOut,
  hashString,
  lunarPhase,
  moonLightZ,
  DEFAULT_LIGHT_Z,
  macroEnvelope,
  mixPose,
  musicalGains,
  poseFor,
  rippleBudget,
  sampleEnvelope,
  scoreMatchesDuration,
  seeded,
  tempoProfile,
  tempoBreath,
  type Phase,
  type Pose,
} from "./coupling.ts";
import { CAPS, MAX_EXCLUSIONS, PALETTE, VARIANTS, variantFromString, type SceneParams, type VariantId } from "./params.ts";
import type { BuiltScene } from "./scene.ts";
import { validStoryboard, storyboardAt, storyboardTint, isListeningSurface, markerState, crossedMarker, markerAnticipation, type Marker, type Storyboard } from "./storyboard.ts";
import { LayerEnvelopes, validLayers, type InstrumentLayers } from "./layers.ts";
import {prepareJourney,journeyAt,journeyPose,crossedPeak} from "./journey.ts";
import "./storyboard.css";
import { VisualSmoother } from "./smoothing.ts";

export interface StageOptions {
  host?: HTMLElement;
  bridge?: StageBridge;
  /** Lab transport speed: scales musical smoothing so ×10 replays track. */
  timeScale?: () => number;
  variant?: VariantId;
  seed?: number;
  /** Render a single still at idle (poster generation). */
  still?: boolean;
  onFrame?: (stats: StageStats) => void;
}
export interface StageStats {
  fps: number;
  frameMs: number;
  gpuMs: number | null;
  particles: number;
  quality: number;
  dpr: number;
  tier: "active" | "idle" | "still" | "frozen";
  colour: number;
  coupling: number;
  breath: number;
  scored: boolean;
  arc: number;
  rim: number;
  /** Seconds into the current ripple, or -1. */
  ripple: number;
  frames: number;
}
export interface StageController {
  journeyInfo(): {value:number;peakAt:number|null;ending:number} | null;
  markerInfo(): { next: Marker | null; countdown: number } | null;
  setVariant(v: VariantId): void;
  setParam<K extends keyof SceneParams>(key: K, value: SceneParams[K]): void;
  params(): SceneParams;
  /** Editor saves invalidate the optional music data without restarting audio. */
  refreshMusicData(): Promise<void>;
  setSeed(seed: number | null): void;
  renderNow(): void;
  destroy(): void;
  /** Development-only diagnostics read from the actual uniforms and renderer. */
  inspect?: () => { palette: string[]; light: number[]; rim: number; atmosphere: number; geometries: number; textures: number; tempo: ReturnType<typeof tempoProfile>; breath: number; high: number; twinkleRate: number; sparkle: number; rippleSeconds: number };
}

let active: Promise<StageController | null> | null = null;

export function initStage(options: StageOptions = {}) {
  active ||= start(options);
  return active;
}

async function start(options: StageOptions): Promise<StageController | null> {
  const host = options.host || document.querySelector<HTMLElement>("#stage");
  const canvas = host?.querySelector<HTMLCanvasElement>("canvas");
  if (!host || !canvas) return null;
  const bridge = options.bridge || (await import("../../lib/stage-bridge")).stageBridge;
  const query = new URLSearchParams(location.search);
  let variant: VariantId =
    options.variant ||
    (import.meta.env.DEV ? variantFromString(query.get("visual")) : "a");
  let params: SceneParams = { ...VARIANTS[variant].params };
  const timeScale = options.timeScale || (() => 1);

  let built: BuiltScene;
  let renderer: import("three").WebGLRenderer;
  const mobile = matchMedia("(max-width: 767px)").matches;
  try {
    const three = await import("three");
    const { buildScene } = await import("./scene.ts");
    renderer = new three.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: !!options.still,
    });
    renderer.outputColorSpace = three.SRGBColorSpace;
    renderer.toneMapping = three.ACESFilmicToneMapping;
    renderer.autoClear = false;
    built = buildScene(renderer, { mobile, seed: DEFAULT_SEED });
  } catch (error) {
    host.dataset.renderer = "poster";
    console.warn("Ambient scene using static fallback.", error);
    return null;
  }
  const u = built.uniforms;
  const smooth = new VisualSmoother();
  const { Color, SRGBColorSpace } = await import("three");
  const fixedPalette = [new Color(PALETTE.accent),new Color(PALETTE.accent2)];
  const storyPalette = fixedPalette.map(c=>c.clone());
  const particlePalette = u.uParticlePalette.value.map(c=>c.clone());
  let story: Storyboard | null = null, storyItem: string | null = null, storyRequest = 0;
  let markerHit: Marker | null = null, suppressUntil = -1;
  let instrumentLayers: InstrumentLayers | null = null;
  const layerEnvelopes = new LayerEnvelopes();
  let visualLayers=0, visualDrop=0, anticipationEnvelope=0, shiftEnvelope=0, cameraStrength=0, bloomEnvelope=0, peakEnvelope=0;
  const layerCache = new Map<string, InstrumentLayers | null>();
  let peakFired=false, peakEventAt=-1, cameraJourney=0, cameraDrop=0;
  const homePose:Pose={cx:0,cy:0,r:1,calm:1},musicalPose:Pose={cx:0,cy:0,r:1,calm:1},shotPose:Pose={cx:0,cy:0,r:1,calm:1};
  const cameraFrom: Pose = {cx:0,cy:0,r:1,calm:1}, cameraBlend: Pose = {...cameraFrom};
  let cameraMode = false, cameraTransition = -1;
  let snapStoryPose = false, markerAngle = 0, markerScale = 1;
  let captionKey = "", captionUntil = 0, colourMix = 0;
  const caption = document.createElement("div");
  caption.className = "story-caption";
  caption.setAttribute("aria-hidden", "true");
  document.body.append(caption);
  const storyCache = new Map<string, Storyboard | null>();
  const loadStory = async (id: string | null, refresh = false) => {
    const request = ++storyRequest;
    storyItem = id; story = null; captionKey = ""; markerHit=null; suppressUntil=-1;
    instrumentLayers=null;
    if (!id) return;
    if(refresh) {storyCache.delete(id);layerCache.delete(id);}
    const itemDuration=bridge.getSnapshot().durationSec ?? undefined;
    const loadLayers = async () => {
      if(layerCache.has(id))return layerCache.get(id)!;
      let data: InstrumentLayers | null=null;
      try {
        const r=await fetch(`/data/layers/${id.replace(/[^a-zA-Z0-9_-]/g,'-')}.json`,{cache:import.meta.env.DEV?'no-store':'default'});
        const json:unknown=r.ok?await r.json():null;
        if(validLayers(json,itemDuration))data=json;
      } catch {}
      layerCache.set(id,data);return data;
    };
    const pendingLayers=loadLayers();
    let data = storyCache.get(id);
    if (data === undefined) {
      try {
        const r = await fetch(`/data/storyboards/${id.replace(/[^a-zA-Z0-9_-]/g,'-')}.json`,{cache:import.meta.env.DEV?'no-store':'default'});
        const json: unknown = r.ok ? await r.json() : null;
        data = validStoryboard(json) ? json : null;
      } catch { data = null; }
      storyCache.set(id, data);
    }
    if(data) { try { await prepareJourney(data); } catch { data=null; } }
    const layers=await pendingLayers;
    if (destroyed || request !== storyRequest) return;
    instrumentLayers=layers;
    layerEnvelopes.seek(bridge.getSnapshot().positionSec);
    story = data;
    if(refresh)peakFired=story?.peakAt!==undefined&&bridge.getSnapshot().positionSec>=story.peakAt;
    tempo=tempoProfile(story?.bpm ?? bridge.getItemMeta()?.bpm);
    u.uRipple.value.w=params.rippleSeconds*tempo.rippleScale;
    if (story && bridge.getSnapshot().positionSec>2) {
      suppressUntil=refresh ? -1 : markerState(story,bridge.getSnapshot().positionSec).next?.at ?? -1;
      if(!refresh)snapStoryPose=true;
      if(story.peakAt!==undefined && bridge.getSnapshot().positionSec>=story.peakAt)peakFired=true;
    }
    if (story) {
      story.palette.forEach((c,i)=>storyPalette[i].set(c));
      const hsl={h:0,s:0,l:0};
      for(let i=0;i<4;i++) {
        storyPalette[Math.floor(i/2)].getHSL(hsl,SRGBColorSpace);
        particlePalette[i].setHSL(hsl.h,Math.min(.55,hsl.s),Math.max(.2,Math.min(.75,hsl.l+(i%2?-.18:.08))),SRGBColorSpace);
      }
      particlePalette[4].copy(u.uMoon.value);
    }
    if (reduced()) updateCaption(bridge.getSnapshot(),performance.now());
    schedule();
  };
  const baseDpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2);
  const governor = new QualityGovernor();
  const env = new PhaseEnvelopes(params.idleColour);
  const presence = new PlayingPresence();

  // ---- state
  let width = 0,
    height = 0,
    dpr = baseDpr;
  let frame = 0,
    previous = 0,
    lastRender = 0,
    frames = 0,
    destroyed = false;
  let contextLost = false, inView = true;
  let life=0;
  let spin = 0,
    drift = 0,
    twinkle = 0,
    disturb = 0;
  let breath = 0,
    arc = 0,
    high = 0,
    low = 0,
    mid = 0,
    seekBoost = 0;
  let macro: Float32Array | null = null;
  let macroFor: string | null = null;
  let boundaryItem: string | null | undefined;
  let boundaries: number[] = [];
  let lastPos = 0;
  let tempo = tempoProfile(bridge.getItemMeta()?.bpm);
  let rippleAge = -1;
  let rippleSeed = 0;
  let rippleStrength = 1;
  // Ambient texture clocks (integrated so tempo/state changes never jump).
  let flow = 0,
    pulse = 0;
  const REST_PULSE_SEC = 5.2;
  let orbit = 0;
  let seedOverride: number | null = import.meta.env.DEV && query.has("seed") ? Number(query.get("seed")) || 0 : options.seed ?? null;
  const seedPhase = { x: 0, y: 0, z: 0 };
  const seedTarget = { x: 0, y: 0, z: 0 };
  const poseFrom: Pose = { cx: 0, cy: 0, r: 1, calm: 1 };
  const poseTo: Pose = { cx: 0, cy: 0, r: 1, calm: 1 };
  const pose: Pose = { cx: 0, cy: 0, r: 1, calm: 1 };
  let poseStart = -1;
  let poseSeconds = 0.9;
  let poseRoute = bridge.getSnapshot().route;
  // Tonight's moon eases in after the poster swap (lab: ?moon=0..1).
  const moonOverride = import.meta.env.DEV && query.has("moon") ? Number(query.get("moon")) : null;
  const moonTarget = moonLightZ(moonOverride ?? lunarPhase(new Date()));
  let lightZ = DEFAULT_LIGHT_Z;
  // Pointer parallax: desktop with a fine pointer only, never when frozen
  // or in reduced motion.
  const fine = matchMedia("(pointer: fine)");
  const parallax = { x: 0, y: 0, tx: 0, ty: 0 };
  const onPointer = (event: PointerEvent) => {
    if (!fine.matches || options.still || frozen() || reduced()) return;
    parallax.tx = (event.clientX / Math.max(1, innerWidth)) * 2 - 1;
    parallax.ty = (event.clientY / Math.max(1, innerHeight)) * 2 - 1;
    schedule();
  };
  addEventListener("pointermove", onPointer, { passive: true });
  let fpsEma = 0,
    msEma = 0;

  const applySeed = (id: string | null) => {
    const seed = seedOverride ?? (id ? hashString(id) : DEFAULT_SEED);
    seedTarget.x = (seeded(seed, 1) - 0.5) * 6;
    seedTarget.y = (seeded(seed, 2) - 0.5) * 6;
    seedTarget.z = (seeded(seed, 3) - 0.5) * 6;
    rippleSeed = seed;
  };
  applySeed(bridge.getSnapshot().itemId);
  Object.assign(seedPhase, seedTarget);

  const applyParams = () => {
    u.uSurfaceAlpha.value = params.surfaceAlpha;
    u.uRimAlpha.value = params.rimAlpha;
    u.uAtmoIntensity.value = params.atmoIntensity;
    u.uDustAlpha.value = params.dustAlpha;
    u.uRingAlpha.value = params.ringAlpha;
    u.uRipple.value.w = params.rippleSeconds * tempo.rippleScale;
    built.composite.uniforms.uGrain.value = params.grain;
    built.composite.uniforms.uVignette.value = params.vignette;
    built.composite.uniforms.uExposure.value = params.exposure;
    env.setIdleColour(params.idleColour);
  };
  applyParams();

  const snapPose = (route: string) => {
    poseFor(route, width / Math.max(1, height), poseTo);
    Object.assign(pose, poseTo);
    Object.assign(poseFrom, poseTo);
    poseStart = -1;
    poseRoute = route as StageSnapshot["route"];
  };
  const glideTo = (route: string, now: number) => {
    Object.assign(poseFrom, pose);
    poseSeconds = poseSecondsFor(poseRoute, route);
    poseFor(route, width / Math.max(1, height), poseTo);
    poseStart = now;
    poseRoute = route as StageSnapshot["route"];
  };

  const resize = () => {
    width = Math.max(1, innerWidth);
    height = Math.max(1, innerHeight);
    if (bridge.getSnapshot().phase !== "playing") dpr = governor.dpr(baseDpr);
    built.setSize(width, height, dpr);
    if (!frozen()) glideTo(poseRoute, performance.now());
    updateExclusions();
    if (frozen()) draw(); // same uniforms, resized framebuffer
    else renderNow();
  };

  const updateExclusions = () => {
    const rects = bridge.getExclusionRects();
    const slots = u.uExcl.value;
    let n = 0;
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      if (n < MAX_EXCLUSIONS - 1 || rects.length <= MAX_EXCLUSIONS) {
        slots[n++].set(r.left, r.top, r.right, r.bottom);
      } else {
        // Merge the overflow into one bounding box in the last slot.
        const last = slots[MAX_EXCLUSIONS - 1];
        if (n === MAX_EXCLUSIONS - 1) {
          last.set(r.left, r.top, r.right, r.bottom);
          n++;
        } else
          last.set(
            Math.min(last.x, r.left),
            Math.min(last.y, r.top),
            Math.max(last.z, r.right),
            Math.max(last.w, r.bottom),
          );
      }
    }
    u.uExclCount.value = n;
  };

  const ensureMacro = (snap: StageSnapshot) => {
    if (!snap.scoreAvailable || !snap.itemId) {
      macro = null;
      macroFor = null;
      if (boundaryItem !== snap.itemId) {
        boundaries = activeBoundaries(bridge.getItemMeta()?.boundariesSec, null);
        boundaryItem = snap.itemId;
      }
      return;
    }
    const window = bridge.getScoreWindow(0, 1);
    if (!window) return;
    if (!scoreMatchesDuration(window.duration, snap.durationSec)) {
      if (macro || boundaryItem !== snap.itemId) {
        boundaries = activeBoundaries(bridge.getItemMeta()?.boundariesSec, null);
        boundaryItem = snap.itemId;
        rippleAge = -1;
      }
      macro = null;
      macroFor = null;
      return;
    }
    if (macroFor === snap.itemId) return;
    macro = macroEnvelope(window.data.energy, window.rateHz);
    macroFor = snap.itemId;
    boundaries = activeBoundaries(bridge.getItemMeta()?.boundariesSec, window.boundaries);
    boundaryItem = snap.itemId;
  };

  const frozen = () => bridge.getSnapshot().userPausedAnimation;
  const reduced = () => bridge.getSnapshot().reducedMotion || !!options.still;

  function updateCaption(snap: StageSnapshot, now: number) {
    const storyMode=isListeningSurface(snap.ui,snap.route);
    const currentSection=story?storyboardAt(story,snap.positionSec):null;
    if (storyMode && story && currentSection) {
      if (!caption.isConnected) document.body.append(caption);
      const key = `${snap.itemId}:${currentSection.section}`;
      if (captionKey !== key) {
        const entering = !captionKey || captionKey.split(":").slice(0,-1).join(":") !== snap.itemId;
        caption.replaceChildren();
        if (entering) {
          const title=document.createElement("strong"); title.textContent=story.title;
          caption.append(title, document.createTextNode(story.artist));
        } else caption.textContent = `${String(currentSection.section+1).padStart(2,"0")} / ${String(story.sections.length).padStart(2,"0")}`;
        captionKey=key; captionUntil=now+4000;
        setTimeout(()=>{ if(captionKey===key) caption.classList.remove("is-visible"); }, 4000);
      }
    } else { captionKey=""; captionUntil=0; }
    caption.classList.toggle("is-visible", storyMode && now < captionUntil);
  }

  function step(now: number, dt: number) {
    const snap = bridge.getSnapshot();
    const features = bridge.getFeatures();
    const phase = snap.phase as Phase;
    const sim = dt * (seekBoost > 0 ? 1 : Math.max(1, timeScale()));
    ensureMacro(snap);
    const storyMode = isListeningSurface(snap.ui,snap.route);
    if (storyMode && snap.itemId !== storyItem) void loadStory(snap.itemId);
    const structure = storyMode && story ? markerState(story,snap.positionSec) : null;
    const journey=storyMode&&story?journeyAt(story,snap.positionSec):null;
    const amount=journey ? journey.amount*(1-visualDrop)+Math.min(.06,journey.amount)*visualDrop : null;
    if(storyMode&&story&&phase==='playing'&&crossedPeak(story,lastPos,snap.positionSec,.75+sim*1.5,peakFired,seekBoost>0)) {
      peakFired=true;peakEventAt=story.peakAt!;
    }
    const peakAge=peakEventAt<0?-1:snap.positionSec-peakEventAt;
    const peakStrength=story?.markers?.find(m=>m.kind==='peak')?.strength ?? 1;
    const peakTarget=peakAge>=0&&peakAge<8&&!reduced()&&phase==='playing'?Math.sin(peakAge/8*Math.PI)*peakStrength:0;
    const anticipationTarget = structure && phase==='playing' ? markerAnticipation(structure.next,snap.positionSec,story!.bpm,
      reduced() || structure.next?.at===suppressUntil) : 0;
    const hit = storyMode && story && phase==='playing'
      ? crossedMarker(story,lastPos,snap.positionSec,.75+sim*1.5,seekBoost>0) : null;
    if(hit) markerHit=hit;
    anticipationEnvelope=approach(anticipationEnvelope,anticipationTarget,dt,anticipationTarget>anticipationEnvelope ? .35 : .8);
    const anticipation=reduced()?0:anticipationEnvelope;
    visualLayers=approach(visualLayers,structure?.layers ?? 0,dt,.9);
    visualDrop=approach(visualDrop,structure?.drop ?? 0,dt,1.2);
    shiftEnvelope=approach(shiftEnvelope,structure?.bandStrength ?? 0,dt,.8);
    const age=markerHit?snap.positionSec-markerHit.at:-1;
    const bloomTarget=markerHit?.kind==='arrival' && age>=0 && age<6 && !reduced() && phase==='playing'
      ? Math.sin(age/6*Math.PI)*markerHit.strength*(markerHit.minor ? .25 : 1) : 0;

    bloomEnvelope=approach(bloomEnvelope,bloomTarget,dt,bloomTarget>bloomEnvelope ? .12 : .7);
    peakEnvelope=approach(peakEnvelope,peakTarget,dt,peakTarget>peakEnvelope ? .12 : .9);
    const bloom=reduced()?0:bloomEnvelope, peakBloom=reduced()?0:peakEnvelope;

    env.step(dt, phase, Math.max(0, (now - snap.phaseSince) / 1000));

    if (!reduced()) presence.step(dt, phase);

    // ---- musical inputs (score-driven; identical on every device)
    if (!env.hold) {
      const scored = snap.scoreAvailable && !!macro;
      const pos = snap.positionSec;
      const tau = seekBoost > 0 ? 0.4 : 1;
      breath = approach(breath, scored ? features.energy : !snap.scoreAvailable ? tempoBreath(tempo, pos) : 0, sim, 1.5 * tau);
      arc = approach(arc, scored && macro ? sampleEnvelope(macro, pos + ARC_LOOKAHEAD_SEC) : 0, sim, 1.5 * tau);
      high = approach(high, scored ? features.high : !snap.scoreAvailable ? tempo.shimmer : 0, sim, 0.8);
      low = approach(low, scored ? features.low : tempo.breathDepth, sim, 1.2);
      mid = approach(mid, scored ? features.mid : tempo.shimmer, sim, .8);
      if (phase === "playing") {
        const hit = storyMode && story?.markers ? null : crossedBoundary(boundaries, lastPos, pos, 0.75 + sim * 1.5);
        if (hit !== null) {
          rippleAge = 0;
          const w = bridge.getScoreWindow(Math.max(0, hit - 2), hit + 2);
          if (w) {
            const a = w.data.energy[Math.max(0, Math.floor((hit - 1) * w.rateHz))] ?? 0;
            const b = w.data.energy[Math.min(w.data.energy.length - 1, Math.floor((hit + 1) * w.rateHz))] ?? a;
            rippleStrength = .45 + .55 * Math.abs(b - a) / 255;
          } else rippleStrength = .6;
          // Start where the limb is on screen and travel across it.
          const toScreen = Math.atan2(-pose.cy, -pose.cx);
          u.uRipple.value.y = toScreen - 1.1 + (seeded(rippleSeed, Math.round(hit)) - 0.5) * 0.4;
        }
      }
      // variant B: ring orbit follows progress through the item
      const progress = snap.durationSec ? Math.min(1, pos / snap.durationSec) : 0;
      orbit = approach(orbit, progress * params.ringTurnsPerItem * Math.PI * 2, sim, seekBoost > 0 ? 0.45 : 1.2);
      lastPos = pos;
    }
    seekBoost = Math.max(0, seekBoost - dt);

    layerEnvelopes.step(instrumentLayers,snap.positionSec,sim,phase==='playing',env.hold);
    const layer=layerEnvelopes.values, layerMix=storyMode ? layerEnvelopes.mix : 0;
    const c = env.coupling;
    const gains = musicalGains(
      params,
      { breath: breath * c, arc: arc * c, high: high * c, low: (low*(1-layerMix)+layer.bass*layerMix) * c, playing: c, ...(amount===null?{}:{journey:amount}) },
      VARIANTS[variant].atmosphereCap,
    );

    // Instrument layers share the existing D-070 budget, rather than adding
    // a second gain on top of it. Quiet instruments return to the idle limb.
    gains.rim=1+(gains.rim-1)*(1-layerMix+layerMix*layer.bass);
    gains.atmosphere=1+(gains.atmosphere-1)*(1-layerMix+layerMix*layer.pads);
    gains.sparkle=1+(gains.sparkle-1)*(1-layerMix+layerMix*layer.air);

    // The native audio clock owns shots; /sky and the site share this path.
    let route = snap.route;
    const currentSection = story ? storyboardAt(story, snap.positionSec) : null;
    if (storyMode && !reduced()) route = `storyboard-${currentSection?.pose ?? 0}`;
    // Reduced motion keeps the current framing while still showing captions.
    if (reduced() && storyMode) route = poseRoute;
    const targetTint = journey ? Math.min(1,(amount ?? 0)+visualLayers*.06*(1-journey.ending)) : reduced() ? 0 : storyboardTint(storyMode ? "storyboard" : snap.ui, structure?.dropped ? .04 : (currentSection?.energy ?? 0)+.1*(structure?.layers ?? 0));
    colourMix = storyMode ? (approach(colourMix,targetTint,dt,2)) : 0;
    const tint = journey && storyMode ? 1 : colourMix;
    u.uAccent.value.copy(fixedPalette[0]).lerp(storyPalette[0], tint);
    u.uAccent2.value.copy(fixedPalette[1]).lerp(storyPalette[1], tint);
    updateCaption(snap,now);
    // ---- pose (route camera move, ease-in-out)
    cameraStrength=snapStoryPose ? (structure?.strength ?? 0) : approach(cameraStrength,structure?.strength ?? 0,dt,1.2);
    cameraJourney=approach(cameraJourney,amount ?? 0,dt,2);
    cameraDrop=approach(cameraDrop,structure?.drop ?? 0,dt,2);
    const scaleTarget=1+.15*visualDrop-.045*visualLayers;
    markerScale=approach(markerScale,scaleTarget,dt,2);
    markerAngle=approach(markerAngle,structure?.angle ?? 0,dt,2);
    if(snapStoryPose && !reduced()) { glideTo(route,now); snapStoryPose=false; }
    if (route !== poseRoute) glideTo(route, now);
    if (poseStart >= 0) {
      const t = (now - poseStart) / 1000 / poseSeconds;
      mixPose(poseFrom, poseTo, easeInOut(t), pose);
      if (t >= 1) poseStart = -1;
    }

    life+=dt;
    // ---- integrated phases: speed changes never jump
    const motion = (1 - 0.15 * env.inhale) * (0.72 + 0.28 * pose.calm);
    drift += dt * (1-.7*visualDrop) * params.driftSpeed * (env.hold ? 1 : gains.drift) * motion;
    spin += dt * params.spinSpeed * motion;
    twinkle += dt * (1.1 + (tempo.twinkleRate - 1.1) * c) * (journey?1+CAPS.sparkle*(1/3+2/3*(amount ?? 0))*c:1);
    flow += dt * (env.hold ? 1 : gains.drift) * motion;
    pulse += (dt * motion) / (REST_PULSE_SEC + (tempo.breathSec - REST_PULSE_SEC) * c);
    disturb = approach(disturb, 0, dt, 0.6);
    if (rippleAge >= 0 && !env.hold) {
      rippleAge += dt;
      if (rippleAge > params.rippleSeconds * tempo.rippleScale) rippleAge = -1;
    }
    seedPhase.x = approach(seedPhase.x, seedTarget.x, dt, 1);
    seedPhase.y = approach(seedPhase.y, seedTarget.y, dt, 1);
    seedPhase.z = approach(seedPhase.z, seedTarget.z, dt, 1);

    // ---- uniforms
    let framing=pose;
    if(journey&&!reduced()) {
      poseFor('home',width/Math.max(1,height),homePose);
      framing=journeyPose(homePose,cameraJourney,cameraDrop,journey.ending,musicalPose);
      // Preserve the long journey reveal while allowing each section's
      // selected view to steer it; a whisper barely moves the camera.
      mixPose(framing,pose,.28*cameraStrength*(1-journey.ending)*c,shotPose);
      framing=shotPose;
    }
    const nextCameraMode = !!journey && !reduced();
    if (nextCameraMode !== cameraMode) {
      cameraMode = nextCameraMode;
      cameraFrom.cx = u.uCenter.value.x; cameraFrom.cy = u.uCenter.value.y;
      cameraFrom.r = u.uRadius.value; cameraFrom.calm = u.uCalm.value;
      cameraTransition = now;
    }
    if (cameraTransition >= 0) {
      const elapsed = (now-cameraTransition)/1200;
      mixPose(cameraFrom,framing,easeInOut(elapsed),cameraBlend);
      framing = cameraBlend;
      if (elapsed >= 1) cameraTransition = -1;
    }
    u.uCenter.value.set(framing.cx + (!reduced() && structure ? Math.sin(markerAngle*.7)*.07*(1-(journey?.ending ?? 0)) : 0), framing.cy);
    u.uRadius.value = framing.r * (reduced() || journey ? 1 : markerScale);
    u.uJourney.value.set(amount ?? 0,peakBloom,amount===null?0:(1/3+2/3*amount)*c,journey?1:0);
    u.uMarker.value.set(anticipation,Math.max(bloom,peakBloom),visualLayers,visualDrop);
    u.uInstruments.value.set(layer.bass,layer.drums,layer.pads,layer.lead);
    u.uLayerTexture.value.set(layer.air,layer.brightness,reduced()?0:layerMix*c,0);
    layerEnvelopes.events.forEach((event,i)=>u.uOnsets.value[i].set(event.age,event.strength*(reduced()?0:layerMix*c),event.seed,0));
    u.uCalm.value = pose.calm;
    u.uMotion.value = pose.calm;
    u.uLifeTime.value=life;
    u.uParticleMode.value=storyMode?1:0;
    const enteringBand=visualDrop>.99?0:structure?.band==='low'?1:structure?.band==='mid'?2:structure?.band==='high'?3:0;
    const tintStrength = smooth.scalar("bandStrength", enteringBand === u.uBandTint.value.x ? 1 : 0, dt, .18);
    if (tintStrength < .03) u.uBandTint.value.x = enteringBand;
    u.uBandTint.value.set(u.uBandTint.value.x, tintStrength * (enteringBand ? .65*shiftEnvelope*(1-visualDrop)*env.colour*(journey?Math.min(1,(amount ?? 0)*4):1) : 0),0,0);
    u.uSpin.value = spin;
    u.uDrift.value = drift;
    u.uTwinkle.value = twinkle;
    u.uDisturb.value = disturb;
    u.uRimGain.value = Math.min(1 + CAPS.rim - .12 * presence.pulse, gains.rim * (1 + 0.04 * env.inhale) + anticipation*.04);
    u.uDensity.value = gains.density;
    u.uSparkle.value = params.sparkle * gains.sparkle;
    u.uAtmoThick.value = params.atmoThickness * gains.atmosphere;
    u.uEdge.value = gains.edge;
    u.uColour.value = journey ? env.colour*colourMix : env.colour * (structure ? (.06*visualDrop+Math.min(1,.65+.09*visualLayers)*(1-visualDrop)) : 1);
    u.uDim.value = env.dim;
    u.uOrbit.value = orbit;
    u.uFlow.value = flow;
    u.uPulse.value = pulse % 1024;
    u.uWave.value = 1 + CAPS.texture * Math.min(1, Math.max(0, breath*(1-layerMix)+layer.bass*layerMix)) * c;
    u.uRipple.value.x = rippleAge;
    u.uRipple.value.z = rippleAge >= 0 ? params.rippleStrength * rippleStrength * (journey?1/3+2/3*(amount ?? 0):1) : 0;
    const grid = beatGrid(story?.bpm ?? bridge.getItemMeta()?.bpm, story?.beatStartAtSec ?? bridge.getItemMeta()?.beatStartAtSec, snap.positionSec);
    u.uBeat.value.set(grid.bar, grid.beat, reduced() ? 0 : presence.pulse*(journey?1/3+2/3*(amount ?? 0):1), low*(1-layerMix)+layer.bass*layerMix);
    const bandLevel=(name:string,value:number)=>structure?.band===name?value+(1-value)*shiftEnvelope:structure?.left===name?value*(1-.85*shiftEnvelope):value;
    u.uBands.value.set(bandLevel('low',low)*(1-layerMix)+layer.bass*layerMix, bandLevel('mid',mid), bandLevel('high',high), reduced() ? 0 : presence.orbits*(journey?1/3+2/3*(amount ?? 0):1));
    if(hit && (hit.kind==='turn' || hit.minor) && !reduced()) {
      rippleAge=0; rippleStrength=hit.strength*(hit.minor ? .25 : .45);
      u.uRipple.value.x=0; u.uRipple.value.z=params.rippleStrength*rippleStrength*(journey?1/3+2/3*(amount ?? 0):1);
      u.uRipple.value.y=Math.atan2(-pose.cy,-pose.cx)-1.1;
    }
    // Ripple brightness only spends what is left of the +15% rim cap.
    u.uRippleLight.value = Math.min(1, rippleBudget(u.uRimGain.value) / 0.12);
    u.uSeedPhase.value.set(seedPhase.x, seedPhase.y, seedPhase.z);
    // Sun upper right, slightly behind: a terminator crosses the visible limb
    // and the side nearest the content stays dark.
    const la = Math.atan2(0.68, 0.5);
    if (!reduced()) lightZ = approach(lightZ, moonTarget, dt, 2);
    const xy = Math.sqrt(1 - lightZ * lightZ);
    u.uLightDir.value.set(Math.cos(la) * xy, Math.sin(la) * xy, lightZ);
    // ~8 px of depth at the near layer, ~2 px on the planet
    parallax.x = approach(parallax.x, parallax.tx, dt, 0.9);
    parallax.y = approach(parallax.y, parallax.ty, dt, 0.9);
    const unit = 2 / Math.max(1, height);
    u.uParallax.value.set(-parallax.x * 6 * unit * pose.calm, parallax.y * 6 * unit * pose.calm);
    built.composite.uniforms.uTime.value += dt;

    // Filter the complete continuous output, including transitions between
    // journey/browse branches and data that arrives after playback starts.
    for (const key of ["uRadius", "uCalm", "uMotion", "uParticleMode", "uRimGain", "uDensity", "uSparkle", "uAtmoThick", "uEdge", "uColour", "uDim", "uWave", "uRippleLight"] as const)
      u[key].value = smooth.scalar(key, u[key].value, dt, key === "uRadius" ? .22 : .35);
    for (const key of ["uCenter", "uJourney", "uMarker", "uInstruments", "uLayerTexture", "uBands", "uAccent", "uAccent2"] as const)
      smooth.vector(key, u[key].value, dt, key === "uCenter" ? .22 : .4);
    for (let i=0;i<particlePalette.length;i++) {
      u.uParticlePalette.value[i].copy(particlePalette[i]);
      smooth.vector(`palette-${i}`,u.uParticlePalette.value[i],dt,1.2);
    }

    stats.colour = env.colour;
    stats.coupling = c;
    stats.breath = breath;
    stats.scored = !!macro;
    stats.arc = arc;
    stats.rim = gains.rim;
    stats.ripple = rippleAge;
    return (
      phase === "playing" ||
      poseStart >= 0 ||
      (rippleAge >= 0 && !env.hold) ||
      disturb > 0.01 ||
      Math.abs(lightZ - moonTarget) > 0.002 ||
      Math.abs(parallax.x - parallax.tx) + Math.abs(parallax.y - parallax.ty) > 0.004 ||
      env.settling(phase) ||
      seekBoost > 0
    );
  }

  const stats: StageStats = {
    fps: 0,
    frameMs: 0,
    gpuMs: null,
    particles: 0,
    quality: 1,
    dpr,
    tier: "idle",
    colour: 0,
    coupling: 0,
    breath: 0,
    scored: false,
    arc: 0,
    rim: 1,
    ripple: -1,
    frames: 0,
  };

  function draw(dt=0) {
    built.setBloom(!mobile && !reduced());
    built.render(dt);
    stats.gpuMs=built.gpuMs();
    stats.particles=Math.round((built.counts.surface+built.counts.dust+built.counts.ring)*built.drawQuality());
    if(import.meta.env.DEV) {
      host!.dataset.fps=stats.fps.toFixed(1);
      host!.dataset.gpuMs=stats.gpuMs?.toFixed(2)||"unavailable";
      host!.dataset.quality=String(governor.quality);
      host!.dataset.drawQuality=String(built.drawQuality());
      host!.dataset.qualityFade=u.uQualityFade.value.toArray().map(n=>n.toFixed(3)).join(",");
      host!.dataset.colourFront=u.uColourFront.value.toFixed(3);
      host!.dataset.cullDensity=u.uCullDensity.value.toFixed(3);
      host!.dataset.dpr=String(dpr);
      host!.dataset.particles=String(stats.particles);
      host!.dataset.pose=poseRoute;
      host!.dataset.palette=u.uAccent.value.getHexString()+","+u.uAccent2.value.getHexString();
      host!.dataset.journey=u.uJourney.value.x.toFixed(3);
      host!.dataset.colour=u.uColour.value.toFixed(3);
      host!.dataset.radius=u.uRadius.value.toFixed(3);
      host!.dataset.density=u.uDensity.value.toFixed(3);
      host!.dataset.marker=u.uMarker.value.toArray().map(n=>n.toFixed(3)).join(",");
      host!.dataset.instrumentSource=instrumentLayers?.source ?? 'score';
      host!.dataset.instruments=u.uInstruments.value.toArray().map(n=>n.toFixed(3)).join(',');
      host!.dataset.layerMix=u.uLayerTexture.value.z.toFixed(3);
      host!.dataset.rim=u.uRimGain.value.toFixed(4);
      host!.dataset.atmosphere=u.uAtmoThick.value.toFixed(4);
      host!.dataset.peak=u.uJourney.value.y.toFixed(4);
      host!.dataset.beatSource=story?.beatSource ?? 'metadata';
      host!.dataset.onsets=u.uOnsets.value.map(e=>e.toArray().map(n=>n.toFixed(3)).join(',')).join(';');
      host!.dataset.bands=u.uBands.value.toArray().map(n=>n.toFixed(3)).join(",");
    }
    frames++;
    host!.dataset.frames = String(frames);
    stats.frames = frames;
  }

  /** Still frame: idle state, current route pose, no coupling. */
  function renderNow() {
    if (destroyed || contextLost) return;
    if (frozen() && frames > 0) return;
    if (reduced()) {
      parallax.x = parallax.y = parallax.tx = parallax.ty = 0;
      env.rest();
      breath = arc = high = low = 0;
      rippleAge = -1;
      if (!isListeningSurface(bridge.getSnapshot().ui,bridge.getSnapshot().route)) snapPose(bridge.getSnapshot().route);
      step(performance.now(), 0);
      stats.tier = "still";
    }
    draw();
    options.onFrame?.(stats);
  }

  function loop(now: number) {
    frame = 0;
    if (destroyed || document.hidden || contextLost || !inView) {
      previous = 0;
      return;
    }
    if (frozen() || reduced()) {
      stats.tier = frozen() ? "frozen" : "still";
      previous = 0;
      return;
    }
    // Clamp dt after tab restore.
    const dt = previous ? Math.min((now - previous) / 1000, 0.1) : 0;
    previous = now;
    const isActive = step(now, dt);
    // Active: at most 60 fps (no 120 Hz burn on ProMotion; the UI shares the
    // GPU). Idle: 20 fps. Frames that skip rendering teach the governor the
    // browser's real frame cadence.
    // Idle carries ambient motion now: 30 fps on desktop keeps it fluid.
    const due = now - lastRender >= (isActive ? 1000 / 60 : mobile ? 1000 / 20 : 1000 / 30) - 2;
    if (dt > 0) governor.observeCadence(dt * 1000);
    if (due) {
      const frameMs = lastRender ? now - lastRender : 16.7;
      lastRender = now;
      if (isActive && bridge.getSnapshot().phase === "playing") {
        governor.sample(frameMs, Math.min(frameMs / 1000, 0.25), built.gpuMs());
        built.setQuality(governor.quality);
      }
      if (bridge.getSnapshot().phase !== "playing") {
        const next = governor.dpr(baseDpr);
        if (next !== dpr) { dpr = next; built.setSize(width, height, dpr); }
      }
      msEma = msEma ? msEma + (frameMs - msEma) * 0.08 : frameMs;
      fpsEma = 1000 / Math.max(1, msEma);
      stats.fps = fpsEma;
      stats.frameMs = msEma;
      stats.quality = governor.quality;
      stats.dpr = dpr;
      stats.tier = isActive ? "active" : "idle";
      draw(Math.min(.1,frameMs/1000));
      options.onFrame?.(stats);
    }
    frame = requestAnimationFrame(loop);
  }

  function schedule() {
    if (!frame && !document.hidden && !destroyed && !contextLost && inView && !frozen() && !reduced()) {
      previous = 0;
      lastRender = 0;
      frame = requestAnimationFrame(loop);
    }
  }

  const captionTimer=window.setInterval(()=>{
    if(reduced() && !document.hidden && !frozen())updateCaption(bridge.getSnapshot(),performance.now());
  },500);

  // ---- bridge events
  const unsubscribe = [
    bridge.subscribe("phase", () => schedule()),
    bridge.subscribe("seek", (s) => {
      presence.seek();
      layerEnvelopes.seek(s.positionSec);
      markerHit=null; peakEventAt=-1; snapStoryPose=true;
      if(story?.peakAt!==undefined && s.positionSec>=story.peakAt)peakFired=true;
      suppressUntil=story?markerState(story,s.positionSec).next?.at ?? -1:-1;
      rippleAge = -1;
      seekBoost = 1.3;
      disturb = 0;
      lastPos = s.positionSec;
      if (reduced() && !frozen()) updateCaption(s,performance.now());
      schedule();
    }),
    bridge.subscribe("itemchange", (s) => {
      presence.seek();
      layerEnvelopes.seek(s.positionSec);
      instrumentLayers=null;
      tempo = tempoProfile(bridge.getItemMeta()?.bpm);
      u.uRipple.value.w = params.rippleSeconds * tempo.rippleScale;
      applySeed(s.itemId);
      macroFor = null;
      markerHit=null; snapStoryPose=true; peakFired=false;peakEventAt=-1;
      lastPos = s.positionSec;
      rippleAge = -1;
      if (isListeningSurface(bridge.getSnapshot().ui,bridge.getSnapshot().route)) void loadStory(s.itemId);
      schedule();
    }),
    bridge.subscribe("ui", () => {
      if (isListeningSurface(bridge.getSnapshot().ui,bridge.getSnapshot().route)) void loadStory(bridge.getSnapshot().itemId);
      else { caption.classList.remove("is-visible"); captionKey=""; }
      if (reduced()) updateCaption(bridge.getSnapshot(),performance.now());
      schedule();
    }),
    bridge.subscribe("route", (s) => {
      // Paused animation: never move the scene; apply the pose on resume.
      if (frozen()) return;
      if (reduced()) { if (!isListeningSurface(s.ui,s.route)) snapPose(s.route); }
      else glideTo(s.route, performance.now());
      if (reduced() && !isListeningSurface(s.ui,s.route)) renderNow();
      schedule();
    }),
    bridge.subscribe("motionprefs", (s) => {
      controls();
      if (s.userPausedAnimation) {
        cancelAnimationFrame(frame);
        frame = 0;
        previous = 0;
        stats.tier = "frozen";
      } else if (poseStart >= 0) {
        glideTo(s.route, performance.now());
      }
      if (!s.userPausedAnimation && !s.reducedMotion && s.route !== poseRoute)
        glideTo(s.route, performance.now());
      if (s.reducedMotion && !s.userPausedAnimation) renderNow();
      schedule();
    }),
    bridge.subscribe("exclusions", () => {
      updateExclusions();
      if (reduced() && !frozen()) renderNow();
    }),
  ];

  const refreshMusicData=async () => {await loadStory(bridge.getSnapshot().itemId,true);};
  const onMusicData=(event:Event) => {
    const id=(event as CustomEvent<{id:string}>).detail?.id;
    if(id) {storyCache.delete(id);layerCache.delete(id);}
    if(id===bridge.getSnapshot().itemId)void refreshMusicData();
  };
  if(import.meta.env.DEV)addEventListener('stage:musicdata',onMusicData);

  // Footer/menu toggle labels (the bridge owns the persisted preference).
  const controls = () => {
    const s = bridge.getSnapshot();
    document.querySelectorAll<HTMLButtonElement>(".motion-toggle").forEach((button) => {
      button.setAttribute("aria-pressed", String(s.userPausedAnimation));
      const label = button.querySelector(".motion-label");
      const text = s.reducedMotion
        ? "Reduced motion"
        : s.userPausedAnimation
          ? "Resume background motion"
          : "Pause background motion";
      if (label) label.textContent = text;
      else button.textContent = text;
      button.disabled = s.reducedMotion;
    });
  };
  const onToggle = (event: Event) => {
    if (!(event.target as Element).closest?.(".motion-toggle")) return;
    if (bridge.getSnapshot().reducedMotion) return;
    try {
      const next = localStorage.getItem("scene-paused") !== "true";
      localStorage.setItem("scene-paused", String(next));
    } catch {}
    // The bridge reads the preference in a microtask and emits motionprefs.
  };
  document.addEventListener("click", onToggle, true);
  document.addEventListener("astro:page-load", controls);
  controls();

  const onVisibility = () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
    } else {
      governor.reset();
      schedule();
    }
  };
  document.addEventListener("visibilitychange", onVisibility);
  addEventListener("resize", resize);
  const onLost = (event: Event) => {
    event.preventDefault();
    contextLost = true;
    host.classList.remove("is-ready");
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const onRestored = () => {
    contextLost = false;
    resize();
    if (frozen()) draw();
    host.classList.add("is-ready");
    schedule();
  };
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView) schedule();
    else { cancelAnimationFrame(frame); frame = 0; previous = 0; }
  });
  observer.observe(host);
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  // ---- first frame: warm shaders, render, then swap the poster
  width = Math.max(1, innerWidth);
  height = Math.max(1, innerHeight);
  built.setSize(width, height, dpr);
  snapPose(bridge.getSnapshot().route);
  updateExclusions();
  built.setQuality(1);
  try {
    await built.compile();
  } catch {}
  step(performance.now(), 0);
  if (reduced()) renderNow();
  else draw();
  requestAnimationFrame(() => {
    host.classList.add("is-ready");
    host.dataset.renderer = "webgl";
    host.dataset.variant = variant;
    (window as unknown as { __stageReady?: boolean }).__stageReady = true;
  });
  schedule();

  return {
    journeyInfo() {
      if(!story || storyItem!==bridge.getSnapshot().itemId)return null;
      const position=bridge.getSnapshot().positionSec,state=journeyAt(story,position);
      if(!state)return null;
      return {value:markerState(story,position).dropped?Math.min(.06,state.amount):state.amount,peakAt:story.peakAt??null,ending:state.ending};
    },
    markerInfo() {
      if(!story || storyItem!==bridge.getSnapshot().itemId) return null;
      const pos=bridge.getSnapshot().positionSec;
      const next=markerState(story,pos).next;
      return {next,countdown:next?Math.max(0,next.at-pos):0};
    },
    setVariant(v) {
      variant = v;
      params = { ...VARIANTS[v].params };
      applyParams();
      host.dataset.variant = v;
      renderNow();
      schedule();
    },
    setParam(key, value) {
      params[key] = value;
      applyParams();
      if (reduced() && !frozen()) renderNow();
    },
    params: () => params,
    refreshMusicData,
    setSeed(seed) {
      seedOverride = seed;
      applySeed(bridge.getSnapshot().itemId);
      schedule();
    },
    renderNow,
    inspect: import.meta.env.DEV ? () => ({
      tempo: { ...tempo },
      breath, high,
      twinkleRate: 1.1 + (tempo.twinkleRate - 1.1) * env.coupling,
      sparkle: u.uSparkle.value / params.sparkle,
      rippleSeconds: u.uRipple.value.w,
      palette: [u.uAccent.value.getHexString(), u.uAccent2.value.getHexString()],
      light: u.uLightDir.value.toArray(),
      rim: u.uRimGain.value,
      atmosphere: u.uAtmoThick.value,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
    }) : undefined,
    destroy() {
      destroyed = true;
      storyRequest++;
      if(import.meta.env.DEV)removeEventListener('stage:musicdata',onMusicData);
      caption.remove();
      clearInterval(captionTimer);
      observer.disconnect();
      cancelAnimationFrame(frame);
      unsubscribe.forEach((off) => off());
      document.removeEventListener("click", onToggle, true);
      document.removeEventListener("astro:page-load", controls);
      document.removeEventListener("visibilitychange", onVisibility);
      removeEventListener("resize", resize);
      removeEventListener("pointermove", onPointer);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      built.dispose();
      renderer.dispose();
      active = null;
    },
  };
}
