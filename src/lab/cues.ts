// /cues (dev only): automatic cues, adjustable by ear.
// Loads each item's generated storyboard markers as the starting draft, shows
// them on a timeline over the song's energy and instrument layers with a beat
// grid, and lets Brian move, retype, re-weight, add or remove cues while the
// real scene plays behind. Saved edits go to public/data/cues/<id>.json and
// the storyboards are rebuilt from them.
import tracks from "../fixtures/playable-tracks.json";
import mixData from "../fixtures/mixes.json";
import { $player, bindPlayback, getMedia, pause, playTrack, registerDevMedia, seek } from "../lib/player";
import { stageWriter } from "../lib/stage-bridge";
import { initStage } from "../components/stage/runtime";
import { analyseLayers, type Layers } from "./layers";
import { SIGNATURES, type Signature } from '../components/stage/signatures';

// ---- catalogue (client-safe; catalogue.ts imports server-only modules)
const base = import.meta.env.PUBLIC_MIX_MEDIA_BASE?.replace(/\/$/, "") || "";
const mixes = mixData
  .map((m) => ({
    ...m,
    src: m.filename && base ? `${base}/${base.endsWith("/__local-media") ? m.filename : m.streamFilename || m.filename}` : "",
  }))
  .filter((m) => m.src);
for (const m of mixes)
  registerDevMedia({
    id: m.id, kind: "mix", title: m.title, artist: "Roam", src: m.src, duration: m.duration,
    artwork: m.cover, href: `/mixes/${m.slug}`, scoreUrl: m.score ?? null,
    tracklist: m.tracklist as never, boundariesSec: (m.tracklist as { at: number }[]).map((c) => c.at),
  });
const items = [...tracks.map((t) => ({ id: t.id, kind: "track" as const })), ...mixes.map((m) => ({ id: m.id, kind: "mix" as const }))];
const safe = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, "-");

// ---- types
type Kind = "arrival" | "drop" | "shift" | "turn" | "peak";
const KINDS: Kind[] = ["arrival", "drop", "shift", "turn", "peak"];
const KIND_HELP: Record<Kind, string> = {
  arrival: "music comes in / gets bigger: bloom, colour up, camera opens",
  drop: "breakdown: camera in close, colour drains, dust slows",
  shift: "a different part takes over: its orbit lights, angle changes",
  turn: "small change: ripple and gentle angle change",
  peak: "the climax: the one big moment of the piece",
};
interface Cue { at: number; kind: Kind; strength: number; source: "auto" | "edited" }
interface Score { rateHz: number; duration: number; data: Record<string, number[]> }
type WorldOverrides = Record<string,number[]|"auto"|"off">;
interface Story {
  sections?: {start:number;end:number;surface?:number[]}[];
  signature?:Signature;
  bpm: number | null; beatStartAtSec: number | null; peakAt?: number | null;
  markers?: { at: number; time?: number; kind: string; strength: number; minor?: boolean }[];
}
interface Doc {
  surfaceWorlds?:WorldOverrides;
  signature?:Signature;signatureStrength?:number;
  id: string; title: string; duration: number;
  auto: Cue[]; cues: Cue[]; savedJson: string; hasSaved: boolean;
  score: Score | null; layers: Layers | null; story: Story | null;
  bpm: number | null; beatStart: number; beatSource: string;
}

// ---- helpers
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text = "") => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text) node.textContent = text;
  return node;
};
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mmss = (s: number, tenths = false) => {
  const neg = s < 0; s = Math.abs(s);
  const m = Math.floor(s / 60), r = s - m * 60;
  const sec = tenths ? r.toFixed(1).padStart(4, "0") : String(Math.floor(r)).padStart(2, "0");
  return `${neg ? "-" : ""}${m}:${sec}`;
};
const getJson = async <T,>(url: string): Promise<T | null> => {
  try {
    const r = await fetch(url, { cache: "no-store" });
    if (!r.ok || !(r.headers.get("content-type") || "").includes("json")) return null;
    return (await r.json()) as T;
  } catch { return null; }
};
const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const KIND_COLOUR = () => Object.fromEntries(KINDS.map((k) => [k, cssVar(`--${k}`)])) as Record<Kind, string>;

