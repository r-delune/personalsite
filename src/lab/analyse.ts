// Dev-only: builds a visual score for one track in the browser, matching
// scripts/analyze-mix.py (16 kHz mono, 4 Hz frames, RMS energy plus
// low/mid/high band RMS from a centred 2048-point Hann window, dB scaled
// between the 2nd and 99.5th percentiles to 0..255). Section novelty uses
// 8 s windows and a 20 s minimum gap, because songs are minutes, not hours.

const RATE = 16000;
const HOP = 4000; // 4 Hz
const N = 2048;
const BANDS: [string, number, number][] = [
  ["low", 30, 150],
  ["mid", 150, 2000],
  ["high", 2000, 7500],
];

export interface Score {
  version: 1;
  rateHz: 4;
  duration: number;
  bands: string[];
  data: Record<string, number[]>;
  boundaries: number[];
  sourceSha256: string;
}

function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang),
      wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1,
        ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k,
          b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci,
          ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
        const nr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = nr;
      }
    }
  }
}

/** numpy.percentile with linear interpolation. */
function percentile(values: Float64Array, p: number) {
  const s = Float64Array.from(values).sort();
  const pos = ((s.length - 1) * p) / 100;
  const lo = Math.floor(pos),
    hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}

async function sha256(bytes: ArrayBuffer) {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function analyse(bytes: ArrayBuffer): Promise<Score> {
  const sourceSha256 = await sha256(bytes);
  const ctx = new OfflineAudioContext(1, 1, RATE);
  const buffer = await ctx.decodeAudioData(bytes.slice(0));
  const length = buffer.length;
  const samples = new Float32Array(length);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const ch = buffer.getChannelData(c);
    for (let i = 0; i < length; i++) samples[i] += ch[i] / buffer.numberOfChannels;
  }
  const duration = buffer.duration;
  const count = Math.ceil(duration * 4);
  const features: Record<string, Float64Array> = {
    energy: new Float64Array(count),
    low: new Float64Array(count),
    mid: new Float64Array(count),
    high: new Float64Array(count),
  };
  const window = new Float64Array(N).map((_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1)));
  const freq = (k: number) => (k * RATE) / N;
  const masks = BANDS.map(([name, lo, hi]) => {
    const bins: number[] = [];
    for (let k = 0; k <= N / 2; k++) if (freq(k) >= lo && freq(k) < hi) bins.push(k);
    return [name, bins] as const;
  });
  const re = new Float64Array(N),
    im = new Float64Array(N);
  for (let i = 0; i < count; i++) {
    const from = i * HOP,
      to = Math.min(length, from + HOP);
    if (to <= from) continue;
    let sum = 0;
    for (let j = from; j < to; j++) sum += samples[j] * samples[j];
    features.energy[i] = Math.sqrt(sum / (to - from));
    const start = from + Math.max(0, Math.floor((to - from - N) / 2));
    re.fill(0);
    im.fill(0);
    for (let j = 0; j < N && start + j < to; j++) re[j] = samples[start + j] * window[j];
    fft(re, im);
    for (const [name, bins] of masks) {
      let p = 0;
      for (const k of bins) p += re[k] * re[k] + im[k] * im[k];
      features[name][i] = Math.sqrt(p / bins.length);
    }
  }
  const data: Record<string, number[]> = {};
  for (const [name, values] of Object.entries(features)) {
    const db = values.map((v) => 20 * Math.log10(Math.max(v, 1e-10)));
    const lo = percentile(db, 2),
      hi = percentile(db, 99.5);
    data[name] = Array.from(db, (v) => Math.round(Math.min(1, Math.max(0, (v - lo) / Math.max(hi - lo, 1e-6))) * 255));
  }
  // Novelty between adjacent 8 s windows: detected hints, never chapters.
  const names = Object.keys(features);
  const medians = names.map((n) => percentile(features[n], 50));
  const radius = 32,
    gap = 80;
  const prefix = Array.from({ length: count + 1 }, () => new Float64Array(names.length));
  for (let i = 0; i < count; i++)
    names.forEach((n, b) => {
      prefix[i + 1][b] = prefix[i][b] + Math.log1p(features[n][i] / Math.max(medians[b], 1e-10));
    });
  const novelty = new Float64Array(count);
  for (let i = radius; i < count - radius; i++) {
    let d = 0;
    for (let b = 0; b < names.length; b++) {
      const left = (prefix[i][b] - prefix[i - radius][b]) / radius;
      const right = (prefix[i + radius][b] - prefix[i][b]) / radius;
      d += (right - left) ** 2;
    }
    novelty[i] = Math.sqrt(d);
  }
  const boundaries: number[] = [];
  if (count > radius * 2 + 8) {
    const inner = novelty.slice(radius, count - radius);
    const threshold = percentile(inner, 85);
    const candidates: number[] = [];
    for (let i = radius; i < count - radius; i++) {
      let peak = true;
      for (let j = Math.max(0, i - 4); j <= Math.min(count - 1, i + 4); j++) if (novelty[j] > novelty[i]) peak = false;
      if (novelty[i] >= threshold && peak) candidates.push(i);
    }
    const selected: number[] = [];
    for (const i of candidates.sort((a, b) => novelty[b] - novelty[a]))
      if (selected.every((j) => Math.abs(i - j) >= gap)) selected.push(i);
    boundaries.push(...selected.sort((a, b) => a - b).map((i) => i / 4));
  }
  return { version: 1, rateHz: 4, duration, bands: names, data, boundaries, sourceSha256 };
}
