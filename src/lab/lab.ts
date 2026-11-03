import mixes from "../fixtures/mixes.json";
// /lab (dev only): replays a mix's visual score through a real bridge
// instance, with transport, state switches, live parameters, a frame-time
// HUD and a timeline strip. Never imported by production pages.
import { createStageBridge, type PlaybackPhase, type RoutePose } from "../lib/stage-bridge";
import { initStage, type StageController, type StageStats } from "../components/stage/runtime";
import { macroEnvelope, routeGroup, scoreMatchesDuration } from "../components/stage/coupling";
import { PARAM_RANGES, VARIANTS, variantFromString, type SceneParams, type VariantId } from "../components/stage/params";

const mix = mixes.find((m) => m.id === "mix:roam-mix-2026")!;
const SCORE_URL = mix.score!;
const AUDIO_URL = "/__local-media/ROAM_MIX_2026.mp3";
const ITEM_ID = "mix:roam-mix-2026";
const chapters = mixes.find((m) => m.id === ITEM_ID)?.tracklist ?? [];
const ROUTES: RoutePose[] = ["home", "music", "release", "mixes", "mix", "work", "writing", "post", "about", "other"];
const PHASES: (PlaybackPhase | "auto")[] = ["auto", "idle", "loading", "playing", "buffering", "paused", "ended", "error"];

const q = new URLSearchParams(location.search);
const posterMode = q.has("poster");
const writer = createStageBridge();
let followingApp = false;
let liveBridge: import("../lib/stage-bridge").StageBridge | null = null;
const source = () => followingApp && liveBridge ? liveBridge : writer.bridge;
// Proxy reads: the renderer never sees app writers, even in the lab.
const labBridge: import("../lib/stage-bridge").StageBridge = {
  getSnapshot: () => source().getSnapshot(),
  getFeatures: () => source().getFeatures(),
  getItemMeta: () => source().getItemMeta(),
  getScoreWindow: (a, b) => source().getScoreWindow(a, b),
  getExclusionRects: () => source().getExclusionRects(),
  subscribe: (event, cb) => {
    const off = writer.bridge.subscribe(event, (s) => { if (!followingApp) cb(s); });
    let offLive: (() => void) | undefined;
    void import("../lib/stage-bridge").then(({ stageBridge, bindStageBridge }) => {
      bindStageBridge();
      liveBridge = stageBridge;
      offLive = stageBridge.subscribe(event, (s) => { if (followingApp) cb(s); });
    });
    return () => { off(); offLive?.(); };
  },
};
const state = {
  playing: false,
  pos: Number(q.get("t")) || 0,
  speed: Number(q.get("speed")) || 1,
  duration: mix.duration,
  phase: (q.get("phase") as PlaybackPhase | "auto") || "auto",
  scored: q.get("score") !== "0",
  realAudio: false,
  mock: !posterMode && q.get("mock") !== "0",
};
let controller: StageController | null = null;
let score: { rateHz: number; duration: number; data: Record<string, number[]>; boundaries: number[] } | null = null;
let macro: Float32Array | null = null;
let engine: typeof import("../lib/player") | null = null;
let audioError = "";
let refreshPanel = () => {};
async function enableRealAudio(enabled: boolean) {
  if (!enabled) { state.realAudio=followingApp=false; engine?.pause(); return; }
  const response=await fetch(AUDIO_URL,{method:"HEAD"});
  if(!response.ok)throw new Error("Local mix audio is unavailable. The silent preview still works; use Sky to listen to your published tracks.");
  engine = await import("../lib/player");
  engine.registerDevMedia({
    id: ITEM_ID, kind: "mix", title: "ROAM MIX 2026", artist: "Roam",
    src: AUDIO_URL, duration: state.duration, artwork: "/artwork/mixes/roam-mix-2026.svg", href: "/mixes/roam-mix-2026",
    scoreUrl: SCORE_URL, boundariesSec: chapters.map((c) => c.at), tracklist: chapters,
  });
  engine.bindPlayback();
  state.realAudio=followingApp=true;
  state.speed=1;
  audioError="";
  if (state.playing) await engine.playTrack(ITEM_ID, state.pos);
}
function realPlay() {
  if (!engine) return;
  if (state.playing) void engine.playTrack(ITEM_ID, state.pos);
  else engine.pause();
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text = "") => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text) node.textContent = text;
  return node;
};

