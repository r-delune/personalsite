// Section hits (D-085): precise times and sizes for the moments a new section
// lands, so the runtime can strike on the beat instead of crossfading.
//
//   node scripts/section-hits.mjs               report from current storyboards
//   node scripts/section-hits.mjs --write       add/refresh `hits` in storyboards
//   node scripts/section-hits.mjs --refine      decode each published MP3 (ffmpeg)
//                                               and cache onset-refined times
//   options: --id <trackId>  --json
//
// Pure helpers are exported for build-storyboards.mjs and tests. No sharp, no
// network unless --refine is passed.
import { existsSync, readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const HIT_VERSION = 1;
// Shared with src/components/stage/section-hits.ts (keep in sync).
export const FULL_TIER = .45, MEDIUM_TIER = .2;
export const hitAmplitude = (mag, conf) => mag * (.5 + .5 * conf);
export const REFINED_FILE = 'inputs/section-hits.refined.json';
const r2 = (n) => Math.round(n * 100) / 100;
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));

// ---- score helpers (4 Hz, 0..255 per band) -------------------------------
function mean(arr, a, b) {
  a = Math.max(0, Math.floor(a)); b = Math.min(arr.length, Math.ceil(b));
  let s = 0; for (let i = a; i < b; i++) s += arr[i];
  return b > a ? s / (b - a) / 255 : 0;
}
function percentile(values, p) {
  const s = [...values].sort((x, y) => x - y);
  return s.length ? s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))] : 0;
}
/** How much and which way the music changes across `t`. */
export function scoreChange(score, t, quiet = false) {
  const hz = score.rateHz, e = score.data.energy, h = score.data.high;
  const eB = mean(e, (t - 4) * hz, (t - .5) * hz), eA = mean(e, (t + .25) * hz, (t + 4) * hz);
  const hB = mean(h, (t - 4) * hz, (t - .5) * hz), hA = mean(h, (t + .25) * hz, (t + 4) * hz);
  // Range of the track's own 1 s energy, so quiet tracks still have contrast.
  const smooth = [];
  for (let i = 0; i < e.length; i += hz) smooth.push(mean(e, i, i + hz));
  const range = Math.max(.08, percentile(smooth, .9) - percentile(smooth, .1));
  const dE = eA - eB, dH = hA - hB;
  let mag = clamp(.45 * Math.min(1, Math.abs(dE) / range) + .35 * Math.min(1, Math.abs(dE) / .2) + .2 * Math.min(1, Math.abs(dH) / .25));
  if (quiet) mag = Math.min(.6, mag);
  const dir = dE >= .04 ? 1 : dE <= -.06 ? -1 : dH >= .08 ? 1 : dH <= -.1 ? -1 : 0;
  return { mag: r2(mag), dir, dE: r2(dE), dH: r2(dH) };
}

// ---- onset refinement from decoded audio ---------------------------------
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}
/**
 * Positive log-spectral flux at sr/hop Hz, weighted toward kick (30–150 Hz)
 * and hats (5–11 kHz), which carry the downbeat. Returns {flux, rate}.
 */
export function onsetFlux(pcm, sr = 22050, hop = 256, n = 1024) {
  const frames = Math.max(0, Math.floor((pcm.length - n) / hop) + 1);
  const flux = new Float32Array(frames), win = new Float32Array(n);
  for (let i = 0; i < n; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / n);
  const bin = (hz) => Math.round(hz * n / sr);
  const w = new Float32Array(n / 2);
  for (let k = 0; k < n / 2; k++) w[k] = k >= bin(30) && k <= bin(150) ? 1 : k >= bin(5000) && k <= bin(11000) ? 1 : k > bin(150) && k < bin(5000) ? .35 : 0;
  let prev = new Float32Array(n / 2), cur = new Float32Array(n / 2);
  const re = new Float64Array(n), im = new Float64Array(n);
  for (let f = 0; f < frames; f++) {
    for (let i = 0; i < n; i++) { re[i] = pcm[f * hop + i] * win[i]; im[i] = 0; }
    fft(re, im);
    let s = 0;
    for (let k = 0; k < n / 2; k++) {
      cur[k] = Math.log1p(100 * Math.hypot(re[k], im[k]));
      if (f) s += w[k] * Math.max(0, cur[k] - prev[k]);
    }
    flux[f] = s; [prev, cur] = [cur, prev];
  }
  // Frame f covers samples f*hop..f*hop+n; an onset reads at the window centre.
  return { flux, rate: sr / hop, offset: n / 2 / sr };
}
export function beatSnap(t, grid, tolerance) {
  if (!grid?.bpm) return t;
  const beat = 60 / grid.bpm, origin = grid.origin || 0;
  const snap = origin + Math.round((t - origin) / beat) * beat;
  return Math.abs(snap - t) <= tolerance ? snap : t;
}
/**
 * Strongest onset within ±0.5 s; keeps the original time when nothing clear.
 * @param {Float32Array} flux @param {number} rate @param {number} t
 * @param {{bpm:number, origin?:number, trusted?:boolean}|null} [grid] @param {number} [offset]
 */
