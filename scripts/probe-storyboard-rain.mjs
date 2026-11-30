// Measures storyboard rain.
import { readFile, mkdir, writeFile } from "node:fs/promises";
import {
  loadAlbumBoard,
  applyShotCards,
  atomicStoryboardWrite,
  storyboardLookHash,
} from "./album-storyboard.mjs";
import { openReference } from "./look-support.mjs";
import { launchVisualBrowser } from "./visual-browser.mjs";
const board = await loadAlbumBoard(),
  row = board.rows[0],
  story = applyShotCards(row.story, row.cards, row.majors);
story.rainTexture = true;
story.sections[0].break = true;
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor(sorted.length / 2)] : null;
};
const report = {
  window: "First section forced to BREAK, 2 seconds, maximum motif amount .34",
  method:
    "Six paired interleaved off/on rounds in one WebGL context. Fixed camera, quality, seed, 1527×851 CSS and DPR2. Four-second blocks discard the first second. GPU samples use the renderer disjoint-safe timer.",
  samples: [],
  errors: [],
  device: null,
  pairedMedianDelta: null,
  passed: false,
};
report.recipe = await storyboardLookHash();
await mkdir("artifacts/storyboard/vu", { recursive: true });
const browser = await launchVisualBrowser();
try {
  const handle = await openReference(
    browser,
    {
      id: row.selected.localId,
      title: row.title,
      slug: "outhere",
      duration: row.duration,
      story,
      score: row.score,
    },
    { width: 1527, height: 851, dpr: 2, look: 1, fixed: true },
  );
  report.device = await handle.page.evaluate(() => {
    const gl = document.querySelector("#stage canvas").getContext("webgl2"),
      ext = gl.getExtension("WEBGL_debug_renderer_info");
    return {
      renderer: ext
        ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
        : gl.getParameter(gl.RENDERER),
      dpr: devicePixelRatio,
    };
  });
  for (let round = 0; round < 6; round++)
    for (const enabled of round % 2 ? [true, false] : [false, true]) {
      await handle.setStory({ ...story, rainTexture: enabled });
      await handle.seek(2);
      const sample = await handle.page.evaluate(async () => {
        const controller = window.__lab.controller,
          raw = [];
        let serial = -1,
          last = performance.now(),
          start = last,
          stats;
        while (performance.now() - start < 4000) {
          await new Promise(requestAnimationFrame);
          const now = performance.now();
          controller.continuityFrame({
            dt: Math.min(0.1, (now - last) / 1000),
            render: true,
            readback: false,
          });
          stats = controller.inspect().probe;
          if (
            now - start >= 1000 &&
            stats.serial !== serial &&
            stats.gpu !== null
          )
            raw.push(stats.gpu);
          serial = stats.serial;
          last = now;
        }
        return { raw, stats, signature: controller.signatureInfo() };
      });
      report.samples.push({ round, enabled, ...sample });
      await handle.page.screenshot({
        path: `artifacts/storyboard/vu/rain-${enabled ? "on" : "off"}.png`,
      });
      console.log(round, enabled, sample.raw.length);
    }
  report.pairs = Array.from({ length: 6 }, (_, round) => {
    const before = report.samples.find(
        (sample) => sample.round === round && !sample.enabled,
      ),
      after = report.samples.find(
        (sample) => sample.round === round && sample.enabled,
      );
    return {
      round,
      before: median(before.raw),
      after: median(after.raw),
      delta:
        before.raw.length && after.raw.length
          ? median(after.raw) - median(before.raw)
          : null,
      calls: [before.stats.calls, after.stats.calls],
      submitted: [before.stats.submitted, after.stats.submitted],
    };
  });
  report.pairedMedianDelta = median(
    report.pairs.flatMap((pair) => (pair.delta === null ? [] : [pair.delta])),
  );
  report.errors.push(...handle.errors);
  report.passed =
    /Apple M1\b/i.test(report.device.renderer) &&
    report.pairs.every(
      (pair) =>
        pair.delta !== null &&
        pair.calls[0] === pair.calls[1] &&
        pair.submitted[0] === pair.submitted[1],
    ) &&
    report.samples.every((sample) =>
      sample.enabled
        ? sample.signature.amount > 0
        : sample.signature.amount === 0,
    ) &&
    report.pairedMedianDelta <= 0.3 &&
    report.pairs.every((pair) => pair.delta <= 0.3) &&
    !report.errors.length;
  await handle.context.close();
} finally {
  await browser.close();
  await mkdir("artifacts/storyboard/vu", { recursive: true });
  await writeFile(
    `artifacts/storyboard/vu/rain-gpu-${Date.now()}.json`,
    JSON.stringify(report, null, 2) + "\n",
  );
  await writeFile(
    "artifacts/storyboard/vu/rain-gpu.json",
    JSON.stringify(report, null, 2) + "\n",
  );
  await atomicStoryboardWrite(
    ".local-tracks/storyboard-rain-verification.json",
    report,
  );
}
console.log(
  JSON.stringify({
    device: report.device,
    delta: report.pairedMedianDelta,
    passed: report.passed,
  }),
);