function setItem() {
  writer.item(state.scored ? ITEM_ID : `${ITEM_ID}#unscored`, "mix", state.duration, {
    itemKind: "mix",
    itemId: ITEM_ID,
    durationSec: state.duration,
    peaksUrl: null,
    scoreUrl: state.scored ? SCORE_URL : null,
    boundariesSec: chapters.map((c) => c.at),
    bpm: null,
    beatStartAtSec: null,
  });
}
function phaseNow(): PlaybackPhase {
  if (state.realAudio && liveBridge) return liveBridge.getSnapshot().phase;
  if (state.phase !== "auto") return state.phase;
  if (state.pos >= state.duration) return "ended";
  return state.playing ? "playing" : state.pos > 0 ? "paused" : "idle";
}
function seek(to: number) {
  state.pos = Math.min(state.duration, Math.max(0, to));
  if (state.realAudio) engine?.seek(state.pos);
  writer.seek(state.pos);
}

// ---- mock page content, so exclusion falloff can be judged in the lab
const mock = el("div", { class: "lab-mock" });
function layoutMock(route: RoutePose) {
  mock.replaceChildren();
  if (!state.mock) return;
  const w = innerWidth,
    small = w < 768;
  const box = (x: number, y: number, bw: number, bh: number, label: string) => {
    const b = el("div", { class: "lab-mock-box", "data-stage-exclude": "" }, label);
    Object.assign(b.style, { left: `${x}px`, top: `${y}px`, width: `${bw}px`, height: `${bh}px` });
    mock.append(b);
  };
  const g = routeGroup(route);
  const left = small ? 16 : Math.max(180, w * 0.14);
  const col = small ? w - 32 : Math.min(760, w * 0.5);
  if (!small) box(32, 120, 120, 200, "Layout guide · navigation");
  box(left, small ? 96 : 130, col, small ? 120 : 110, "Layout guide · title");
  if (g === "home") box(left, small ? 236 : 270, col * 0.8, small ? 160 : 150, "Layout guide · introduction");
  if (g === "listen") box(left, small ? 236 : 270, small ? col : Math.min(1080, w * 0.62), small ? 380 : 300, "release grid");
  if (g === "mixes") {
    box(left, small ? 236 : 270, small ? col : Math.min(1120, w * 0.64), small ? 300 : 260, "rows + scrubber");
    box(left, small ? 560 : 560, small ? col : Math.min(1120, w * 0.64), small ? 160 : 150, "tracklist");
  }
  if (g === "read") box(left, small ? 236 : 270, col, small ? 480 : 420, "text column");
  box(small ? 8 : left, innerHeight - (small ? 72 : 76), small ? w - 16 : Math.min(1120, w - left - 40), small ? 60 : 56, "player");
  requestAnimationFrame(() => writer.exclusions(Array.from(mock.querySelectorAll("[data-stage-exclude]"))));
}