/** Energy-change guess for a new cue, using the same 8 s windows as the generator. */
function guessKind(doc: Doc, at: number): Kind {
  const e = doc.score?.data.energy;
  if (!e || !doc.score) return "turn";
  const hz = doc.score.rateHz, i = Math.round(at * hz), w = Math.round(8 * hz);
  const mean = (a: number, b: number) => {
    let s = 0, n = 0;
    for (let j = Math.max(0, a); j < Math.min(e.length, b); j++) { s += e[j]; n++; }
    return n ? s / n / 255 : 0;
  };
  const before = mean(i - w, i), after = mean(i, i + w);
  if (before < 0.04 && after >= 0.04) return "arrival";
  if (after > before * 1.25) return "arrival";
  if (after < before * 0.75) return "drop";
  return "turn";
}

// ---- state
const docs = new Map<string, Doc>();
let doc: Doc | null = null;
let selected = -1;
let dirtyDraw = true;

async function load(id: string): Promise<Doc> {
  const cached = docs.get(id);
  if (cached) return cached;
  const media = getMedia(id)!;
  const key = safe(id);
  const [story, saved, score, layers] = await Promise.all([
    getJson<Story>(`/data/storyboards/${key}.json`),
    getJson<{ version: 1; markers: Cue[];signature?:Signature;signatureStrength?:number;surfaceWorlds?:WorldOverrides }>(`/data/cues/${key}.json`),
    media.scoreUrl ? getJson<Score>(media.scoreUrl) : Promise.resolve(null),
    getJson<Layers>(`/data/layers/${key}.json`),
  ]);
  const auto: Cue[] = (story?.markers ?? [])
    .filter((m) => !m.minor && KINDS.includes(m.kind as Kind))
    .map((m) => ({ at: m.at, kind: m.kind as Kind, strength: Math.round(clamp(0.3 + m.strength * 2.5, 0.2, 1) * 100) / 100, source: "auto" as const }));
  if (story?.peakAt != null && !auto.some((c) => Math.abs(c.at - story.peakAt!) < 4))
    auto.push({ at: story.peakAt, kind: "peak", strength: 1, source: "auto" });
  auto.sort((a, b) => a.at - b.at);
  const useLayersBeat = layers?.beat?.bpm && layers.beat.confidence >= 0.4;
  const d: Doc = {
    id, title: media.title, duration: media.duration,
    auto, cues: (saved?.markers ?? auto).map((c) => ({ ...c })),
    surfaceWorlds:saved?.surfaceWorlds,signature:saved?.signature,signatureStrength:saved?.signatureStrength,
    savedJson: JSON.stringify({surfaceWorlds:saved?.surfaceWorlds,markers:saved?.markers??auto,signature:saved?.signature,signatureStrength:saved?.signatureStrength}), hasSaved: !!saved,
    score, layers, story,
    bpm: useLayersBeat ? layers!.beat.bpm : story?.bpm ?? media.bpm ?? null,
    beatStart: (useLayersBeat ? layers!.beat.startSec : story?.beatStartAtSec ?? media.beatStartAtSec) ?? 0,
    beatSource: useLayersBeat ? `layers (${Math.round(layers!.beat.confidence * 100)}% confident)` : story?.bpm ? "metadata" : "none",
  };
  docs.set(id, d);
  return d;
}
const draft=(d:Doc)=>({surfaceWorlds:d.surfaceWorlds,markers:d.cues,signature:d.signature,signatureStrength:d.signatureStrength});
const isDirty = (d: Doc) => JSON.stringify(draft(d)) !== d.savedJson;
const beatLen = (d: Doc) => (d.bpm ? 60 / d.bpm : 0);
function snap(d: Doc, t: number, mode: "beat" | "bar" | "free") {
  const b = beatLen(d);
  if (!b || mode === "free") return Math.round(clamp(t, 0, d.duration) * 10) / 10;
  const unit = mode === "bar" ? b * 4 : b;
  return Math.round(clamp(d.beatStart + Math.round((t - d.beatStart) / unit) * unit, 0, d.duration) * 1000) / 1000;
}
const barBeat = (d: Doc, t: number) => {
  const b = beatLen(d);
  if (!b) return "";
  const n = Math.round((t - d.beatStart) / b);
  return `bar ${Math.floor(n / 4) + 1}.${(((n % 4) + 4) % 4) + 1}`;
};

// ---- UI
const root = document.getElementById("cues")!;
const keys = el("p", { class: "keys" },
  "Space play · click timeline to seek · drag a cue (snaps to beats; ⌥ bars, ⇧ free) · double-click or M to add · 1–5 kind · ←/→ nudge a beat · [ ] previous/next cue · Enter audition · ⌫ delete · ⌘S save · H hide");