export function refineFromFlux(flux, rate, t, grid = null, offset = 0) {
  const a = Math.max(1, Math.floor((t - offset - .5) * rate)), b = Math.min(flux.length - 2, Math.ceil((t - offset + .5) * rate));
  if (b <= a) return { at: t, conf: .3 };
  const local = []; for (let i = a; i <= b; i++) local.push(flux[i]);
  const median = percentile(local, .5) || 1e-6;
  const peaks = [];
  for (let i = a; i <= b; i++) if (flux[i] >= flux[i - 1] && flux[i] > flux[i + 1]) peaks.push(i);
  if (!peaks.length) return { at: t, conf: .3 };
  const top = Math.max(...peaks.map(i => flux[i]));
  if (top < median * 2.5) return { at: t, conf: .3 };
  // Prefer the peak nearest the original among those within 20% of the best.
  const near = peaks.filter(i => flux[i] >= top * .8).sort((x, y) => Math.abs(x / rate + offset - t) - Math.abs(y / rate + offset - t))[0];
  let at = near / rate + offset;
  if (grid?.trusted) at = beatSnap(at, grid, .06);
  if (Math.abs(at - t) > .5) at = t;
  return { at: Math.round(at * 1000) / 1000, conf: r2(clamp(.4 + (top / median - 2.5) / 8, .4, .95)) };
}

// ---- hit list ------------------------------------------------------------
/**
 * hits: [[at, mag, dir, conf, inhale, section]] — section 1 for a section
 * boundary (texture/pose commit on the hit), 0 for a score-detected change
 * inside a section (strike only; Ehten's single manual marker hides three).
 */
export function hitCandidates(story, score) {
  if (!score?.data?.energy || score.rateHz !== 4 || story.mood) return [];
  const duration = story.sections.at(-1).end;
  const candidates = story.sections.slice(1).map(s => ({ t: s.start, section: 1 }));
  const free = (t) => t > 3 && t < duration - 3 && !candidates.some(c => Math.abs(c.t - t) < 3);
  // Detected moments are the clearest musical changes inside a section: a build
  // landing or drums entering strikes up, a breakdown hushes (strongest first).
  const moments = (story.markers || []).filter(m => !m.minor && m.moment && (m.moment === 'build' ? m.strength >= .5 : m.moment === 'breakdown' ? m.strength >= .45 : m.strength * (m.confidence ?? 1) >= .25))
    .map(m => ({ t: m.at, section: 0, dir: m.moment === 'breakdown' ? -1 : 1, weight: r2(m.strength * (m.confidence ?? 1)) }))
    .sort((a, b) => b.weight - a.weight);
  for (const m of moments) if (free(m.t)) candidates.push(m);
  for (const b of score.boundaries || []) if (b > 6 && b < duration - 6 && free(b)) candidates.push({ t: b, section: 0 });
  return candidates.sort((x, y) => x.t - y.t);
}
export function computeHits(story, score, refined = null) {
  if (!score?.data?.energy || score.rateHz !== 4 || story.mood) return [];
  const duration = story.sections.at(-1).end;
  const quiet = !story.sections.some(s => s.character === 'driving');
  const grid = story.bpm ? { bpm: story.bpm, origin: story.beatStartAtSec || 0, trusted: story.beatSource === 'layers' } : null;
  const beat = story.bpm ? 60 / story.bpm : 0;
  const inhale = beat ? r2(clamp(2 * beat, .5, 1.2)) : .8;
  const candidates = hitCandidates(story, score);
  const hits = [];
  for (const c of candidates) {
    const known = refined?.times?.find(r => Math.abs(r.orig - c.t) < .01);
    let at = c.t, conf;
    if (known) ({ at, conf } = known);
    else if (c.section) conf = .6; // authored or analysed boundary, not onset-checked
    else if (c.dir !== undefined) conf = .6; // moment times are already beat-snapped
    else { at = grid ? beatSnap(c.t, grid, beat / 2 + .01) : c.t; conf = .45; }
    let { mag, dir } = scoreChange(score, at, quiet);
    if (c.dir !== undefined) { mag = Math.max(mag, r2(.9 * c.weight)); dir = c.dir; conf = Math.max(conf, .6); }
    else if (!c.section) mag = r2(mag * .8);
    hits.push([r2(at), quiet ? Math.min(.5, mag) : mag, dir, conf, inhale, c.section]);
  }
  // Restraint: about two and a half hits a minute. Section hits always stay; the weakest
  // inner hits go first. Quiet tracks (no driving section) never reach full tier.
  const room = Math.max(0, Math.round(2.6 * duration / 60) - hits.filter(h => h[5]).length);
  const keep = h => h[1] * h[3] * (h[2] > 0 ? 1.15 : 1);
  const inner = hits.filter(h => !h[5]).sort((a, b) => keep(b) - keep(a)).slice(0, room);
  return hits.filter(h => h[5] || inner.includes(h));
}
/** Adds `hits` and moves section starts/shots onto refined hit times.
 * Keeps the storyboard under 6 KiB by dropping the weakest inner hits first,
 * then the weakest section hits; never moves or drops sections or chapters. */
