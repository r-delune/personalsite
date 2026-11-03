// Musical "moments" inside sections, found offline from the 4 Hz visual score
// and (when present) the 10 Hz instrument layers. Sections still own scene
// changes; moments are accents within a scene: an instrument entering, a
// build-up that lands (with a lead-in so the visuals can swell beforehand),
// and breakdowns. Deterministic, no runtime DSP.
const round = (n) => Math.round(n * 100) / 100;
const clamp = (n) => Math.max(0, Math.min(1, n));

/** Resample a byte series at `rate` Hz to 1 Hz means (0..1). */
function perSecond(series, rate, seconds) {
  const out = new Float64Array(seconds);
  if (!series?.length) return null;
  for (let s = 0; s < seconds; s++) {
    const a = Math.floor(s * rate), b = Math.min(series.length, Math.floor((s + 1) * rate));
    let sum = 0; for (let i = a; i < b; i++) sum += series[i];
    out[s] = b > a ? sum / (b - a) / 255 : (out[s - 1] ?? 0);
  }
  return out;
}
const mean = (x, a, b) => {
  a = Math.max(0, Math.floor(a)); b = Math.min(x.length, Math.ceil(b));
  let sum = 0; for (let i = a; i < b; i++) sum += x[i];
  return b > a ? sum / (b - a) : 0;
};
// Robust within-track contrast, excluding silence/fades and refusing to
// magnify a <15% band range. Dense masters otherwise never cross entry gates.
function relative(x) {
  const ranked=Array.from(x).filter(v=>v>.02).sort((a,b)=>a-b);
  if(!ranked.length)return x;
  const lo=ranked[Math.floor(ranked.length*.1)],hi=ranked[Math.floor(ranked.length*.9)];
  const range=Math.max(.15,hi-lo);
  return Float64Array.from(x,v=>clamp((v-lo)/range));
}
const smooth = (x, r) => Float64Array.from(x, (_, i) => mean(x, i - r, i + r + 1));
/** Where the rise into t began: walk back while energy keeps climbing,
 * tolerating up to two flat/dipping seconds (real builds are noisy). */
function riseStart(energy, t) {
  let start = t, slack = 0;
  while (start > 0 && t - start < 40) {
    if (energy[start - 1] < energy[start] - .002) { start--; slack = 0; continue; }
    if (++slack > 2) break;
    start--;
  }
  return Math.min(t, start + slack);
}

/**
 * @param {{score?: any, layers?: any, duration: number, bpm?: number|null, beatStartAtSec?: number,
 *          sectionTimes?: number[]}} input
 * @returns {{at:number,kind:'arrival'|'drop',band:'low'|'mid'|'high',from:'low'|'mid'|'high',strength:number,lead?:number,moment:'entry'|'build'|'breakdown'}[]}
 */
