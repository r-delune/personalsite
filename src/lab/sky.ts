import {bindAlbumTuning} from './album-tuning';
import { mountDirectorPanel } from './director-panel';
import { MOODS, MOOD_NAMES, isMixMood } from "../components/stage/moods";
// /sky (dev only): the background scene full-screen with the real player,
// every song and mix, a live readout of what the scene receives, and a
// one-click analysis that writes a visual score for each song.
import tracks from "../fixtures/playable-tracks.json";
import mixData from "../fixtures/mixes.json";
// Client-safe projection: catalogue.ts also imports server-only astro:content.
const base = import.meta.env.PUBLIC_MIX_MEDIA_BASE?.replace(/\/$/, "") || "";
const mixes = mixData.map(m => ({ ...m, artwork:m.cover, scoreUrl:m.score,
  href:`/mixes/${m.slug}`, src:m.filename && base ? `${base}/${base.endsWith("/__local-media")?m.filename:m.streamFilename||m.filename}` : "" }));
import { $player, bindPlayback, getMedia, pause, playTrack, registerDevMedia, seek, type MediaItem } from "../lib/player";
import { stageBridge, stageWriter } from "../lib/stage-bridge";
import { initStage, type StageController } from "../components/stage/runtime";
import { analyse } from "./analyse";

type Mode = "storyboard" | "browse";
const q = new URLSearchParams(location.search);
let forceHome = q.get("home") === "1";
let mode: Mode = q.get("mode") === "browse" ? "browse" : "storyboard";

for (const m of mixes)
  if (m.src)
    registerDevMedia({
      id: m.id, kind: "mix", title: m.title, artist: "Roam", src: m.src, duration: m.duration,
      artwork: m.artwork, href: m.href, scoreUrl: m.scoreUrl, tracklist: m.tracklist,
      boundariesSec: m.tracklist.map((c) => c.at),
    });
const order: string[] = [...tracks.map((t) => t.id), ...mixes.filter((m) => m.src).map((m) => m.id)];

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text = "") => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text) node.textContent = text;
  return node;
};
const mmss = (s: number) => {
  s = Math.max(0, Math.round(s));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
};

function applyMode() {
  const ui=forceHome ? "listen" : mode === "storyboard" ? "storyboard" : "browse";
  document.documentElement.dataset.ui = ui;
  stageWriter.ui(ui);
  stageWriter.route("home");
  const url = new URL(location.href);
  url.searchParams.set("mode", mode);
  if(forceHome)url.searchParams.set("home","1");else url.searchParams.delete("home");
  history.replaceState(null, "", url);
}

// ---- panel
const root = document.getElementById("sky")!;
const panel = el("section", { class: "sky-panel", "aria-label": "Sky controls" });
const head = el("div", { class: "sky-head" });
head.append(el("strong", {}, "Sky"));
const now = el("div", { class: "sky-now" }, "Pick a song");
const progress = el("div", { class: "sky-progress", title: "Click to seek" });
const progressBar = el("b");
progress.append(progressBar);
progress.addEventListener("click", (e) => {
  const d = $player.get().duration;
  if (!d) return;
  const r = progress.getBoundingClientRect();
  seek(((e.clientX - r.left) / r.width) * d);
});
const timeLine = el("div", { class: "sky-note" }, "");
const playBtn = el("button", {}, "Play");
const prevBtn = el("button", { title: "Previous (←)" }, "◀︎");
const nextBtn = el("button", { title: "Next (→)" }, "▶︎");
const modeSel = el("select", { title: "Camera" }) as HTMLSelectElement;
for (const [v, label] of [["storyboard", "Storyboard camera"], ["browse", "Browse (neutral)"]]) modeSel.append(el("option", { value: v }, label));
modeSel.value = mode;
modeSel.addEventListener("change", () => { mode = modeSel.value as Mode; applyMode(); });
const homeToggle=el("input", {type:"checkbox",id:"sky-home"}) as HTMLInputElement;
homeToggle.checked=forceHome;
homeToggle.addEventListener("change",()=>{forceHome=homeToggle.checked;applyMode();});
const homeLabel=el("label",{for:"sky-home",class:"sky-row"},"");
homeLabel.append(homeToggle,document.createTextNode("Force home listening"));
const transport = el("div", { class: "sky-row" });
transport.append(prevBtn, playBtn, nextBtn, modeSel);