export function applyHits(story, hits, budget = 6144) {
  hits = hits.slice();
  const size = () => Buffer.byteLength(JSON.stringify({ ...story, hits })) + 1;
  while (hits.length && size() >= budget) {
    let weakest = -1;
    hits.forEach((h, i) => { if (!h[5] && (weakest < 0 || h[1] * h[3] < hits[weakest][1] * hits[weakest][3])) weakest = i; });
    if (weakest < 0) hits.forEach((h, i) => { if (weakest < 0 || h[1] * h[3] < hits[weakest][1] * hits[weakest][3]) weakest = i; });
    hits.splice(weakest, 1);
  }
  if (!hits.length) { delete story.hits; return story; }
  let k = 0;
  for (let i = 1; i < story.sections.length; i++) {
    const h = hits.find(x => x[5] && Math.abs(x[0] - story.sections[i].start) <= .5);
    if (!h || h[0] <= story.sections[i - 1].start || h[0] >= story.sections[i].end) continue;
    story.sections[i].start = h[0]; story.sections[i - 1].end = h[0];
    if (story.shots[i]) story.shots[i].at = h[0];
    k++;
  }
  story.hits = hits;
  return story;
}

// ---- CLI -----------------------------------------------------------------
function decode(src) {
  return new Promise((ok, fail) => {
    const p = spawn('ffmpeg', ['-v', 'error', '-i', src, '-ac', '1', '-ar', '22050', '-f', 'f32le', '-']);
    const chunks = []; let err = '';
    p.stdout.on('data', d => chunks.push(d)); p.stderr.on('data', d => err += d);
    p.on('error', fail);
    p.on('close', code => {
      if (code) return fail(new Error(err.trim() || `ffmpeg exited ${code}`));
      const buf = Buffer.concat(chunks);
      ok(new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4));
    });
  });
}
async function main(root = process.cwd()) {
  const args = process.argv.slice(2), only = args.includes('--id') ? args[args.indexOf('--id') + 1] : null;
  const read = f => JSON.parse(readFileSync(resolve(root, f), 'utf8'));
  const tracks = read('src/fixtures/playable-tracks.json').filter(t => !only || t.id === only);
  const refinedPath = resolve(root, REFINED_FILE);
  const refinedAll = existsSync(refinedPath) ? read(REFINED_FILE) : { version: HIT_VERSION, tracks: {} };
  const rows = [], failures = [];
  for (const item of tracks) {
    const key = item.id.replace(/[^a-zA-Z0-9_-]/g, '-');
    const storyFile = resolve(root, `public/data/storyboards/${key}.json`);
    const scoreFile = item.scoreUrl && resolve(root, 'public' + item.scoreUrl);
    if (!existsSync(storyFile) || !scoreFile || !existsSync(scoreFile)) continue;
    const story = JSON.parse(readFileSync(storyFile, 'utf8')), score = JSON.parse(readFileSync(scoreFile, 'utf8'));
    // Original (pre-hit) boundaries: a cached hit may already have moved them.
    const prior = refinedAll.tracks[item.id];
    if (args.includes('--refine')) {
      try {
        // Restore boundaries a previous refinement moved, then refine from the originals.
        for (const r of prior?.times || []) {
          const i = story.sections.findIndex((s, j) => j > 0 && Math.abs(s.start - r.at) < .01);
          if (i > 0) { story.sections[i].start = r.orig; story.sections[i - 1].end = r.orig; if (story.shots[i]) story.shots[i].at = r.orig; }
        }
        const pcm = await decode(item.src);
        const { flux, rate, offset } = onsetFlux(pcm);
        const grid = story.bpm ? { bpm: story.bpm, origin: story.beatStartAtSec || 0, trusted: story.beatSource === 'layers' } : null;
        refinedAll.tracks[item.id] = { src: item.src, times: hitCandidates(story, score).map(c => ({ orig: c.t, ...refineFromFlux(flux, rate, c.t, grid, offset) })) };
        process.stderr.write(`refined ${item.title}\n`);
      } catch (e) { failures.push({ id: item.id, title: item.title, reason: String(e.message || e).split('\n')[0] }); }
    }
    const refined = refinedAll.tracks[item.id]?.src === item.src ? refinedAll.tracks[item.id] : null;
    // Recompute from the authored boundaries (restore any previously moved ones).
    if (refined) for (const r of refined.times) {
      const i = story.sections.findIndex((s, j) => j > 0 && Math.abs(s.start - r.at) < .01);
      if (i > 0) { story.sections[i].start = r.orig; story.sections[i - 1].end = r.orig; if (story.shots[i]) story.shots[i].at = r.orig; }
    }
    const hits = computeHits(story, score, refined), cands = hitCandidates(story, score);
    if (args.includes('--write')) {
      applyHits(story, hits);
      const out = JSON.stringify(story) + '\n';
      if (Buffer.byteLength(out) >= 6144) { failures.push({ id: item.id, title: item.title, reason: 'storyboard would exceed 6 KiB' }); continue; }
      writeFileSync(storyFile, out);
    }
    hits.forEach((h, i) => rows.push({ id: item.id, title: item.title, orig: cands.find(c => Math.abs(c.t - h[0]) <= .6)?.t ?? h[0], at: h[0], shiftMs: 0, mag: h[1], dir: h[2], conf: h[3], section: !!h[5] }));
  }
  for (const r of rows) r.shiftMs = Math.round((r.at - r.orig) * 1000);
  if (args.includes('--refine')) { mkdirSync(dirname(refinedPath), { recursive: true }); writeFileSync(refinedPath, JSON.stringify(refinedAll, null, 1) + '\n'); }
  if (args.includes('--json')) { console.log(JSON.stringify({ rows, failures }, null, 1)); return; }
  const dirName = d => (d > 0 ? 'up' : d < 0 ? 'down' : 'flat');
  let last = '';
  for (const r of rows) {
    if (r.id !== last) { console.log(`\n${r.title} (${r.id})`); last = r.id; }
    console.log(`  ${r.section ? 'section' : 'inner  '}  ${r.orig.toFixed(2).padStart(7)} → ${r.at.toFixed(2).padStart(7)}  ${String(r.shiftMs).padStart(5)} ms  mag ${r.mag.toFixed(2)}  ${dirName(r.dir).padEnd(4)}  conf ${r.conf.toFixed(2)}`);
  }
  const shifts = rows.map(r => Math.abs(r.shiftMs)).sort((a, b) => a - b);
  const tiers = { full: 0, medium: 0, whisper: 0 };
  for (const r of rows) { const a = hitAmplitude(r.mag, r.conf); tiers[a >= FULL_TIER ? 'full' : a >= MEDIUM_TIER ? 'medium' : 'whisper']++; }
  console.log(`\n${new Set(rows.map(r => r.id)).size} tracks, ${rows.length} hits (${rows.filter(r => r.section).length} section, ${rows.filter(r => !r.section).length} inner)`);
  console.log(`direction: up ${rows.filter(r => r.dir > 0).length}, flat ${rows.filter(r => !r.dir).length}, down ${rows.filter(r => r.dir < 0).length}; tiers: ${JSON.stringify(tiers)}`);
  if (shifts.length) console.log(`|shift| median ${shifts[Math.floor(shifts.length / 2)]} ms, p90 ${shifts[Math.floor(shifts.length * .9)]} ms`);
  for (const f of failures) console.log(`failed: ${f.title} (${f.id}): ${f.reason}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();