const songs = el("nav", { class: "songs glass", "aria-label": "Songs" });
const inspector = el("section", { class: "inspector glass", "aria-label": "Cue inspector" });
const timeline = el("section", { class: "timeline glass", "aria-label": "Timeline" });
root.append(keys, songs, inspector, timeline);

const songButtons = new Map<string, HTMLButtonElement>();
const songTags = new Map<string, HTMLElement>();
function buildSongs() {
  songs.replaceChildren(el("h2", {}, "SONGS"));
  let group = "track";
  for (const it of items) {
    if (it.kind !== group) { songs.append(el("h2", {}, "MIXES")); group = it.kind; }
    const m = getMedia(it.id);
    if (!m) continue;
    const b = el("button") as HTMLButtonElement;
    const tag = el("span", { class: "tag" }, "auto");
    b.append(el("span", {}, m.title), tag);
    b.addEventListener("click", () => void open(it.id, true));
    songs.append(b);
    songButtons.set(it.id, b);
    songTags.set(it.id, tag);
    void getJson(`/data/cues/${safe(it.id)}.json`).then((c) => { if (c) markTag(it.id, "edited"); });
  }
}
function markTag(id: string, state: "auto" | "edited" | "unsaved") {
  const tag = songTags.get(id);
  if (!tag) return;
  tag.textContent = state;
  tag.className = `tag ${state === "auto" ? "" : "edited"}`;
}

// Inspector
const title = el("h1", {}, "Pick a song");
const info = el("div", { class: "note" });
const status = el("div", { class: "status note" });
const saveBtn = el("button", { class: "primary", title: "⌘S" }, "Save") as HTMLButtonElement;
const revertBtn = el("button", { title: "Back to the last saved version" }, "Revert") as HTMLButtonElement;
const resetBtn = el("button", { title: "Discard all edits and use the automatic cues" }, "Reset to auto") as HTMLButtonElement;
const actions = el("div", { class: "row" });
actions.append(saveBtn, revertBtn, resetBtn);
const layersBtn = el("button", { title: "Split this song into drums / bass / pads / lead and find its beat grid" }, "Analyse layers") as HTMLButtonElement;
const layersAllBtn = el("button", {}, "…all songs") as HTMLButtonElement;
const layersNote = el("div", { class: "note" });
const layerRow = el("div", { class: "row" });
layerRow.append(layersBtn, layersAllBtn);

const sel = el("div", { class: "sel" });
const signatureLabel=el('label',{},'Climax signature ');
const signatureSelect=el('select',{'aria-label':'Climax signature'});
signatureSelect.append(el('option',{value:'automatic'},'Automatic / heritage'));
for(const kind of SIGNATURES)signatureSelect.append(el('option',{value:kind},kind==='corona'?'corona (soft storm fallback)':kind));
signatureSelect.onchange=()=>{if(doc){doc.signature=signatureSelect.value==='automatic'?undefined:signatureSelect.value as Signature;changed();}};
signatureLabel.append(signatureSelect);
sel.hidden = true;
const selTime = el("div");
const kindRow = el("div", { class: "kinds" });
const kindButtons = new Map<Kind, HTMLButtonElement>();
KINDS.forEach((k, i) => {
  const b = el("button", { title: `${i + 1} · ${KIND_HELP[k]}` }, k) as HTMLButtonElement;
  b.style.color = `var(--${k})`;
  b.addEventListener("click", () => setKind(k));
  kindRow.append(b);
  kindButtons.set(k, b);
});
const kindHelp = el("div", { class: "note" });
const strengthLabel = el("label", {}, "Strength");
const strength = el("input", { type: "range", min: "0", max: "1", step: "0.05" }) as HTMLInputElement;
strengthLabel.append(strength);
strength.addEventListener("input", () => {
  if (!doc || selected < 0) return;
  doc.cues[selected].strength = Number(strength.value);
  doc.cues[selected].source = "edited";
  changed();
});
const selActions = el("div", { class: "row" });
const auditionBtn = el("button", { title: "Enter" }, "Audition") as HTMLButtonElement;
const deleteBtn = el("button", { title: "⌫" }, "Delete") as HTMLButtonElement;
selActions.append(auditionBtn, deleteBtn);
sel.append(selTime, kindRow, kindHelp, strengthLabel, selActions);
const worldReview=el('section', {'aria-label':'Surface worlds per section'});
const chapterReview=el("section", {"aria-label":"Suggested mix chapters"});
inspector.append(title, info, status, actions, signatureLabel, worldReview, chapterReview, layerRow, layersNote, sel);
async function refreshChapterReview(id:string) {
  chapterReview.replaceChildren();
  const mix=mixes.find(m=>m.id===id);if(!mix)return;
  type Suggestion={at:number;artist:string;title:string;confidence:number;line:number;raw:string};
  const data=await getJson<{suggestions:Suggestion[]}>(`/__lab/mix-chapters/${mix.slug}`);
  if(doc?.id!==id||!data?.suggestions.length)return;
  chapterReview.append(el("h2",{},"Proposed track changes"),el("p",{class:"note"},"Audition each suggestion. Confirming adds it to the player’s tracklist; saving visual cues above does not."));
  for(const s of data.suggestions) {
    const row=el("div",{class:"row"});
    row.append(el("span",{},`${mmss(s.at)} · ${s.artist} — ${s.title} · ${Math.round(s.confidence*100)}% salience`));
    const audition=el("button",{},"Listen"),confirm=el("button",{},"Confirm track");
    audition.addEventListener("click",()=>{void playTrack(id,Math.max(0,s.at-8));});
    if(/TODO|unidentified/i.test(s.artist+" "+s.title)) {
      confirm.disabled=true;confirm.title="Name the artist and title in tracklist.txt before confirming.";
    }
    confirm.addEventListener("click",async()=> {
      confirm.disabled=true;
      try {
        const response=await fetch(`/__lab/mix-chapters/${mix.slug}`,{method:"POST",body:JSON.stringify({line:s.line,raw:s.raw})});
        if(!response.ok)throw new Error(await response.text());
        const updated=await response.json();
        registerDevMedia({...getMedia(id)!,tracklist:updated.chapters,boundariesSec:updated.chapters.map((c:{at:number})=>c.at)});
        $player.set({...$player.get()});
        window.dispatchEvent(new Event("stage:musicdata"));
        await refreshChapterReview(id);
        status.textContent="Chapter confirmed.";
      }catch(error){status.textContent=String(error);confirm.disabled=false;}
    });
    row.append(audition,confirm);chapterReview.append(row);
  }
}