const meters = el("div", { class: "sky-meters" });
const bars: Record<string, HTMLElement> = {};
for (const name of ["energy", "low", "mid", "high", "playing", "journey"]) {
  const b = el("b");
  const track = el("i");
  track.append(b);
  meters.append(el("span", {}, name), track);
  bars[name] = b;
}
const perfLine = el("div", { class: "sky-note", id:"sky-performance" }, "Warming scene…");
let controller: StageController | null = null;
const moodSelect=el("select",{"aria-label":"Mix mood"}) as HTMLSelectElement;
moodSelect.append(el("option",{value:"auto"},"Mix mood · automatic"));
for(const name of MOOD_NAMES)moodSelect.append(el("option",{value:name},MOODS[name].label));
moodSelect.value=isMixMood(q.get("mood"))?q.get("mood")!:"auto";
moodSelect.addEventListener("change",()=>{
  controller?.setMood(isMixMood(moodSelect.value)?moodSelect.value:null);
  const url=new URL(location.href);if(moodSelect.value==='auto')url.searchParams.delete('mood');else url.searchParams.set('mood',moodSelect.value);
  history.replaceState(null,'',url);
});
const moodNote=el("div",{class:"sky-note"},"Moods apply to mixes; releases retain their own tuning.");
const journeyLine=el("div",{class:"sky-note",id:"sky-journey"},"Journey —");
const markerLine = el("div", {class:"sky-note",id:"sky-next-marker"}, "Next marker: —");
const dataLine = el("div", { class: "sky-note" }, "");
const analyseBtn = el("button", {}, "Analyse songs");
const analyseNote = el("span", { class: "sky-note" }, "");
const analyseRow = el("div", { class: "sky-row" });
analyseRow.append(analyseBtn, analyseNote);

const list = el("ul", { class: "sky-list" });
const rows = new Map<string, HTMLButtonElement>();
function renderList() {
  list.replaceChildren();
  rows.clear();
  let group = "";
  for (const id of order) {
    const m = getMedia(id);
    if (!m) continue;
    const g = m.kind === "mix" ? "MIXES" : "SONGS";
    if (g !== group) { list.append(el("li", { class: "group" }, g)); group = g; }
    const b = el("button") as HTMLButtonElement;
    const meta = el("span", { class: "meta" });
    const bits = [m.bpm ? `${m.bpm} bpm` : "", mmss(m.duration)].filter(Boolean).join(" · ");
    meta.append(document.createTextNode(bits + " "));
    if (m.scoreUrl) meta.append(el("span", { class: "scored", title: "Has a visual score" }, "●"));
    b.append(el("span", {}, m.title), meta);
    b.addEventListener("click", () => void playTrack(id, 0));
    const li = el("li");
    li.append(b);
    list.append(li);
    rows.set(id, b);
  }
  markCurrent();
}
function markCurrent() {
  const id = $player.get().id;
  for (const [k, b] of rows) b.setAttribute("aria-current", String(k === id));
}

panel.append(head, now, progress, timeLine, transport, homeLabel, moodSelect, moodNote, meters, journeyLine, markerLine, dataLine, perfLine, analyseRow, list);
root.append(panel);
if(location.pathname!=='/lab/weather')mountDirectorPanel(panel,()=>controller,()=>$player.get().time);

// ---- transport
const step = (dir: number) => {
  const i = order.indexOf($player.get().id);
  const target = order[(i < 0 ? 0 : i + dir + order.length) % order.length];
  void playTrack(target, 0);
};
const togglePlay = () => {
  const s = $player.get();
  if (!s.id) return void playTrack(order[0], 0);
  if (s.playing || s.pending) pause();
  else void playTrack(s.id);
};
playBtn.addEventListener("click", togglePlay);
prevBtn.addEventListener("click", () => step(-1));
nextBtn.addEventListener("click", () => step(1));
$player.subscribe((s) => {
  const m = getMedia(s.id);
  moodSelect.disabled=m?.kind!=="mix";
  now.textContent = m ? `${m.title}` : "Pick a song";
  playBtn.textContent = s.playing || s.pending ? "Pause" : "Play";
  markCurrent();
  if (m) {
    const parts = [
      m.scoreUrl ? "visual score ✓" : "no score: tempo only",
      m.bpm ? `${m.bpm} bpm` : "",
      m.boundariesSec?.length ? `${m.boundariesSec.length} sections` : "",
    ].filter(Boolean);
    dataLine.textContent = parts.join(" · ");
  }
});

// ---- keyboard and auto-hide
let hidden = false, idleTimer = 0;
const setHidden = (v: boolean) => { hidden = v; document.body.classList.toggle("ui-hidden", v); };
addEventListener("keydown", (e) => {
  if ((e.target as Element).closest("select,input")) return;
  if (e.code === "Space") { e.preventDefault(); togglePlay(); }
  else if (e.key === "ArrowRight") step(1);
  else if (e.key === "ArrowLeft") step(-1);
  else if (e.key.toLowerCase() === "h") setHidden(!hidden);
  else if (e.key.toLowerCase() === "f") void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
});
addEventListener("pointermove", () => {
  if (hidden && document.body.classList.contains("auto-hidden")) {
    document.body.classList.remove("auto-hidden");
    setHidden(false);
  }
  clearTimeout(idleTimer);
  idleTimer = window.setTimeout(() => {
    if ($player.get().playing && !hidden) { document.body.classList.add("auto-hidden"); setHidden(true); }
  }, 4000);
});

