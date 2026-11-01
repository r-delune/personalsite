// Dev-only: "pseudo-stems" for one track, from the full mix, in the browser.
// Splits the spectrum into sustained (harmonic) and transient (percussive)
// parts with a median filter over time (HPSS-lite), then derives instrument-
// like layers, onsets and a beat grid locked to the authored BPM.
// Output is added to the track's score file as an optional `layers` block;
// real stems exported from the project files can later fill the same block
// with source "stems".

const RATE = 16000;
const HOP = 160; // 100 Hz analysis frames
const N = 1024;
const OUT_HZ = 10;

export interface Layers {
  version: 1;
  source: "auto" | "stems";
  rateHz: typeof OUT_HZ;
  /** 0..255 per frame at rateHz. */
  drums: number[];
  bass: number[];
  pads: number[];
  lead: number[];
  /** Noisiness / air (spectral flatness of the upper spectrum). */
  air: number[];
  /** Spectral centroid, normalised 0..255 (dark → bright). */
  brightness: number[];
  /** Strong transients: [seconds, strength 0..255]. */
  onsets: [number, number][];
  beat: { bpm: number | null; startSec: number | null; confidence: number };
}

function fft(re: Float32Array, im: Float32Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let t = re[i]; re[i] = re[j]; re[j] = t;
      t = im[i]; im[i] = im[j]; im[j] = t;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang), half = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < half; k++) {
        const a = i + k, b = a + half;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}

function percentile(values: ArrayLike<number>, p: number) {
  const s = Float64Array.from(values as ArrayLike<number>).sort();
  if (!s.length) return 0;
  const pos = ((s.length - 1) * p) / 100, lo = Math.floor(pos), hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}

/** Running median over ±radius frames (sorted window, O(n·r)). */
function medianFilter(x: Float32Array, radius: number) {
  const out = new Float32Array(x.length);
  const win: number[] = [];
  const insert = (v: number) => {
    let lo = 0, hi = win.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (win[m] < v) lo = m + 1; else hi = m; }
    win.splice(lo, 0, v);
  };
  const remove = (v: number) => {
    let lo = 0, hi = win.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (win[m] < v) lo = m + 1; else hi = m; }
    win.splice(lo, 1);
  };
  for (let i = 0; i < Math.min(radius, x.length); i++) insert(x[i]);
  for (let i = 0; i < x.length; i++) {
    if (i + radius < x.length) insert(x[i + radius]);
    if (i - radius - 1 >= 0) remove(x[i - radius - 1]);
    out[i] = win[win.length >> 1];
  }
  return out;
}

/** dB-scale between the 2nd and 99.5th percentile → 0..255 bytes. */
function toBytes(x: Float32Array) {
  const db = Array.from(x, (v) => 20 * Math.log10(Math.max(v, 1e-9)));
  // Floor at the 10th percentile so breakdowns read as clearly quieter.
  const lo = percentile(db, 10), hi = percentile(db, 99.5);
  return db.map((v) => Math.round(Math.min(1, Math.max(0, (v - lo) / Math.max(hi - lo, 1e-6))) * 255));
}
function linBytes(x: Float32Array) {
  const lo = percentile(x, 2), hi = percentile(x, 99.5);
  return Array.from(x, (v) => Math.round(Math.min(1, Math.max(0, (v - lo) / Math.max(hi - lo, 1e-9))) * 255));
}
/** Average 100 Hz frames down to OUT_HZ. */
function down(x: Float32Array, frames: number) {
  const step = 100 / OUT_HZ, out = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    let s = 0, n = 0;
    for (let j = i * step; j < Math.min(x.length, (i + 1) * step); j++) { s += x[j]; n++; }
    out[i] = n ? s / n : 0;
  }
  return out;
}