export function detectMoments({ score, layers, duration, bpm = null, beatStartAtSec = 0, sectionTimes = [] }) {
  const seconds = Math.floor(duration);
  if (!(seconds >= 30) || score?.version !== 1 || score.rateHz !== 4) return [];
  const energy = relative(smooth(perSecond(score.data.energy, 4, seconds), 1));
  const useLayers = layers?.version === 1 && layers.rateHz === 10 && Math.abs(layers.bass.length / 10 - duration) <= 2;
  // Instrument-like channels; fall back to spectral bands from the score.
  const channels = useLayers
    ? [['drums', 'high', layers.drums], ['bass', 'low', layers.bass], ['lead', 'mid', layers.lead], ['pads', 'mid', layers.pads]]
        .map(([name, band, s]) => ({ name, band, x: smooth(perSecond(s, 10, seconds), 1) }))
    : [['high', 'high', score.data.high], ['low', 'low', score.data.low], ['mid', 'mid', score.data.mid]]
        .map(([name, band, s]) => ({ name, band, x: relative(smooth(perSecond(s, 4, seconds), 1)) }));
  const found = [];
  const dominantAt = (t) => {
    const lv = { low: 0, mid: 0, high: 0 };
    for (const c of channels) lv[c.band] = Math.max(lv[c.band], mean(c.x, t, t + 4));
    return Object.keys(lv).reduce((a, b) => (lv[b] > lv[a] ? b : a), 'low');
  };
  // 1. Entries: a channel steps up sharply and stays up.
  for (const c of channels) {
    let last = -Infinity;
    for (let t = 6; t < seconds - 6; t++) {
      const before = mean(c.x, t - 5, t), after = mean(c.x, t, t + 5), jump = after - before;
      if (jump < .22 || after < .38 || before > .32 || t - last < 16) continue;
      // Take the sharpest second of this rise.
      let best = t, bestJump = jump;
      for (let u = t + 1; u < Math.min(seconds - 6, t + 4); u++) {
        const j = mean(c.x, u, u + 5) - mean(c.x, u - 5, u);
        if (j > bestJump) { best = u; bestJump = j; }
      }
      found.push({ at: best, kind: 'arrival', band: c.band, from: dominantAt(best - 6), moment: 'entry', strength: clamp(bestJump * 1.6), confidence: round(clamp(.5+(bestJump-.22)/.44)) });
      last = best; t = best + 6;
    }
  }
  // 2. Builds: sustained rise over >=6 s that lands; the landing gets a lead-in.
  for (let t = 8; t < seconds - 4; t++) {
    // A landing: still rising into t, no longer rising after it (plateaus count once).
    if (!(energy[t] > energy[t - 1] + .003 && energy[t + 1] <= energy[t] + .003)) continue;
    const start = riseStart(energy, t);
    const rise = energy[t] - energy[start];
    if (t - start < 6 || rise < .16) continue;
    found.push({ at: t, kind: 'arrival', band: dominantAt(t), from: dominantAt(start - 2), moment: 'build', strength: clamp(rise * 1.8), confidence: round(clamp(.5+(rise-.16)/.32)), lead: Math.min(16, t - start) });
  }
  // 3. Breakdowns: energy falls away and stays down for a while.
  let lastDrop = -Infinity;
  for (let t = 6; t < seconds - 8; t++) {
    const fall = mean(energy, t - 6, t) - mean(energy, t + 1, t + 8);
    if (fall < .18 || t - lastDrop < 16) continue;
    // Settle on the steepest point of the fall.
    let best = t, bestFall = fall;
    for (let u = t + 1; u < Math.min(seconds - 8, t + 8); u++) {
      const f = mean(energy, u - 6, u) - mean(energy, u + 1, u + 8);
      if (f > bestFall) { best = u; bestFall = f; }
    }
    found.push({ at: best, kind: 'drop', band: dominantAt(best + 1), from: dominantAt(best - 6), moment: 'breakdown', strength: clamp(bestFall * 2), confidence: round(clamp(.5+(bestFall-.18)/.36)) });
    lastDrop = best; t = best + 8;
  }
  // Dedupe: one per 4 s window, strongest wins; builds keep their lead-in.
  found.sort((a, b) => b.strength - a.strength);
  const kept = [];
  for (const m of found) {
    const clash = kept.find((k) => Math.abs(k.at - m.at) < 4);
    if (clash) { if (m.lead && !clash.lead && clash.kind === m.kind) clash.lead = m.lead; continue; }
    // Section changes already mark these instants; let them take the lead-in instead.
    if (sectionTimes.some((s) => Math.abs(s - m.at) < 2.5)) continue;
    if (m.strength < .2) continue;
    kept.push(m);
  }
  const cap = Math.max(2, Math.round(duration / 60 * 3));
  const beat = bpm ? 60 / bpm : 0;
  return kept.slice(0, cap)
    .map((m) => {
      let at = m.at;
      if (beat) { const snapped = beatStartAtSec + Math.round((at - beatStartAtSec) / beat) * beat; if (Math.abs(snapped - at) <= .5) at = snapped; }
      return { ...m, at: round(Math.min(duration - 1, Math.max(0, at))), strength: round(m.strength), ...(m.lead ? { lead: round(m.lead) } : {}) };
    })
    .sort((a, b) => a.at - b.at);
}

/** Section boundaries that a build lands on get its lead-in too. */
export function leadsForSections(score, duration, sectionTimes) {
  const seconds = Math.floor(duration);
  if (score?.version !== 1 || !(seconds >= 30)) return new Map();
  const energy = smooth(perSecond(score.data.energy, 4, seconds), 1), leads = new Map();
  for (const s of sectionTimes) {
    const t = Math.min(seconds - 1, Math.round(s));
    const start = riseStart(energy, t);
    if (t - start >= 6 && energy[t] - energy[start] >= .14) leads.set(s, Math.min(16, t - start));
  }
  return leads;
}