// Timeline
const tBar = el("div", { class: "bar" });
const tLeft = el("div", { class: "left" });
const playBtn = el("button", {}, "Play") as HTMLButtonElement;
const clock = el("span", { class: "note" });
tLeft.append(playBtn, clock);
const legend = el("div", { class: "legend" });
for (const [name, colour] of [["energy", "rgba(217,214,207,.5)"], ["drums", "#c9a36b"], ["bass", "#6f8fb8"], ["pads", "#8f7cc0"], ["lead", "#7fb39a"]]) {
  const s = el("span");
  const sw = el("i");
  sw.style.background = colour;
  s.append(sw, document.createTextNode(name));
  legend.append(s);
}
tBar.append(tLeft, legend);
const canvas = el("canvas") as HTMLCanvasElement;
timeline.append(tBar, canvas);
const ctx = canvas.getContext("2d")!;

// ---- behaviour
function changed() {
  if (!doc) return;
  dirtyDraw = true;
  refreshInspector();
  markTag(doc.id, isDirty(doc) ? "unsaved" : doc.hasSaved ? "edited" : "auto");
}
function refreshInspector() {
  if (!doc) return;
  if(chapterReview.dataset.item!==doc.id) {chapterReview.dataset.item=doc.id;void refreshChapterReview(doc.id);}
  title.textContent = doc.title;
  if(worldReview.dataset.item!==doc.id){
    worldReview.dataset.item=doc.id;worldReview.replaceChildren(el('h2',{},'Surface worlds'));
    (doc.story?.sections??[]).forEach((section,i)=>{
      const row=el('label',{class:'row'},`${i+1} · ${mmss(section.start)} `),select=el('select',{'aria-label':`Section ${i+1} world`});
      for(const [value,label] of [['auto','Auto'],['off','Off'],['1','Complement'],['2','Amber'],['3','Earth']])select.append(el('option',{value},label));
      const v=doc!.surfaceWorlds?.[i];select.value=Array.isArray(v)?String(v[0]):v??'auto';
      select.onchange=()=>{if(!doc)return;const value=select.value;doc.surfaceWorlds??={};doc.surfaceWorlds[i]=value==='auto'||value==='off'?value:[Number(value),.5,2,Math.max(0,Math.min(30,section.end-section.start)-3),3];changed();};
      row.append(select);worldReview.append(row);
    });
  }
  signatureSelect.value=doc.signature??'automatic';
  const counts = KINDS.map((k) => [k, doc!.cues.filter((c) => c.kind === k).length] as const).filter(([, n]) => n);
  info.textContent = [
    doc.bpm ? `${Math.round(doc.bpm * 100) / 100} bpm, beat grid from ${doc.beatSource}` : "no tempo: cues won't snap",
    `${doc.cues.length} cues (${counts.map(([k, n]) => `${n} ${k}`).join(", ") || "none"})`,
    doc.layers ? "instrument layers ✓" : "no instrument layers yet",
  ].join(" · ");
  const dirty = isDirty(doc);
  status.textContent = dirty ? "Unsaved changes" : doc.hasSaved ? "Saved edits in use" : "Automatic cues";
  status.classList.toggle("dirty", dirty);
  saveBtn.disabled = !dirty;
  revertBtn.disabled = !dirty;
  resetBtn.disabled = !doc.hasSaved && !dirty;
  const c = doc.cues[selected];
  sel.hidden = !c;
  if (c) {
    selTime.textContent = `${mmss(c.at, true)} ${barBeat(doc, c.at)} · ${c.source}`;
    for (const [k, b] of kindButtons) b.setAttribute("aria-pressed", String(k === c.kind));
    kindHelp.textContent = KIND_HELP[c.kind];
    strength.value = String(c.strength);
  }
}
function select(i: number) {
  selected = i;
  dirtyDraw = true;
  refreshInspector();
}
function setKind(k: Kind) {
  if (!doc || selected < 0) return;
  doc.cues[selected].kind = k;
  doc.cues[selected].source = "edited";
  if (k === "peak") doc.cues.forEach((c, i) => { if (i !== selected && c.kind === "peak") c.kind = "arrival"; });
  changed();
}
function addCue(at: number) {
  if (!doc) return;
  const t = snap(doc, at, "beat");
  const existing = doc.cues.findIndex((c) => Math.abs(c.at - t) < 0.05);
  if (existing >= 0) return select(existing);
  const cue: Cue = { at: t, kind: guessKind(doc, t), strength: 0.6, source: "edited" };
  doc.cues.push(cue);
  doc.cues.sort((a, b) => a.at - b.at);
  select(doc.cues.indexOf(cue));
  changed();
}
function removeSelected() {
  if (!doc || selected < 0) return;
  doc.cues.splice(selected, 1);
  select(Math.min(selected, doc.cues.length - 1));
  changed();
}
function nudge(dir: number, bar: boolean) {
  if (!doc || selected < 0) return;
  const b = beatLen(doc) || 0.5;
  const c = doc.cues[selected];
  c.at = snap(doc, c.at + dir * b * (bar ? 4 : 1), doc.bpm ? "beat" : "free");
  c.source = "edited";
  doc.cues.sort((a, b2) => a.at - b2.at);
  selected = doc.cues.indexOf(c);
  changed();
}
function audition() {
  if (!doc || selected < 0) return;
  const lead = (beatLen(doc) || 0.5) * 8; // two bars of run-up
  void playTrack(doc.id, Math.max(0, doc.cues[selected].at - lead));
}
function stepCue(dir: number) {
  if (!doc || !doc.cues.length) return;
  const now = $player.get().time;
  let i = selected;
  if (i < 0) i = dir > 0 ? doc.cues.findIndex((c) => c.at > now + 0.1) : doc.cues.map((c) => c.at < now - 0.1).lastIndexOf(true);
  else i = clamp(i + dir, 0, doc.cues.length - 1);
  if (i < 0) return;
  select(i);
}
async function save() {
  if (!doc || !isDirty(doc)) return;
  status.textContent = "Saving…";
  const res = await fetch(`/__lab/cues/${encodeURIComponent(doc.id)}`, {
    method: "POST", body: JSON.stringify({ version: 1, id: doc.id, saved: new Date().toISOString(), ...draft(doc) }),
  });
  if (!res.ok) { status.textContent = `Save failed: ${await res.text()}`; return; }
  doc.savedJson = JSON.stringify(draft(doc));
  doc.hasSaved = true;
  dispatchEvent(new CustomEvent("stage:musicdata",{detail:{id:doc.id}}));
  changed();
}
function revert() {
  if (!doc) return;
  worldReview.dataset.item='';
  const saved=JSON.parse(doc.savedJson);doc.surfaceWorlds=saved.surfaceWorlds;doc.cues=saved.markers;doc.signature=saved.signature;doc.signatureStrength=saved.signatureStrength;
  select(-1);
  changed();
}
async function resetToAuto() {
  if (!doc) return;
  if (doc.hasSaved) await fetch(`/__lab/cues/${encodeURIComponent(doc.id)}`, { method: "DELETE" });
  dispatchEvent(new CustomEvent("stage:musicdata",{detail:{id:doc.id}}));
  docs.delete(doc.id);
  await open(doc.id, false);
  markTag(doc!.id, "auto");
}
async function open(id: string, play: boolean) {
  doc = await load(id);
  select(-1);
  for (const [k, b] of songButtons) b.setAttribute("aria-current", String(k === id));
  changed();
  layersNote.textContent = "";
  if (play) void playTrack(id, 0);
}