export async function analyseLayers(bytes: ArrayBuffer, bpm: number | null, duration: number): Promise<Layers> {
  const ctx = new OfflineAudioContext(1, 1, RATE);
  const buffer = await ctx.decodeAudioData(bytes.slice(0));
  const len = buffer.length;
  const x = new Float32Array(len);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const ch = buffer.getChannelData(c);
    for (let i = 0; i < len; i++) x[i] += ch[i] / buffer.numberOfChannels;
  }
  const frames = Math.max(1, Math.floor((len - N) / HOP) + 1);
  const bin = (hz: number) => Math.round((hz * N) / RATE);
  const B = {
    sub: [bin(30), bin(120)], lowmid: [bin(120), bin(400)], mid: [bin(400), bin(2000)],
    high: [bin(2000), bin(7500)],
  } as const;
  const bands: Record<keyof typeof B, Float32Array> = {
    sub: new Float32Array(frames), lowmid: new Float32Array(frames),
    mid: new Float32Array(frames), high: new Float32Array(frames),
  };
  const centroid = new Float32Array(frames), flat = new Float32Array(frames), flux = new Float32Array(frames);
  const win = new Float32Array(N).map((_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1)));
  const re = new Float32Array(N), im = new Float32Array(N);
  const prev = new Float32Array(N / 2 + 1);
  const f100 = bin(100), f6k = bin(6000), f2k = bin(2000);
  for (let f = 0; f < frames; f++) {
    const start = f * HOP;
    for (let i = 0; i < N; i++) { re[i] = x[start + i] * win[i]; im[i] = 0; }
    fft(re, im);
    let num = 0, den = 0, lsum = 0, msum = 0, cnt = 0, fl = 0;
    for (let k = 1; k <= N / 2; k++) {
      const p = re[k] * re[k] + im[k] * im[k];
      const m = Math.sqrt(p);
      for (const key of Object.keys(B) as (keyof typeof B)[]) if (k >= B[key][0] && k < B[key][1]) bands[key][f] += p;
      if (k >= f100 && k < f6k) { num += k * m; den += m; }
      if (k >= f2k && k < f6k) { lsum += Math.log(m + 1e-9); msum += m; cnt++; }
      const lm = Math.log1p(m * 40);
      if (lm > prev[k]) fl += lm - prev[k];
      prev[k] = lm;
    }
    for (const key of Object.keys(B) as (keyof typeof B)[]) bands[key][f] = Math.sqrt(bands[key][f] / (B[key][1] - B[key][0]));
    centroid[f] = den > 0 ? num / den : 0;
    flat[f] = cnt && msum > 0 ? Math.exp(lsum / cnt) / (msum / cnt) : 0;
    flux[f] = fl;
  }

  // HPSS-lite: sustained part = median over ±0.4 s; transient part = what pokes above it.
  const harm: Record<string, Float32Array> = {}, perc: Record<string, Float32Array> = {};
  for (const key of Object.keys(bands)) {
    const h = medianFilter(bands[key as keyof typeof B], 40);
    harm[key] = h;
    perc[key] = bands[key as keyof typeof B].map((v, i) => Math.max(0, v - h[i] * 1.15));
  }
  const fluxBase = medianFilter(flux, 50);
  const onsetEnv = flux.map((v, i) => Math.max(0, v - fluxBase[i]));

  const outFrames = Math.ceil(duration * OUT_HZ);
  const drums = new Float32Array(frames).map((_, i) => perc.sub[i] * 0.9 + perc.high[i] * 0.6 + perc.lowmid[i] * 0.3);
  const bass = new Float32Array(frames).map((_, i) => harm.sub[i] + harm.lowmid[i] * 0.4);
  const pads = new Float32Array(frames).map((_, i) => harm.lowmid[i] * 0.5 + harm.mid[i]);
  const lead = new Float32Array(frames).map((_, i) => harm.high[i] + harm.mid[i] * 0.25);
  // Peak-hold drums a little so short hits survive the 10 Hz average.
  const drumHold = new Float32Array(frames);
  for (let i = 0, held = 0; i < frames; i++) { held = Math.max(drums[i], held * 0.86); drumHold[i] = held; }

  // Onsets: local maxima of the onset envelope above an adaptive threshold, ≥120 ms apart.
  const thr = medianFilter(onsetEnv, 75).map((v) => v * 1.6 + percentile(onsetEnv, 60) * 0.5);
  const onsetPeak = percentile(onsetEnv, 99.5) || 1;
  const onsets: [number, number][] = [];
  let last = -1e9;
  for (let i = 2; i < frames - 2; i++) {
    const v = onsetEnv[i];
    if (v > thr[i] && v >= onsetEnv[i - 1] && v >= onsetEnv[i + 1] && v >= onsetEnv[i - 2] && v >= onsetEnv[i + 2] && i - last >= 12) {
      onsets.push([Math.round(((i * HOP + N / 2) / RATE) * 100) / 100, Math.round(Math.min(1, v / onsetPeak) * 255)]);
      last = i;
    }
  }

  // Beat grid: around the authored BPM (±2%, and half/double if they fit better),
  // pick the tempo and phase whose beats collect the most onset energy.
  let beat: Layers["beat"] = { bpm, startSec: null, confidence: 0 };
  if (bpm) {
    const fps = RATE / HOP;
    const score = (b: number, phase: number) => {
      const period = (60 / b) * fps;
      let s = 0, n = 0;
      for (let t = phase; t < frames; t += period) {
        const i = Math.round(t);
        s += Math.max(onsetEnv[i - 1] || 0, onsetEnv[i] || 0, onsetEnv[i + 1] || 0);
        n++;
      }
      return n ? s / n : 0;
    };
    const mean = onsetEnv.reduce((a, b) => a + b, 0) / frames || 1e-9;
    let best = { b: bpm, phase: 0, s: -1 };
    for (const base of [bpm, bpm * 2, bpm / 2].filter((b) => b >= 60 && b <= 200))
      for (let b = base * 0.98; b <= base * 1.02; b += base * 0.0025) {
        const period = (60 / b) * fps;
        for (let phase = 0; phase < period; phase += 1) {
          const s = score(b, phase);
          if (s > best.s) best = { b, phase, s };
        }
      }
    // Prefer the authored tempo unless a half/double fits clearly better.
    const authored = { b: bpm, phase: 0, s: -1 };
    const period = (60 / bpm) * fps;
    for (let phase = 0; phase < period; phase += 1) {
      const s = score(bpm, phase);
      if (s > authored.s) Object.assign(authored, { phase, s });
    }
    const pick = best.s > authored.s * 1.15 ? best : authored;
    beat = {
      bpm: Math.round(pick.b * 100) / 100,
      startSec: Math.round(((pick.phase * HOP + N / 2) / RATE) * 1000) / 1000,
      confidence: Math.round(Math.min(1, Math.max(0, (pick.s / mean - 1) / 3)) * 100) / 100,
    };
  }

  const pad = (a: number[]) => (a.length >= outFrames ? a.slice(0, outFrames) : a.concat(new Array(outFrames - a.length).fill(a[a.length - 1] ?? 0)));
  return {
    version: 1,
    source: "auto",
    rateHz: OUT_HZ,
    drums: pad(toBytes(down(drumHold, outFrames))),
    bass: pad(toBytes(down(bass, outFrames))),
    pads: pad(toBytes(down(pads, outFrames))),
    lead: pad(toBytes(down(lead, outFrames))),
    air: pad(linBytes(down(flat, outFrames))),
    brightness: pad(linBytes(down(centroid, outFrames))),
    // Keep the transients that matter visually (≥ ~10% of the song's strongest).
    onsets: onsets.filter(([, v]) => v >= 24),
    beat,
  };
}