// ---- analysis: the dev server proxies the audio host; scores land in public/data/tracks
analyseBtn.addEventListener("click", async () => {
  const todo = tracks.filter((t) => !getMedia(t.id)?.scoreUrl);
  if (!todo.length) { analyseNote.textContent = "All songs have scores."; return; }
  analyseBtn.disabled = true;
  let done = 0, failed = 0;
  for (const t of todo) {
    analyseNote.textContent = `${done + failed + 1}/${todo.length} ${t.title}…`;
    try {
      const res = await fetch(`/__lab/audio?u=${encodeURIComponent(t.src)}`);
      if (!res.ok) throw new Error(`audio ${res.status}`);
      const score = await analyse(await res.arrayBuffer());
      const saved = await fetch(`/__lab/score/${t.id}`, { method: "POST", body: JSON.stringify(score) });
      if (!saved.ok) throw new Error(`save ${saved.status}`);
      const m = getMedia(t.id) as MediaItem;
      registerDevMedia({ ...m, scoreUrl: `/data/tracks/${t.id}.score.json` });
      done++;
    } catch (error) {
      console.warn("Score failed", t.title, error);
      failed++;
    }
    renderList();
  }
  const index = await fetch("/__lab/score-index", { method: "POST" }).then((r) => r.json()).catch(() => null);
  analyseNote.textContent = `${done} scored${failed ? `, ${failed} failed (see console)` : ""}${index ? ` · ${index.linked}/${index.total} linked` : ""}`;
  analyseBtn.disabled = false;
});

// ---- frame loop for the readout
function tick() {
  const f = stageBridge.getFeatures();
  for (const [k, b] of Object.entries(bars)) if(k!=="journey") b.style.transform = `scaleX(${Math.max(0, Math.min(1, (f as Record<string, number>)[k] ?? 0))})`;
  const journey=controller?.journeyInfo();
  bars.journey.style.transform=`scaleX(${journey?.value ?? 0})`;
  journeyLine.textContent=journey?`Journey ${(journey.value*100).toFixed(0)}% · peak ${journey.peakAt===null?'—':mmss(journey.peakAt)}${journey.ending>0?' · resolving':''}`:'Journey —';
  const marker=controller?.markerInfo();
  markerLine.textContent=marker?.next
    ? `Next ${mmss(marker.next.time)} · ${marker.next.kind} · ${marker.countdown.toFixed(1)}s · ${marker.next.source}${marker.next.minor?' (minor)':''}`
    : 'Next marker: —';
  const s = $player.get();
  progressBar.style.transform = `scaleX(${s.duration ? s.time / s.duration : 0})`;
  timeLine.textContent = s.id ? `${mmss(s.time)} / ${mmss(s.duration)} · ${s.phase}` : "";
  requestAnimationFrame(tick);
}

async function main() {
  bindPlayback();
  applyMode();
  renderList();
  controller = await initStage({ host: document.getElementById("stage")!, onFrame: (s) => {
    perfLine.textContent=`${s.fps.toFixed(1)} fps · GPU ${s.gpuMs===null?"unavailable":s.gpuMs.toFixed(2)+" ms"} · DPR ${s.dpr} · ${s.particles.toLocaleString()} points · ${s.tier}`;
  } });
  const reviewId=q.get('item'),reviewAt=Math.max(0,Number(q.get('t'))||0);
  if(reviewId&&order.includes(reviewId)){
    const reviewButton=el('button',{},`Audition ${getMedia(reviewId)?.title??reviewId} from ${mmss(reviewAt)}`);
    reviewButton.onclick=()=>void playTrack(reviewId,reviewAt);panel.prepend(reviewButton);
  }
  if(controller)void bindAlbumTuning(panel,controller);
  requestAnimationFrame(tick);
  Object.assign(window, { __sky: { controller, playTrack, pause, order, state: () => $player.get(), media: getMedia } });
}
void main();

// Inscription diagnostics use the production placement and existing dust pass.
const inscriptionRow=el("div",{class:"sky-row"});
const inscriptionInput=el("input",{"aria-label":"Inscription text",value:"Ehten",maxlength:"57"}) as HTMLInputElement;
const inscriptionCount=el("select",{"aria-label":"Inscription cohort size"}) as HTMLSelectElement;
for(const n of [6144,3072,2048])inscriptionCount.append(el("option",{value:String(n)},String(n)));
const inscriptionAssembly=el("input",{type:"number",min:"1.6",max:"2.4",step:".2",value:"2.2","aria-label":"Assembly seconds"}) as HTMLInputElement;
inscriptionAssembly.style.width="50px";
const inscriptionDebug=el("input",{type:"checkbox","aria-label":"Placement debug"}) as HTMLInputElement;
const inscriptionButton=el("button",{},"Inscribe");
inscriptionButton.addEventListener("click",()=>void controller?.inscribe(inscriptionInput.value,{cohort:Number(inscriptionCount.value),assembly:Number(inscriptionAssembly.value),debug:inscriptionDebug.checked}));
inscriptionRow.append(inscriptionInput,inscriptionButton,inscriptionCount,inscriptionAssembly,inscriptionDebug);
panel.insertBefore(inscriptionRow,panel.lastElementChild);
