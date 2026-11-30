// Provides local track cache tooling.
export function readyLocalAnalysis(entry, source) {
  return !!entry && /^[a-f0-9]{64}$/.test(entry.key || "") &&
    /^[a-f0-9]{64}$/.test(entry.sourceSha256 || "") &&
    entry.size === source.size && entry.mtimeMs === source.mtimeMs &&
    Number.isFinite(entry.duration) && entry.duration > 0;
}

export function localAnalysisMetadata(id, entry) {
  const base = `/__local-tracks/data/${id}`;
  return { storyboardReady: true, duration: entry.duration, storyboardUrl: `${base}/storyboard.json?v=${entry.key}`, scoreUrl: `${base}/score.json?v=${entry.key}`, peaksUrl: `${base}/peaks.json?v=${entry.key}`, boundariesSec: entry.boundaries || [], boundariesSource: "detected", builds: entry.builds || [] };
}