// Layers analysis (main thread; ~10–20 s per song)
async function analyseOne(id: string) {
  const m = getMedia(id)!;
  const audio = await fetch(`/__lab/audio?u=${encodeURIComponent(m.src)}`);
  if (!audio.ok) throw new Error(`audio ${audio.status}`);
  const L = await analyseLayers(await audio.arrayBuffer(), m.bpm ?? null, m.duration);
  const res = await fetch(`/__lab/layers/${encodeURIComponent(id)}`, { method: "POST", body: JSON.stringify(L) });
  if (!res.ok) throw new Error(`save ${res.status}`);
  dispatchEvent(new CustomEvent("stage:musicdata",{detail:{id}}));
  const d = docs.get(id);
  if (d) {
    d.layers = L;
    if (L.beat.bpm && L.beat.confidence >= 0.4) {
      d.bpm = L.beat.bpm;
      d.beatStart = L.beat.startSec ?? d.beatStart;
      d.beatSource = `layers (${Math.round(L.beat.confidence * 100)}% confident)`;
    }
  }
}
const pause1 = () => new Promise((r) => setTimeout(r, 30));
layersBtn.addEventListener("click", async () => {
  if (!doc) return;
  layersBtn.disabled = layersAllBtn.disabled = true;
  layersNote.textContent = `Analysing ${doc.title}… (the page pauses briefly)`;
  await pause1();
  try { await analyseOne(doc.id); layersNote.textContent = "Layers saved."; }
  catch (e) { layersNote.textContent = `Failed: ${e}`; }
  layersBtn.disabled = layersAllBtn.disabled = false;
  changed();
});
layersAllBtn.addEventListener("click", async () => {
  layersBtn.disabled = layersAllBtn.disabled = true;
  const todo = [];
  for (const t of tracks) if (!(await getJson(`/data/layers/${safe(t.id)}.json`))) todo.push(t);
  let ok = 0, failed = 0;
  for (const t of todo) {
    layersNote.textContent = `${ok + failed + 1}/${todo.length} ${t.title}…`;
    await pause1();
    try { await analyseOne(t.id); ok++; } catch (e) { console.warn("[cues] layers failed", t.title, e); failed++; }
  }
  layersNote.textContent = todo.length ? `${ok} analysed${failed ? `, ${failed} failed` : ""}.` : "All songs have layers.";
  layersBtn.disabled = layersAllBtn.disabled = false;
  changed();
});