// ---- timeline strip
const strip = el("canvas", { class: "lab-strip", height: "72", tabindex:"0", role:"slider", "aria-label":"Score timeline", "aria-valuemin":"0", "aria-valuemax":String(state.duration) }) as HTMLCanvasElement;
const stripBack = document.createElement("canvas");
let stripDirty = true;
function drawStrip() {
  const ctx = strip.getContext("2d");
  if (!ctx) return;
  const w = Math.round(strip.clientWidth * devicePixelRatio), h = Math.round(72 * devicePixelRatio);
  if (strip.width !== w || strip.height !== h) { strip.width = w; strip.height = h; stripDirty = true; }
  if (!stripDirty) {
    ctx.drawImage(stripBack, 0, 0);
    ctx.fillStyle = "#eae9e5";
    ctx.fillRect((state.pos / state.duration) * w - devicePixelRatio, 0, 2 * devicePixelRatio, h);
    return;
  }
  stripBack.width = w; stripBack.height = h;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "rgba(11,12,14,.85)";
  ctx.fillRect(0, 0, w, h);
  if (score) {
    const bands: [string, string][] = [["energy", "rgba(234,233,229,.7)"], ["low", "rgba(169,197,229,.35)"], ["mid", "rgba(160,128,181,.35)"], ["high", "rgba(234,233,229,.25)"]];
    for (const [band, colour] of bands) {
      const data = score.data[band];
      ctx.strokeStyle = colour;
      ctx.beginPath();
      for (let x = 0; x < w; x++) {
        const v = data[Math.floor((x / w) * (data.length - 1))] / 255;
        const y = h - 4 - v * (h - 8);
        x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
    if (macro) {
      ctx.strokeStyle = "#a9c5e5";
      ctx.lineWidth = 2 * devicePixelRatio;
      ctx.beginPath();
      for (let x = 0; x < w; x++) {
        const v = macro[Math.floor((x / w) * (macro.length - 1))];
        const y = h - 4 - v * (h - 8);
        x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
      ctx.lineWidth = 1;
    }
    ctx.fillStyle = "rgba(160,128,181,.9)";
    for (const b of score.boundaries) ctx.fillRect((b / state.duration) * w, 0, devicePixelRatio, h);
  }
  for (const chapter of chapters) {
    const x = chapter.at / state.duration * w;
    ctx.fillStyle = "#eae9e5";
    ctx.fillText(chapter.title, x + 4, 12 * devicePixelRatio);
  }
  stripBack.getContext("2d")!.drawImage(strip, 0, 0);
  stripDirty = false;
  ctx.fillStyle = "#eae9e5";
  ctx.fillRect((state.pos / state.duration) * w - devicePixelRatio, 0, 2 * devicePixelRatio, h);
}
let dragging = false;
const stripSeek = (e: PointerEvent) => seek((e.offsetX / strip.clientWidth) * state.duration);
strip.addEventListener("pointerdown", (e) => {
  dragging = true;
  strip.setPointerCapture(e.pointerId);
  stripSeek(e);
});
strip.addEventListener("pointermove", (e) => dragging && stripSeek(e));
strip.addEventListener("pointerup", () => (dragging = false));
strip.addEventListener("pointercancel", () => (dragging = false));
strip.addEventListener("keydown",e=>{
  if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
  e.preventDefault();
  seek(e.key==="Home"?0:e.key==="End"?state.duration:state.pos+(e.key==="ArrowRight"?1:-1)*(e.shiftKey?30:5));
});

// ---- panel
const hud = el("pre", { class: "lab-hud" });
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
let lastStats: StageStats | null = null;
function onStats(s: StageStats) {
  lastStats = s;
  if (state.realAudio && score && liveBridge && !scoreMatchesDuration(score.duration, liveBridge.getSnapshot().durationSec))
    audioError = "The local audio does not match this score; score-driven motion is disabled.";
  else if(state.realAudio) audioError = "";
  hud.textContent =
    `${fmt(state.pos)} / ${fmt(state.duration)}  ×${state.speed}  ${phaseNow()}\n` +
    `${s.fps.toFixed(0)} fps  ${s.frameMs.toFixed(1)} ms  q ${s.quality.toFixed(2)}  dpr ${s.dpr}  ${s.tier}\n` +
    `score ${s.scored ? "matched" : "off"}  colour ${s.colour.toFixed(2)}  coupling ${s.coupling.toFixed(2)}  breath ${s.breath.toFixed(2)}  arc ${s.arc.toFixed(2)}  rim ×${s.rim.toFixed(3)}` + (audioError ? `\n${audioError}` : "");
}

function select<T extends string>(label: string, options: readonly T[], value: T, on: (v: T) => void) {
  const wrap = el("label", {class:"lab-field"});
  wrap.append(el("span",{},label));
  const s = el("select",{"aria-label":label}) as HTMLSelectElement;
  for (const o of options) s.append(el("option", { value: o }, o));
  s.value = value;
  s.addEventListener("change", () => on(s.value as T));
  wrap.append(s);
  return wrap;
}
function toggle(label: string, value: boolean, on: (v: boolean) => void) {
  const wrap = el("label", {class:"lab-check"});
  wrap.append(el("span",{},label));
  const c = el("input", { type: "checkbox", "aria-label":label }) as HTMLInputElement;
  c.checked = value;
  c.addEventListener("change", () => on(c.checked));
  wrap.prepend(c);
  return wrap;
}

const PARAM_LABELS: Record<keyof SceneParams, string> = {
  driftSpeed:"Dust movement", spinSpeed:"Moon rotation", surfaceAlpha:"Surface brightness",
  rimAlpha:"Moon edge brightness", atmoIntensity:"Atmosphere brightness", atmoThickness:"Atmosphere width",
  dustAlpha:"Dust brightness", sparkle:"Shimmer", idleColour:"Colour at rest",
  breathDrift:"Energy → dust movement", breathRim:"Energy → moon edge", arcRim:"Build → moon edge",
  arcDensity:"Build → particle density", arcAtmo:"Build → atmosphere", highSparkle:"High notes → shimmer",
  highEdge:"High notes → atmosphere edge", lowRim:"Bass → moon edge", rippleStrength:"Ripple strength",
  rippleSeconds:"Ripple duration (seconds)", ringAlpha:"Debris ring brightness (B)", ringTurnsPerItem:"Ring turns per mix (B)",
  grain:"Film grain", vignette:"Darkened corners", exposure:"Overall brightness",
};
function buildPanel(root: HTMLElement) {
  const panel = el("aside", { class: "lab-panel", "aria-label":"Scene lab controls", "data-no-sky":"" });
  const links=el("nav",{class:"lab-links","aria-label":"Lab tools"});
  for(const [href,label] of [["/","← Site"],["/sky","Listen in Sky"],["/cues","Edit music cues"]])links.append(el("a",{href},label));
  const guide=el("div",{class:"lab-guide"});
  guide.append(el("p",{},"A silent preview for tuning how the scene looks. Changes here are temporary."));
  const steps=el("ol");
  for(const text of ["Play the preview, then drag the bottom timeline to jump through the mix.","Choose a look. Drag a slider or type a number to adjust it.","Layout guides show where page text sits. The dashed boxes are not text fields."])steps.append(el("li",{},text));
  guide.append(steps);
  const status=el("p",{class:"lab-note lab-status",role:"status"});
  const play = el("button", {type:"button"}, "Play preview");
  play.addEventListener("click", () => {
    if(state.pos>=state.duration)seek(0);
    state.playing = !state.playing;
    if (state.realAudio) realPlay();
    refreshPanel();
  });
  const start=el("button",{type:"button"},"Back to start");start.addEventListener("click",()=>seek(0));
  const transport=el("div",{class:"lab-actions"});transport.append(play,start);
  const position=el("input",{type:"range",min:"0",max:String(state.duration),step:"0.1","aria-label":"Preview position"}) as HTMLInputElement;
  position.addEventListener("input",()=>seek(Number(position.value)));
  const clock=el("output",{class:"lab-clock"});
  const positionLabel=el("label",{class:"lab-position"});positionLabel.append(el("span",{},"Position"),clock,position);
  const variant = variantFromString(q.get("visual"));
  let selectedVariant=variant, reduced=false, frozen=false;
  const sliders=el("div",{class:"lab-sliders"});
  const fillSliders=()=>{
    const openGroups=new Map(Array.from(sliders.querySelectorAll<HTMLDetailsElement>("details")).map(group=>[group.querySelector("summary")?.textContent,group.open]));
    sliders.replaceChildren();
    const values=controller?.params();
    if(!values){sliders.append(el("p",{class:"lab-note"},"Scene controls are loading…"));return;}
    const groups: [string,(keyof SceneParams)[],boolean][] = [
      ["Scene appearance",["driftSpeed","spinSpeed","surfaceAlpha","rimAlpha","atmoIntensity","atmoThickness","dustAlpha","sparkle"],true],
      ["Colour, ring & finish",["idleColour","ringAlpha","ringTurnsPerItem","grain","vignette","exposure"],false],
      ["Music response · advanced",["breathDrift","breathRim","arcRim","arcDensity","arcAtmo","highSparkle","highEdge","lowRim","rippleStrength","rippleSeconds"],false],
    ];
    for(const [title,keys,open] of groups){
      const group=el("details",{class:"lab-group"});group.open=openGroups.get(title) ?? open;group.append(el("summary",{},title));
      for(const key of keys){
        const [min,max,step]=PARAM_RANGES[key], label=PARAM_LABELS[key];
        const row=el("div",{class:"lab-param"});
        const id=`param-${key}`;
        const name=el("label",{for:id},label);
        const range=el("input",{type:"range",min:String(min),max:String(max),step:String(step),value:String(values[key]),"aria-label":`${label} slider`}) as HTMLInputElement;
        const number=el("input",{type:"number",id,min:String(min),max:String(max),step:String(step),value:String(values[key]),"aria-label":label}) as HTMLInputElement;
        const apply=(value:number,commit=false)=>{
          if(!Number.isFinite(value))return;
          const next=Number((min+Math.round((Math.min(max,Math.max(min,value))-min)/step)*step).toFixed(5));
          controller?.setParam(key,next);range.value=String(next);
          if(commit||document.activeElement!==number)number.value=String(next);
        };
        range.addEventListener("input",()=>apply(range.valueAsNumber));
        number.addEventListener("input",()=>apply(number.valueAsNumber));
        number.addEventListener("change",()=>apply(number.valueAsNumber,true));
        number.addEventListener("blur",()=>{
          if(Number.isFinite(number.valueAsNumber))apply(number.valueAsNumber,true);
          else number.value=String(controller?.params()[key] ?? values[key]);
        });
        number.addEventListener("keydown",e=>{if(e.key==="Enter"){apply(number.valueAsNumber,true);number.blur();}});
        row.append(name,range,number);group.append(row);
      }
      sliders.append(group);
    }
  };
  const speed=select("Preview speed",["1","2","5","10","20"] as const,String(state.speed) as "1",v=>{state.speed=Number(v);});
  const phase=select("Test playback state",PHASES,state.phase,v=>{state.phase=v;});
  const route=select("Page framing",ROUTES,writer.bridge.getSnapshot().route,v=>{writer.route(v);layoutMock(v);});
  const looks=select("Look",["a","b","c"] as const,variant,(v:VariantId)=>{
    selectedVariant=v;controller?.setVariant(v);fillSliders();
    const url=new URL(location.href);url.searchParams.set("visual",v);history.replaceState(null,"",url);
  });
  for(const option of looks.querySelectorAll("option"))option.textContent=VARIANTS[option.value as VariantId].name;
  const reset=el("button",{type:"button",class:"lab-reset"},"Reset this look");
  reset.addEventListener("click",()=>{controller?.setVariant(selectedVariant);controller?.setSeed(null);seedInput.value="";fillSliders();});
  const scoreControl=toggle("Use music score",state.scored,v=>{state.scored=v;setItem();});
  const reducedControl=toggle("Test reduced motion",false,v=>writer.motion((reduced=v),frozen));
  const frozenControl=toggle("Freeze scene",false,v=>writer.motion(reduced,(frozen=v)));
  const mockControl=toggle("Show page layout guides",state.mock,v=>{state.mock=v;layoutMock(writer.bridge.getSnapshot().route);});
  const advanced=el("details",{class:"lab-group"});advanced.append(el("summary",{},"Simulation & diagnostics"));
  const audioControl=toggle("Use local mix audio",false,v=>{
    void enableRealAudio(v).then(refreshPanel).catch(error=>{
      state.realAudio=followingApp=false;(audioControl.querySelector("input") as HTMLInputElement).checked=false;
      audioError=error instanceof Error?error.message:String(error);refreshPanel();
    });
  });
  const seed=el("label",{class:"lab-field"});seed.append(el("span",{},"Particle pattern seed"));
  const seedInput=el("input",{type:"number",value:q.get("seed")||"",placeholder:"Automatic","aria-label":"Particle pattern seed"}) as HTMLInputElement;
  seedInput.addEventListener("change",()=>controller?.setSeed(seedInput.value?Number(seedInput.value):null));seed.append(seedInput);
  advanced.append(phase,scoreControl,reducedControl,frozenControl,seed,audioControl,
    el("p",{class:"lab-note"},"Local audio requires the configured mix file. In audio mode, its native clock controls playback state and speed. Use Sky for your published tracks."),hud);
  panel.append(links,el("h1",{},"Scene lab"),guide,status,transport,positionLabel,speed,looks,route,mockControl,
    el("p",{class:"lab-note"},"Drag a slider or type a value. Reset restores this look’s defaults; reload clears your changes."),reset,sliders,advanced);
  const timeline=el("div",{class:"lab-timeline"});timeline.append(el("p",{},"Drag to scrub · violet marks: section changes · pale line: energy over the mix"),strip);
  root.append(panel,timeline,mock);
  refreshPanel=()=>{
    play.textContent=state.playing?"Pause preview":"Play preview";
    clock.textContent=`${fmt(state.pos)} / ${fmt(state.duration)}`;
    if(document.activeElement!==position)position.value=String(state.pos);
    position.max=String(state.duration);
    strip.setAttribute("aria-valuemax",String(state.duration));strip.setAttribute("aria-valuenow",String(Math.floor(state.pos)));
    strip.setAttribute("aria-valuetext",fmt(state.pos));
    for(const row of [speed,phase,route,scoreControl,reducedControl,frozenControl]){
      row.classList.toggle("is-disabled",state.realAudio);
      const input=row.querySelector<HTMLInputElement|HTMLSelectElement>("input,select");if(input)input.disabled=state.realAudio;
    }
    if(state.realAudio)(speed.querySelector("select") as HTMLSelectElement).value="1";
    const message=audioError||(state.realAudio&&liveBridge?.getSnapshot().phase==="error"?"Local audio could not play. Turn it off to return to silent preview.":frozen?"Scene frozen · unfreeze to see parameter changes":reduced?"Reduced-motion test · static preview":state.realAudio?"Local audio is on. Use the transport to play or pause.":controller?"Silent preview · no audio · changes are not saved":"Starting the scene…");
    if(status.textContent!==message)status.textContent=message;
  };
  return fillSliders;
}

async function main() {
  const root = document.getElementById("lab")!;
  document.body.classList.toggle("is-poster", posterMode);
  writer.position(() => state.pos);
  writer.route((q.get("route") as RoutePose) || (posterMode ? (q.get("poster") as RoutePose) : "home"));
  const fill = posterMode ? () => {} : buildPanel(root);
  setItem();
  void fetch(SCORE_URL)
    .then((r) => r.json())
    .then((s) => {
      score = s;
      state.duration = s.duration;
      macro = macroEnvelope(s.data.energy, s.rateHz);
      stripDirty = true;
    })
    .catch(() => {});
  controller = await initStage({
    host: document.getElementById("stage")!,
    bridge: labBridge,
    timeScale: () => (state.playing && !state.realAudio ? state.speed : 1),
    variant: variantFromString(q.get("visual")),
    still: posterMode,
    onFrame: posterMode ? undefined : onStats,
  });
  fill();
  refreshPanel();
  layoutMock(writer.bridge.getSnapshot().route);
  addEventListener("resize", () => layoutMock(writer.bridge.getSnapshot().route));
  if (q.has("play")) state.playing = true;
  let last = performance.now(), stripAt = 0;
  const tick = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (state.realAudio && liveBridge) {
      const live=liveBridge.getSnapshot();
      state.pos=live.positionSec;
      state.playing=["playing","loading","buffering"].includes(live.phase);
    }
    else if (state.playing) state.pos = Math.min(state.duration, state.pos + dt * state.speed);
    if (state.pos >= state.duration) state.playing = false;
    if (!state.realAudio) writer.transport(phaseNow(), state.pos, state.duration);
    if (!posterMode && now - stripAt >= 50) { drawStrip(); refreshPanel(); stripAt = now; }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  // Hooks for scripted recordings and posters.
  Object.assign(window, { __lab: { state, seek, writer, controller, stats: () => lastStats } });
}
void main();