saveBtn.addEventListener("click", () => void save());
revertBtn.addEventListener("click", revert);
resetBtn.addEventListener("click", () => void resetToAuto());
auditionBtn.addEventListener("click", audition);
deleteBtn.addEventListener("click", removeSelected);
const togglePlay = () => {
  const s = $player.get();
  if (!doc) return;
  if (s.id !== doc.id) return void playTrack(doc.id, 0);
  if (s.playing || s.pending) pause();
  else void playTrack(doc.id);
};
playBtn.addEventListener("click", togglePlay);
addEventListener("beforeunload", (e) => {
  if ([...docs.values()].some(isDirty)) e.preventDefault();
});

// ---- canvas interaction
const PAD_TOP = 16, PAD_BOTTOM = 4;
let W = 0, H = 0, dpr = 1;
const xOf = (t: number) => (doc ? (t / doc.duration) * W : 0);
const tOf = (x: number) => (doc ? clamp(x / W) * doc.duration : 0);
function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  const r = canvas.getBoundingClientRect();
  W = r.width; H = r.height;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  dirtyDraw = true;
}
new ResizeObserver(resize).observe(canvas);
let drag: { index: number; moved: boolean } | null = null;
let hoverX = -1;
const hit = (x: number) => {
  if (!doc) return -1;
  let best = -1, bestD = 7;
  doc.cues.forEach((c, i) => { const d = Math.abs(xOf(c.at) - x); if (d < bestD) { bestD = d; best = i; } });
  return best;
};
canvas.addEventListener("pointerdown", (e) => {
  if (!doc) return;
  const x = e.offsetX, i = hit(x);
  if (i >= 0) {
    select(i);
    drag = { index: i, moved: false };
    canvas.setPointerCapture(e.pointerId);
  } else {
    select(-1);
    if ($player.get().id !== doc.id) void playTrack(doc.id, tOf(x));
    else seek(tOf(x));
  }
});
canvas.addEventListener("pointermove", (e) => {
  hoverX = e.offsetX;
  dirtyDraw = true;
  if (!drag || !doc) { canvas.style.cursor = hit(e.offsetX) >= 0 ? "ew-resize" : "crosshair"; return; }
  const c = doc.cues[drag.index];
  const mode = e.shiftKey ? "free" : e.altKey ? "bar" : "beat";
  const t = snap(doc, tOf(e.offsetX), mode);
  if (t !== c.at) { c.at = t; c.source = "edited"; drag.moved = true; changed(); }
});
const endDrag = () => {
  if (!drag || !doc) return;
  const c = doc.cues[drag.index];
  doc.cues.sort((a, b) => a.at - b.at);
  selected = doc.cues.indexOf(c);
  drag = null;
  changed();
};
canvas.addEventListener("pointerup", endDrag);
canvas.addEventListener("pointercancel", endDrag);
canvas.addEventListener("pointerleave", () => { hoverX = -1; dirtyDraw = true; });
canvas.addEventListener("dblclick", (e) => { if (hit(e.offsetX) < 0) addCue(tOf(e.offsetX)); });

addEventListener("keydown", (e) => {
  if ((e.target as Element).closest("input,select")) return;
  const k = e.key;
  if ((e.metaKey || e.ctrlKey) && k.toLowerCase() === "s") { e.preventDefault(); void save(); return; }
  if (e.metaKey || e.ctrlKey) return;
  if (e.code === "Space") { e.preventDefault(); togglePlay(); }
  else if (k === "m" || k === "M") addCue($player.get().time);
  else if (k === "Backspace" || k === "Delete") { e.preventDefault(); removeSelected(); }
  else if (k === "ArrowRight" || k === "ArrowLeft") {
    e.preventDefault();
    const dir = k === "ArrowRight" ? 1 : -1;
    if (selected >= 0) nudge(dir, e.shiftKey);
    else if (doc) seek($player.get().time + dir * 5);
  }
  else if (k === "[") stepCue(-1);
  else if (k === "]") stepCue(1);
  else if (k === "Enter") audition();
  else if (k === "Escape") select(-1);
  else if (k === "h" || k === "H") document.body.classList.toggle("ui-hidden");
  else if (/^[1-5]$/.test(k)) setKind(KINDS[Number(k) - 1]);
});

// ---- drawing
const LANES: [keyof Layers, string][] = [["drums", "201,163,107"], ["bass", "111,143,184"], ["pads", "143,124,192"], ["lead", "127,179,154"]];
function lane(series: number[], rateHz: number, y0: number, h: number, rgb: string, mirror: boolean) {
  if (!doc || !series.length) return;
  const cols = Math.max(1, Math.floor(W));
  ctx.beginPath();
  const mid = mirror ? y0 + h / 2 : y0 + h;
  const pts: [number, number][] = [];
  for (let x = 0; x <= cols; x += 1) {
    const t0 = tOf(x), t1 = tOf(x + 1);
    let m = 0;
    for (let i = Math.floor(t0 * rateHz); i <= Math.min(series.length - 1, Math.ceil(t1 * rateHz)); i++) m = Math.max(m, series[i] ?? 0);
    pts.push([x, m / 255]);
  }
  ctx.moveTo(0, mid);
  for (const [x, v] of pts) ctx.lineTo(x, mid - v * (mirror ? h / 2 : h));
  if (mirror) for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0], mid + pts[i][1] * (h / 2));
  else ctx.lineTo(W, mid);
  ctx.closePath();
  ctx.fillStyle = `rgba(${rgb},.42)`;
  ctx.fill();
}
function draw() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (!doc) {
    ctx.fillStyle = "rgba(217,214,207,.5)";
    ctx.fillText("Pick a song on the left.", 8, 30);
    return;
  }
  const top = PAD_TOP, bottom = H - PAD_BOTTOM, h = bottom - top;
  const colour = KIND_COLOUR();
  // energy backdrop
  if (doc.score?.data.energy) lane(doc.score.data.energy, doc.score.rateHz, top, h, "217,214,207", false);
  // instrument lanes
  if (doc.layers) {
    const lh = h / LANES.length;
    LANES.forEach(([k, rgb], i) => lane(doc!.layers![k] as number[], doc!.layers!.rateHz, top + i * lh, lh, rgb, true));
  }
  // bar grid
  const b = beatLen(doc);
  if (b) {
    const barPx = (b * 4 / doc.duration) * W;
    const every = barPx >= 6 ? 1 : barPx * 4 >= 6 ? 4 : 16;
    let n = Math.ceil(-doc.beatStart / (b * 4));
    for (let t = doc.beatStart + n * b * 4; t <= doc.duration; t += b * 4, n++) {
      if (n % every) continue;
      const x = Math.round(xOf(t)) + 0.5;
      ctx.strokeStyle = n % 16 === 0 ? "rgba(255,255,255,.16)" : n % 4 === 0 ? "rgba(255,255,255,.09)" : "rgba(255,255,255,.04)";
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke();
    }
  }
  // ruler
  ctx.fillStyle = "rgba(217,214,207,.45)";
  ctx.font = "10px ui-monospace, Menlo, monospace";
  const step = [5, 10, 15, 30, 60, 120, 300, 600].find((s) => (s / doc!.duration) * W >= 60) ?? 600;
  for (let t = 0; t <= doc.duration; t += step) ctx.fillText(mmss(t), xOf(t) + 3, 11);
  // cues
  ctx.font = "10px ui-monospace, Menlo, monospace";
  doc.cues.forEach((c, i) => {
    const x = Math.round(xOf(c.at)) + 0.5, on = i === selected;
    ctx.strokeStyle = colour[c.kind];
    ctx.globalAlpha = on ? 1 : 0.35 + 0.55 * c.strength;
    ctx.lineWidth = on ? 2 : 1;
    ctx.setLineDash(c.source === "auto" ? [3, 3] : []);
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke();
    ctx.setLineDash([]);
    // flag: kind initial, with a strength bar
    ctx.fillStyle = colour[c.kind];
    ctx.fillRect(x, top, 14, 13);
    ctx.fillStyle = "#0b0c0e";
    ctx.fillText(c.kind[0].toUpperCase(), x + 4, top + 10);
    ctx.fillStyle = colour[c.kind];
    ctx.fillRect(x, top + 14, 14 * c.strength, 2);
    if (on) {
      ctx.globalAlpha = 0.18;
      ctx.fillRect(x - 6, top, 12, h);
    }
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1;
  });
  // playhead
  const s = $player.get();
  if (s.id === doc.id) {
    const x = Math.round(xOf(s.time)) + 0.5;
    ctx.strokeStyle = "#fff";
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, bottom); ctx.stroke();
  }
  // hover readout
  if (hoverX >= 0) {
    const t = tOf(hoverX);
    const label = `${mmss(t, true)} ${barBeat(doc, t)}`;
    ctx.fillStyle = "rgba(255,255,255,.8)";
    const w = ctx.measureText(label).width;
    ctx.fillText(label, Math.min(W - w - 4, hoverX + 6), H - 8);
  }
}
let lastTime = -1;
function frame() {
  const s = $player.get();
  if (s.time !== lastTime) { lastTime = s.time; dirtyDraw = true; }
  if (dirtyDraw) { dirtyDraw = false; draw(); }
  if (doc) {
    const playingThis = s.id === doc.id && (s.playing || s.pending);
    playBtn.textContent = playingThis ? "Pause" : "Play";
    const next = doc.cues.find((c) => c.at > s.time + 0.05);
    clock.textContent = s.id === doc.id
      ? `${mmss(s.time, true)} / ${mmss(doc.duration)} ${barBeat(doc, s.time)}${next ? ` · next ${next.kind} in ${(next.at - s.time).toFixed(1)}s` : ""}`
      : "";
  }
  requestAnimationFrame(frame);
}

async function main() {
  bindPlayback();
  document.documentElement.dataset.ui = "storyboard";
  stageWriter.ui("storyboard");
  stageWriter.route("home");
  buildSongs();
  resize();
  requestAnimationFrame(frame);
  const start = new URLSearchParams(location.search).get("id");
  await open(start && getMedia(start) ? start : items[0].id, false);
  await initStage({ host: document.getElementById("stage")! });
  Object.assign(window, { __cues: { docs, open, save, analyseOne } });
}
void main();
